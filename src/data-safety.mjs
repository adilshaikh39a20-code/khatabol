const blockedStorageKeys = new Set();
const PREFIX = 'khatapro-recovery-snapshot:';

export function preserveMalformedStorage(storage, key) {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return true;
    const snapshotKey = PREFIX + key;
    if (storage.getItem(snapshotKey) !== null) return true;
    storage.setItem(snapshotKey, raw);
    return true;
  } catch {
    blockedStorageKeys.add(key);
    return false;
  }
}

export function isStorageKeyBlocked(key) {
  return blockedStorageKeys.has(key);
}

export function getRecoverySnapshots(storage) {
  const snapshots = {};
  try {
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (key?.startsWith(PREFIX)) snapshots[key.slice(PREFIX.length)] = storage.getItem(key);
    }
  } catch {
    return snapshots;
  }
  return snapshots;
}
