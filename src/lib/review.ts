import { addDays, localDay } from './dates';
import type { LocalData } from './model';

/** Spaced-repetition intervals in days: 1 -> 3 -> 7 -> 21. */
export const REVIEW_INTERVALS = [1, 3, 7, 21] as const;

export interface ReviewState {
  /** Index into REVIEW_INTERVALS (0 = 1d, 1 = 3d, 2 = 7d, 3 = 21d). */
  stage: number;
  /** Local calendar day (YYYY-MM-DD) when this item was last learned or reviewed. */
  lastReviewed: string;
  /** Local calendar day (YYYY-MM-DD) when the next review is due. */
  dueOn: string;
  /** Consecutive successful recalls; resets to 0 on a wrong recall. */
  streak: number;
  /** Epoch ms when this review was recorded (used for sync tie-breaking). */
  at?: number;
}

export interface ReviewItem {
  key: string;
  date: string;
  sectionId: string;
  type: string;
  title: string;
  tags: string[];
  stage: number;
  intervalDays: number;
  lastReviewed: string;
  dueOn: string;
  /** Days elapsed since `dueOn` (0 when due today). */
  overdueDays: number;
}

export type ReviewData = Pick<LocalData, 'progress' | 'quiz' | 'attempts'> & {
  reviews?: Record<string, ReviewState>;
};

/** Whole calendar days from `fromDay` to `toDay` (YYYY-MM-DD). */
function diffDays(fromDay: string, toDay: string): number {
  const [y1, m1, d1] = fromDay.split('-').map(Number) as [number, number, number];
  const [y2, m2, d2] = toDay.split('-').map(Number) as [number, number, number];
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86_400_000);
}

function intervalForStage(stage: number): number {
  const clamped = Math.max(0, Math.min(stage, REVIEW_INTERVALS.length - 1));
  return REVIEW_INTERVALS[clamped]!;
}

/**
 * Compute the next review state after a recall attempt.
 * Correct recalls advance through 1 -> 3 -> 7 -> 21 days; wrong recalls reset to stage 0 (1 day).
 */
export function nextReviewState(prev: ReviewState | undefined, correct: boolean, today = localDay()): ReviewState {
  if (!correct) {
    return {
      stage: 0,
      lastReviewed: today,
      dueOn: addDays(today, REVIEW_INTERVALS[0]),
      streak: 0,
    };
  }
  const stage = prev ? Math.min(prev.stage + 1, REVIEW_INTERVALS.length - 1) : 0;
  return {
    stage,
    lastReviewed: today,
    dueOn: addDays(today, intervalForStage(stage)),
    streak: (prev?.streak ?? 0) + 1,
  };
}

/**
 * Return completed items that are due for spaced review on or before `today`,
 * ordered by most overdue first, then lowest stage, then key.
 */
export function dueForReview(data: ReviewData, today = localDay()): ReviewItem[] {
  const due: ReviewItem[] = [];

  for (const [key, entry] of Object.entries(data.progress)) {
    if (entry.status !== 'done') continue;

    const existing = data.reviews?.[key];
    const learnedDay = entry.at > 0 ? localDay(new Date(entry.at)) : entry.date;
    const state: ReviewState = existing ?? {
      stage: 0,
      lastReviewed: learnedDay,
      dueOn: addDays(learnedDay, REVIEW_INTERVALS[0]),
      streak: 0,
    };

    if (state.dueOn > today) continue;

    due.push({
      key,
      date: entry.date,
      sectionId: entry.sectionId,
      type: entry.type,
      title: entry.title,
      tags: entry.tags,
      stage: state.stage,
      intervalDays: intervalForStage(state.stage),
      lastReviewed: state.lastReviewed,
      dueOn: state.dueOn,
      overdueDays: diffDays(state.dueOn, today),
    });
  }

  return due.sort((a, b) => b.overdueDays - a.overdueDays || a.stage - b.stage || a.key.localeCompare(b.key));
}
