import type { KV } from './db';
import { editionPath } from './dates';
import { EditionIndexSchema, EditionSchema, LatestSchema, formatIssues, type Edition, type EditionIndex } from './schema';

export type LoadSource = 'network' | 'device';

export interface Loaded {
  edition: Edition;
  source: LoadSource;
  /** Why the network copy wasn't used, when we fell back. */
  problem?: string;
}

export class EditionError extends Error {}

async function fetchJson(url: string, timeoutMs = 8000): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-cache' });
    if (!res.ok) throw new EditionError(`${url} returned ${res.status}`);
    return await res.json();
  } catch (e) {
    if (e instanceof EditionError) throw e;
    throw new EditionError(ctrl.signal.aborted ? `${url} timed out` : `${url} unreachable (offline?)`);
  } finally {
    clearTimeout(timer);
  }
}

export function parseEdition(raw: unknown): Edition {
  const parsed = EditionSchema.safeParse(raw);
  if (!parsed.success) throw new EditionError(`edition failed validation: ${formatIssues(parsed.error).slice(0, 3).join('; ')}`);
  return parsed.data;
}

/** Keep every validated edition on-device; remember the newest (or live latest) as last-known-good. */
async function remember(kv: KV | null, edition: Edition, isLatest = false) {
  if (!kv) return;
  try {
    await kv.put('editions', edition.date, edition);
    const last = await kv.get<string>('meta', 'lastGood');
    if (isLatest || !last || last <= edition.date) await kv.put('meta', 'lastGood', edition.date);
  } catch {
    /* caching is best-effort */
  }
}

async function fromDevice(kv: KV | null, date?: string): Promise<Edition | null> {
  if (!kv) return null;
  try {
    const key = date ?? (await kv.get<string>('meta', 'lastGood'));
    if (!key) return null;
    const stored = await kv.get<unknown>('editions', key);
    const parsed = EditionSchema.safeParse(stored);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Latest edition, network first. A malformed or missing new edition never
 * replaces the last valid one: we fall back to the device copy instead.
 */
export async function loadLatest(kv: KV | null): Promise<Loaded> {
  try {
    const latest = LatestSchema.parse(await fetchJson('/content/latest.json'));
    const edition = parseEdition(await fetchJson(latest.path));
    await remember(kv, edition, true);
    return { edition, source: 'network' };
  } catch (e) {
    const problem = e instanceof Error ? e.message : String(e);
    // An edition this code can't parse usually means a newer app is deployed: fetch it now.
    if (problem.includes('failed validation')) navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
    const cached = await fromDevice(kv);
    if (cached) return { edition: cached, source: 'device', problem };
    throw new EditionError(problem);
  }
}

export async function loadEdition(kv: KV | null, date: string): Promise<Loaded> {
  try {
    const edition = parseEdition(await fetchJson(editionPath(date)));
    await remember(kv, edition);
    return { edition, source: 'network' };
  } catch (e) {
    const cached = await fromDevice(kv, date);
    if (cached) return { edition: cached, source: 'device', problem: (e as Error).message };
    throw e;
  }
}

export async function loadIndex(kv: KV | null): Promise<{ index: EditionIndex; source: LoadSource }> {
  try {
    const index = EditionIndexSchema.parse(await fetchJson('/content/editions/index.json'));
    return { index, source: 'network' };
  } catch {
    // Offline: build an index from editions saved on this device.
    const stored = kv ? await kv.getAll<unknown>('editions').catch(() => ({})) : {};
    const editions = Object.values(stored)
      .map((raw) => EditionSchema.safeParse(raw))
      .filter((p) => p.success)
      .map((p) => toIndexEntry(p.data))
      .sort((a, b) => b.date.localeCompare(a.date));
    return { index: { schemaVersion: '1', editions }, source: 'device' };
  }
}

export function toIndexEntry(e: Edition): EditionIndex['editions'][number] {
  return {
    date: e.date,
    editionNumber: e.editionNumber,
    headline: e.headline,
    theme: e.theme,
    tracks: e.tracks,
    path: editionPath(e.date),
    sections: e.sections.map((s) => ({ id: s.id, type: s.type, title: s.title, tags: s.tags, ...(s.type === 'game' ? { gameId: s.gameId } : {}) })),
  };
}
