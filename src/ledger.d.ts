export type LedgerEntry = {
  id?: string;
  kind: 'given' | 'received';
  givenType?: 'goods' | 'money';
  amount: number;
  paymentMode?: 'Cash' | 'UPI' | 'Card' | 'Bank' | 'Udhaar';
  deletedAt?: string;
};
export type CashTransaction = { kind: 'in' | 'out'; amount: number };
export type ExpenseRecord = { amount: number; paymentMode?: 'Cash' | 'UPI' | 'Card' | 'Bank' | 'Udhaar' };
export type SelfRecord = { kind: 'income' | 'expense'; amount: number; paymentMode: 'Cash' | 'UPI' | 'Card' | 'Bank' };
export function isGoodsGiven(entry: LedgerEntry): boolean;
export function customerBalance(entries: LedgerEntry[]): number;
export function calculateLedgerBalances(input: {
  all: LedgerEntry[];
  cash: { opening: number };
  selfEntries: SelfRecord[];
  expenses: ExpenseRecord[];
  openingOnline: { upi: number; card: number; bank: number };
  manualCashTxns: CashTransaction[];
}): {
  cashEntries: LedgerEntry[];
  walletCashBalance: number;
  walletOnlineBalance: number;
  cashBalance: number;
  onlineBalance: number;
  modeBalance: (mode: 'UPI' | 'Card' | 'Bank') => number;
};
