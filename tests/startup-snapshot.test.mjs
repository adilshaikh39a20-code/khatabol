import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureStartupSnapshot, exportRawLocalStorage } from '../src/startup-snapshot.mjs';
import { loadPeople } from '../src/data-safety.mjs';

function memoryIndexedDB({ failTransaction = false } = {}) {
  const records = new Map();
  const factory = {
    records,
    open() {
      const request = {};
      queueMicrotask(() => {
        const db = {
          objectStoreNames: { contains: () => true },
          createObjectStore() {},
          transaction() {
            if (failTransaction) throw new Error('QuotaExceededError');
            const tx = {};
            const store = {
              get(id) {
                const getRequest = {};
                queueMicrotask(() => {
                  getRequest.result = records.get(id);
                  getRequest.onsuccess?.();
                  queueMicrotask(() => tx.oncomplete?.());
                });
                return getRequest;
              },
              add(record) { records.set(record.id, structuredClone(record)); },
            };
            tx.objectStore = () => store;
            return tx;
          },
          close() {},
        };
        request.result = db;
        request.onsuccess?.();
      });
      return request;
    },
  };
  return factory;
}

function storageFrom(entries) {
  const map = new Map(entries);
  return {
    get length() { return map.size; },
    key(index) { return [...map.keys()][index] ?? null; },
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    map,
  };
}

test('v111 raw customer, new entry, goods entry, malformed values and photos are snapshotted byte-for-byte', async () => {
  const customerPhoto = 'data:image/jpeg;base64,Y3VzdG9tZXItcGhvdG8=';
  const entryPhoto = 'data:image/jpeg;base64,ZW50cnktcGhvdG8=';
  const rawPeople = JSON.stringify([
    { id: 'c1', name: 'Existing customer', photo: customerPhoto, entries: [
      { id: 'e1', kind: 'given', amount: 125, date: '2027-01-01', photo: entryPhoto },
      { id: 'e2', kind: 'given', givenType: 'goods', amount: 300, date: '2027-01-02' },
    ] },
  ]);
  const storage = storageFrom([
    ['khatapro-data', rawPeople],
    ['legacy-malformed-record', '{broken-json'],
    ['khatapro-expenses', '[{"id":"x","amount":20}]'],
  ]);
  const before = [...storage.map.entries()];
  const factory = memoryIndexedDB();
  const result = await ensureStartupSnapshot(storage, factory, 'v112');
  assert.equal(result.keyCount, 3);
  assert.deepEqual(factory.records.get('startup:v112').entries, before);
  assert.deepEqual([...storage.map.entries()], before, 'snapshot must not mutate localStorage');
});

test('snapshot is immutable and a later v112 launch cannot overwrite its first raw capture', async () => {
  const storage = storageFrom([['khatapro-data', '[{"id":"old"}]']]);
  const factory = memoryIndexedDB();
  await ensureStartupSnapshot(storage, factory, 'v112');
  storage.setItem('khatapro-data', '[{"id":"old"},{"id":"new"}]');
  await ensureStartupSnapshot(storage, factory, 'v112');
  assert.equal(factory.records.get('startup:v112').entries[0][1], '[{"id":"old"}]');
});

test('v112 to v111 rollback keeps new money and goods entries and photos readable from unchanged localStorage', async () => {
  const photo = 'data:image/jpeg;base64,cm9sbGJhY2stcGhvdG8=';
  const initial = [{ id: 'c1', name: 'Customer', photo, entries: [
    { id: 'old', kind: 'given', amount: 50, date: '2027-01-01' },
  ] }];
  const storage = storageFrom([['khatapro-data', JSON.stringify(initial)]]);
  const factory = memoryIndexedDB();
  await ensureStartupSnapshot(storage, factory, 'v112');
  const updated = JSON.parse(storage.getItem('khatapro-data'));
  updated[0].entries.push(
    { id: 'new-money', kind: 'given', givenType: 'money', amount: 75, date: '2027-01-02', photo },
    { id: 'new-goods', kind: 'given', givenType: 'goods', amount: 210, date: '2027-01-02', photo },
  );
  storage.setItem('khatapro-data', JSON.stringify(updated));
  const v111RollbackView = JSON.parse(storage.getItem('khatapro-data'));
  assert.equal(v111RollbackView[0].entries.length, 3);
  assert.equal(v111RollbackView[0].entries[1].givenType, 'money');
  assert.equal(v111RollbackView[0].entries[2].givenType, 'goods');
  assert.equal(v111RollbackView[0].photo, photo);
  assert.equal(v111RollbackView[0].entries[1].photo, photo);
  assert.equal(v111RollbackView[0].entries[2].photo, photo);
  const loadedByV111 = loadPeople(storage);
  assert.equal(loadedByV111[0].entries.length, 3);
  assert.equal(loadedByV111[0].entries[1].givenType, 'money');
  assert.equal(loadedByV111[0].entries[2].givenType, 'goods');
  assert.equal(loadedByV111[0].photo, photo);
  assert.deepEqual(JSON.parse(storage.getItem('khatapro-data')), updated);
});

test('IndexedDB unavailable or full rejects snapshot before callers can mount the app', async () => {
  const storage = storageFrom([['khatapro-data', '[{"id":"keep"}]']]);
  await assert.rejects(() => ensureStartupSnapshot(storage, undefined, 'v112'), /IndexedDB is unavailable/);
  await assert.rejects(() => ensureStartupSnapshot(storage, memoryIndexedDB({ failTransaction: true }), 'v112'), /Safety snapshot could not be saved/);
  assert.equal(storage.getItem('khatapro-data'), '[{"id":"keep"}]');
});

test('raw backup includes malformed localStorage values without parsing or filtering', () => {
  const storage = storageFrom([['bad-json', '{broken'], ['empty', '']]);
  assert.deepEqual(exportRawLocalStorage(storage).entries, [['bad-json', '{broken'], ['empty', '']]);
});
