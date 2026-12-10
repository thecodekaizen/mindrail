import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import vm from 'node:vm';
import { EditionIndexSchema, EditionSchema, LatestSchema, SCHEMA_VERSION, formatIssues, type Edition, type EditionIndex, type Latest } from '../../src/lib/schema';
import { toIndexEntry } from '../../src/lib/edition';
import { editionPath } from '../../src/lib/dates';
import { deepEqual } from '../../src/features/dsa/deepEqual';
import { ALL_TOPIC_IDS } from '../../src/lib/topics';
import { CurriculumSchema, LegacyMapSchema, checkCurriculum, conceptsByPattern, type Curriculum, type LegacyMap } from '../../src/lib/curriculum';

const KNOWN_TOPICS = new Set(ALL_TOPIC_IDS);

export const ROOT = resolve(import.meta.dirname, '../..');
export const CONTENT = join(ROOT, 'content');

export function fileForDate(date: string, contentDir = CONTENT): string {
  return join(contentDir, editionPath(date).replace(/^\/content\//, ''));
}

export function listEditionFiles(contentDir = CONTENT): string[] {
  const base = join(contentDir, 'editions');
  if (!existsSync(base)) return [];
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'edition.json') out.push(p);
    }
  };
  walk(base);
  return out.sort();
}

export function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/** Atomic write: a crash mid-write can never leave a half-written edition. */
export function writeJsonAtomic(path: string, value: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(tmp, path);
}

export interface Report {
  errors: string[];
  warnings: string[];
}

/**
 * Run each DSA reference solution against its own tests. This executes
 * pipeline-generated code locally in a vm with a timeout; vm is not a security
 * boundary, so only run it on content produced by your own pipeline.
 */
export function checkDsaSolutions(edition: Edition, where: string, report: Report) {
  for (const s of edition.sections) {
    if (s.type !== 'dsa') continue;
    const fnName = s.problem.functionName;
    let fn: (...args: unknown[]) => unknown;
    const ctx = vm.createContext({});
    try {
      vm.runInContext(s.solution.code, ctx, { timeout: 2000 });
      fn = vm.runInContext(fnName, ctx) as typeof fn;
      if (typeof fn !== 'function') throw new Error(`solution does not define ${fnName}`);
    } catch (e) {
      report.errors.push(`${where} ${s.id}: solution failed to load: ${(e as Error).message}`);
      continue;
    }
    s.problem.tests.forEach((t, i) => {
      try {
        ctx.__args = structuredClone(t.args);
        ctx.__fn = fn;
        const got = vm.runInContext('__fn(...__args)', ctx, { timeout: 2000 });
        if (!deepEqual(got, t.expected)) report.errors.push(`${where} ${s.id}: test ${i + 1} expected ${JSON.stringify(t.expected)} but reference solution returned ${JSON.stringify(got)}`);
      } catch (e) {
        report.errors.push(`${where} ${s.id}: test ${i + 1} threw: ${(e as Error).message}`);
      }
    });
    const starterCtx = vm.createContext({});
    try {
      vm.runInContext(s.problem.starterCode, starterCtx, { timeout: 500 });
      if (vm.runInContext(`typeof ${fnName}`, starterCtx) !== 'function') report.errors.push(`${where} ${s.id}: starter code must define ${fnName}`);
    } catch (e) {
      report.errors.push(`${where} ${s.id}: starter code does not parse: ${(e as Error).message}`);
    }
  }
}

export function editorialChecks(edition: Edition, where: string, report: Report, today = new Date().toISOString().slice(0, 10)) {
  const total = edition.sections.reduce((a, s) => a + s.estimatedMinutes, 0);
  if (total > 120) report.warnings.push(`${where}: ${total} minutes of content is a lot for one edition`);
  const types = new Set(edition.sections.map((s) => s.type));
  for (const t of ['concept', 'dsa'] as const) if (!types.has(t)) report.warnings.push(`${where}: no ${t} section`);
  for (const s of edition.sections) {
    for (const tag of s.tags) if (!KNOWN_TOPICS.has(tag)) report.errors.push(`${where} ${s.id}: unknown tag "${tag}" (use an id from src/lib/topics.ts)`);
    for (const src of s.sources) {
      if (src.publishedAt && src.publishedAt > today) report.errors.push(`${where} ${s.id}: source "${src.title}" has a future publication date`);
      if (/[?&]utm_/.test(src.url)) report.warnings.push(`${where} ${s.id}: source URL has tracking parameters: ${src.url}`);
    }
    if ((s.type === 'brief' || s.type === 'tech-radar') && s.sources.length === 0) report.errors.push(`${where} ${s.id}: ${s.type} items must cite a source`);
    if (s.type === 'concept' || s.type === 'brief') {
      const quizzes = s.blocks.filter((b) => b.type === 'quiz');
      const ids = quizzes.map((q) => (q as { id: string }).id);
      if (new Set(ids).size !== ids.length) report.errors.push(`${where} ${s.id}: duplicate quiz ids`);
    }
  }
  if (edition.publishedAt.slice(0, 10) !== edition.date && Math.abs(Date.parse(edition.publishedAt) - Date.parse(edition.date)) > 36 * 3600e3)
    report.warnings.push(`${where}: publishedAt is far from the edition date`);
  if (edition.date >= INTERVIEW_MIX_FROM) interviewMixChecks(edition, where, report);
}

/** Editions from this date on must carry the interview-practice mix; earlier ones predate the format. */
export const INTERVIEW_MIX_FROM = '2026-12-08';
const MIN_DISTINCT_DSA_PATTERNS = 5;

function interviewMixChecks(edition: Edition, where: string, report: Report) {
  const dsaDrill = edition.sections.find((s) => s.type === 'drill' && s.domain === 'dsa-patterns');
  if (!dsaDrill) report.errors.push(`${where}: needs a "drill" section with domain "dsa-patterns"`);
  else if (dsaDrill.type === 'drill') {
    const distinct = new Set(dsaDrill.items.map((it) => it.pattern)).size;
    // Interleaving is the point: a drill of one pattern trains execution, not recognition.
    const min = edition.date >= REBUILD_FROM ? REBUILD_MIN_DISTINCT_DSA_PATTERNS : MIN_DISTINCT_DSA_PATTERNS;
    if (distinct < min) report.errors.push(`${where} ${dsaDrill.id}: only ${distinct} distinct patterns; mix at least ${min}`);
  }
  // Rebuild mode makes the scenario optional: diagnosing incidents needs level-3 mental models.
  if (edition.date < REBUILD_FROM && !edition.sections.some((s) => s.type === 'scenario')) report.errors.push(`${where}: needs a "scenario" section`);
  if (!edition.sections.some((s) => s.type === 'cards')) report.errors.push(`${where}: needs a "cards" section`);
}

export function validateEditionValue(raw: unknown, where: string, report: Report): Edition | null {
  const parsed = EditionSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of formatIssues(parsed.error)) report.errors.push(`${where}: ${issue}`);
    return null;
  }
  checkDsaSolutions(parsed.data, where, report);
  editorialChecks(parsed.data, where, report);
  return parsed.data;
}

export function loadAllEditions(contentDir: string, report: Report): Edition[] {
  const editions: Edition[] = [];
  for (const file of listEditionFiles(contentDir)) {
    const where = relative(ROOT, file);
    let raw: unknown;
    try {
      raw = readJson(file);
    } catch (e) {
      report.errors.push(`${where}: invalid JSON (${(e as Error).message})`);
      continue;
    }
    const ed = validateEditionValue(raw, where, report);
    if (!ed) continue;
    if (fileForDate(ed.date, contentDir) !== file) report.errors.push(`${where}: date ${ed.date} does not match its folder`);
    editions.push(ed);
  }
  editions.sort((a, b) => a.date.localeCompare(b.date));
  for (let i = 1; i < editions.length; i++) {
    if (editions[i]!.editionNumber <= editions[i - 1]!.editionNumber) report.errors.push(`edition numbers must increase with date (${editions[i - 1]!.date} → ${editions[i]!.date})`);
  }
  return editions;
}

// ---------- curriculum ----------

/** Editions from this date on must link sections to curriculum concepts and say what they build on. */
export const CURRICULUM_FROM = '2026-12-10';
const LINKED_TYPES = new Set(['concept', 'brief', 'dsa', 'system-design', 'scenario', 'cards']);

export interface CurriculumContext {
  curriculum: Curriculum;
  legacy: LegacyMap;
  concepts: Map<string, Curriculum['concepts'][number]>;
  byPattern: Map<string, string[]>;
}

/** Parse and cross-check content/curriculum. Returns null (with errors reported) if it is unusable. */
export function loadCurriculum(contentDir: string, report: Report): CurriculumContext | null {
  const dir = join(contentDir, 'curriculum');
  const read = (file: string): unknown => {
    try {
      return readJson(join(dir, file));
    } catch (e) {
      report.errors.push(`content/curriculum/${file}: ${(e as Error).message}`);
      return undefined;
    }
  };
  const c = CurriculumSchema.safeParse(read('concepts.json'));
  const l = LegacyMapSchema.safeParse(read('legacy-map.json'));
  if (!c.success) report.errors.push(...formatIssues(c.error).map((i) => `content/curriculum/concepts.json: ${i}`));
  if (!l.success) report.errors.push(...formatIssues(l.error).map((i) => `content/curriculum/legacy-map.json: ${i}`));
  if (!c.success || !l.success) return null;
  const curriculum: Curriculum = c.data;
  const legacy: LegacyMap = l.data;
  if (!curriculum || !legacy) return null;
  const errors = checkCurriculum(curriculum);
  report.errors.push(...errors.map((e) => `content/curriculum/concepts.json: ${e}`));
  const concepts = new Map(curriculum.concepts.map((k) => [k.id, k]));
  for (const [key, ids] of Object.entries(legacy.sections))
    for (const cid of ids) if (!concepts.has(cid)) report.errors.push(`content/curriculum/legacy-map.json ${key}: unknown concept "${cid}"`);
  return errors.length ? null : { curriculum, legacy, concepts, byPattern: conceptsByPattern(curriculum) };
}

/** Concepts an edition covers: explicit links, the legacy map for older sections, and drill patterns. */
export function conceptsCovered(edition: Edition, cx: CurriculumContext): Set<string> {
  const out = new Set<string>();
  for (const s of edition.sections) {
    for (const c of s.conceptIds ?? []) out.add(c);
    for (const c of cx.legacy.sections[`${edition.date}/${s.id}`] ?? []) out.add(c);
    if (s.type === 'drill') for (const it of s.items) for (const c of cx.byPattern.get(it.pattern) ?? []) out.add(c);
  }
  return out;
}

/**
 * Check an edition's curriculum links against the graph and the editions before it.
 * `history` is every other published edition; only those dated earlier count as "seen".
 */
export function curriculumChecks(edition: Edition, where: string, cx: CurriculumContext, history: Edition[], report: Report) {
  const seen = new Set<string>();
  for (const e of history) if (e.date < edition.date) for (const c of conceptsCovered(e, cx)) seen.add(c);
  // A prerequisite taught elsewhere in the same edition counts for the prerequisite warning.
  const today = conceptsCovered(edition, cx);

  for (const s of edition.sections) {
    const ids = s.conceptIds ?? [];
    for (const c of ids) if (!cx.concepts.has(c)) report.errors.push(`${where} ${s.id}: unknown concept "${c}" (see content/curriculum/concepts.json)`);
    const objectives = new Set(ids.flatMap((c) => cx.concepts.get(c)?.objectives.map((o) => o.id) ?? []));
    for (const o of s.objectiveIds ?? []) if (!objectives.has(o)) report.errors.push(`${where} ${s.id}: objective "${o}" is not an objective of this section's concepts`);
    if (edition.date >= CURRICULUM_FROM && LINKED_TYPES.has(s.type) && ids.length === 0) report.errors.push(`${where} ${s.id}: ${s.type} sections need "conceptIds"`);
    for (const c of ids) {
      const missing = (cx.concepts.get(c)?.prerequisites ?? []).filter((p) => !seen.has(p) && !today.has(p));
      if (missing.length) report.warnings.push(`${where} ${s.id}: teaches "${c}" before its prerequisites ${missing.join(', ')} have appeared`);
    }
  }

  const builds = edition.buildsOn ?? [];
  if (edition.date >= CURRICULUM_FROM && builds.length === 0) report.errors.push(`${where}: needs "buildsOn" (concepts from earlier editions this one extends)`);
  for (const c of builds) {
    if (!cx.concepts.has(c)) report.errors.push(`${where}: buildsOn has unknown concept "${c}"`);
    else if (!seen.has(c)) report.errors.push(`${where}: buildsOn "${c}" has not appeared in an earlier edition`);
  }
  rebuildChecks(edition, where, cx, report);
}

/** The editor's view of the graph: what is covered, what is ready to teach next, what is going stale. */
// ---------- rebuild mode ----------

/**
 * Editions from this date on are pitched for a reader rebuilding fundamentals: every taught concept
 * stays at or below REBUILD_MAX_DIFFICULTY, the concept section teaches the day's words before
 * anything uses them, and the edition fits one commute. Per-domain levels chosen on the device
 * replace the global ceiling later.
 */
export const REBUILD_FROM = '2026-12-11';
export const REBUILD_MAX_DIFFICULTY = 2;
const REBUILD_MIN_DISTINCT_DSA_PATTERNS = 3;
const REBUILD_MAX_DRILL_ITEMS = 6;
const REBUILD_MIN_TERMS = 4;
/** Patterns whose concept is in range but which are still too steep for the first levels. */
const REBUILD_LATER_PATTERNS = new Set(['shortest-path', 'union-find', 'binary-search-on-answer']);
const LEVELLED_TYPES = new Set(['concept', 'brief', 'dsa', 'system-design', 'scenario']);

/** DSA patterns a rebuild-mode drill may use: those of in-range concepts, minus the steep ones. */
export function rebuildPatterns(cx: CurriculumContext): string[] {
  return [...cx.byPattern]
    .filter(([p, ids]) => !REBUILD_LATER_PATTERNS.has(p) && ids.some((c) => cx.concepts.get(c)!.domain === 'dsa' && cx.concepts.get(c)!.difficulty <= REBUILD_MAX_DIFFICULTY))
    .map(([p]) => p)
    .sort();
}

export function rebuildChecks(edition: Edition, where: string, cx: CurriculumContext, report: Report) {
  if (edition.date < REBUILD_FROM) return;
  const weekday = new Date(`${edition.date}T12:00:00Z`).getUTCDay();
  const ofType = (t: string) => edition.sections.filter((s) => s.type === t);

  for (const s of edition.sections) {
    if (!LEVELLED_TYPES.has(s.type)) continue;
    for (const c of s.conceptIds ?? []) {
      const d = cx.concepts.get(c)?.difficulty;
      if (d && d > REBUILD_MAX_DIFFICULTY) report.errors.push(`${where} ${s.id}: concept "${c}" is difficulty ${d}; rebuild mode teaches difficulty ≤ ${REBUILD_MAX_DIFFICULTY} only`);
    }
  }

  const allowed = new Set(rebuildPatterns(cx));
  for (const s of ofType('drill')) {
    if (s.type !== 'drill' || s.domain !== 'dsa-patterns') continue;
    if (s.items.length > REBUILD_MAX_DRILL_ITEMS) report.errors.push(`${where} ${s.id}: ${s.items.length} items; rebuild mode drills at most ${REBUILD_MAX_DRILL_ITEMS}`);
    for (const it of s.items) if (!allowed.has(it.pattern)) report.errors.push(`${where} ${s.id} ${it.id}: pattern "${it.pattern}" is above the rebuild level`);
  }

  // Words first: the concept section opens with the terms the day's problems use.
  const concept = ofType('concept')[0];
  const terms = concept?.type === 'concept' ? concept.blocks.slice(0, 2).find((b) => b.type === 'terms') : undefined;
  if (!concept) report.errors.push(`${where}: rebuild mode needs a "concept" section`);
  else if (!terms || terms.type !== 'terms' || terms.items.length < REBUILD_MIN_TERMS)
    report.errors.push(`${where} ${concept.id}: open with a "terms" block of at least ${REBUILD_MIN_TERMS} plain-language definitions (first or second block)`);

  if (ofType('brief').length > 1) report.errors.push(`${where}: ${ofType('brief').length} briefs; rebuild mode allows at most 1`);
  if (ofType('game').length > 1) report.errors.push(`${where}: ${ofType('game').length} games; rebuild mode allows at most 1`);
  if (ofType('tech-radar').length && weekday !== 0) report.errors.push(`${where}: tech radar is weekly in rebuild mode (Sundays only)`);

  const total = edition.sections.reduce((a, s) => a + s.estimatedMinutes, 0);
  const cap = weekday === 0 || weekday === 6 ? 100 : 45;
  if (total > cap) report.warnings.push(`${where}: ${total} minutes; rebuild mode aims for at most ${cap} on this day`);
  const dsa = ofType('dsa')[0];
  if (weekday === 6 && (!dsa || dsa.estimatedMinutes < 30)) report.warnings.push(`${where}: Saturday is the no-AI coding session; the "dsa" section should be 30–60 minutes`);
  const design = ofType('system-design')[0];
  if (weekday === 0 && (!design || design.estimatedMinutes < 30)) report.warnings.push(`${where}: Sunday is the blank-page design session; the "system-design" section should be 30–60 minutes`);
}

export function curriculumBrief(cx: CurriculumContext, history: Edition[], date: string): string {
  const last = new Map<string, string>();
  for (const e of history) if (e.date < date) for (const c of conceptsCovered(e, cx)) if ((last.get(c) ?? '') < e.date) last.set(c, e.date);
  const path = cx.curriculum.paths[0]!;
  const rebuild = date >= REBUILD_FROM;
  // Rebuild mode restarts the path: what was taught before it doesn't count as learned.
  const taught = rebuild ? new Set([...last].filter(([, d]) => d >= REBUILD_FROM).map(([c]) => c)) : new Set(last.keys());
  const inRange = (c: string) => !rebuild || cx.concepts.get(c)!.difficulty <= REBUILD_MAX_DIFFICULTY;
  const ready = path.conceptIds.filter((c) => inRange(c) && !taught.has(c) && cx.concepts.get(c)!.prerequisites.every((p) => taught.has(p))).slice(0, 6);
  const stale = [...last].filter(([, d]) => d < date).sort((a, b) => a[1].localeCompare(b[1])).slice(0, 5);
  return [
    `## Curriculum (${last.size} of ${cx.concepts.size} concepts covered; graph: content/curriculum/concepts.json)`,
    `- Ready to teach next on "${path.title}" (prerequisites covered${rebuild ? ` since rebuild mode began on ${REBUILD_FROM}` : ''}): ${ready.map((c) => `\`${c}\``).join(', ') || 'none'}.`,
    `- Covered longest ago, good \`buildsOn\` and revisit candidates: ${stale.map(([c, d]) => `\`${c}\` (${d})`).join(', ') || 'none'}.`,
    ...(rebuild
      ? [
          `- **Rebuild mode** (see "Rebuild mode" in the editor prompt). Teach only concepts of difficulty ≤ ${REBUILD_MAX_DIFFICULTY}: ${cx.curriculum.concepts.filter((k) => k.difficulty <= REBUILD_MAX_DIFFICULTY).map((k) => `\`${k.id}\``).join(', ')}.`,
          `- Rebuild-mode drill patterns (use only these): ${rebuildPatterns(cx).map((p) => `\`${p}\``).join(', ')}.`,
        ]
      : []),
  ].join('\n');
}

export function buildIndex(editions: Edition[]): EditionIndex {
  return { schemaVersion: SCHEMA_VERSION, editions: [...editions].sort((a, b) => b.date.localeCompare(a.date)).map(toIndexEntry) };
}

export function buildLatest(editions: Edition[]): Latest | null {
  const newest = [...editions].sort((a, b) => b.date.localeCompare(a.date))[0];
  return newest ? { schemaVersion: SCHEMA_VERSION, date: newest.date, editionNumber: newest.editionNumber, path: editionPath(newest.date) } : null;
}

export function checkManifests(contentDir: string, editions: Edition[], report: Report) {
  const latestFile = join(contentDir, 'latest.json');
  const indexFile = join(contentDir, 'editions', 'index.json');
  const expectLatest = buildLatest(editions);
  if (!existsSync(latestFile)) report.errors.push('content/latest.json is missing');
  else {
    const l = LatestSchema.safeParse(readJson(latestFile));
    if (!l.success) report.errors.push(`content/latest.json: ${formatIssues(l.error).join('; ')}`);
    else if (expectLatest && (l.data.date !== expectLatest.date || l.data.path !== expectLatest.path)) report.errors.push(`content/latest.json points to ${l.data.date}, newest valid edition is ${expectLatest.date}`);
  }
  if (!existsSync(indexFile)) report.errors.push('content/editions/index.json is missing');
  else {
    const ix = EditionIndexSchema.safeParse(readJson(indexFile));
    if (!ix.success) report.errors.push(`content/editions/index.json: ${formatIssues(ix.error).join('; ')}`);
    else if (JSON.stringify(ix.data) !== JSON.stringify(buildIndex(editions))) report.errors.push('content/editions/index.json is out of date. Run `npm run publish-edition -- --reindex`.');
  }
}

export function usedSourceUrls(editions: Edition[]): Set<string> {
  return new Set(editions.flatMap((e) => e.sections.flatMap((s) => s.sources.map((x) => canonicalUrl(x.url)))));
}

export function canonicalUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = '';
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|ref$|source$|fbclid|gclid)/.test(k)) u.searchParams.delete(k);
    u.hostname = u.hostname.replace(/^www\./, '');
    return u.toString().replace(/\/$/, '');
  } catch {
    return url;
  }
}
