import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryKV } from '../lib/db';
import { loadLatest } from '../lib/edition';
import { sampleEditionRaw } from './fixtures';

function mockFetch(routes: Record<string, unknown | Error>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = routes[url];
      if (body === undefined) return new Response('not found', { status: 404 });
      if (body instanceof Error) throw body;
      return new Response(JSON.stringify(body), { status: 200 });
    }),
  );
}

const latest = { schemaVersion: '1', date: '2026-12-01', editionNumber: 1, path: '/content/editions/2026/12/01/edition.json' };

afterEach(() => vi.unstubAllGlobals());

describe('loadLatest', () => {
  it('loads from the network and remembers the edition on-device', async () => {
    const kv = new MemoryKV();
    mockFetch({ '/content/latest.json': latest, [latest.path]: sampleEditionRaw() });
    const r = await loadLatest(kv);
    expect(r.source).toBe('network');
    expect(await kv.get('meta', 'lastGood')).toBe('2026-12-01');
  });

  it('keeps serving the last valid edition when a new one is malformed', async () => {
    const kv = new MemoryKV();
    mockFetch({ '/content/latest.json': latest, [latest.path]: sampleEditionRaw() });
    await loadLatest(kv);

    const broken = { ...latest, date: '2026-12-02', editionNumber: 2, path: '/content/editions/2026/12/02/edition.json' };
    mockFetch({ '/content/latest.json': broken, [broken.path]: { headline: 'half an edition' } });
    const r = await loadLatest(kv);
    expect(r.source).toBe('device');
    expect(r.edition.date).toBe('2026-12-01');
    expect(r.problem).toMatch(/validation/);
  });

  it('falls back to the device copy when offline', async () => {
    const kv = new MemoryKV();
    mockFetch({ '/content/latest.json': latest, [latest.path]: sampleEditionRaw() });
    await loadLatest(kv);
    mockFetch({ '/content/latest.json': new TypeError('Failed to fetch') });
    const r = await loadLatest(kv);
    expect(r.source).toBe('device');
  });

  it('fails clearly when there is no network and nothing saved', async () => {
    mockFetch({ '/content/latest.json': new TypeError('Failed to fetch') });
    await expect(loadLatest(new MemoryKV())).rejects.toThrow(/unreachable/);
  });

  it('updates lastGood when the server latest date moves back to sync with today', async () => {
    const kv = new MemoryKV();
    const ahead = { ...latest, date: '2026-12-09', editionNumber: 8, path: '/content/editions/2026/12/09/edition.json' };
    const aheadEd = { ...sampleEditionRaw(), date: '2026-12-09', publishedAt: '2026-12-09T00:08:00+05:30', editionNumber: 8 };
    mockFetch({ '/content/latest.json': ahead, [ahead.path]: aheadEd });
    await loadLatest(kv);
    expect(await kv.get('meta', 'lastGood')).toBe('2026-12-09');

    const synced = { ...latest, date: '2026-12-08', editionNumber: 8, path: '/content/editions/2026/12/08/edition.json' };
    const syncedEd = { ...sampleEditionRaw(), date: '2026-12-08', publishedAt: '2026-12-08T12:22:00+05:30', editionNumber: 8 };
    mockFetch({ '/content/latest.json': synced, [synced.path]: syncedEd });
    const r = await loadLatest(kv);
    expect(r.edition.date).toBe('2026-12-08');
    expect(await kv.get('meta', 'lastGood')).toBe('2026-12-08');
  });
});
