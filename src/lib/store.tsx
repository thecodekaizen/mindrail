import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { COLLECTIONS, openKV, type Collection, type KV } from './db';
import { localDay } from './dates';
import {
  BackupSchema,
  DEFAULT_PREFS,
  EMPTY_DATA,
  EXPORT_FORMAT,
  EXPORT_VERSION,
  PrefsSchema,
  XP,
  XP_QUIZ_CORRECT,
  itemKey,
  type Attempt,
  type Backup,
  type CommuteResume,
  type LocalData,
  type Prefs,
} from './model';
import type { Section } from './schema';

type Status = 'loading' | 'ready';

interface StoreValue {
  status: Status;
  persistent: boolean;
  storageError: string | null;
  data: LocalData;
  setPrefs(patch: Partial<Prefs>): void;
  markDone(date: string, section: Section, extraXp?: number): void;
  markStarted(date: string, section: Section): void;
  answerQuiz(date: string, quizId: string, choice: number, correct: boolean): void;
  saveAttempt(date: string, sectionId: string, attempt: Attempt): void;
  chooseDecision(date: string, sectionId: string, decisionId: string, choice: number): void;
  toggleBookmark(date: string, section: Pick<Section, 'id' | 'type' | 'title'>): void;
  saveNote(date: string, section: Pick<Section, 'id' | 'title'>, text: string): void;
  recordGame(gameId: string, score: number, of: number): void;
  setCommute(resume: CommuteResume | null): void;
  exportBackup(): Backup;
  importBackup(raw: unknown): { ok: true } | { ok: false; error: string };
  resetAll(): Promise<void>;
  kv: KV | null;
}

const StoreContext = createContext<StoreValue | null>(null);

/** Collections whose in-memory shape is Record<key, value>. */
type RecordCollection = Exclude<keyof LocalData, 'prefs' | 'commute'>;

export function StoreProvider({ children, kvFactory = openKV }: { children: ReactNode; kvFactory?: () => Promise<KV> }) {
  const [status, setStatus] = useState<Status>('loading');
  const [data, setData] = useState<LocalData>(EMPTY_DATA);
  const [storageError, setStorageError] = useState<string | null>(null);
  const kvRef = useRef<KV | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const kv = await kvFactory();
      kvRef.current = kv;
      try {
        const loaded = { ...EMPTY_DATA };
        const [prefs, meta, ...rest] = await Promise.all([
          kv.get<Prefs>('prefs', 'prefs'),
          kv.getAll<unknown>('meta'),
          ...(['progress', 'quiz', 'attempts', 'decisions', 'bookmarks', 'notes', 'games', 'activity'] as const).map((c) => kv.getAll(c)),
        ]);
        const parsed = PrefsSchema.safeParse(prefs);
        loaded.prefs = parsed.success ? parsed.data : DEFAULT_PREFS;
        loaded.commute = (meta['commute'] as CommuteResume | undefined) ?? null;
        (['progress', 'quiz', 'attempts', 'decisions', 'bookmarks', 'notes', 'games', 'activity'] as const).forEach((c, i) => {
          (loaded as Record<string, unknown>)[c] = rest[i];
        });
        if (!cancelled) setData(loaded);
      } catch (e) {
        if (!cancelled) setStorageError(`Could not read saved progress (${(e as Error).message}). Starting fresh for this visit.`);
      }
      if (!cancelled) {
        if (!kv.persistent) setStorageError('This browser is not allowing local storage, so progress will last only until you close this tab.');
        setStatus('ready');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [kvFactory]);

  const persist = useCallback((c: Collection, key: string, value: unknown | undefined) => {
    const kv = kvRef.current;
    if (!kv) return;
    const op = value === undefined ? kv.del(c, key) : kv.put(c, key, value);
    op.catch((e: Error) => setStorageError(`Saving failed (${e.message}). Export a backup from Settings to be safe.`));
  }, []);

  const putRecord = useCallback(
    <C extends RecordCollection>(c: C, key: string, value: LocalData[C][string] | undefined) => {
      setData((d) => {
        const next = { ...d[c] } as LocalData[C];
        if (value === undefined) delete next[key];
        else next[key] = value;
        return { ...d, [c]: next };
      });
      persist(c, key, value);
    },
    [persist],
  );

  const bumpActivity = useCallback(
    (xp: number, done: number) => {
      const day = localDay();
      const prev = dataRef.current.activity[day] ?? { xp: 0, done: 0 };
      putRecord('activity', day, { xp: prev.xp + xp, done: prev.done + done });
    },
    [putRecord],
  );

  const value = useMemo<StoreValue>(() => {
    return {
      status,
      persistent: kvRef.current?.persistent ?? true,
      storageError,
      data,
      kv: kvRef.current,
      setPrefs(patch) {
        const prefs = { ...dataRef.current.prefs, ...patch };
        setData((d) => ({ ...d, prefs }));
        persist('prefs', 'prefs', prefs);
      },
      markStarted(date, section) {
        const key = itemKey(date, section.id);
        if (dataRef.current.progress[key]) return;
        putRecord('progress', key, { date, sectionId: section.id, type: section.type, title: section.title, tags: section.tags, status: 'started', xp: 0, at: Date.now() });
      },
      markDone(date, section, extraXp = 0) {
        const key = itemKey(date, section.id);
        const prev = dataRef.current.progress[key];
        // An item is worth at most base + best bonus; redoing it never farms XP.
        const xp = Math.max(prev?.xp ?? 0, XP[section.type] + extraXp);
        const gained = xp - (prev?.xp ?? 0);
        if (prev?.status === 'done' && gained === 0) return;
        putRecord('progress', key, { date, sectionId: section.id, type: section.type, title: section.title, tags: section.tags, status: 'done', xp, at: Date.now() });
        bumpActivity(gained, prev?.status === 'done' ? 0 : 1);
      },
      answerQuiz(date, quizId, choice, correct) {
        const key = itemKey(date, quizId);
        if (dataRef.current.quiz[key]) return; // first answer counts
        putRecord('quiz', key, { choice, correct, at: Date.now() });
        bumpActivity(correct ? XP_QUIZ_CORRECT : 0, 0);
      },
      saveAttempt(date, sectionId, attempt) {
        putRecord('attempts', itemKey(date, sectionId), attempt);
      },
      chooseDecision(date, sectionId, decisionId, choice) {
        putRecord('decisions', `${itemKey(date, sectionId)}/${decisionId}`, { choice, at: Date.now() });
      },
      toggleBookmark(date, section) {
        const key = itemKey(date, section.id);
        putRecord('bookmarks', key, dataRef.current.bookmarks[key] ? undefined : { date, sectionId: section.id, type: section.type, title: section.title, at: Date.now() });
      },
      saveNote(date, section, text) {
        const key = itemKey(date, section.id);
        putRecord('notes', key, text.trim() ? { date, sectionId: section.id, title: section.title, text, at: Date.now() } : undefined);
      },
      recordGame(gameId, score, of) {
        const prev = dataRef.current.games[gameId] ?? { plays: 0, best: 0, history: [] };
        putRecord('games', gameId, {
          plays: prev.plays + 1,
          best: Math.max(prev.best, score),
          history: [...prev.history, { score, of, at: Date.now() }].slice(-30),
        });
      },
      setCommute(resume) {
        setData((d) => ({ ...d, commute: resume }));
        persist('meta', 'commute', resume ?? undefined);
      },
      exportBackup() {
        const { commute, ...rest } = dataRef.current;
        return { format: EXPORT_FORMAT, version: EXPORT_VERSION, exportedAt: new Date().toISOString(), data: { ...rest, commute } };
      },
      importBackup(raw) {
        const parsed = BackupSchema.safeParse(raw);
        if (!parsed.success) {
          const first = parsed.error.issues[0];
          return { ok: false, error: `Not a valid MINDRAIL backup (${first ? `${first.path.join('.')}: ${first.message}` : 'unknown format'}).` };
        }
        const next: LocalData = parsed.data.data;
        setData(next);
        const kv = kvRef.current;
        if (kv) {
          (async () => {
            for (const c of COLLECTIONS) if (c !== 'editions') await kv.clear(c);
            await kv.put('prefs', 'prefs', next.prefs);
            if (next.commute) await kv.put('meta', 'commute', next.commute);
            for (const c of ['progress', 'quiz', 'attempts', 'decisions', 'bookmarks', 'notes', 'games', 'activity'] as const) {
              for (const [k, v] of Object.entries(next[c])) await kv.put(c, k, v);
            }
          })().catch((e: Error) => setStorageError(`Import saved only partly (${e.message}).`));
        }
        return { ok: true };
      },
      async resetAll() {
        const kv = kvRef.current;
        if (kv) for (const c of COLLECTIONS) await kv.clear(c);
        setData(EMPTY_DATA);
      },
    };
  }, [status, storageError, data, persist, putRecord, bumpActivity]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore outside StoreProvider');
  return ctx;
}
