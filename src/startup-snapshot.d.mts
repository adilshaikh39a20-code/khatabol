export function ensureStartupSnapshot(storage?: Storage, indexedDBFactory?: IDBFactory, version?: string): Promise<{id:string;keyCount:number}>;
export function exportRawLocalStorage(storage?: Storage): {app:string;exportedAt:string;entries:Array<[string,string|null]>};
