import { z } from 'zod';
import {
  ActivitySchema,
  AttemptSchema,
  BookmarkSchema,
  CommuteSchema,
  DecisionSchema,
  GameRecordSchema,
  NoteSchema,
  PrefsSchema,
  ProgressSchema,
  QuizAnswerSchema,
  ReviewStateSchema,
  type Activity,
  type Attempt,
  type GameRecord,
  type LocalData,
  type Progress,
} from '../model';

/**
 * What a sync code stores (encrypted). Merging is a join: commutative, associative and
 * idempotent, so devices converge whatever order they sync in and re-syncing is harmless.
 */

const rec = <T extends z.ZodType>(s: T) => z.record(z.string(), s).default({});

export const SyncDocSchema = z.object({
  format: z.literal('mindrail-sync'),
  v: z.literal(1),
  prefs: PrefsSchema,
  prefsAt: z.number(),
  progress: rec(ProgressSchema),
  quiz: rec(QuizAnswerSchema),
  attempts: rec(AttemptSchema),
  decisions: rec(DecisionSchema),
  bookmarks: rec(BookmarkSchema),
  notes: rec(NoteSchema),
  games: rec(GameRecordSchema),
  reviews: rec(ReviewStateSchema),
  commute: CommuteSchema.nullable().default(null),
  /** "bookmarks/<key>", "notes/<key>" or "commute" → when it was removed. */
  tombstones: rec(z.number()),
  /** Per-device daily counters (a grow-only counter per device), summed for display. */
  activity: z.record(z.string(), rec(ActivitySchema)).default({}),
});
export type SyncDoc = z.infer<typeof SyncDocSchema>;

/** Key-order-independent JSON, for equality checks and deterministic tie-breaks. */
export function stable(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v,
  );
}

/** Later `at` wins; exact ties are broken by content so the result doesn't depend on argument order. */
function later<T extends { at: number }>(a: T, b: T): T {
  if (a.at !== b.at) return a.at > b.at ? a : b;
  return stable(a) >= stable(b) ? a : b;
}

function mergeRecords<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? pick(out[k]!, v) : v;
  return out;
}

const pickProgress = (a: Progress, b: Progress): Progress => {
  // Done beats started; an item keeps the best XP and the latest timestamp it ever had.
  const base = a.status !== b.status ? (a.status === 'done' ? a : b) : later(a, b);
  return { ...base, xp: Math.max(a.xp, b.xp), at: Math.max(a.at, b.at) };
};

const pickAttempt = (a: Attempt, b: Attempt): Attempt => {
  const base = later(a, b);
  return {
    ...base,
    runs: Math.max(a.runs, b.runs),
    hintsShown: Math.max(a.hintsShown, b.hintsShown),
    passed: a.passed || b.passed,
    solutionRevealed: a.solutionRevealed || b.solutionRevealed,
  };
};

const pickGame = (a: GameRecord, b: GameRecord): GameRecord => {
  const id = (h: GameRecord['history'][number]) => `${h.at}:${h.score}:${h.of}`;
  const aIds = new Set(a.history.map(id));
  const bIds = new Set(b.history.map(id));
  const all = new Map([...a.history, ...b.history].map((h) => [id(h), h]));
  const history = [...all.values()].sort((x, y) => x.at - y.at || id(x).localeCompare(id(y))).slice(-30);
  // Each side's count plus the plays only the other side has seen (both still in its window).
  const plays = Math.max(a.plays + b.history.filter((h) => !aIds.has(id(h))).length, b.plays + a.history.filter((h) => !bIds.has(id(h))).length);
  return { plays, best: Math.max(a.best, b.best), history };
};

const pickActivity = (a: Activity, b: Activity): Activity => ({ xp: Math.max(a.xp, b.xp), done: Math.max(a.done, b.done) });

function dropTombstoned<T extends { at: number }>(records: Record<string, T>, prefix: string, tomb: Record<string, number>): Record<string, T> {
  return Object.fromEntries(Object.entries(records).filter(([k, v]) => !(tomb[`${prefix}/${k}`]! >= v.at)));
}

export function mergeDocs(a: SyncDoc, b: SyncDoc): SyncDoc {
  const tombstones = mergeRecords(a.tombstones, b.tombstones, Math.max);
  const prefsWinner = a.prefsAt !== b.prefsAt ? (a.prefsAt > b.prefsAt ? a : b) : stable(a.prefs) >= stable(b.prefs) ? a : b;
  const commute = a.commute && b.commute ? later(a.commute, b.commute) : (a.commute ?? b.commute);
  const activity: SyncDoc['activity'] = { ...a.activity };
  for (const [dev, days] of Object.entries(b.activity)) activity[dev] = mergeRecords(activity[dev] ?? {}, days, pickActivity);
  return {
    format: 'mindrail-sync',
    v: 1,
    prefs: prefsWinner.prefs,
    prefsAt: prefsWinner.prefsAt,
    progress: mergeRecords(a.progress, b.progress, pickProgress),
    quiz: mergeRecords(a.quiz, b.quiz, (x, y) => (x.at !== y.at ? (x.at < y.at ? x : y) : later(x, y))), // first answer counts
    attempts: mergeRecords(a.attempts, b.attempts, pickAttempt),
    decisions: mergeRecords(a.decisions, b.decisions, later),
    bookmarks: dropTombstoned(mergeRecords(a.bookmarks, b.bookmarks, later), 'bookmarks', tombstones),
    notes: dropTombstoned(mergeRecords(a.notes, b.notes, later), 'notes', tombstones),
    games: mergeRecords(a.games, b.games, pickGame),
    reviews: mergeRecords(a.reviews, b.reviews, later),
    commute: commute && !(tombstones['commute']! >= commute.at) ? commute : null,
    tombstones,
    activity,
  };
}

export function docFromLocal(d: LocalData, deviceId: string): SyncDoc {
  return {
    format: 'mindrail-sync',
    v: 1,
    prefs: d.prefs,
    prefsAt: d.prefsAt,
    progress: d.progress,
    quiz: d.quiz,
    attempts: d.attempts,
    decisions: d.decisions,
    bookmarks: d.bookmarks,
    notes: d.notes,
    games: d.games,
    reviews: d.reviews,
    commute: d.commute,
    tombstones: d.tombstones,
    activity: { ...d.remoteActivity, [deviceId]: d.activity },
  };
}

export function localFromDoc(doc: SyncDoc, deviceId: string): LocalData {
  const { [deviceId]: own = {}, ...remoteActivity } = doc.activity;
  return {
    prefs: doc.prefs,
    prefsAt: doc.prefsAt,
    progress: doc.progress,
    quiz: doc.quiz,
    attempts: doc.attempts,
    decisions: doc.decisions,
    bookmarks: doc.bookmarks,
    notes: doc.notes,
    games: doc.games,
    reviews: doc.reviews,
    commute: doc.commute,
    tombstones: doc.tombstones,
    activity: own,
    remoteActivity,
  };
}

/** Daily totals across this device and every synced device. */
export function sumActivity(own: Record<string, Activity>, remote: Record<string, Record<string, Activity>>): Record<string, Activity> {
  const out: Record<string, Activity> = { ...own };
  for (const days of Object.values(remote))
    for (const [day, a] of Object.entries(days)) {
      const prev = out[day] ?? { xp: 0, done: 0 };
      out[day] = { xp: prev.xp + a.xp, done: prev.done + a.done };
    }
  return out;
}
