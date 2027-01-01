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
