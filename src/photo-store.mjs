const DATABASE = 'khatapro-media';
const VERSION = 1;
const copiedHashes = new Map();

const hashData = async (value) => {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

const openDatabase = (factory) => new Promise((resolve, reject) => {
  const request = factory.open(DATABASE, VERSION);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
});

const writeRecord = (db, record) => new Promise((resolve, reject) => {
  const transaction = db.transaction('photos', 'readwrite');
  transaction.oncomplete = () => resolve();
  transaction.onerror = () => reject(transaction.error || new Error('IndexedDB write failed'));
  transaction.onabort = () => reject(transaction.error || new Error('IndexedDB write aborted'));
  transaction.objectStore('photos').put(record);
});

/**
 * Copies legacy data-URL photos into IndexedDB. The original localStorage photo
 * fields are deliberately left untouched so this migration is additive and
 * rollback-safe. IDs are stable across customer and entry updates.
 */
export async function mirrorPeoplePhotos(people, indexedDBFactory = globalThis.indexedDB) {
  const records = [];
  for (const person of people || []) {
    if (typeof person.photo === 'string' && person.photo.startsWith('data:image/')) {
      records.push({ id: 'customer:' + person.id, dataUrl: person.photo });
    }
    for (const entry of person.entries || []) {
      if (typeof entry.photo === 'string' && entry.photo.startsWith('data:image/')) {
        records.push({ id: 'entry:' + person.id + ':' + entry.id, dataUrl: entry.photo });
      }
    }
  }
  if (!records.length) return { copied: 0, failed: 0, supported: !!indexedDBFactory?.open };
  if (!indexedDBFactory?.open) return { copied: 0, failed: records.length, supported: false };

  let db;
  let copied = 0;
  let failed = 0;
  try {
    db = await openDatabase(indexedDBFactory);
    for (const item of records) {
      try {
        const hash = await hashData(item.dataUrl);
        if (copiedHashes.get(item.id) === hash) continue;
        const response = await fetch(item.dataUrl);
        if (!response.ok) throw new Error('Photo data could not be read');
        const blob = await response.blob();
        await writeRecord(db, {
          id: item.id,
          blob,
          hash,
          mimeType: blob.type || 'image/jpeg',
          byteLength: blob.size,
          copiedAt: new Date().toISOString(),
        });
        copiedHashes.set(item.id, hash);
        copied++;
      } catch {
        failed++;
      }
    }
  } catch {
    failed += records.length;
  } finally {
    db?.close?.();
  }
  return { copied, failed, supported: true };
}
