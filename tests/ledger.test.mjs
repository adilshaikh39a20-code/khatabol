import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateLedgerBalances, customerBalance, isGoodsGiven } from '../src/ledger.mjs';

const base = () => ({
  all: [],
  cash: { opening: 0, transactions: [] },
  selfEntries: [],
  expenses: [],
  openingOnline: { upi: 0, card: 0, bank: 0 },
  manualCashTxns: [],
});

test('customer balance includes goods and excludes deleted entries', () => {
  assert.equal(customerBalance([
    { kind: 'given', givenType: 'goods', amount: 250 },
    { kind: 'received', amount: 75 },
    { kind: 'given', amount: 40, deletedAt: '2027-01-01' },
  ]), 175);
});

test('goods entries never affect Cash or online balances, including legacy test rows without paymentMode', () => {
  const input = base();
  input.cash.opening = 500;
  input.openingOnline = { upi: 100, card: 50, bank: 25 };
  input.all = [
    { kind: 'given', givenType: 'goods', amount: 300, paymentMode: 'Udhaar' },
    { kind: 'given', givenType: 'goods', amount: 45, paymentMode: 'Cash' },
    { kind: 'given', givenType: 'goods', amount: 90 },
    { kind: 'given', givenType: 'money', amount: 20, paymentMode: 'Udhaar' },
  ];
  const result = calculateLedgerBalances(input);
  assert.equal(result.cashBalance, 500);
  assert.equal(result.onlineBalance, 175);
  assert.equal(result.cashEntries.length, 0);
  assert.equal(isGoodsGiven(input.all[0]), true);
});

test('legacy Given rows with missing paymentMode keep historical Cash treatment', () => {
  const input = base();
  input.cash.opening = 100;
  input.all = [
    { kind: 'received', amount: 40, paymentMode: 'Cash' },
    { kind: 'given', amount: 15, paymentMode: 'Cash' },
    { kind: 'given', amount: 10 },
  ];
  const result = calculateLedgerBalances(input);
  assert.equal(result.cashBalance, 115);
  assert.equal(result.cashEntries.length, 3);
});

test('Cash balance includes opening, manual cash, self entries and cash expenses exactly once', () => {
  const input = base();
  input.cash.opening = 100;
  input.all = [
    { kind: 'received', amount: 40, paymentMode: 'Cash' },
    { kind: 'given', amount: 15, paymentMode: 'Cash' },
  ];
  input.manualCashTxns = [{ kind: 'in', amount: 20 }, { kind: 'out', amount: 5 }];
  input.selfEntries = [
    { kind: 'income', amount: 30, paymentMode: 'Cash' },
    { kind: 'expense', amount: 7, paymentMode: 'Cash' },
  ];
  input.expenses = [{ amount: 8 }, { amount: 4, paymentMode: 'Cash' }, { amount: 100, paymentMode: 'UPI' }];
  const result = calculateLedgerBalances(input);
  assert.equal(result.cashBalance, 151);
  assert.equal(result.walletCashBalance, 111);
});

test('UPI/Card/Bank balances include only matching modes and exclude goods', () => {
  const input = base();
  input.openingOnline = { upi: 100, card: 40, bank: 60 };
  input.all = [
    { kind: 'received', amount: 80, paymentMode: 'UPI' },
    { kind: 'given', amount: 20, paymentMode: 'UPI' },
    { kind: 'given', givenType: 'goods', amount: 500, paymentMode: 'UPI' },
    { kind: 'received', amount: 15, paymentMode: 'Card' },
    { kind: 'given', amount: 5, paymentMode: 'Bank' },
  ];
  input.selfEntries = [
    { kind: 'income', amount: 50, paymentMode: 'UPI' },
    { kind: 'expense', amount: 10, paymentMode: 'UPI' },
  ];
  input.expenses = [{ amount: 5, paymentMode: 'Bank' }];
  const result = calculateLedgerBalances(input);
  assert.equal(result.modeBalance('UPI'), 200);
  assert.equal(result.modeBalance('Card'), 55);
  assert.equal(result.modeBalance('Bank'), 50);
  assert.equal(result.onlineBalance, 305);
});

test('calculation does not mutate original ledger records', () => {
  const input = base();
  const row = { kind: 'given', givenType: 'goods', amount: 80 };
  input.all.push(row);
  calculateLedgerBalances(input);
  assert.deepEqual(row, { kind: 'given', givenType: 'goods', amount: 80 });
});

import { calculateMonthTotals, calculateReportTotals, isDateInPeriod, sumExpensesForPeriod } from '../src/ledger.mjs';

test('period boundaries handle today, yesterday, rolling week, month, year and custom range', () => {
  const now = '2027-01-01';
  assert.equal(isDateInPeriod('2027-01-01', 'Aaj', now, '', ''), true);
  assert.equal(isDateInPeriod('2026-12-31', 'Yesterday', now, '', ''), true);
  assert.equal(isDateInPeriod('2026-12-26', 'Hafte', now, '', ''), true);
  assert.equal(isDateInPeriod('2026-12-25', 'Hafte', now, '', ''), false);
  assert.equal(isDateInPeriod('2026-12-31', 'Mahine', now, '', ''), false);
  assert.equal(isDateInPeriod('2027-01-01', 'Saal', now, '', ''), true);
  assert.equal(isDateInPeriod('2026-12-31', 'All Time', now, '', ''), true);
  assert.equal(isDateInPeriod('2026-12-30', 'Custom', now, '2026-12-30', '2027-01-02'), true);
  assert.equal(isDateInPeriod('2027-01-03', 'Custom', now, '2026-12-30', '2027-01-02'), false);
});

test('expense totals respect period and category filters', () => {
  const expenses = [
    { date: '2027-01-01', amount: 10, category: 'Stock' },
    { date: '2027-01-01', amount: 5, category: 'Rent' },
    { date: '2026-12-31', amount: 7, category: 'Stock' },
  ];
  assert.equal(sumExpensesForPeriod(expenses, 'Aaj', '2027-01-01', '', ''), 15);
  assert.equal(sumExpensesForPeriod(expenses, 'Aaj', '2027-01-01', '', '', 'Stock'), 10);
  assert.equal(sumExpensesForPeriod(expenses, 'Hafte', '2027-01-01', '', ''), 22);
});

test('report totals exclude goods and Udhaar from cashflow while keeping customer dues visible', () => {
  const reportEntries = [
    { kind: 'received', amount: 100, paymentMode: 'Cash', date: '2027-01-01' },
    { kind: 'received', amount: 50, paymentMode: 'Udhaar', date: '2027-01-01' },
    { kind: 'given', amount: 30, paymentMode: 'Cash', date: '2027-01-01' },
    { kind: 'given', givenType: 'goods', amount: 40, paymentMode: 'Udhaar', date: '2027-01-01' },
    { kind: 'given', amount: 20, paymentMode: 'Udhaar', date: '2027-01-01' },
  ];
  const result = calculateReportTotals({
    reportEntries,
    reportExpenses: [{ amount: 7, paymentMode: 'Cash' }, { amount: 8, paymentMode: 'Udhaar' }],
    reportManualCashTxns: [{ kind: 'in', amount: 10 }, { kind: 'out', amount: 5 }],
    selfEntriesInRange: [{ kind: 'income', amount: 15, paymentMode: 'UPI' }, { kind: 'expense', amount: 4, paymentMode: 'Cash' }],
    allEntries: reportEntries,
    currentDate: '2027-01-01',
  });
  assert.equal(result.reportIn, 125);
  assert.equal(result.reportOut, 46);
  assert.equal(result.reportNet, 79);
  assert.equal(result.customerReportIn, 150);
  assert.equal(result.customerReportOut, 90);
  assert.equal(result.reportTodayAaya, 150);
  assert.equal(result.reportTodayGaya, 30);
  assert.deepEqual(result.reportPaymentModes, [
    { mode: 'Cash', total: 156, count: 6 },
    { mode: 'UPI', total: 15, count: 1 },
    { mode: 'Udhaar', total: 78, count: 3 },
  ]);
});

test('monthly totals preserve existing customer, cash transaction and expense rules', () => {
  const result = calculateMonthTotals({
    monthCustomerEntries: [
      { kind: 'received', amount: 100 },
      { kind: 'given', amount: 30, paymentMode: 'Cash' },
      { kind: 'given', givenType: 'goods', amount: 40 },
      { kind: 'given', amount: 20, paymentMode: 'Udhaar' },
    ],
    monthCashTxns: [{ kind: 'in', amount: 10 }, { kind: 'out', amount: 5 }],
    monthExpenseTotal: 15,
  });
  assert.deepEqual(result, { monthAaya: 110, monthGaya: 50 });
});

import { mergeCustomerPeople, normalizePartialPayment } from '../src/ledger.mjs';

test('partial payment rounds to paise and rejects zero, invalid and overpayment', () => {
  assert.equal(normalizePartialPayment(100, '12.345'), 12.35);
  assert.equal(normalizePartialPayment(100, '100'), 100);
  assert.equal(normalizePartialPayment(99.99, '100'), null);
  assert.equal(normalizePartialPayment(100, '0'), null);
  assert.equal(normalizePartialPayment(100, '-1'), null);
  assert.equal(normalizePartialPayment(100, 'NaN'), null);
  assert.equal(normalizePartialPayment(100, 'Infinity'), null);
  assert.equal(normalizePartialPayment(0, '1'), null);
});

test('backup merge preserves existing customer data and entries, deduplicates IDs, and adds new records', () => {
  const current = [
    { id: 'p1', name: 'Current Name', phone: '111', photo: 'old-photo', deletedAt: '2026-12-01', entries: [{ id: 'e1', kind: 'given', amount: 10 }] },
  ];
  const incoming = [
    { id: 'p1', name: 'Backup Name', phone: '222', photo: 'new-photo', entries: [{ id: 'e1', kind: 'given', amount: 999 }, { id: 'e2', kind: 'received', amount: 20 }] },
    { id: 'p2', name: 'New Customer', entries: [{ id: 'e3', kind: 'given', amount: 30 }] },
    { id: 'p2', name: 'Duplicate Customer', entries: [{ id: 'e4', kind: 'received', amount: 5 }] },
  ];
  const merged = mergeCustomerPeople(current, incoming);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].name, 'Current Name');
  assert.equal(merged[0].phone, '111');
  assert.equal(merged[0].photo, 'old-photo');
  assert.equal(merged[0].deletedAt, '2026-12-01');
  assert.deepEqual(merged[0].entries.map((entry) => entry.id), ['e1', 'e2']);
  assert.equal(merged[0].entries[0].amount, 10);
  assert.deepEqual(merged[1].entries.map((entry) => entry.id), ['e3', 'e4']);
  assert.equal(current[0].entries.length, 1);
  assert.equal(incoming[0].entries.length, 2);
});

import { calculateShareReportTotals } from '../src/ledger.mjs';

test('share report totals separate goods, customer Udhaar, cash, expenses and self entries', () => {
  const shareRows = [
    { id: 'p1', type: 'Aaya', category: 'Udhaar', amount: 100 },
    { id: 'p2', type: 'Gaya', category: 'Udhaar', amount: 20 },
    { id: 'p3', type: 'Maal', category: 'Maal', amount: 60 },
    { id: 'e1', type: 'Gaya', category: 'Stock', amount: 30 },
    { id: 'c1', type: 'Aaya', category: 'Cash', amount: 10 },
    { id: 'c2', type: 'Gaya', category: 'Cash', amount: 5 },
  ];
  const result = calculateShareReportTotals({
    shareRows,
    shareSelfEntries: [{ kind: 'income', amount: 40, paymentMode: 'UPI' }, { kind: 'expense', amount: 12, paymentMode: 'Bank' }],
    allEntries: [{ id: '1', kind: 'received', amount: 100, paymentMode: 'UPI' }, { id: '2', kind: 'given', amount: 20, paymentMode: 'Udhaar' }],
    expenses: [{ id: 'e1', amount: 30, paymentMode: 'Cash' }],
  });
  assert.equal(result.shareTotalExpense, 42);
  assert.equal(result.shareCashIn, 110);
  assert.equal(result.shareCashOut, 35);
  assert.deepEqual(result.sharePaymentTotals, [
    { mode: 'Cash', total: 45 },
    { mode: 'UPI', total: 140 },
    { mode: 'Bank', total: 12 },
    { mode: 'Udhaar', total: 20 },
  ]);
});

import { mirrorPeoplePhotos } from '../src/photo-store.mjs';

function createMemoryIndexedDB() {
  const records = new Map();
  let storeCreated = false;
  const db = {
    objectStoreNames: { contains: (name) => name === 'photos' && storeCreated },
    createObjectStore: () => { storeCreated = true; },
    transaction: () => {
      const transaction = {
        objectStore: () => ({
          put: (record) => {
            queueMicrotask(() => {
              records.set(record.id, record);
              transaction.oncomplete?.();
            });
          },
        }),
      };
      return transaction;
    },
    close: () => {},
  };
  return {
    records,
    open: () => {
      const request = { result: db };
      queueMicrotask(() => {
        request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
  };
}

test('photo migration copies customer and entry photos to IndexedDB without mutating legacy data', async () => {
  const idb = createMemoryIndexedDB();
  const people = [{ id: 'p1', photo: 'data:image/svg+xml;base64,PHN2Zy8+', entries: [{ id: 'e1', photo: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }] }];
  const before = JSON.stringify(people);
  const result = await mirrorPeoplePhotos(people, idb);
  assert.deepEqual(result, { copied: 2, failed: 0, supported: true });
  assert.equal(idb.records.has('customer:p1'), true);
  assert.equal(idb.records.has('entry:p1:e1'), true);
  assert.equal(idb.records.get('customer:p1').blob.type, 'image/svg+xml');
  assert.equal(JSON.stringify(people), before);
});

test('photo migration is idempotent for unchanged photos and updates changed photos', async () => {
  const idb = createMemoryIndexedDB();
  const people = [{ id: 'p2', photo: 'data:image/svg+xml;base64,PHN2Zy8+', entries: [] }];
  assert.equal((await mirrorPeoplePhotos(people, idb)).copied, 1);
  assert.equal((await mirrorPeoplePhotos(people, idb)).copied, 0);
  people[0].photo = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=';
  assert.equal((await mirrorPeoplePhotos(people, idb)).copied, 1);
  assert.equal(idb.records.get('customer:p2').byteLength > 0, true);
});

test('photo migration safely reports unsupported IndexedDB without changing source data', async () => {
  const people = [{ id: 'p3', photo: 'data:image/svg+xml;base64,PHN2Zy8+', entries: [] }];
  const before = JSON.stringify(people);
  assert.deepEqual(await mirrorPeoplePhotos(people, null), { copied: 0, failed: 1, supported: false });
  assert.equal(JSON.stringify(people), before);
});

import { getRecoverySnapshots, isStorageKeyBlocked, loadCash, loadPeople, preserveMalformedStorage } from '../src/data-safety.mjs';

function createMemoryStorage(initial = {}, failKeys = []) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => { if (failKeys.includes(key)) throw new Error('quota'); values.set(key, String(value)); },
    removeItem: (key) => values.delete(key),
    key: (index) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
    values,
  };
}

test('malformed customer JSON is snapshotted before it can be overwritten', () => {
  const raw = '{not valid json';
  const storage = createMemoryStorage({ 'khatapro-data': raw });
  assert.deepEqual(loadPeople(storage), []);
  assert.equal(storage.getItem('khatapro-data'), raw);
  assert.equal(JSON.parse(storage.getItem('khatapro-recovery-snapshot-v2:khatapro-data')).snapshots[0], raw);
  assert.deepEqual(JSON.parse(getRecoverySnapshots(storage)['khatapro-data']), { version: 1, snapshots: [raw] });
});

test('partially invalid customer rows are preserved in a recovery snapshot while valid rows still load', () => {
  const raw = JSON.stringify([
    { id: 'p1', name: 'Good', entries: [{ id: 'e1', kind: 'given', amount: 25, date: '2027-01-01' }] },
    { id: 'p2', name: 'Bad', entries: [{ id: 'broken', kind: 'unknown', amount: 1, date: '2027-01-01' }] },
    { name: 'Missing ID', entries: [] },
  ]);
  const storage = createMemoryStorage({ 'khatapro-data': raw });
  const people = loadPeople(storage);
  assert.equal(people.length, 2);
  assert.equal(people[1].entries.length, 0);
  assert.equal(JSON.parse(storage.getItem('khatapro-recovery-snapshot-v2:khatapro-data')).snapshots[0], raw);
});

test('malformed cash ledger is preserved before defaults are returned', () => {
  const raw = JSON.stringify({ opening: 'bad', transactions: [{ id: 'x', kind: 'out', amount: 10, date: '2027-01-01' }, { id: '', kind: 'bad' }] });
  const storage = createMemoryStorage({ 'khatapro-cash-ledger': raw });
  const cash = loadCash(storage);
  assert.equal(cash.opening, 0);
  assert.equal(cash.transactions.length, 1);
  assert.equal(JSON.parse(storage.getItem('khatapro-recovery-snapshot-v2:khatapro-cash-ledger')).snapshots[0], raw);
});

test('when recovery snapshot cannot be written, later writes to that key are blocked', () => {
  const storage = createMemoryStorage({ 'blocked-key': 'original' }, ['khatapro-recovery-snapshot-v2:blocked-key']);
  assert.equal(preserveMalformedStorage(storage, 'blocked-key'), false);
  assert.equal(isStorageKeyBlocked('blocked-key'), true);
  assert.equal(storage.getItem('blocked-key'), 'original');
});

test('multiple malformed versions are preserved instead of silently replacing the first snapshot', () => {
  const storage = createMemoryStorage({ 'versioned-key': 'first' });
  assert.equal(preserveMalformedStorage(storage, 'versioned-key'), true);
  storage.setItem('versioned-key', 'second');
  assert.equal(preserveMalformedStorage(storage, 'versioned-key'), true);
  const saved = JSON.parse(storage.getItem('khatapro-recovery-snapshot-v2:versioned-key'));
  assert.deepEqual(saved, { version: 1, snapshots: ['first', 'second'] });
});

import { loadExpenses, loadOpeningOnline, loadSelfEntries } from '../src/data-safety.mjs';

test('expense, self-entry and online-opening malformed records are preserved', () => {
  const expenseRaw = JSON.stringify([{ amount: 10, date: '2027-01-01', category: 'Stock' }, { amount: 'bad' }]);
  const selfRaw = JSON.stringify([{ id: 's1', kind: 'income', amount: 10, date: '2027-01-01' }, { id: '', kind: 'unknown', amount: 1 }]);
  const openingRaw = JSON.stringify({ upi: 'bad', card: 20, bank: 30 });
  const storage = createMemoryStorage({
    'khatapro-expenses': expenseRaw,
    'khatapro-self-entries': selfRaw,
    'khatapro-opening-online': openingRaw,
  });
  assert.equal(loadExpenses(storage).length, 1);
  assert.equal(loadSelfEntries(storage).length, 1);
  assert.deepEqual(loadOpeningOnline(storage), { upi: 0, card: 20, bank: 30 });
  assert.equal(JSON.parse(storage.getItem('khatapro-recovery-snapshot-v2:khatapro-expenses')).snapshots[0], expenseRaw);
  assert.equal(JSON.parse(storage.getItem('khatapro-recovery-snapshot-v2:khatapro-self-entries')).snapshots[0], selfRaw);
  assert.equal(JSON.parse(storage.getItem('khatapro-recovery-snapshot-v2:khatapro-opening-online')).snapshots[0], openingRaw);
});

import { constantTimeEqual, isValidInstallationId, parseJsonBody } from '../supabase/functions/khatapro-control/security.mjs';

test('owner token hash comparison and heartbeat UUID validation reject malformed values', () => {
  assert.equal(constantTimeEqual('a'.repeat(64), 'a'.repeat(64)), true);
  assert.equal(constantTimeEqual('a'.repeat(64), 'b'.repeat(64)), false);
  assert.equal(constantTimeEqual('a'.repeat(64), 'a'.repeat(63)), false);
  assert.equal(isValidInstallationId('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isValidInstallationId('550e8400-e29b-01d4-a716-446655440000'), false);
  assert.equal(isValidInstallationId('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'), false);
});

test('control API JSON parser rejects invalid and oversized bodies', async () => {
  const valid = await parseJsonBody(new Request('https://example.test', { method: 'POST', body: JSON.stringify({ action: 'heartbeat' }) }));
  assert.deepEqual(valid, { ok: true, value: { action: 'heartbeat' } });
  const invalid = await parseJsonBody(new Request('https://example.test', { method: 'POST', body: '{bad json' }));
  assert.deepEqual(invalid, { ok: false, status: 400, error: 'invalid_json' });
  const array = await parseJsonBody(new Request('https://example.test', { method: 'POST', body: '[]' }));
  assert.deepEqual(array, { ok: false, status: 400, error: 'invalid_json_object' });
  const large = await parseJsonBody(new Request('https://example.test', { method: 'POST', body: 'x'.repeat(20) }), 10);
  assert.deepEqual(large, { ok: false, status: 413, error: 'payload_too_large' });
});


import { buildCustomerBillModel, formatCustomerBillText } from '../src/customer-bill.mjs';

test('customer bill sorts oldest first, excludes deleted entries and tracks running balance', () => {
  const model = buildCustomerBillModel({
    name: 'Asha',
    phone: '9876543210',
    entries: [
      { id: '3', date: '2027-01-03', kind: 'received', amount: 30, note: 'Cash jama' },
      { id: '2', date: '2027-01-02', kind: 'given', givenType: 'goods', amount: 80, note: 'Rice' },
      { id: '1', date: '2027-01-01', kind: 'given', givenType: 'money', amount: 100, note: 'Cash diya' },
      { id: '4', date: '2027-01-04', kind: 'given', amount: 999, deletedAt: '2027-01-05' },
    ],
  }, 'KP-1', '2027-01-04');
  assert.deepEqual(model.rows.map((row) => row.date), ['2027-01-01', '2027-01-02', '2027-01-03']);
  assert.deepEqual(model.rows.map((row) => row.runningBalance), [100, 180, 150]);
  assert.equal(model.totalUdhaar, 180);
  assert.equal(model.totalJama, 30);
  assert.equal(model.finalBalance, 150);
  assert.equal(model.status, 'due');
  assert.equal(model.qrAmount, 150);
});

test('customer bill clear and advance statuses suppress payment QR', () => {
  const clear = buildCustomerBillModel({ name: 'Clear', entries: [
    { id: '1', date: '2027-01-01', kind: 'given', amount: 100 },
    { id: '2', date: '2027-01-02', kind: 'received', amount: 100 },
  ] }, 'KP-2', '2027-01-03');
  assert.equal(clear.status, 'clear');
  assert.equal(clear.finalBalance, 0);
  assert.equal(clear.qrAmount, 0);

  const advance = buildCustomerBillModel({ name: 'Advance', entries: [
    { id: '1', date: '2027-01-01', kind: 'received', amount: 75 },
  ] }, 'KP-3', '2027-01-03');
  assert.equal(advance.status, 'advance');
  assert.equal(advance.finalBalance, -75);
  assert.equal(advance.qrAmount, 0);
});

test('customer bill text includes every ledger row, totals and final status', () => {
  const model = buildCustomerBillModel({ name: 'Long Ledger', entries: Array.from({ length: 120 }, (_, index) => ({
    id: String(index), date: '2027-01-' + String((index % 28) + 1).padStart(2, '0'),
    kind: index % 2 ? 'received' : 'given', amount: index + 1, note: 'Entry ' + index,
  })) }, 'KP-4', '2027-01-31');
  const text = formatCustomerBillText(model);
  assert.equal(model.rows.length, 120);
  assert.match(text, /Entry 119/);
  assert.match(text, /Total Udhaar/);
  assert.match(text, /Total Jama/);
  assert.match(text, /Customer ka advance|Baaki|Hisaab Clear/);
});
