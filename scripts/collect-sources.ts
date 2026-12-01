/**
 * Stage 1–3 of the daily pipeline: collect, normalise, deduplicate.
 * Reads automation/sources.json, fetches each feed (bounded retries), and writes
 * automation/.runs/<date>/candidates.json for the editorial agent. Every item
 * keeps its real URL and publication date (or null); nothing is invented here.
 *
 *   npm run collect -- [--date 2026-12-02] [--days 10]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { XMLParser } from 'fast-xml-parser';
import { z } from 'zod';
import { CONTENT, ROOT, canonicalUrl, loadAllEditions, readJson, usedSourceUrls, type Report } from './lib/repo';
import { localDay } from '../src/lib/dates';

const SourcesSchema = z.object({
  feeds: z.array(z.object({ name: z.string(), url: z.url(), tracks: z.array(z.string()), kind: z.enum(['blog', 'news', 'papers', 'releases']).default('blog') })),
});

interface Candidate {
  title: string;
  url: string;
  publisher: string;
  publishedAt: string | null;
  summary: string;
  tracks: string[];
  feed: string;
}

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const runDate = arg('date') ?? localDay();
const maxAgeDays = Number(arg('days') ?? 10);
const runDir = join(ROOT, 'automation', '.runs', runDate);
mkdirSync(runDir, { recursive: true });
const log: string[] = [];
const note = (s: string) => (log.push(`${new Date().toISOString()} ${s}`), console.log(s));

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@' });
const text = (v: unknown): string => (typeof v === 'string' ? v : v && typeof v === 'object' && '#text' in v ? String((v as { '#text': unknown })['#text']) : v == null ? '' : String(v));
const strip = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 400);
const isoDay = (v: string) => {
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
};

async function fetchWithRetry(url: string, attempts = 3): Promise<string> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'mindrail-collector/1.0 (+personal learning newspaper)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 500 * 2 ** i));
    }
  }
  throw last;
}

function parseFeed(xml: string, feed: z.infer<typeof SourcesSchema>['feeds'][number]): Candidate[] {
  const doc = parser.parse(xml);
  const asArray = <T>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
  if (doc.rss) {
    return asArray(doc.rss.channel?.item).map((it: Record<string, unknown>) => ({
      title: strip(text(it.title)),
      url: text(it.link),
      publisher: feed.name,
      publishedAt: isoDay(text(it.pubDate ?? it['dc:date'])),
      summary: strip(text(it.description)),
      tracks: feed.tracks,
      feed: feed.url,
    }));
  }
  if (doc.feed) {
    return asArray(doc.feed.entry).map((it: Record<string, unknown>) => {
      const links = asArray(it.link as Record<string, string> | Record<string, string>[]);
      const href = (links.find((l) => !l['@rel'] || l['@rel'] === 'alternate') ?? links[0])?.['@href'] ?? '';
      return {
        title: strip(text(it.title)),
        url: href,
        publisher: feed.name,
        publishedAt: isoDay(text(it.published ?? it.updated)),
        summary: strip(text(it.summary ?? it.content)),
        tracks: feed.tracks,
        feed: feed.url,
      };
    });
  }
  throw new Error('not RSS or Atom');
}

const sources = SourcesSchema.parse(readJson(join(ROOT, 'automation', 'sources.json')));
const report: Report = { errors: [], warnings: [] };
const used = usedSourceUrls(loadAllEditions(CONTENT, report));
const cutoff = new Date(Date.parse(runDate) - maxAgeDays * 86400e3).toISOString().slice(0, 10);

const seen = new Set<string>();
const candidates: Candidate[] = [];
const failures: { feed: string; error: string }[] = [];

for (const feed of sources.feeds) {
  try {
    const items = parseFeed(await fetchWithRetry(feed.url), feed);
    let kept = 0;
    for (const c of items) {
      if (!c.url.startsWith('https://') || !c.title) continue;
      const key = canonicalUrl(c.url);
      if (used.has(key) || seen.has(key)) continue;
      if (c.publishedAt && (c.publishedAt < cutoff || c.publishedAt > runDate)) continue;
      seen.add(key);
      candidates.push({ ...c, url: key });
      kept++;
    }
    note(`ok   ${feed.name}: ${items.length} items, ${kept} new`);
  } catch (e) {
    failures.push({ feed: feed.name, error: (e as Error).message });
    note(`FAIL ${feed.name}: ${(e as Error).message} (marked unavailable, not summarised)`);
  }
}

candidates.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
writeFileSync(join(runDir, 'candidates.json'), JSON.stringify({ runDate, maxAgeDays, failures, candidates }, null, 2));
writeFileSync(join(runDir, 'collect.log'), `${log.join('\n')}\n`);
note(`${candidates.length} candidates → automation/.runs/${runDate}/candidates.json`);
