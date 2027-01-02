export const isGoodsGiven = (entry) => entry?.kind === 'given' && entry?.givenType === 'goods';

const sum = (items, pick) => items.reduce((total, item) => total + pick(item), 0);
const signedSelf = (entry) => entry.kind === 'income' ? entry.amount : -entry.amount;
const signedCustomer = (entry) => entry.kind === 'received' ? entry.amount : -entry.amount;

export function customerBalance(entries) {
  const cents = sum(entries.filter((entry) => !entry.deletedAt), (entry) => (entry.kind === 'given' ? entry.amount : -entry.amount));
  return Math.round((cents + Number.EPSILON) * 100) / 100;
}

/**
 * Mirrors the existing ledger rules without mutating any input records:
 * - goods Given entries stay in customer dues but never affect payment balances;
 * - legacy entries without paymentMode retain the old Cash fallback;
 * - Udhaar money entries do not move Cash/UPI/Bank balances;
 * - self entries, expenses, opening balances and manual cash transactions remain separate.
 */
export function calculateLedgerBalances({ all, cash, selfEntries, expenses, openingOnline, manualCashTxns }) {
  const cashEntries = all.filter((entry) =>
    !isGoodsGiven(entry) && (entry.paymentMode === 'Cash' || (!entry.paymentMode && entry.givenType !== 'goods'))
  );
  const cashExpenses = expenses.filter((entry) => !entry.paymentMode || entry.paymentMode === 'Cash');
  const onlineExpenses = expenses.filter((entry) => ['UPI', 'Card', 'Bank'].includes(entry.paymentMode || ''));
  const cashSelf = selfEntries.filter((entry) => entry.paymentMode === 'Cash');
  const onlineSelf = selfEntries.filter((entry) => entry.paymentMode !== 'Cash');

  const walletCashBalance = cash.opening
    + sum(cashSelf, signedSelf)
    - sum(cashExpenses, (entry) => entry.amount);
  const walletOnlineBalance = openingOnline.upi + openingOnline.card + openingOnline.bank
    + sum(onlineSelf, signedSelf)
    - sum(onlineExpenses, (entry) => entry.amount);

  const cashBalance = cash.opening
    + sum(cashEntries, signedCustomer)
    + sum(manualCashTxns, (entry) => entry.kind === 'in' ? entry.amount : -entry.amount)
    + sum(cashSelf, signedSelf)
    - sum(cashExpenses, (entry) => entry.amount);

  const onlineEntries = all.filter((entry) =>
    !isGoodsGiven(entry) && ['UPI', 'Card', 'Bank'].includes(entry.paymentMode || '')
  );
  const onlineBalance = walletOnlineBalance + sum(onlineEntries, signedCustomer);

  const modeBalance = (mode) => {
    const opening = openingOnline[mode.toLowerCase()];
    const modeSelf = selfEntries.filter((entry) => entry.paymentMode === mode);
    const modeExpenses = expenses.filter((entry) => entry.paymentMode === mode);
    const modeEntries = all.filter((entry) => !isGoodsGiven(entry) && entry.paymentMode === mode);
    return opening
      + sum(modeSelf, signedSelf)
      - sum(modeExpenses, (entry) => entry.amount)
      + sum(modeEntries, signedCustomer);
  };

  return { cashEntries, walletCashBalance, walletOnlineBalance, cashBalance, onlineBalance, modeBalance };
}

export function isDateInPeriod(date, period, currentDate, fromDate, toDate) {
  if (period === 'All Time') return true;
  if (period === 'Custom') return date >= fromDate && date <= toDate;
  if (period === 'Aaj') return date === currentDate;
  if (period === 'Yesterday') {
    const yesterday = new Date(currentDate + 'T00:00:00Z');
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    return date === yesterday.toISOString().slice(0, 10);
  }
  if (period === 'Hafte') {
    const start = new Date(currentDate + 'T00:00:00Z');
    start.setUTCDate(start.getUTCDate() - 6);
    return date >= start.toISOString().slice(0, 10) && date <= currentDate;
  }
  if (period === 'Mahine') return date.slice(0, 7) === currentDate.slice(0, 7);
  return date.slice(0, 4) === currentDate.slice(0, 4);
}

export function sumExpensesForPeriod(expenses, period, currentDate, fromDate, toDate, category) {
  return sum(expenses.filter((entry) =>
    isDateInPeriod(entry.date, period, currentDate, fromDate, toDate) &&
    (!category || entry.category === category)
  ), (entry) => entry.amount);
}

export function calculateReportTotals({ reportEntries, reportExpenses, reportManualCashTxns, selfEntriesInRange, allEntries, currentDate }) {
  const reportIn = sum(reportEntries.filter((entry) => entry.kind === 'received' && entry.paymentMode !== 'Udhaar'), (entry) => entry.amount)
    + sum(reportManualCashTxns.filter((entry) => entry.kind === 'in'), (entry) => entry.amount)
    + sum(selfEntriesInRange.filter((entry) => entry.kind === 'income'), (entry) => entry.amount);
  const reportOut = sum(reportEntries.filter((entry) => entry.kind === 'given' && entry.givenType !== 'goods' && entry.paymentMode !== 'Udhaar'), (entry) => entry.amount)
    + sum(reportManualCashTxns.filter((entry) => entry.kind === 'out'), (entry) => entry.amount)
    + sum(reportExpenses.filter((entry) => entry.paymentMode !== 'Udhaar'), (entry) => entry.amount)
    + sum(selfEntriesInRange.filter((entry) => entry.kind === 'expense'), (entry) => entry.amount);
  const customerReportIn = sum(reportEntries.filter((entry) => entry.kind === 'received'), (entry) => entry.amount);
  const customerReportOut = sum(reportEntries.filter((entry) => entry.kind === 'given'), (entry) => entry.amount);
  const reportTodayAaya = sum(allEntries.filter((entry) => entry.kind === 'received' && entry.date === currentDate), (entry) => entry.amount);
  const reportTodayGaya = sum(allEntries.filter((entry) => entry.kind === 'given' && entry.givenType !== 'goods' && entry.paymentMode !== 'Udhaar' && entry.date === currentDate), (entry) => entry.amount);
  const paymentRows = [
    ...reportEntries.filter((entry) => !isGoodsGiven(entry)).map((entry) => ({ mode: entry.paymentMode || 'Udhaar', amount: entry.amount })),
    ...reportExpenses.map((entry) => ({ mode: entry.paymentMode || 'Cash', amount: entry.amount })),
    ...selfEntriesInRange.map((entry) => ({ mode: entry.paymentMode, amount: entry.amount })),
    ...reportManualCashTxns.map((entry) => ({ mode: 'Cash', amount: entry.amount })),
  ];
  const reportPaymentModes = ['Cash', 'UPI', 'Card', 'Bank', 'Udhaar']
    .map((mode) => ({ mode, total: sum(paymentRows.filter((row) => row.mode === mode), (row) => row.amount), count: paymentRows.filter((row) => row.mode === mode).length }))
    .filter((row) => row.total > 0);
  return {
    reportIn, reportOut, reportNet: reportIn - reportOut,
    customerReportIn, customerReportOut,
    reportTodayAaya, reportTodayGaya,
    reportPaymentModes,
  };
}

export function calculateMonthTotals({ monthCustomerEntries, monthCashTxns, monthExpenseTotal }) {
  const monthAaya = sum(monthCustomerEntries.filter((entry) => entry.kind === 'received'), (entry) => entry.amount)
    + sum(monthCashTxns.filter((entry) => entry.kind === 'in'), (entry) => entry.amount);
  const monthGaya = sum(monthCustomerEntries.filter((entry) => entry.kind === 'given' && entry.givenType !== 'goods' && entry.paymentMode !== 'Udhaar'), (entry) => entry.amount)
    + sum(monthCashTxns.filter((entry) => entry.kind === 'out'), (entry) => entry.amount)
    + monthExpenseTotal;
  return { monthAaya, monthGaya };
}

export function normalizePartialPayment(currentBalance, rawAmount) {
  const paid = Number(rawAmount);
  if (!Number.isFinite(paid) || paid <= 0 || !Number.isSafeInteger(Math.round((paid + Number.EPSILON) * 100))) return null;
  const amount = Math.round((paid + Number.EPSILON) * 100) / 100;
  return amount > 0 && amount <= currentBalance ? amount : null;
}

export function mergeCustomerPeople(currentPeople, incomingPeople) {
  const uniqueIncoming = [];
  for (const incoming of incomingPeople) {
    const found = uniqueIncoming.find((person) => person.id === incoming.id);
    if (found) {
      const ids = new Set(found.entries.map((entry) => entry.id));
      for (const entry of incoming.entries) if (!ids.has(entry.id)) {
        found.entries.push(entry);
        ids.add(entry.id);
      }
    } else {
      const entries = new Map();
      for (const entry of incoming.entries) if (!entries.has(entry.id)) entries.set(entry.id, entry);
      uniqueIncoming.push({ ...incoming, entries: [...entries.values()] });
    }
  }
  const merged = currentPeople.map((existing) => {
    const incoming = uniqueIncoming.find((person) => person.id === existing.id);
    if (!incoming) return existing;
    const entries = new Map(existing.entries.map((entry) => [entry.id, entry]));
    for (const entry of incoming.entries) if (!entries.has(entry.id)) entries.set(entry.id, entry);
    return {
      ...incoming,
      ...existing,
      phone: existing.phone ?? incoming.phone,
      address: existing.address ?? incoming.address,
      notes: existing.notes ?? incoming.notes,
      photo: existing.photo ?? incoming.photo,
      deletedAt: existing.deletedAt ?? incoming.deletedAt,
      entries: [...entries.values()],
    };
  });
  for (const incoming of uniqueIncoming) if (!currentPeople.some((person) => person.id === incoming.id)) merged.push(incoming);
  return merged;
}

export function calculateShareReportTotals({ shareRows, shareSelfEntries, allEntries, expenses }) {
  const shareTotalExpense = sum(shareRows.filter((row) => row.type === 'Gaya' && !['Udhaar', 'Maal', 'Cash'].includes(row.category)), (row) => row.amount)
    + sum(shareSelfEntries.filter((entry) => entry.kind === 'expense'), (entry) => entry.amount);
  const shareCashIn = sum(shareRows.filter((row) => row.type === 'Aaya'), (row) => row.amount);
  const shareCashOut = sum(shareRows.filter((row) => row.type === 'Gaya' && row.category !== 'Udhaar'), (row) => row.amount);
  const paymentRows = [
    ...shareRows.filter((row) => row.category !== 'Maal').map((row) => {
      const customerEntry = allEntries.find((entry) => 'p' + entry.id === row.id);
      const expense = expenses.find((entry) => 'e' + entry.id === row.id);
      const mode = row.category === 'Udhaar' ? (customerEntry?.paymentMode || 'Udhaar') : row.category === 'Cash' ? 'Cash' : (expense?.paymentMode || 'Cash');
      return { mode, amount: row.amount };
    }),
    ...shareSelfEntries.map((entry) => ({ mode: entry.paymentMode, amount: entry.amount })),
  ];
  const sharePaymentTotals = ['Cash', 'UPI', 'Card', 'Bank', 'Udhaar']
    .map((mode) => ({ mode, total: sum(paymentRows.filter((row) => row.mode === mode), (row) => row.amount) }))
    .filter((row) => row.total > 0);
  return { shareTotalExpense, shareCashIn, shareCashOut, sharePaymentTotals };
}
