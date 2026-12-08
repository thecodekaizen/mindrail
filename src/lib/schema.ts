import { z } from 'zod';
import { PATTERN_IDS } from './patterns';

/**
 * The edition contract between the content pipeline and the frontend.
 * AI output is data only: every block and visualization maps to a trusted,
 * predefined component. Unknown types fail validation.
 */

export const SCHEMA_VERSION = '1';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
const httpsUrl = z.url({ protocol: /^https$/ });
const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'ids are kebab-case');

export const SourceSchema = z.strictObject({
  title: z.string().min(3),
  url: httpsUrl,
  publisher: z.string().optional(),
  /** null means "not verified"; never guess a date. */
  publishedAt: isoDate.nullable(),
});

// ---------- visualizations ----------

export const HashRingVizSchema = z.strictObject({
  kind: z.literal('hash-ring'),
  caption: z.string().optional(),
  servers: z.array(z.string().min(1)).min(1).max(8),
  keys: z.array(z.string().min(1)).min(4).max(60),
  virtualNodes: z.number().int().min(1).max(64).default(1),
});

export const SequenceVizSchema = z.strictObject({
  kind: z.literal('sequence'),
  caption: z.string().optional(),
  actors: z.array(z.string()).min(2).max(4),
  steps: z
    .array(
      z.strictObject({
        from: z.number().int().min(0),
        to: z.number().int().min(0),
        label: z.string(),
        note: z.string(),
      }),
    )
    .min(1),
});

export const SlidingWindowVizSchema = z.strictObject({
  kind: z.literal('sliding-window'),
  caption: z.string().optional(),
  presets: z.array(z.string().max(24)).min(1),
});

export const VisualizationSchema = z.discriminatedUnion('kind', [
  HashRingVizSchema,
  SequenceVizSchema,
  SlidingWindowVizSchema,
]);

// ---------- content blocks ----------

export const QuizSchema = z
  .strictObject({
    type: z.literal('quiz'),
    id,
    question: z.string(),
    options: z.array(z.string()).min(2).max(5),
    answer: z.number().int().min(0),
    explanation: z.string(),
  })
  .refine((q) => q.answer < q.options.length, 'quiz answer index out of range');

export const BlockSchema = z.union([
  z.strictObject({ type: z.literal('prose'), text: z.string().min(1) }),
  z.strictObject({ type: z.literal('heading'), text: z.string().min(1) }),
  z.strictObject({
    type: z.literal('callout'),
    tone: z.enum(['insight', 'analogy', 'warning', 'note']),
    title: z.string().optional(),
    text: z.string(),
  }),
  z.strictObject({ type: z.literal('code'), language: z.string(), code: z.string(), caption: z.string().optional() }),
  z.strictObject({ type: z.literal('list'), style: z.enum(['bullet', 'number']), items: z.array(z.string()).min(1) }),
  z.strictObject({
    type: z.literal('comparison'),
    caption: z.string().optional(),
    columns: z.array(z.string()).min(2),
    rows: z.array(z.array(z.string())).min(1),
  }),
  z.strictObject({
    type: z.literal('misconceptions'),
    items: z.array(z.strictObject({ myth: z.string(), reality: z.string() })).min(1),
  }),
  z.strictObject({
    type: z.literal('terms'),
    items: z.array(z.strictObject({ term: z.string(), definition: z.string() })).min(1),
  }),
  z.strictObject({ type: z.literal('visualization'), viz: VisualizationSchema }),
  QuizSchema,
]);

// ---------- sections ----------

const difficulty = z.enum(['beginner', 'intermediate', 'advanced']);

const sectionBase = {
  id,
  title: z.string().min(3),
  summary: z.string().min(10),
  estimatedMinutes: z.number().int().min(1).max(60),
  difficulty: difficulty.optional(),
  tags: z.array(z.string()).default([]),
  learningObjectives: z.array(z.string()).default([]),
  sources: z.array(SourceSchema).default([]),
  /** Curriculum concepts this section teaches (content/curriculum/concepts.json). Required from CURRICULUM_FROM. */
  conceptIds: z.array(id).optional(),
  /** Learning-objective ids within those concepts that this section practises. */
  objectiveIds: z.array(id).optional(),
};

export const ArticleSectionSchema = z.strictObject({
  ...sectionBase,
  type: z.enum(['concept', 'brief']),
  kicker: z.string().optional(),
  blocks: z.array(BlockSchema).min(1),
});

/** JSON-serialisable test value. */
const jsonValue: z.ZodType<unknown> = z.lazy(() =>
  z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(jsonValue), z.record(z.string(), jsonValue)]),
);

export const DsaSectionSchema = z.strictObject({
  ...sectionBase,
  type: z.literal('dsa'),
  difficulty,
  problem: z.strictObject({
    statement: z.string(),
    constraints: z.array(z.string()).min(1),
    examples: z.array(z.strictObject({ input: z.string(), output: z.string(), explanation: z.string().optional() })).min(1),
    patterns: z.array(z.string()).min(1),
    hints: z.array(z.string()).min(1),
    functionName: z.string().regex(/^[A-Za-z_$][\w$]*$/),
    params: z.array(z.string()).min(1),
    starterCode: z.string(),
    tests: z.array(z.strictObject({ args: z.array(jsonValue), expected: jsonValue, label: z.string().optional() })).min(3),
    visualization: VisualizationSchema.optional(),
  }),
  solution: z.strictObject({
    approach: z.string(),
    code: z.string(),
    time: z.string(),
    space: z.string(),
    alternatives: z.array(z.strictObject({ name: z.string(), time: z.string(), space: z.string(), note: z.string() })),
    mistakes: z.array(z.string()),
  }),
});

const nodeKind = z.enum(['client', 'edge', 'service', 'cache', 'database', 'queue', 'worker', 'storage']);

export const SystemDesignSectionSchema = z.strictObject({
  ...sectionBase,
  type: z.literal('system-design'),
  lab: z.strictObject({
    prompt: z.string(),
    functional: z.array(z.string()).min(1),
    nonFunctional: z.array(z.string()).min(1),
    capacity: z.strictObject({
      writesPerDay: z.number().positive(),
      readWriteRatio: z.number().positive(),
      bytesPerRecord: z.number().positive(),
      retentionYears: z.number().positive(),
      peakFactor: z.number().min(1),
      note: z.string(),
    }),
    stages: z.array(z.strictObject({ id, label: z.string(), description: z.string() })).min(1),
    nodes: z
      .array(
        z.strictObject({
          id,
          label: z.string(),
          kind: nodeKind,
          stage: id,
          x: z.number().min(0).max(100),
          y: z.number().min(0).max(100),
          responsibility: z.string(),
          details: z.array(z.string()),
        }),
      )
      .min(2),
    edges: z.array(z.strictObject({ from: id, to: id, label: z.string().optional() })),
    flows: z
      .array(
        z.strictObject({
          id,
          label: z.string(),
          steps: z.array(z.strictObject({ from: id, to: id, label: z.string() })).min(1),
        }),
      )
      .min(1),
    failures: z
      .array(z.strictObject({ id, label: z.string(), affected: z.array(id).min(1), impact: z.string(), mitigation: z.string() }))
      .default([]),
    api: z.array(z.strictObject({ method: z.string(), path: z.string(), description: z.string(), example: z.string().optional() })),
    dataModel: z.array(
      z.strictObject({
        name: z.string(),
        note: z.string(),
        fields: z.array(z.strictObject({ name: z.string(), type: z.string(), note: z.string().optional() })),
      }),
    ),
    decisions: z
      .array(
        z.strictObject({
          id,
          question: z.string(),
          options: z
            .array(z.strictObject({ label: z.string(), verdict: z.enum(['strong', 'workable', 'weak']), feedback: z.string() }))
            .min(2),
        }),
      )
      .default([]),
    bottlenecks: z.array(z.string()),
    tradeoffs: z.array(z.strictObject({ choice: z.string(), pro: z.string(), con: z.string() })),
    interviewPoints: z.array(z.string()),
  }),
});

export const RadarSectionSchema = z.strictObject({
  ...sectionBase,
  type: z.literal('tech-radar'),
  /** Honest label for what this is: fresh news vs. an enduring reference. */
  label: z.enum(['new', 'classic']),
  whyItMatters: z.string(),
  takeaways: z.array(z.string()).min(1),
  relatedConcepts: z.array(z.string()).default([]),
  sources: z.array(SourceSchema).min(1),
});

export const GAME_IDS = ['complexity-race', 'binary-sprint', 'memory-grid', 'pattern-lock'] as const;
export const GameIdSchema = z.enum(GAME_IDS);

export const GameSectionSchema = z.strictObject({
  ...sectionBase,
  type: z.literal('game'),
  gameId: GameIdSchema,
  rounds: z.number().int().min(3).max(20).default(8),
});

// ---------- interview practice ----------

export const PRACTICE_DOMAINS = [
  'dsa-patterns',
  'system-design',
  'machine-coding',
  'networking',
  'cs-fundamentals',
  'applied-ai',
  'ai-infrastructure',
  'debugging',
  'fde-customer',
  'behavioral',
] as const;
const practiceDomain = z.enum(PRACTICE_DOMAINS);

/** Recognition reps: read a short prompt, name the pattern, see the cue that should have given it away. */
export const DrillSectionSchema = z.strictObject({
  ...sectionBase,
  type: z.literal('drill'),
  domain: practiceDomain,
  instructions: z.string(),
  items: z
    .array(
      z
        .strictObject({
          id,
          prompt: z.string().min(20),
          options: z.array(z.string()).min(2).max(5),
          answer: z.number().int().min(0),
          /** Canonical id of the right answer (src/lib/patterns.ts for dsa-patterns and system-design). */
          pattern: id,
          /** The words or constraints in the prompt that point to the answer. */
          signal: z.string().min(5),
          /** The tempting wrong answer and how to tell them apart. */
          trap: z.string().optional(),
          explanation: z.string(),
        })
        .refine((it) => it.answer < it.options.length, 'drill answer index out of range'),
    )
    .min(5)
    .max(15),
});

/** First-principles reasoning: each step reveals evidence and asks what to do next. Exactly one option per step is "best". */
export const ScenarioSectionSchema = z.strictObject({
  ...sectionBase,
  type: z.literal('scenario'),
  domain: practiceDomain,
  role: z.string().optional(),
  setup: z.string(),
  steps: z
    .array(
      z.strictObject({
        id,
        situation: z.string(),
        question: z.string(),
        options: z
          .array(z.strictObject({ label: z.string(), verdict: z.enum(['best', 'reasonable', 'premature', 'wrong']), feedback: z.string() }))
          .min(2)
          .max(5),
        principle: z.string(),
      }),
    )
    .min(2)
    .max(6),
  debrief: z.strictObject({
    chain: z.array(z.string()).min(2),
    strongAnswer: z.string(),
    pitfalls: z.array(z.string()).default([]),
  }),
});

export const CardsSectionSchema = z.strictObject({
  ...sectionBase,
  type: z.literal('cards'),
  cards: z
    .array(
      z.strictObject({
        id,
        kind: z.enum(['pattern', 'concept', 'number', 'tradeoff', 'definition', 'question']),
        front: z.string(),
        back: z.string(),
      }),
    )
    .min(4)
    .max(15),
});

export const SectionSchema = z.discriminatedUnion('type', [
  ArticleSectionSchema,
  DsaSectionSchema,
  SystemDesignSectionSchema,
  RadarSectionSchema,
  GameSectionSchema,
  DrillSectionSchema,
  ScenarioSectionSchema,
  CardsSectionSchema,
]);

export const EditionSchema = z
  .strictObject({
    schemaVersion: z.literal(SCHEMA_VERSION),
    editionNumber: z.number().int().min(1),
    date: isoDate,
    publishedAt: z.iso.datetime({ offset: true }),
    headline: z.string().min(8),
    dek: z.string().min(8),
    theme: z.string(),
    editorNote: z.string().optional(),
    tracks: z.array(z.string()).min(1),
    sections: z.array(SectionSchema).min(1),
    /** Planned topics. Shown labelled as planned, never as published. */
    upNext: z.array(z.strictObject({ when: z.string(), topic: z.string(), track: z.string() })).default([]),
    /** Concepts from earlier editions that today's sections build on. Required from CURRICULUM_FROM. */
    buildsOn: z.array(id).optional(),
  })
  .superRefine((edition, ctx) => {
    const seen = new Set<string>();
    edition.sections.forEach((s, i) => {
      if (seen.has(s.id)) ctx.addIssue({ code: 'custom', message: `duplicate section id "${s.id}"`, path: ['sections', i, 'id'] });
      seen.add(s.id);
      if (s.type === 'system-design') {
        const nodes = new Set(s.lab.nodes.map((n) => n.id));
        const stages = new Set(s.lab.stages.map((st) => st.id));
        const check = (ref: string, path: (string | number)[]) => {
          if (!nodes.has(ref)) ctx.addIssue({ code: 'custom', message: `unknown node "${ref}"`, path: ['sections', i, 'lab', ...path] });
        };
        s.lab.nodes.forEach((n, j) => {
          if (!stages.has(n.stage)) ctx.addIssue({ code: 'custom', message: `unknown stage "${n.stage}"`, path: ['sections', i, 'lab', 'nodes', j] });
        });
        s.lab.edges.forEach((e, j) => (check(e.from, ['edges', j]), check(e.to, ['edges', j])));
        s.lab.flows.forEach((f, j) => f.steps.forEach((st, k) => (check(st.from, ['flows', j, k]), check(st.to, ['flows', j, k]))));
        s.lab.failures.forEach((f, j) => f.affected.forEach((a) => check(a, ['failures', j])));
      }
      const unique = (ids: string[], what: string) => {
        const dup = ids.find((x, k) => ids.indexOf(x) !== k);
        if (dup) ctx.addIssue({ code: 'custom', message: `duplicate ${what} id "${dup}"`, path: ['sections', i] });
      };
      if (s.type === 'drill') {
        unique(s.items.map((it) => it.id), 'drill item');
        if (s.domain === 'dsa-patterns' || s.domain === 'system-design') {
          s.items.forEach((it, j) => {
            if (!PATTERN_IDS.has(it.pattern)) ctx.addIssue({ code: 'custom', message: `unknown pattern "${it.pattern}" (see src/lib/patterns.ts)`, path: ['sections', i, 'items', j, 'pattern'] });
          });
        }
      }
      if (s.type === 'scenario') {
        unique(s.steps.map((st) => st.id), 'scenario step');
        s.steps.forEach((st, j) => {
          const best = st.options.filter((o) => o.verdict === 'best').length;
          if (best !== 1) ctx.addIssue({ code: 'custom', message: `step needs exactly one "best" option, found ${best}`, path: ['sections', i, 'steps', j] });
        });
      }
      if (s.type === 'cards') unique(s.cards.map((c) => c.id), 'card');
    });
  });

export const LatestSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  date: isoDate,
  editionNumber: z.number().int().min(1),
  path: z.string().regex(/^\/content\/editions\/\d{4}\/\d{2}\/\d{2}\/edition\.json$/),
});

export const EditionIndexSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  editions: z.array(
    z.strictObject({
      date: isoDate,
      editionNumber: z.number().int().min(1),
      headline: z.string(),
      theme: z.string(),
      tracks: z.array(z.string()),
      path: z.string(),
      sections: z.array(z.strictObject({ id, type: z.string(), title: z.string(), tags: z.array(z.string()), gameId: GameIdSchema.optional() })),
    }),
  ),
});

export type Source = z.infer<typeof SourceSchema>;
export type Visualization = z.infer<typeof VisualizationSchema>;
export type Block = z.infer<typeof BlockSchema>;
export type Quiz = z.infer<typeof QuizSchema>;
export type ArticleSection = z.infer<typeof ArticleSectionSchema>;
export type DsaSection = z.infer<typeof DsaSectionSchema>;
export type SystemDesignSection = z.infer<typeof SystemDesignSectionSchema>;
export type RadarSection = z.infer<typeof RadarSectionSchema>;
export type GameSection = z.infer<typeof GameSectionSchema>;
export type DrillSection = z.infer<typeof DrillSectionSchema>;
export type ScenarioSection = z.infer<typeof ScenarioSectionSchema>;
export type CardsSection = z.infer<typeof CardsSectionSchema>;
export type PracticeDomain = (typeof PRACTICE_DOMAINS)[number];
export type GameId = z.infer<typeof GameIdSchema>;
export type Section = z.infer<typeof SectionSchema>;
export type SectionType = Section['type'];
export type Edition = z.infer<typeof EditionSchema>;
export type Latest = z.infer<typeof LatestSchema>;
export type EditionIndex = z.infer<typeof EditionIndexSchema>;
export type EditionIndexEntry = EditionIndex['editions'][number];

export function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`);
}

/** The section variant for one type (works even where a schema covers several types). */
export type SectionOf<K extends SectionType> = Section & { type: K };
