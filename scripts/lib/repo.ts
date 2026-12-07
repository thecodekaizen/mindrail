import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import vm from 'node:vm';
import { EditionIndexSchema, EditionSchema, LatestSchema, SCHEMA_VERSION, formatIssues, type Edition, type EditionIndex, type Latest } from '../../src/lib/schema';
import { toIndexEntry } from '../../src/lib/edition';
import { editionPath } from '../../src/lib/dates';
import { deepEqual } from '../../src/features/dsa/deepEqual';
import { ALL_TOPIC_IDS } from '../../src/lib/topics';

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
    if (distinct < MIN_DISTINCT_DSA_PATTERNS) report.errors.push(`${where} ${dsaDrill.id}: only ${distinct} distinct patterns; mix at least ${MIN_DISTINCT_DSA_PATTERNS}`);
  }
  if (!edition.sections.some((s) => s.type === 'scenario')) report.errors.push(`${where}: needs a "scenario" section`);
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
