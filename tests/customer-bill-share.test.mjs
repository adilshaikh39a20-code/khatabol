import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCustomerBillModel, formatCustomerBillText, KHATAPRO_APP_FOOTER, KHATAPRO_APP_LINK } from '../src/customer-bill.mjs';

test('Customer Bill WhatsApp text ends with the separate KhataPro app link', () => {
  const model = buildCustomerBillModel({
    name: 'Test Customer',
    phone: '9876543210',
    entries: [{ id: 'given-1', kind: 'given', amount: 500, date: '2027-01-02', note: 'Goods' }],
  }, 'KP-TEST-001', '2027-01-02');
  const text = formatCustomerBillText(model);
  assert.ok(text.includes('Dukandar:'));
  assert.ok(text.includes('Aapko ₹500.00 dene hain'));
  assert.equal(text.split(KHATAPRO_APP_FOOTER).length - 1, 1);
  assert.ok(text.endsWith(KHATAPRO_APP_FOOTER));
  assert.ok(text.includes(KHATAPRO_APP_LINK));
  assert.doesNotMatch(text, /upi:\/\/pay/i);
});


test('same-date entries use createdAt for new records and preserve saved order for legacy records', () => {
  const model = buildCustomerBillModel({
    name: 'Order Test',
    entries: [
      { id: 'legacy-b', kind: 'given', amount: 20, date: '2027-01-02', note: 'Legacy second' },
      { id: 'legacy-a', kind: 'given', amount: 10, date: '2027-01-02', note: 'Legacy first' },
      { id: 'new-later', kind: 'received', amount: 5, date: '2027-01-02', createdAt: '2027-01-02T10:02:00.000Z', note: 'New later' },
      { id: 'new-earlier', kind: 'received', amount: 2, date: '2027-01-02', createdAt: '2027-01-02T10:01:00.000Z', note: 'New earlier' },
      { id: 'older-date', kind: 'given', amount: 3, date: '2027-01-01', note: 'Prior day' },
    ],
  }, 'KP-ORDER', '2027-01-03');
  assert.deepEqual(model.rows.map(row => row.id), ['older-date', 'legacy-b', 'legacy-a', 'new-earlier', 'new-later']);
});

test('bill model formats due, clear and advance without negative signs in customer balance', () => {
  const base = { name: 'Customer', entries: [] };
  const due = buildCustomerBillModel({ ...base, entries: [{ id: 'd', kind: 'given', amount: 500, date: '2027-01-01' }] }, 'D', '2027-01-02');
  const clear = buildCustomerBillModel({ ...base, entries: [{ id: 'd', kind: 'given', amount: 500, date: '2027-01-01' }, { id: 'j', kind: 'received', amount: 500, date: '2027-01-02' }] }, 'C', '2027-01-02');
  const advance = buildCustomerBillModel({ ...base, entries: [{ id: 'j', kind: 'received', amount: 650, date: '2027-01-01' }] }, 'A', '2027-01-02');
  assert.equal(due.status, 'due');
  assert.equal(due.qrAmount, 500);
  assert.equal(clear.status, 'clear');
  assert.equal(clear.qrAmount, 0);
  assert.equal(advance.status, 'advance');
  assert.equal(advance.qrAmount, 0);
  assert.equal(advance.rows[0].balanceLabel, 'advance');
  const text = formatCustomerBillText(advance, { advance: 'Advance', advanceLead: 'Your advance is', numberLocale: 'en-IN' });
  assert.match(text, /Advance ₹650\.00/);
  assert.doesNotMatch(text, /−₹/);
});

test('bill model includes saved merchant details and keeps totals unchanged', () => {
  const model = buildCustomerBillModel({
    name: 'Asha',
    phone: '9876543210',
    entries: [
      { id: 'g', kind: 'given', amount: 100.25, date: '2027-01-01' },
      { id: 'r', kind: 'received', amount: 30.25, date: '2027-01-02' },
    ],
  }, 'KP-1', '2027-01-02', { name: 'My Shop', phone: '9999999999' });
  assert.equal(model.merchantName, 'My Shop');
  assert.equal(model.merchantPhone, '9999999999');
  assert.equal(model.totalUdhaar, 100.25);
  assert.equal(model.totalJama, 30.25);
  assert.equal(model.finalBalance, 70);
});


test('one-entry bill is readable and due sentence puts amount in the requested position', () => {
  const model = buildCustomerBillModel({
    name: 'One Entry Customer',
    entries: [{ id: 'one', kind: 'given', amount: 125, date: '2027-01-02' }],
  }, 'KP-ONE', '2027-01-02', { name: 'One Shop', phone: '9999999999' });
  assert.equal(model.rows.length, 1);
  assert.equal(model.totalUdhaar, 125);
  assert.equal(model.totalJama, 0);
  const text = formatCustomerBillText(model, {
    merchant: 'Dukandar',
    duePrefix: 'Aapko',
    dueSuffix: 'dene hain',
    numberLocale: 'en-IN',
  });
  assert.ok(text.includes('Dukandar:' + '\\n' + 'One Shop'));
  assert.match(text, /Aapko ₹125\.00 dene hain/);
  assert.match(text, /Baaki/);
});
