const DATABASE = 'khatapro-startup-snapshot';
const DATABASE_VERSION = 1;

function openSnapshotDatabase(factory) {
  return new Promise((resolve, reject) => {
    let request;
    try {
      request = factory.open(DATABASE, DATABASE_VERSION);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('snapshots')) {
        db.createObjectStore('snapshots', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
    request.onblocked = () => reject(new Error('IndexedDB is blocked by another tab'));
  });
}

/**
 * Atomically stores every raw localStorage key/value before the application
 * mounts. Existing snapshots are immutable; malformed JSON is copied verbatim.
 */
export async function ensureStartupSnapshot(
  storage = globalThis.localStorage,
  indexedDBFactory = globalThis.indexedDB,
  version = 'v112',
) {
  if (!storage || !indexedDBFactory?.open) {
    throw new Error('IndexedDB is unavailable. Your data has not been changed.');
  }

  const entries = [];
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key !== null) entries.push([key, storage.getItem(key)]);
    }
  } catch (error) {
    throw new Error('Local data could not be read for a safety snapshot.', { cause: error });
  }

  const id = 'startup:' + version;
  let db;
  try {
    db = await openSnapshotDatabase(indexedDBFactory);
    await new Promise((resolve, reject) => {
      let transaction;
      try {
        transaction = db.transaction('snapshots', 'readwrite');
      } catch (error) {
        reject(error);
        return;
      }
      const store = transaction.objectStore('snapshots');
      const request = store.get(id);
      request.onsuccess = () => {
        if (!request.result) {
          store.add({
            id,
            version,
            capturedAt: new Date().toISOString(),
            entries,
          });
        }
      };
      request.onerror = () => {
        try { transaction.abort(); } catch {}
        reject(request.error || new Error('Snapshot lookup failed'));
      };
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Snapshot write failed'));
      transaction.onabort = () => reject(transaction.error || new Error('Snapshot write aborted'));
    });
    return { id, keyCount: entries.length };
  } catch (error) {
    throw new Error(
      'Safety snapshot could not be saved. KhataPro has not opened and no app data was changed. Export a backup, free device storage, enable IndexedDB, then try again.',
      { cause: error },
    );
  } finally {
    db?.close?.();
  }
}

export function exportRawLocalStorage(storage = globalThis.localStorage) {
  const entries = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key !== null) entries.push([key, storage.getItem(key)]);
  }
  return {
    app: 'KhataPro raw localStorage recovery',
    exportedAt: new Date().toISOString(),
    entries,
  };
}
