export function preserveMalformedStorage(storage: Storage, key: string): boolean;
export function isStorageKeyBlocked(key: string): boolean;
export function getRecoverySnapshots(storage: Storage): Record<string,string|null>;
export function loadPeople(storage: Storage): any[];
export function loadCash(storage: Storage): {opening:number;transactions:any[]};
export function loadExpenses(storage: Storage): any[];
export function loadSelfEntries(storage: Storage): any[];
export function loadOpeningOnline(storage: Storage): {upi:number;card:number;bank:number};
