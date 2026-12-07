/**
 * Minimal IndexedDB key-value layer: one object store per collection,
 * out-of-line string keys. Falls back to memory when IndexedDB is unavailable
 * (some private modes), and reports that so the UI can say so honestly.
 */

export const COLLECTIONS = [
  'prefs',
  'progress',
  'quiz',
  'attempts',
  'decisions',
  'bookmarks',
  'notes',
  'games',
  'activity',
  'reviews',
  'meta',
  'editions',
] as const;

export type Collection = (typeof COLLECTIONS)[number];

export interface KV {
  readonly persistent: boolean;
  getAll<T>(c: Collection): Promise<Record<string, T>>;
  get<T>(c: Collection, key: string): Promise<T | undefined>;
  put<T>(c: Collection, key: string, value: T): Promise<void>;
  del(c: Collection, key: string): Promise<void>;
  clear(c: Collection): Promise<void>;
}

const DB_NAME = 'mindrail';
const DB_VERSION = 2;

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
  });
}

class IdbKV implements KV {
  readonly persistent = true;
  constructor(private db: IDBDatabase) {}

  async getAll<T>(c: Collection): Promise<Record<string, T>> {
    const tx = this.db.transaction(c, 'readonly');
    const store = tx.objectStore(c);
    const [keys, values] = await Promise.all([req(store.getAllKeys()), req(store.getAll())]);
    const out: Record<string, T> = {};
    keys.forEach((k, i) => (out[String(k)] = values[i] as T));
    return out;
  }

  async get<T>(c: Collection, key: string): Promise<T | undefined> {
    return (await req(this.db.transaction(c, 'readonly').objectStore(c).get(key))) as T | undefined;
  }

  async put<T>(c: Collection, key: string, value: T): Promise<void> {
    const tx = this.db.transaction(c, 'readwrite');
    tx.objectStore(c).put(value, key);
    await done(tx);
  }

  async del(c: Collection, key: string): Promise<void> {
    const tx = this.db.transaction(c, 'readwrite');
    tx.objectStore(c).delete(key);
    await done(tx);
  }

  async clear(c: Collection): Promise<void> {
    const tx = this.db.transaction(c, 'readwrite');
    tx.objectStore(c).clear();
    await done(tx);
  }
}

export class MemoryKV implements KV {
  readonly persistent = false;
  private data = new Map<Collection, Map<string, unknown>>();
  private col(c: Collection) {
    let m = this.data.get(c);
    if (!m) this.data.set(c, (m = new Map()));
    return m;
  }
  async getAll<T>(c: Collection) {
    return Object.fromEntries(this.col(c)) as Record<string, T>;
  }
  async get<T>(c: Collection, key: string) {
    return this.col(c).get(key) as T | undefined;
  }
  async put<T>(c: Collection, key: string, value: T) {
    this.col(c).set(key, structuredClone(value));
  }
  async del(c: Collection, key: string) {
    this.col(c).delete(key);
  }
  async clear(c: Collection) {
    this.col(c).clear();
  }
}

export async function openKV(): Promise<KV> {
  if (typeof indexedDB === 'undefined') return new MemoryKV();
  try {
    const open = indexedDB.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      for (const c of COLLECTIONS) if (!db.objectStoreNames.contains(c)) db.createObjectStore(c);
    };
    const db = await req(open);
    return new IdbKV(db);
  } catch {
    return new MemoryKV();
  }
}
