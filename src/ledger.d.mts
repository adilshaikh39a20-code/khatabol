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

export type ReportPeriod = 'Aaj' | 'Yesterday' | 'Hafte' | 'Mahine' | 'Saal' | 'All Time' | 'Custom';
export function isDateInPeriod(date: string, period: ReportPeriod, currentDate: string, fromDate: string, toDate: string): boolean;
export function sumExpensesForPeriod(expenses: Array<{date:string;amount:number;category:string}>, period: ReportPeriod, currentDate: string, fromDate: string, toDate: string, category?: string): number;
export function calculateReportTotals(input: {
  reportEntries: LedgerEntry[];
  reportExpenses: ExpenseRecord[];
  reportManualCashTxns: CashTransaction[];
  selfEntriesInRange: SelfRecord[];
  allEntries: LedgerEntry[];
  currentDate: string;
}): {
  reportIn: number; reportOut: number; reportNet: number;
  customerReportIn: number; customerReportOut: number;
  reportTodayAaya: number; reportTodayGaya: number;
  reportPaymentModes: Array<{mode:string;total:number;count:number}>;
};
export function calculateMonthTotals(input: {
  monthCustomerEntries: LedgerEntry[];
  monthCashTxns: CashTransaction[];
  monthExpenseTotal: number;
}): {monthAaya:number;monthGaya:number};

export function normalizePartialPayment(currentBalance: number, rawAmount: string | number): number | null;
export type CustomerRecord = {id:string;name:string;entries:LedgerEntry[];phone?:string;address?:string;notes?:string;photo?:string;deletedAt?:string;[key:string]:unknown};
export function mergeCustomerPeople(currentPeople: CustomerRecord[], incomingPeople: CustomerRecord[]): CustomerRecord[];

export function calculateShareReportTotals(input: {
  shareRows: Array<{id:string;type:string;category:string;amount:number}>;
  shareSelfEntries: Array<{kind:'income'|'expense';amount:number;paymentMode:string}>;
  allEntries: LedgerEntry[];
  expenses: Array<{id:string;amount:number;paymentMode?:string}>;
}): {
  shareTotalExpense:number;shareCashIn:number;shareCashOut:number;
  sharePaymentTotals:Array<{mode:string;total:number}>;
};
