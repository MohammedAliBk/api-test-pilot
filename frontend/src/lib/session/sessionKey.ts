const DATABASE = 'drag-session';
const STORE = 'keys';
const KEY_ID = 'session';

function asPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function openDatabase(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  return asPromise(request);
}

/**
 * The key of this browser. It is created once and marked as not extractable, so
 * scripts can use it here but nobody can read or copy it.
 */
export async function getSessionKey(): Promise<CryptoKey> {
  // Made before the transaction opens, because a transaction ends while it waits.
  const candidate = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
  const database = await openDatabase();
  try {
    const store = database.transaction(STORE, 'readwrite').objectStore(STORE);
    const existing = await asPromise<CryptoKey | undefined>(store.get(KEY_ID));
    if (existing) return existing;
    await asPromise(store.put(candidate, KEY_ID));
    return candidate;
  } finally {
    database.close();
  }
}
