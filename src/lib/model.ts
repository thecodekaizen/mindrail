import { z } from 'zod';
import type { SectionType } from './schema';

/** Everything MINDRAIL keeps about a learner. Lives only in this browser. */

export const PrefsSchema = z.object({
  onboarded: z.boolean(),
  name: z.string().max(40).default(''),
  interests: z.array(z.string()).default([]),
  level: z.enum(['learning', 'working', 'senior']).default('working'),
  goal: z.enum(['interviews', 'sharp', 'fitness', 'mixed']).default('mixed'),
  minutes: z.union([z.literal(10), z.literal(15), z.literal(25)]).default(15),
  difficulty: z.enum(['gentle', 'balanced', 'stretch']).default('balanced'),
  timedGames: z.boolean().default(false),
});
export type Prefs = z.infer<typeof PrefsSchema>;

export const DEFAULT_PREFS: Prefs = {
  onboarded: false,
  name: '',
  interests: ['dsa', 'system-design', 'distributed-systems', 'backend', 'cs-fundamentals'],
  level: 'working',
  goal: 'mixed',
  minutes: 15,
  difficulty: 'balanced',
  timedGames: false,
};

const at = z.number();

export const ProgressSchema = z.object({ date: z.string(), sectionId: z.string(), type: z.string(), title: z.string(), tags: z.array(z.string()), status: z.enum(['started', 'done']), xp: z.number(), at });
export const QuizAnswerSchema = z.object({ choice: z.number(), correct: z.boolean(), at });
export const AttemptSchema = z.object({ code: z.string(), runs: z.number(), passed: z.boolean(), hintsShown: z.number(), solutionRevealed: z.boolean(), at });
export const DecisionSchema = z.object({ choice: z.number(), at });
export const BookmarkSchema = z.object({ date: z.string(), sectionId: z.string(), type: z.string(), title: z.string(), at });
export const NoteSchema = z.object({ date: z.string(), sectionId: z.string(), title: z.string(), text: z.string(), at });
export const GameRecordSchema = z.object({ plays: z.number(), best: z.number(), history: z.array(z.object({ score: z.number(), of: z.number(), at })) });
export const ActivitySchema = z.object({ xp: z.number(), done: z.number() });
export const ReviewStateSchema = z.object({ stage: z.number(), lastReviewed: z.string(), dueOn: z.string(), streak: z.number(), at: z.number().default(0) });
export const CommuteSchema = z.object({ date: z.string(), step: z.number(), at });

export type Progress = z.infer<typeof ProgressSchema>;
export type QuizAnswer = z.infer<typeof QuizAnswerSchema>;
export type Attempt = z.infer<typeof AttemptSchema>;
export type Decision = z.infer<typeof DecisionSchema>;
export type Bookmark = z.infer<typeof BookmarkSchema>;
export type Note = z.infer<typeof NoteSchema>;
export type GameRecord = z.infer<typeof GameRecordSchema>;
export type Activity = z.infer<typeof ActivitySchema>;
export type ReviewRecord = z.infer<typeof ReviewStateSchema>;
export type CommuteResume = z.infer<typeof CommuteSchema>;

export interface LocalData {
  prefs: Prefs;
  progress: Record<string, Progress>;
  quiz: Record<string, QuizAnswer>;
  attempts: Record<string, Attempt>;
  decisions: Record<string, Decision>;
  bookmarks: Record<string, Bookmark>;
  notes: Record<string, Note>;
  games: Record<string, GameRecord>;
  /** This device's daily counters; `remoteActivity` holds other synced devices'. */
  activity: Record<string, Activity>;
  reviews: Record<string, ReviewRecord>;
  commute: CommuteResume | null;
  /** When prefs last changed here (0 = never), so sync can pick the newer copy. */
  prefsAt: number;
  /** Deleted bookmarks/notes/commute, so sync doesn't bring them back. */
  tombstones: Record<string, number>;
  remoteActivity: Record<string, Record<string, Activity>>;
}

export const EMPTY_DATA: LocalData = {
  prefs: DEFAULT_PREFS,
  progress: {},
  quiz: {},
  attempts: {},
  decisions: {},
  bookmarks: {},
  notes: {},
  games: {},
  activity: {},
  reviews: {},
  commute: null,
  prefsAt: 0,
  tombstones: {},
  remoteActivity: {},
};

export const EXPORT_FORMAT = 'mindrail-backup';
/** v2 adds `sync` so importing merges exactly (no double-counted activity, deletions kept). */
export const EXPORT_VERSION = 2;

export const BackupSchema = z.object({
  format: z.literal(EXPORT_FORMAT),
  version: z.union([z.literal(1), z.literal(2)]),
  exportedAt: z.string(),
  data: z.object({
    prefs: PrefsSchema,
    progress: z.record(z.string(), ProgressSchema).default({}),
    quiz: z.record(z.string(), QuizAnswerSchema).default({}),
    attempts: z.record(z.string(), AttemptSchema).default({}),
    decisions: z.record(z.string(), DecisionSchema).default({}),
    bookmarks: z.record(z.string(), BookmarkSchema).default({}),
    notes: z.record(z.string(), NoteSchema).default({}),
    games: z.record(z.string(), GameRecordSchema).default({}),
    activity: z.record(z.string(), ActivitySchema).default({}),
    reviews: z.record(z.string(), ReviewStateSchema).default({}),
    commute: CommuteSchema.nullable().default(null),
    sync: z
      .object({
        prefsAt: z.number(),
        tombstones: z.record(z.string(), z.number()),
        /** Per-device daily counters, keyed by device id. */
        activity: z.record(z.string(), z.record(z.string(), ActivitySchema)),
      })
      .optional(),
  }),
});
export type Backup = z.infer<typeof BackupSchema>;

export const itemKey = (date: string, sectionId: string) => `${date}/${sectionId}`;
/** Answer id for one part (drill item, scenario step, card) of a practice section; stored like a quiz answer. */
export const partKey = (sectionId: string, partId: string) => `${sectionId}--${partId}`;

/** Outcome-based XP: rewards learning done, not time spent or days in a row. */
export const XP: Record<SectionType, number> = {
  concept: 20,
  brief: 10,
  'tech-radar': 5,
  dsa: 20,
  'system-design': 30,
  game: 10,
  drill: 15,
  scenario: 20,
  cards: 10,
};
export const XP_DSA_SOLVED_BONUS = 20;
export const XP_QUIZ_CORRECT = 5;
