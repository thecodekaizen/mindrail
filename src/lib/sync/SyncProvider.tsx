import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useStore } from '../store';
import { codeToSecret, decryptJson, deriveKeys, encryptJson, newSecret, secretToCode, type SyncKeys } from './crypto';
import { SyncDocSchema, stable, type SyncDoc } from './merge';

/**
 * Keeps this device in step with others that share a sync code. The relay only stores
 * ciphertext; merging happens here (see merge.ts), so any device can sync at any time.
 */

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'offline' | 'unavailable' | 'error';

interface SyncConfig {
  code: string;
  linkedAt: number;
  lastSyncAt: number | null;
}

interface SyncValue {
  status: SyncStatus;
  code: string | null;
  lastSyncAt: number | null;
  error: string | null;
  enable(): Promise<{ ok: true } | { ok: false; error: string }>;
  link(code: string): Promise<{ ok: true } | { ok: false; error: string }>;
  unlink(): Promise<void>;
  syncNow(): Promise<void>;
  /** A code from a scanned link (/settings#sync=…), waiting for the user to confirm. */
  pendingLink: string | null;
  dismissPending(): void;
}

const SyncContext = createContext<SyncValue | null>(null);
const ENDPOINT = '/api/sync';
const DEBOUNCE_MS = 3000;
const INTERVAL_MS = 5 * 60_000;

/** Read a sync code from the URL fragment (never sent to any server), once, at startup. */
function readLinkFromHash(): string | null {
  const m = /^#sync=([a-z-]+)$/.exec(window.location.hash);
  return m && codeToSecret(m[1]!) ? m[1]! : null;
}

class HttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

async function call<T>(id: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${ENDPOINT}?id=${id}`, { cache: 'no-store', ...init, headers: { 'content-type': 'application/json' } });
  // Anything that isn't the relay's JSON (an old deploy, an SPA fallback, a proxy page) means no sync here.
  if (!res.headers.get('content-type')?.includes('application/json')) throw new HttpError(503);
  if (res.status === 409) return (await res.json()) as T;
  if (!res.ok) throw new HttpError(res.status);
  return (await res.json()) as T;
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  const storeRef = useRef(store);
  storeRef.current = store;
  const [config, setConfig] = useState<SyncConfig | null>(null);
  const [status, setStatus] = useState<SyncStatus>('off');
  const [error, setError] = useState<string | null>(null);
  const [pendingLink, setPendingLink] = useState<string | null>(readLinkFromHash);

  // Don't leave the code in the address bar or history.
  useEffect(() => {
    if (window.location.hash.startsWith('#sync=')) history.replaceState(history.state, '', window.location.pathname + window.location.search);
  }, []);
  const keysRef = useRef<{ code: string; keys: SyncKeys } | null>(null);
  const running = useRef<Promise<SyncStatus> | null>(null);
  /** Options for the next sync only (e.g. joining a code), whichever caller starts it. */
  const nextOpts = useRef<{ preferRemotePrefs?: boolean } | undefined>(undefined);
  const again = useRef(false);
  const lastSynced = useRef<string | null>(null);
  const cfgRef = useRef(config);
  cfgRef.current = config;

  // Load the saved link once local data is ready.
  useEffect(() => {
    if (store.status !== 'ready' || !store.kv) return;
    store.kv.get<SyncConfig>('meta', 'sync').then((c) => {
      if (c?.code) {
        setConfig(c);
        setStatus('syncing');
      }
    });
  }, [store.status, store.kv]);

  const saveConfig = useCallback(async (c: SyncConfig | null) => {
    setConfig(c);
    const kv = storeRef.current.kv;
    if (kv) await (c ? kv.put('meta', 'sync', c) : kv.del('meta', 'sync'));
  }, []);

  const keysFor = useCallback(async (code: string) => {
    if (keysRef.current?.code === code) return keysRef.current.keys;
    const secret = codeToSecret(code);
    if (!secret) throw new Error('bad code');
    const keys = await deriveKeys(secret);
    keysRef.current = { code, keys };
    return keys;
  }, []);

  const runOnce = useCallback(
    async (cfg: SyncConfig, opts?: { preferRemotePrefs?: boolean }) => {
      const { id, key } = await keysFor(cfg.code);
      for (let attempt = 0; attempt < 4; attempt++) {
        const remote = await call<{ version: number; blob: string | null }>(id);
        let remoteDoc: SyncDoc | null = null;
        if (remote.blob) {
          let raw: unknown;
          try {
            raw = await decryptJson(key, remote.blob);
          } catch {
            throw new Error('The synced data could not be decrypted with this code.');
          }
          const parsed = SyncDocSchema.safeParse(raw);
          if (!parsed.success) throw new Error('The synced data is from a newer or unknown version of MINDRAIL.');
          remoteDoc = parsed.data;
        }
        if (remoteDoc) storeRef.current.applySyncDoc(remoteDoc, opts);
        const merged = storeRef.current.syncDoc();
        const mergedJson = stable(merged);
        if (remoteDoc && stable(remoteDoc) === mergedJson) {
          lastSynced.current = mergedJson;
          return;
        }
        const put = await call<{ version: number }>(id, { method: 'PUT', body: JSON.stringify({ base: remote.version, blob: await encryptJson(key, merged) }) });
        if (put.version === remote.version + 1) {
          lastSynced.current = mergedJson;
          return;
        }
        // Another device wrote first: read theirs, merge again, retry.
      }
      throw new Error('Another device kept writing at the same moment. Will try again shortly.');
    },
    [keysFor],
  );

  const sync = useCallback(
    async (cfg: SyncConfig | null): Promise<SyncStatus> => {
      if (!cfg) return 'off';
      if (running.current) {
        again.current = true;
        return running.current;
      }
      const job = (async (): Promise<SyncStatus> => {
        const opts = nextOpts.current;
        nextOpts.current = undefined;
        const done = (st: SyncStatus, err: string | null) => {
          setStatus(st);
          setError(err);
          return st;
        };
        setStatus('syncing');
        try {
          await runOnce(cfg, opts);
          if (cfgRef.current?.code !== cfg.code) return 'off'; // unlinked or relinked meanwhile
          await saveConfig({ ...cfg, lastSyncAt: Date.now() });
          return done('synced', null);
        } catch (e) {
          if (e instanceof HttpError && e.status === 503) return done('unavailable', "Sync isn't set up on this server yet.");
          if (e instanceof HttpError) return done('error', e.status === 429 ? 'Too many sync requests. Will try again shortly.' : `The sync server answered ${e.message}.`);
          if (e instanceof TypeError || !navigator.onLine) return done('offline', null);
          return done('error', (e as Error).message);
        } finally {
          running.current = null;
        }
      })();
      running.current = job;
      let result = await job;
      if (again.current) {
        again.current = false;
        result = await sync(cfg);
      }
      return result;
    },
    [runOnce, saveConfig],
  );

  const code = config?.code ?? null;

  // Sync when linked, on return to the tab, when back online, and every few minutes.
  useEffect(() => {
    if (!code) return;
    sync(cfgRef.current);
    const onVisible = () => document.visibilityState === 'visible' && sync(cfgRef.current);
    const onOnline = () => sync(cfgRef.current);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    const timer = setInterval(() => document.visibilityState === 'visible' && sync(cfgRef.current), INTERVAL_MS);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
      clearInterval(timer);
    };
  }, [code, sync]);

  // Push local changes shortly after they happen (not the ones sync itself just applied).
  useEffect(() => {
    if (!code || store.status !== 'ready') return;
    if (stable(storeRef.current.syncDoc()) === lastSynced.current) return;
    const t = setTimeout(() => sync(cfgRef.current), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [code, store.data, store.status, sync]);

  /** Turning sync on only sticks if the relay answered; otherwise roll back and say why. */
  const settle = useCallback(
    async (st: SyncStatus): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (st === 'synced') return { ok: true };
      if (st === 'offline') return { ok: true }; // linked; syncs when back online
      await saveConfig(null);
      setStatus('off');
      return {
        ok: false,
        error: st === 'unavailable' ? "Sync isn't available on this server yet, so it stays off. Your progress is still saved on this device." : (error ?? 'Sync could not start. Try again in a moment.'),
      };
    },
    [saveConfig, error],
  );

  const value = useMemo<SyncValue>(
    () => ({
      status: config ? status : 'off',
      code,
      lastSyncAt: config?.lastSyncAt ?? null,
      error,
      async enable() {
        const cfg = { code: secretToCode(newSecret()), linkedAt: Date.now(), lastSyncAt: null };
        await saveConfig(cfg);
        return settle(await sync(cfg));
      },
      async link(input) {
        const secret = codeToSecret(input);
        if (!secret) return { ok: false, error: 'That code should be 16 words from MINDRAIL’s list. Check for typos.' };
        const cfg = { code: secretToCode(secret), linkedAt: Date.now(), lastSyncAt: null };
        setPendingLink(null);
        // Joining an existing code: take its preferences rather than this device's defaults.
        nextOpts.current = { preferRemotePrefs: true };
        await saveConfig(cfg);
        return settle(await sync(cfg));
      },
      async unlink() {
        await saveConfig(null);
        keysRef.current = null;
        lastSynced.current = null;
        setStatus('off');
        setError(null);
      },
      syncNow: async () => void (await sync(cfgRef.current)),
      pendingLink,
      dismissPending: () => setPendingLink(null),
    }),
    [config, status, code, error, pendingLink, saveConfig, sync, settle],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncValue {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync outside SyncProvider');
  return ctx;
}
