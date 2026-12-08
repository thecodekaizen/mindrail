import { z } from 'zod';
import { PATTERN_IDS } from './patterns';

/**
 * The curriculum graph: stable concepts with prerequisites and learning objectives,
 * grouped into tracks and ordered paths. Editions point at concepts by id, so
 * learning can be counted per concept and new editions can build on earlier ones.
 * Content lives in content/curriculum/*.json; this file is the contract and its checks.
 */

export const CURRICULUM_VERSION = '1';

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'ids are kebab-case');

export const DOMAINS = [
  'dsa',
  'programming',
  'os-concurrency',
  'networking',
  'databases',
  'backend',
  'distributed-systems',
  'system-design',
  'reliability',
  'communication',
  'applied-ai',
  'ai-infrastructure',
  'fde',
] as const;
export type Domain = (typeof DOMAINS)[number];

/** What the learner should be able to do. Verbs map to the evidence dimensions mastery tracks. */
export const OBJECTIVE_VERBS = ['recall', 'explain', 'apply', 'compare', 'analyse', 'design', 'implement', 'debug', 'estimate', 'communicate'] as const;

const relevance = z.enum(['low', 'medium', 'high']);

export const ObjectiveSchema = z.strictObject({
  id,
  verb: z.enum(OBJECTIVE_VERBS),
  statement: z.string().min(10),
});

export const ConceptSchema = z.strictObject({
  id,
  title: z.string().min(3),
  summary: z.string().min(20),
  domain: z.enum(DOMAINS),
  /** 1 = first exposure for a working engineer, 5 = staff-level depth. */
  difficulty: z.number().int().min(1).max(5),
  prerequisites: z.array(id).default([]),
  objectives: z.array(ObjectiveSchema).min(1),
  interview: relevance,
  production: relevance,
  related: z.array(id).default([]),
  /** Practice-pattern ids (src/lib/patterns.ts) whose drill evidence counts toward this concept. */
  patterns: z.array(id).default([]),
});

export const TrackSchema = z.strictObject({
  id,
  title: z.string(),
  description: z.string(),
  priority: z.number().int().min(1),
  status: z.enum(['active', 'planned']),
});

export const PathSchema = z.strictObject({
  id,
  title: z.string(),
  description: z.string(),
  trackIds: z.array(id).min(1),
  /** Teaching order. Every concept's prerequisites must appear earlier in the path or be listed in `assumes`. */
  conceptIds: z.array(id).min(1),
  assumes: z.array(id).default([]),
});

export const CurriculumSchema = z.strictObject({
  version: z.literal(CURRICULUM_VERSION),
  concepts: z.array(ConceptSchema).min(1),
  tracks: z.array(TrackSchema).min(1),
  paths: z.array(PathSchema).min(1),
});

/** Concept ids for sections published before editions carried them (editions are immutable). */
export const LegacyMapSchema = z.strictObject({
  version: z.literal(CURRICULUM_VERSION),
  sections: z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}\/[a-z0-9-]+$/, 'keys are <date>/<sectionId>'), z.array(id).min(1)),
});

export type Concept = z.infer<typeof ConceptSchema>;
export type Curriculum = z.infer<typeof CurriculumSchema>;
export type LegacyMap = z.infer<typeof LegacyMapSchema>;

/**
 * Structural checks zod can't express: unique ids, resolvable references, an acyclic
 * prerequisite graph, and paths that teach prerequisites first. Returns error messages.
 */
export function checkCurriculum(c: Curriculum): string[] {
  const errors: string[] = [];
  const concepts = new Map<string, Concept>();
  for (const k of c.concepts) {
    if (concepts.has(k.id)) errors.push(`duplicate concept id "${k.id}"`);
    concepts.set(k.id, k);
  }

  const objectiveIds = new Set<string>();
  for (const k of c.concepts) {
    for (const o of k.objectives) {
      if (objectiveIds.has(o.id)) errors.push(`duplicate objective id "${o.id}"`);
      objectiveIds.add(o.id);
    }
    for (const p of k.prerequisites) {
      if (p === k.id) errors.push(`${k.id}: lists itself as a prerequisite`);
      else if (!concepts.has(p)) errors.push(`${k.id}: unknown prerequisite "${p}"`);
    }
    for (const r of k.related) if (!concepts.has(r)) errors.push(`${k.id}: unknown related concept "${r}"`);
    for (const p of k.patterns) if (!PATTERN_IDS.has(p)) errors.push(`${k.id}: unknown pattern "${p}" (see src/lib/patterns.ts)`);
  }

  const cycle = findCycle(c.concepts);
  if (cycle) errors.push(`prerequisite cycle: ${cycle.join(' → ')}`);

  const trackIds = new Set(c.tracks.map((t) => t.id));
  if (trackIds.size !== c.tracks.length) errors.push('duplicate track id');
  const pathIds = new Set<string>();
  for (const p of c.paths) {
    if (pathIds.has(p.id)) errors.push(`duplicate path id "${p.id}"`);
    pathIds.add(p.id);
    for (const t of p.trackIds) if (!trackIds.has(t)) errors.push(`path ${p.id}: unknown track "${t}"`);
    const seen = new Set<string>();
    for (const a of p.assumes) {
      if (!concepts.has(a)) errors.push(`path ${p.id}: unknown assumed concept "${a}"`);
      seen.add(a);
    }
    for (const cid of p.conceptIds) {
      const k = concepts.get(cid);
      if (!k) {
        errors.push(`path ${p.id}: unknown concept "${cid}"`);
        continue;
      }
      if (seen.has(cid)) errors.push(`path ${p.id}: "${cid}" appears twice`);
      for (const pre of k.prerequisites) {
        if (!seen.has(pre)) errors.push(`path ${p.id}: "${cid}" comes before its prerequisite "${pre}"`);
      }
      seen.add(cid);
    }
  }
  return errors;
}

/** First prerequisite cycle found, as a closed id list, or null. Iterative DFS with colouring. */
export function findCycle(concepts: Pick<Concept, 'id' | 'prerequisites'>[]): string[] | null {
  const edges = new Map(concepts.map((k) => [k.id, k.prerequisites]));
  const state = new Map<string, 1 | 2>(); // 1 = on the current path, 2 = finished
  for (const root of edges.keys()) {
    if (state.has(root)) continue;
    const stack: { id: string; next: number }[] = [{ id: root, next: 0 }];
    const path: string[] = [root];
    state.set(root, 1);
    while (stack.length) {
      const top = stack[stack.length - 1]!;
      const pres = edges.get(top.id) ?? [];
      if (top.next < pres.length) {
        const n = pres[top.next++]!;
        if (!edges.has(n)) continue; // unknown ids are reported separately
        const s = state.get(n);
        if (s === 1) return [...path.slice(path.indexOf(n)), n];
        if (s === undefined) {
          state.set(n, 1);
          stack.push({ id: n, next: 0 });
          path.push(n);
        }
      } else {
        state.set(top.id, 2);
        stack.pop();
        path.pop();
      }
    }
  }
  return null;
}

/** Concept ids reached through practice patterns (drill items carry a pattern, not a concept). */
export function conceptsByPattern(c: Pick<Curriculum, 'concepts'>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const k of c.concepts) for (const p of k.patterns) out.set(p, [...(out.get(p) ?? []), k.id]);
  return out;
}
