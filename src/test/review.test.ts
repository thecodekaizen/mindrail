import { describe, expect, it } from 'vitest';
import { EMPTY_DATA, itemKey, type LocalData, type Progress } from '../lib/model';
import { REVIEW_INTERVALS, dueForReview, nextReviewState, type ReviewData, type ReviewState } from '../lib/review';

function epochForDay(day: string): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 9, 0, 0).getTime();
}

function makeProgress(date: string, sectionId: string, overrides: Partial<Progress> = {}): Progress {
  return {
    date,
    sectionId,
    type: 'concept',
    title: `Title for ${sectionId}`,
    tags: ['distributed-systems'],
    status: 'done',
    xp: 20,
    at: epochForDay(date),
    ...overrides,
  };
}

describe('spaced-review scheduler', () => {
  it('returns empty list for empty learner data', () => {
    expect(dueForReview(EMPTY_DATA, '2026-12-05')).toEqual([]);
  });

  it('ignores items that are only started, not done', () => {
    const key = itemKey('2026-12-01', 'consistent-hashing');
    const data: LocalData = {
      ...EMPTY_DATA,
      progress: {
        [key]: makeProgress('2026-12-01', 'consistent-hashing', { status: 'started', xp: 0 }),
      },
    };
    expect(dueForReview(data, '2026-12-05')).toEqual([]);
  });

  it('schedules a newly completed item for 1 day later', () => {
    const key = itemKey('2026-12-01', 'consistent-hashing');
    const data: LocalData = {
      ...EMPTY_DATA,
      progress: {
        [key]: makeProgress('2026-12-01', 'consistent-hashing'),
      },
    };

    // Not due on the day it was learned
    expect(dueForReview(data, '2026-12-01')).toEqual([]);

    // Due 1 day later
    const due = dueForReview(data, '2026-12-02');
    expect(due).toHaveLength(1);
    expect(due[0]).toMatchObject({
      key,
      stage: 0,
      intervalDays: 1,
      lastReviewed: '2026-12-01',
      dueOn: '2026-12-02',
      overdueDays: 0,
    });
  });

  it('advances through 1 -> 3 -> 7 -> 21 day intervals on consecutive correct recalls', () => {
    expect(REVIEW_INTERVALS).toEqual([1, 3, 7, 21]);

    const key = itemKey('2026-12-01', 'consistent-hashing');
    const base: ReviewData = {
      ...EMPTY_DATA,
      progress: { [key]: makeProgress('2026-12-01', 'consistent-hashing') },
      reviews: {},
    };

    // Day 0 -> +1d (due 2026-12-02)
    let state: ReviewState = nextReviewState(undefined, true, '2026-12-01');
    expect(state).toEqual({ stage: 0, lastReviewed: '2026-12-01', dueOn: '2026-12-02', streak: 1 });

    // Review 1 on 2026-12-02 -> +3d (due 2026-12-05)
    state = nextReviewState(state, true, '2026-12-02');
    expect(state).toEqual({ stage: 1, lastReviewed: '2026-12-02', dueOn: '2026-12-05', streak: 2 });
    base.reviews![key] = state;
    expect(dueForReview(base, '2026-12-04')).toEqual([]);
    expect(dueForReview(base, '2026-12-05')[0]?.intervalDays).toBe(3);

    // Review 2 on 2026-12-05 -> +7d (due 2026-12-12)
    state = nextReviewState(state, true, '2026-12-05');
    expect(state).toEqual({ stage: 2, lastReviewed: '2026-12-05', dueOn: '2026-12-12', streak: 3 });
    base.reviews![key] = state;
    expect(dueForReview(base, '2026-12-11')).toEqual([]);
    expect(dueForReview(base, '2026-12-12')[0]?.intervalDays).toBe(7);

    // Review 3 on 2026-12-12 -> +21d (due 2027-01-02)
    state = nextReviewState(state, true, '2026-12-12');
    expect(state).toEqual({ stage: 3, lastReviewed: '2026-12-12', dueOn: '2027-01-02', streak: 4 });
    base.reviews![key] = state;
    expect(dueForReview(base, '2027-01-01')).toEqual([]);
    expect(dueForReview(base, '2027-01-02')[0]?.intervalDays).toBe(21);

    // Review 4 on 2027-01-02 -> stays at 21d cap (due 2027-01-23)
    state = nextReviewState(state, true, '2027-01-02');
    expect(state).toEqual({ stage: 3, lastReviewed: '2027-01-02', dueOn: '2027-01-23', streak: 5 });
  });

  it('resets to a 1-day interval and zero streak on a wrong recall', () => {
    const key = itemKey('2026-12-01', 'consistent-hashing');
    const highStage: ReviewState = {
      stage: 3,
      lastReviewed: '2026-12-01',
      dueOn: '2026-12-22',
      streak: 4,
    };

    const reset = nextReviewState(highStage, false, '2026-12-22');
    expect(reset).toEqual({
      stage: 0,
      lastReviewed: '2026-12-22',
      dueOn: '2026-12-23',
      streak: 0,
    });

    const data: ReviewData = {
      ...EMPTY_DATA,
      progress: { [key]: makeProgress('2026-12-01', 'consistent-hashing') },
      reviews: { [key]: reset },
    };
    expect(dueForReview(data, '2026-12-22')).toEqual([]);
    expect(dueForReview(data, '2026-12-23')[0]?.intervalDays).toBe(1);
  });

  it('orders due items by most overdue first, then lowest stage', () => {
    const k1 = itemKey('2026-12-01', 'item-a');
    const k2 = itemKey('2026-12-03', 'item-b');
    const k3 = itemKey('2026-12-01', 'item-c');

    const data: ReviewData = {
      ...EMPTY_DATA,
      progress: {
        [k1]: makeProgress('2026-12-01', 'item-a'),
        [k2]: makeProgress('2026-12-03', 'item-b'),
        [k3]: makeProgress('2026-12-01', 'item-c'),
      },
      reviews: {
        // due 2026-12-04 (1 day overdue on 2026-12-05), stage 1
        [k1]: { stage: 1, lastReviewed: '2026-12-01', dueOn: '2026-12-04', streak: 2 },
        // due 2026-12-04 (1 day overdue on 2026-12-05), stage 0
        [k2]: { stage: 0, lastReviewed: '2026-12-03', dueOn: '2026-12-04', streak: 1 },
        // due 2026-12-02 (3 days overdue on 2026-12-05), stage 0
        [k3]: { stage: 0, lastReviewed: '2026-12-01', dueOn: '2026-12-02', streak: 0 },
      },
    };

    const due = dueForReview(data, '2026-12-05');
    expect(due.map((d) => [d.key, d.overdueDays, d.stage])).toEqual([
      [k3, 3, 0],
      [k2, 1, 0],
      [k1, 1, 1],
    ]);
  });
});
