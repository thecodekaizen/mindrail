import { addDays, localDay } from '../../lib/dates';
import type { LocalData } from '../../lib/model';
import type { SectionType } from '../../lib/schema';

export function computeStats(data: LocalData, today = localDay()) {
  const done = Object.values(data.progress).filter((p) => p.status === 'done');
  const xp = done.reduce((a, p) => a + p.xp, 0) + Object.values(data.quiz).filter((q) => q.correct).length * 5;
  const quizzes = Object.values(data.quiz);
  const quizCorrect = quizzes.filter((q) => q.correct).length;

  const days28 = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27));
  const activeDays = days28.filter((d) => (data.activity[d]?.done ?? 0) > 0).length;
  const weekXp = (offset: number) =>
    Array.from({ length: 7 }, (_, i) => addDays(today, i - 6 - offset * 7)).reduce((a, d) => a + (data.activity[d]?.xp ?? 0), 0);

  const byTopic = new Map<string, number>();
  for (const p of done) for (const t of p.tags) byTopic.set(t, (byTopic.get(t) ?? 0) + p.xp);
  const topics = [...byTopic.entries()].sort((a, b) => b[1] - a[1]);

  const byType = done.reduce<Partial<Record<SectionType, number>>>((acc, p) => {
    const t = p.type as SectionType;
    acc[t] = (acc[t] ?? 0) + 1;
    return acc;
  }, {});

  const decisions = Object.keys(data.decisions).length;
  const solved = Object.values(data.attempts).filter((a) => a.passed).length;
  const gamesPlayed = Object.keys(data.games).length;

  const milestones = [
    { id: 'first-concept', label: 'Read your first concept', done: (byType.concept ?? 0) >= 1 },
    { id: 'first-solve', label: 'Solved a DSA challenge with all tests passing', done: solved >= 1 },
    { id: 'designer', label: 'Made 5 system-design decisions', done: decisions >= 5 },
    { id: 'recall', label: 'Answered 10 knowledge checks correctly', done: quizCorrect >= 10 },
    { id: 'all-games', label: 'Tried every Brain Gym game', done: gamesPlayed >= 4 },
    { id: 'breadth', label: 'Learned across 8 different topics', done: byTopic.size >= 8 },
  ];

  return { xp, completed: done.length, quizzes: quizzes.length, quizCorrect, days28, activeDays, thisWeekXp: weekXp(0), lastWeekXp: weekXp(1), topics, byType, milestones, solved, decisions };
}

/** XP → mastery band. Deliberately coarse: it signals breadth of practice, not expertise. */
export function masteryBand(xp: number): string {
  if (xp >= 300) return 'Fluent';
  if (xp >= 120) return 'Practised';
  if (xp >= 40) return 'Familiar';
  return 'Introduced';
}
