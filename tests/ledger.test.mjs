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
