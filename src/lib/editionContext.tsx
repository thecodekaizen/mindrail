import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { loadEdition, loadIndex, loadLatest, type Loaded, type LoadSource } from './edition';
import type { Edition, EditionIndex } from './schema';
import { useStore } from './store';

type LatestState =
  | { status: 'loading' }
  | { status: 'ready'; loaded: Loaded }
  | { status: 'error'; error: string };

interface EditionsValue {
  latest: LatestState;
  index: { index: EditionIndex; source: LoadSource } | null;
  reload(): void;
  fetchEdition(date: string): Promise<Loaded>;
}

const Ctx = createContext<EditionsValue | null>(null);
const RESUME_REFRESH_MS = 10 * 60 * 1000;

export function EditionsProvider({ children }: { children: ReactNode }) {
  const { kv, status } = useStore();
  const [latest, setLatest] = useState<LatestState>({ status: 'loading' });
  const [index, setIndex] = useState<EditionsValue['index']>(null);
  const [nonce, setNonce] = useState(0);
  const memo = useRef(new Map<string, Promise<Loaded>>());

  useEffect(() => {
    if (status !== 'ready') return;
    let cancelled = false;
    setLatest((s) => (s.status === 'ready' ? s : { status: 'loading' }));
    loadLatest(kv)
      .then((loaded) => {
        if (cancelled) return;
        memo.current.set(loaded.edition.date, Promise.resolve(loaded));
        setLatest({ status: 'ready', loaded });
      })
      .catch((e: Error) => !cancelled && setLatest({ status: 'error', error: e.message }));
    loadIndex(kv).then((ix) => !cancelled && setIndex(ix));
    return () => {
      cancelled = true;
    };
  }, [kv, status, nonce]);

  const fetchEdition = useCallback(
    (date: string) => {
      let p = memo.current.get(date);
      if (!p) {
        p = loadEdition(kv, date);
        memo.current.set(date, p);
        p.catch(() => memo.current.delete(date));
      }
      return p;
    },
    [kv],
  );

  const reload = useCallback(() => {
    memo.current.clear();
    setNonce((n) => n + 1);
  }, []);

  // A backgrounded app otherwise keeps the edition it loaded at launch: refetch on resume.
  const loadedAt = useRef(Date.now());
  useEffect(() => {
    loadedAt.current = Date.now();
  }, [nonce]);
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - loadedAt.current > RESUME_REFRESH_MS) reload();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);

  return <Ctx.Provider value={{ latest, index, reload, fetchEdition }}>{children}</Ctx.Provider>;
}

export function useEditions() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useEditions outside EditionsProvider');
  return ctx;
}

type EditionState = { status: 'loading' } | { status: 'ready'; edition: Edition; source: LoadSource } | { status: 'error'; error: string };

/** An edition by date; "latest" or undefined means the current edition. */
export function useEdition(date?: string): EditionState {
  const { latest, fetchEdition } = useEditions();
  const [state, setState] = useState<EditionState>({ status: 'loading' });
  const wantsLatest = !date || date === 'latest' || (latest.status === 'ready' && latest.loaded.edition.date === date);

  useEffect(() => {
    if (wantsLatest || !date) return;
    let cancelled = false;
    setState({ status: 'loading' });
    fetchEdition(date)
      .then((l) => !cancelled && setState({ status: 'ready', edition: l.edition, source: l.source }))
      .catch((e: Error) => !cancelled && setState({ status: 'error', error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [date, wantsLatest, fetchEdition]);

  if (wantsLatest) {
    if (latest.status === 'ready') return { status: 'ready', edition: latest.loaded.edition, source: latest.loaded.source };
    return latest.status === 'error' ? { status: 'error', error: latest.error } : { status: 'loading' };
  }
  return state;
}
