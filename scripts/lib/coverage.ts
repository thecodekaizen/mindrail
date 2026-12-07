import { DESIGN_PATTERNS, DSA_PATTERNS, type Pattern } from '../../src/lib/patterns';
import { PRACTICE_DOMAINS, type Edition, type PracticeDomain } from '../../src/lib/schema';

/**
 * Practice coverage across published editions, for the daily editor: which patterns were drilled
 * recently, which haven't been, and which interview round is today's focus. Spacing and
 * interleaving come from here, so the curriculum doesn't depend on the editor's memory.
 */

/** Scenario focus by weekday (0 = Sunday), so every interview round comes round each week. */
export const WEEKLY_FOCUS: Record<number, { scenario: PracticeDomain; secondDrill?: PracticeDomain; note: string }> = {
  1: { scenario: 'system-design', note: 'scaling from first principles: measure, diagnose, then pick the building block' },
  2: { scenario: 'fde-customer', note: 'ambiguous customer ask: discovery questions, smallest useful pilot, how to prove impact' },
  3: { scenario: 'debugging', secondDrill: 'networking', note: 'production incident: narrow the blast radius, form and test hypotheses' },
  4: { scenario: 'applied-ai', note: 'RAG, evals, agents or guardrails: what to measure before changing the model' },
  5: { scenario: 'behavioral', note: 'a STAR story with a real trade-off, conflict or failure, and what changed after' },
  6: { scenario: 'ai-infrastructure', secondDrill: 'machine-coding', note: 'GPU serving, batching, KV cache or cost under load' },
  0: { scenario: 'system-design', secondDrill: 'cs-fundamentals', note: 'a classic design rebuilt from requirements and numbers' },
};

export interface PatternUse {
  id: string;
  label: string;
  count: number;
  lastSeen: string | null;
}

export interface Coverage {
  editions: number;
  dsa: PatternUse[];
  design: PatternUse[];
  scenarioLastUsed: Record<PracticeDomain, string | null>;
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Free-text pattern names from older problems ("Sliding window") resolve to catalogue ids by label. */
const ALIASES: Record<string, string> = { 'hash-map': 'hashing', 'hash-set': 'hashing', 'monotonic-deque': 'monotonic-stack', 'heap-priority-queue': 'heap-top-k', 'heap': 'heap-top-k', 'priority-queue': 'heap-top-k', 'design': 'design-data-structure', 'fast-slow-pointers': 'linked-list-pointers', 'dfs': 'graph-bfs-dfs', 'bfs': 'graph-bfs-dfs', 'dynamic-programming': 'dp-1d' };
const bySlug = new Map([...DSA_PATTERNS.flatMap((x) => [[slug(x.label), x.id] as const, [x.id, x.id] as const]), ...Object.entries(ALIASES)]);

export function practiceCoverage(editions: Edition[]): Coverage {
  const tally = (patterns: Pattern[]) => new Map(patterns.map((x) => [x.id, { id: x.id, label: x.label, count: 0, lastSeen: null as string | null }]));
  const dsa = tally(DSA_PATTERNS);
  const design = tally(DESIGN_PATTERNS);
  const scenarioLastUsed = Object.fromEntries(PRACTICE_DOMAINS.map((d) => [d, null])) as Record<PracticeDomain, string | null>;
  const later = (a: string | null, b: string) => (a === null || b > a ? b : a);

  for (const e of editions) {
    for (const s of e.sections) {
      if (s.type === 'drill') {
        const table = s.domain === 'dsa-patterns' ? dsa : s.domain === 'system-design' ? design : null;
        for (const it of s.items) {
          const row = table?.get(it.pattern);
          if (row) (row.count++, (row.lastSeen = later(row.lastSeen, e.date)));
        }
      }
      if (s.type === 'dsa') {
        // The problem of the day counts as practice of its patterns when they use catalogue ids.
        for (const p of s.problem.patterns) {
          const row = dsa.get(p) ?? dsa.get(bySlug.get(slug(p)) ?? '');
          if (row) (row.count++, (row.lastSeen = later(row.lastSeen, e.date)));
        }
      }
      if (s.type === 'scenario') scenarioLastUsed[s.domain] = later(scenarioLastUsed[s.domain], e.date);
    }
  }
  // Least recently practised first; never-practised patterns lead.
  const order = (rows: PatternUse[]) => rows.sort((a, b) => (a.lastSeen ?? '') .localeCompare(b.lastSeen ?? '') || a.count - b.count || a.id.localeCompare(b.id));
  return { editions: editions.length, dsa: order([...dsa.values()]), design: order([...design.values()]), scenarioLastUsed };
}

export function coverageBrief(cov: Coverage, date: string): string {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  const focus = WEEKLY_FOCUS[weekday]!;
  const fmt = (rows: PatternUse[], n: number) => rows.slice(0, n).map((r) => `\`${r.id}\` (${r.lastSeen ? `last ${r.lastSeen}, ×${r.count}` : 'never'})`).join(', ');
  const recent = cov.dsa.filter((r) => r.lastSeen).sort((a, b) => b.lastSeen!.localeCompare(a.lastSeen!)).slice(0, 4);
  const lines = [
    `## Practice coverage (${cov.editions} published editions)`,
    `- Today's scenario domain: **${focus.scenario}** (${focus.note}).${focus.secondDrill ? ` Optional second drill: **${focus.secondDrill}**.` : ''}`,
    `- DSA patterns to prioritise in the drill (least recently practised first): ${fmt(cov.dsa, 8)}.`,
    recent.length ? `- Recently practised, revisit one or two with a new twist: ${recent.map((r) => `\`${r.id}\``).join(', ')}.` : '- Nothing practised yet: start broad.',
    `- Design building blocks least recently drilled: ${fmt(cov.design, 6)}.`,
    `- Scenario domains last used: ${PRACTICE_DOMAINS.map((d) => `${d} ${cov.scenarioLastUsed[d] ?? 'never'}`).join('; ')}.`,
  ];
  return lines.join('\n');
}
