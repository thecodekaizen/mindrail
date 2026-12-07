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
import { nextReviewState } from './review';
import { docFromLocal, localFromDoc, mergeDocs, stable, sumActivity, type SyncDoc } from './sync/merge';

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
  recordReview(date: string, sectionId: string, correct: boolean): void;
  setCommute(resume: CommuteResume | null): void;
  exportBackup(): Backup;
  /** Combines a backup with this device's data; nothing here is lost. */
  importBackup(raw: unknown): { ok: true; added: number } | { ok: false; error: string };
  resetAll(): Promise<void>;
  kv: KV | null;
  /** Everything syncable on this device, as a sync document. */
  syncDoc(): SyncDoc;
  /** Merge a synced document into local data; returns whether anything here changed. */
  applySyncDoc(doc: SyncDoc, opts?: { preferRemotePrefs?: boolean }): boolean;
}

const StoreContext = createContext<StoreValue | null>(null);

/** Collections whose in-memory shape is Record<key, value>. */
type RecordCollection = 'progress' | 'quiz' | 'attempts' | 'decisions' | 'bookmarks' | 'notes' | 'games' | 'activity' | 'reviews';
const RECORD_COLLECTIONS: RecordCollection[] = ['progress', 'quiz', 'attempts', 'decisions', 'bookmarks', 'notes', 'games', 'activity', 'reviews'];
/** Sync bookkeeping kept in the `meta` store. */
const META_KEYS = ['commute', 'prefsAt', 'tombstones', 'remoteActivity'] as const;

const newDeviceId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');

export function StoreProvider({ children, kvFactory = openKV }: { children: ReactNode; kvFactory?: () => Promise<KV> }) {
  const [status, setStatus] = useState<Status>('loading');
  const [data, setData] = useState<LocalData>(EMPTY_DATA);
  const [storageError, setStorageError] = useState<string | null>(null);
  const kvRef = useRef<KV | null>(null);
  const deviceIdRef = useRef('');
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
          ...RECORD_COLLECTIONS.map((c) => kv.getAll(c)),
        ]);
        const parsed = PrefsSchema.safeParse(prefs);
        loaded.prefs = parsed.success ? parsed.data : DEFAULT_PREFS;
        loaded.commute = (meta['commute'] as CommuteResume | undefined) ?? null;
        loaded.prefsAt = typeof meta['prefsAt'] === 'number' ? meta['prefsAt'] : 0;
        loaded.tombstones = (meta['tombstones'] as Record<string, number> | undefined) ?? {};
        loaded.remoteActivity = (meta['remoteActivity'] as LocalData['remoteActivity'] | undefined) ?? {};
        if (typeof meta['deviceId'] === 'string') deviceIdRef.current = meta['deviceId'];
        else {
          deviceIdRef.current = newDeviceId();
          await kv.put('meta', 'deviceId', deviceIdRef.current);
        }
        RECORD_COLLECTIONS.forEach((c, i) => {
          (loaded as Record<string, unknown>)[c] = rest[i];
        });
        if (!cancelled) {
          dataRef.current = loaded;
          setData(loaded);
        }
      } catch (e) {
        deviceIdRef.current ||= newDeviceId();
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

  /** Synchronous state update, so back-to-back writes and sync merges always see the latest data. */
  const commit = useCallback((next: LocalData) => {
    dataRef.current = next;
    setData(next);
  }, []);

  const putRecord = useCallback(
    <C extends RecordCollection>(c: C, key: string, value: LocalData[C][string] | undefined) => {
      const d = dataRef.current;
      const records = { ...d[c] } as LocalData[C];
      let tombstones = d.tombstones;
      if (value === undefined) {
        delete records[key];
        if (c === 'bookmarks' || c === 'notes') {
          tombstones = { ...tombstones, [`${c}/${key}`]: Date.now() };
          persist('meta', 'tombstones', tombstones);
        }
      } else records[key] = value;
      commit({ ...d, [c]: records, tombstones });
      persist(c, key, value);
    },
    [persist, commit],
  );

  /** Persist only what differs between two snapshots. */
  const writeDiff = useCallback(
    (cur: LocalData, next: LocalData) => {
      for (const c of RECORD_COLLECTIONS) {
        const a = cur[c] as Record<string, unknown>;
        const b = next[c] as Record<string, unknown>;
        for (const k of Object.keys(a)) if (!(k in b)) persist(c, k, undefined);
        for (const [k, v] of Object.entries(b)) if (stable(a[k]) !== stable(v)) persist(c, k, v);
      }
      if (stable(cur.prefs) !== stable(next.prefs)) persist('prefs', 'prefs', next.prefs);
      for (const k of META_KEYS) if (stable(cur[k]) !== stable(next[k])) persist('meta', k, next[k] ?? undefined);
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

  // Readers see daily activity summed across synced devices.
  const view = useMemo(() => (Object.keys(data.remoteActivity).length ? { ...data, activity: sumActivity(data.activity, data.remoteActivity) } : data), [data]);

  const value = useMemo<StoreValue>(() => {
    const applySyncDoc: StoreValue['applySyncDoc'] = (doc, opts) => {
      const cur = dataRef.current;
      const mine = docFromLocal(opts?.preferRemotePrefs ? { ...cur, prefsAt: -1 } : cur, deviceIdRef.current);
      const next = localFromDoc(mergeDocs(mine, doc), deviceIdRef.current);
      if (stable(docFromLocal(next, deviceIdRef.current)) === stable(docFromLocal(cur, deviceIdRef.current))) return false;
      writeDiff(cur, next);
      commit(next);
      return true;
    };
    return {
      status,
      persistent: kvRef.current?.persistent ?? true,
      storageError,
      data: view,
      kv: kvRef.current,
      setPrefs(patch) {
        const prefs = { ...dataRef.current.prefs, ...patch };
        const prefsAt = Date.now();
        commit({ ...dataRef.current, prefs, prefsAt });
        persist('prefs', 'prefs', prefs);
        persist('meta', 'prefsAt', prefsAt);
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
      recordReview(date, sectionId, correct) {
        const key = itemKey(date, sectionId);
        const next = nextReviewState(dataRef.current.reviews[key], correct);
        putRecord('reviews', key, { ...next, at: Date.now() });
      },
      setCommute(resume) {
        const d = dataRef.current;
        const tombstones = resume ? d.tombstones : { ...d.tombstones, commute: Date.now() };
        commit({ ...d, commute: resume, tombstones });
        persist('meta', 'commute', resume ?? undefined);
        if (!resume) persist('meta', 'tombstones', tombstones);
      },
      exportBackup() {
        const doc = docFromLocal(dataRef.current, deviceIdRef.current);
        const { prefs, progress, quiz, attempts, decisions, bookmarks, notes, games, reviews, commute, activity, remoteActivity } = dataRef.current;
        return {
          format: EXPORT_FORMAT,
          version: EXPORT_VERSION,
          exportedAt: new Date().toISOString(),
          data: {
            prefs,
            progress,
            quiz,
            attempts,
            decisions,
            bookmarks,
            notes,
            games,
            reviews,
            commute,
            activity: sumActivity(activity, remoteActivity), // readable totals
            sync: { prefsAt: doc.prefsAt, tombstones: doc.tombstones, activity: doc.activity },
          },
        };
      },
      importBackup(raw) {
        const parsed = BackupSchema.safeParse(raw);
        if (!parsed.success) {
          const first = parsed.error.issues[0];
          return { ok: false, error: `Not a valid MINDRAIL backup (${first ? `${first.path.join('.')}: ${first.message}` : 'unknown format'}).` };
        }
        const { sync, activity, ...rest } = parsed.data.data;
        // v1 files have only summed activity and no prefs timestamp: keep that activity under one
        // fixed id (re-importing it never adds twice) and let any real local prefs change win.
        const doc: SyncDoc = {
          format: 'mindrail-sync',
          v: 1,
          ...rest,
          prefsAt: sync?.prefsAt ?? 1,
          tombstones: sync?.tombstones ?? {},
          activity: sync?.activity ?? { 'backup-v1': activity },
        };
        const done = (d: LocalData) => Object.values(d.progress).filter((p) => p.status === 'done').length;
        const before = done(dataRef.current);
        applySyncDoc(doc);
        return { ok: true, added: done(dataRef.current) - before };
      },
      async resetAll() {
        const kv = kvRef.current;
        if (kv) for (const c of COLLECTIONS) await kv.clear(c);
        deviceIdRef.current = newDeviceId();
        if (kv) await kv.put('meta', 'deviceId', deviceIdRef.current);
        commit(EMPTY_DATA);
      },
      syncDoc() {
        return docFromLocal(dataRef.current, deviceIdRef.current);
      },
      applySyncDoc,
    };
  }, [status, storageError, view, persist, putRecord, bumpActivity, commit, writeDiff]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore outside StoreProvider');
  return ctx;
}
