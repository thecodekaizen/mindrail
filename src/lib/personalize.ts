import { partKey, type Prefs } from './model';
import type { Block, DrillSection, Edition, Quiz, Section, SectionOf, SectionType } from './schema';

const GOAL_TYPES: Record<Prefs['goal'], SectionType[]> = {
  interviews: ['dsa', 'system-design', 'drill', 'scenario', 'concept'],
  sharp: ['concept', 'brief', 'tech-radar', 'system-design'],
  fitness: ['game', 'dsa'],
  mixed: [],
};

const DIFFICULTY_RANK = { beginner: 0, intermediate: 1, advanced: 2 } as const;
const PREFERRED_DIFFICULTY: Record<Prefs['difficulty'], number> = { gentle: 0, balanced: 1, stretch: 2 };

/** How well a shared section fits this learner. Pure, local, explainable. */
export function scoreSection(section: Section, prefs: Prefs): number {
  const interests = new Set(prefs.interests);
  let score = section.tags.filter((t) => interests.has(t)).length * 3;
  if (GOAL_TYPES[prefs.goal].includes(section.type)) score += 4;
  if (section.difficulty) {
    score -= Math.abs(DIFFICULTY_RANK[section.difficulty] - PREFERRED_DIFFICULTY[prefs.difficulty]);
  }
  return score;
}

export function matchedTopics(section: Section, prefs: Prefs): string[] {
  const interests = new Set(prefs.interests);
  return section.tags.filter((t) => interests.has(t));
}

export function rankSections<T extends Section>(sections: T[], prefs: Prefs): T[] {
  return sections
    .map((s, i) => ({ s, i, score: scoreSection(s, prefs) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.s);
}

export function byType<K extends SectionType>(edition: Edition, type: K): SectionOf<K>[] {
  return edition.sections.filter((s): s is SectionOf<K> => s.type === type);
}

export const TYPE_LABEL: Record<SectionType, string> = {
  concept: 'Concept of the Day',
  dsa: 'DSA Challenge',
  'system-design': 'System Design Lab',
  brief: 'Engineering Brief',
  'tech-radar': 'Tech Radar',
  game: 'Brain Gym',
  drill: 'Pattern Drill',
  scenario: 'Scenario',
  cards: 'Flashcards',
};

export function sectionHref(date: string, s: Pick<Section, 'id' | 'type'> & { gameId?: string }): string {
  switch (s.type) {
    case 'dsa':
      return `/dsa/${date}/${s.id}`;
    case 'system-design':
      return `/design/${date}/${s.id}`;
    case 'game':
      return `/gym/${s.gameId ?? s.id}`;
    case 'drill':
    case 'scenario':
    case 'cards':
      return `/practice/${date}/${s.id}`;
    default:
      return `/read/${date}/${s.id}`;
  }
}

// ---------- Commute Mode ----------

export type CommuteStep =
  | { kind: 'intro'; minutes: number; section: SectionOf<'concept'>; blocks: Block[] }
  | { kind: 'explore'; minutes: number; section: SectionOf<'concept'>; blocks: Block[] }
  | { kind: 'challenge'; minutes: number; section: Section }
  | { kind: 'check'; minutes: number; quizzes: Quiz[]; section: Section }
  | { kind: 'recap'; minutes: number };

const BUDGETS: Record<Prefs['minutes'], [number, number, number, number, number]> = {
  10: [2, 3, 3, 1, 1],
  15: [3, 4, 5, 2, 1],
  25: [3, 5, 12, 3, 2],
};

/**
 * A linear, distraction-free session built from today's shared edition.
 * intro → interactive explanation → one challenge → recall check → recap.
 */
const DRILL_REPS: Record<Prefs['minutes'], number> = { 10: 2, 15: 3, 25: 4 };

function drillQuiz(sectionId: string, it: DrillSection['items'][number]): Quiz {
  return { type: 'quiz', id: partKey(sectionId, it.id), question: it.prompt, options: it.options, answer: it.answer, explanation: `**Cue:** ${it.signal}\n\n${it.explanation}` };
}

export function buildCommutePlan(edition: Edition, prefs: Prefs): CommuteStep[] {
  const [tIntro, tExplore, tChallenge, tCheck, tRecap] = BUDGETS[prefs.minutes];
  const steps: CommuteStep[] = [];
  const concept = byType(edition, 'concept')[0];
  const quizzes: Quiz[] = [];

  if (concept) {
    const vizAt = concept.blocks.findIndex((b) => b.type === 'visualization');
    const split = vizAt === -1 ? Math.ceil(concept.blocks.length / 2) : vizAt;
    const body = concept.blocks.filter((b) => b.type !== 'quiz');
    quizzes.push(...concept.blocks.filter((b): b is Quiz => b.type === 'quiz'));
    steps.push({ kind: 'intro', minutes: tIntro, section: concept, blocks: body.slice(0, split) });
    steps.push({ kind: 'explore', minutes: tExplore, section: concept, blocks: body.slice(split) });
  }

  const challenge = pickChallenge(edition, prefs);
  if (challenge) steps.push({ kind: 'challenge', minutes: tChallenge, section: challenge });

  // Pattern-recognition reps ride along in the check step; same answer ids as the drill page.
  const drill = byType(edition, 'drill')[0];
  if (drill) quizzes.push(...drill.items.slice(0, DRILL_REPS[prefs.minutes]).map((it) => drillQuiz(drill.id, it)));
  if (quizzes.length && concept) steps.push({ kind: 'check', minutes: tCheck, quizzes, section: concept });
  steps.push({ kind: 'recap', minutes: tRecap });
  return steps;
}

function pickChallenge(edition: Edition, prefs: Prefs): Section | undefined {
  const dsa = byType(edition, 'dsa')[0];
  const game = rankSections(byType(edition, 'game'), prefs)[0];
  const design = byType(edition, 'system-design')[0];
  const brief = rankSections(byType(edition, 'brief'), prefs)[0];
  // DSA problems need focus; a 10-minute ride gets something lighter.
  if (prefs.minutes === 10) return game ?? brief ?? dsa;
  switch (prefs.goal) {
    case 'fitness':
      return game ?? dsa;
    case 'sharp':
      return prefs.minutes === 25 ? design ?? brief : brief ?? design;
    default:
      return dsa ?? design ?? game;
  }
}
