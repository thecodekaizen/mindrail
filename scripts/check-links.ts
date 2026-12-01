/**
 * Checks that every source URL in an edition answers. Network required.
 *   npm run check-links                 # latest edition
 *   npm run check-links -- 2026-12-01   # a specific date
 *   add --strict to exit non-zero on failures
 */
import { join } from 'node:path';
import { CONTENT, fileForDate, readJson } from './lib/repo';
import { EditionSchema, LatestSchema } from '../src/lib/schema';

const args = process.argv.slice(2);
const date = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) ?? LatestSchema.parse(readJson(join(CONTENT, 'latest.json'))).date;
const edition = EditionSchema.parse(readJson(fileForDate(date)));
const urls = [...new Set(edition.sections.flatMap((s) => s.sources.map((x) => x.url)))];

type Outcome = { kind: 'ok' } | { kind: 'blocked'; detail: string } | { kind: 'fail'; detail: string };

// 401/403/429 usually mean "no bots", not "dead link": report for a human to check.
const BLOCKED = new Set([401, 403, 429]);

async function probe(url: string): Promise<Outcome> {
  let last: Outcome = { kind: 'fail', detail: 'unreachable' };
  for (const method of ['HEAD', 'GET'] as const) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(10_000), headers: { 'user-agent': 'mindrail-link-check/1.0' } });
      if (res.ok) return { kind: 'ok' };
      last = BLOCKED.has(res.status) ? { kind: 'blocked', detail: `HTTP ${res.status}` } : { kind: 'fail', detail: `HTTP ${res.status}` };
    } catch (e) {
      last = { kind: 'fail', detail: (e as Error).message };
    }
  }
  return last;
}

const results = await Promise.all(urls.map(async (u) => [u, await probe(u)] as const));
let bad = 0;
let blocked = 0;
for (const [u, r] of results) {
  if (r.kind === 'fail') bad++;
  if (r.kind === 'blocked') blocked++;
  console.log(`${r.kind === 'ok' ? ' ok ' : r.kind === 'blocked' ? 'WARN' : 'FAIL'} ${u}${r.kind === 'ok' ? '' : `  (${r.detail}${r.kind === 'blocked' ? ': blocks automated checks, verify by hand' : ''})`}`);
}
console.log(`\n${urls.length - bad - blocked}/${urls.length} reachable, ${blocked} blocked, ${bad} failed for ${date}`);
if (bad && args.includes('--strict')) process.exit(1);
