const blockedStorageKeys = new Set();
const PREFIX = 'khatapro-recovery-snapshot-v2:';

export function preserveMalformedStorage(storage, key) {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return true;
    const snapshotKey = PREFIX + key;
    const existing = storage.getItem(snapshotKey);
    let snapshots = [];
    if (existing !== null) {
      try {
        const parsed = JSON.parse(existing);
        snapshots = parsed?.version === 1 && Array.isArray(parsed.snapshots) ? parsed.snapshots : [existing];
      } catch {
        snapshots = [existing];
      }
    }
    if (snapshots.includes(raw)) return true;
    snapshots.push(raw);
    storage.setItem(snapshotKey, JSON.stringify({ version: 1, snapshots }));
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

export function loadPeople(storage) {
  const key = 'khatapro-data';
  const raw = storage.getItem(key);
  if (raw === null) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) { preserveMalformedStorage(storage, key); return []; }
    let malformed = false;
    const people = value.filter((person) => {
      const valid = person && typeof person === 'object' && typeof person.id === 'string';
      if (!valid) malformed = true;
      return valid;
    }).map((person) => {
      if (!Array.isArray(person.entries)) malformed = true;
      const sourceEntries = Array.isArray(person.entries) ? person.entries : [];
      const entries = sourceEntries.filter((entry) =>
        entry && typeof entry === 'object' && typeof entry.id === 'string' &&
        ['given', 'received'].includes(entry.kind) &&
        (entry.givenType === undefined || entry.givenType === null || (entry.kind === 'given' && ['goods', 'money'].includes(entry.givenType))) &&
        Number.isFinite(Number(entry.amount)) && typeof entry.date === 'string'
      ).map((entry) => ({ ...entry, amount: Number(entry.amount) }));
      if (entries.length !== sourceEntries.length) malformed = true;
      return { ...person, name: typeof person.name === 'string' ? person.name : '', entries };
    });
    if (malformed) preserveMalformedStorage(storage, key);
    return people;
  } catch {
    preserveMalformedStorage(storage, key);
    return [];
  }
}

export function loadCash(storage) {
  const key = 'khatapro-cash-ledger';
  const raw = storage.getItem(key);
  if (raw === null) return { opening: 0, transactions: [] };
  try {
    const value = JSON.parse(raw);
    const openingValid = Number.isFinite(Number(value?.opening));
    const source = Array.isArray(value?.transactions) ? value.transactions : [];
    let malformed = !value || typeof value !== 'object' || Array.isArray(value) || !openingValid || !Array.isArray(value.transactions);
    const transactions = source.filter((entry) => entry && typeof entry === 'object' && typeof entry.id === 'string' && ['in', 'out'].includes(entry.kind) && Number.isFinite(Number(entry.amount)) && typeof entry.date === 'string').map((entry) => ({ ...entry, amount: Number(entry.amount) }));
    if (transactions.length !== source.length) malformed = true;
    if (malformed) preserveMalformedStorage(storage, key);
    return { opening: openingValid ? Number(value.opening) : 0, transactions };
  } catch {
    preserveMalformedStorage(storage, key);
    return { opening: 0, transactions: [] };
  }
}

export function loadExpenses(storage) {
  const key = 'khatapro-expenses';
  const raw = storage.getItem(key);
  if (raw === null) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) { preserveMalformedStorage(storage, key); return []; }
    const expenses = value.filter((entry) => entry && typeof entry === 'object' && Number.isFinite(Number(entry.amount)) && typeof entry.date === 'string' && typeof entry.category === 'string').map((entry) => ({ ...entry, amount: Number(entry.amount), note: typeof entry.note === 'string' ? entry.note : '' }));
    if (expenses.length !== value.length) preserveMalformedStorage(storage, key);
    return expenses;
  } catch {
    preserveMalformedStorage(storage, key);
    return [];
  }
}

export function loadSelfEntries(storage) {
  const key = 'khatapro-self-entries';
  const raw = storage.getItem(key);
  if (raw === null) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) { preserveMalformedStorage(storage, key); return []; }
    const entries = value.filter((entry) => entry && typeof entry.id === 'string' && ['income', 'expense'].includes(entry.kind) && Number(entry.amount) > 0 && typeof entry.date === 'string').map((entry) => ({ ...entry, amount: Number(entry.amount), paymentMode: ['Cash', 'UPI', 'Card', 'Bank'].includes(entry.paymentMode) ? entry.paymentMode : 'Cash', category: typeof entry.category === 'string' ? entry.category : 'Other', note: typeof entry.note === 'string' ? entry.note : '' }));
    if (entries.length !== value.length) preserveMalformedStorage(storage, key);
    return entries;
  } catch {
    preserveMalformedStorage(storage, key);
    return [];
  }
}

export function loadOpeningOnline(storage) {
  const key = 'khatapro-opening-online';
  const raw = storage.getItem(key);
  if (raw === null) return { upi: 0, card: 0, bank: 0 };
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) { preserveMalformedStorage(storage, key); return { upi: 0, card: 0, bank: 0 }; }
    const invalid = ['upi', 'card', 'bank'].some((mode) => value[mode] !== undefined && !Number.isFinite(Number(value[mode])));
    if (invalid) preserveMalformedStorage(storage, key);
    return { upi: Math.max(0, Number(value.upi) || 0), card: Math.max(0, Number(value.card) || 0), bank: Math.max(0, Number(value.bank) || 0) };
  } catch {
    preserveMalformedStorage(storage, key);
    return { upi: 0, card: 0, bank: 0 };
  }
}
