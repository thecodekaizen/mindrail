import { describe, expect, it } from 'vitest';
import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryKV } from '../lib/db';
import { EMPTY_DATA, DEFAULT_PREFS, type LocalData } from '../lib/model';
import { StoreProvider, useStore } from '../lib/store';
import { EditionSchema } from '../lib/schema';
import { codeToSecret, decryptJson, deriveKeys, encryptJson, newSecret, secretToCode } from '../lib/sync/crypto';
import { docFromLocal, mergeDocs, stable, sumActivity, type SyncDoc } from '../lib/sync/merge';
import { WORDS } from '../lib/sync/words';
import { handleSync, memoryStore, MAX_BLOB, RATE_PER_MINUTE } from '../../api/sync';
import { sampleEditionRaw } from './fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const doc = (patch: Partial<LocalData>, device = 'dev-a'): SyncDoc => docFromLocal({ ...EMPTY_DATA, ...patch }, device);
const prog = (status: 'started' | 'done', xp: number, at: number) => ({ date: '2026-12-01', sectionId: 's', type: 'concept', title: 'S', tags: [], status, xp, at });

describe('sync merge', () => {
  const a = doc({
    prefs: { ...DEFAULT_PREFS, name: 'Lap' },
    prefsAt: 200,
    progress: { k1: prog('done', 20, 100), k2: prog('started', 0, 300) },
    quiz: { q: { choice: 1, correct: true, at: 50 } },
    bookmarks: { b1: { date: 'd', sectionId: 's', type: 'concept', title: 'T', at: 10 } },
    notes: { n1: { date: 'd', sectionId: 's', title: 'T', text: 'old', at: 10 } },
    games: { g: { plays: 2, best: 5, history: [{ score: 5, of: 8, at: 1 }, { score: 3, of: 8, at: 2 }] } },
    activity: { '2026-12-01': { xp: 20, done: 1 } },
  });
  const b = doc(
    {
      prefs: { ...DEFAULT_PREFS, name: 'Phone' },
      prefsAt: 100,
      progress: { k1: prog('started', 0, 500), k2: prog('done', 30, 250) },
      quiz: { q: { choice: 2, correct: false, at: 40 } },
      tombstones: { 'bookmarks/b1': 20 },
      notes: { n1: { date: 'd', sectionId: 's', title: 'T', text: 'new', at: 30 } },
      games: { g: { plays: 3, best: 7, history: [{ score: 5, of: 8, at: 1 }, { score: 7, of: 8, at: 3 }, { score: 2, of: 8, at: 4 }] } },
      activity: { '2026-12-01': { xp: 10, done: 1 } },
    },
    'dev-b',
  );
  const c = doc({ progress: { k3: prog('done', 10, 700) }, tombstones: { 'notes/n1': 40 }, prefsAt: 300, prefs: { ...DEFAULT_PREFS, name: 'Tab' } }, 'dev-c');

  it('is commutative, associative and idempotent', () => {
    expect(stable(mergeDocs(a, b))).toBe(stable(mergeDocs(b, a)));
    expect(stable(mergeDocs(mergeDocs(a, b), c))).toBe(stable(mergeDocs(a, mergeDocs(b, c))));
    const ab = mergeDocs(a, b);
    expect(stable(mergeDocs(ab, ab))).toBe(stable(ab));
    expect(stable(mergeDocs(ab, a))).toBe(stable(ab));
  });

  it('applies the per-record rules', () => {
    const m = mergeDocs(a, b);
    expect(m.prefs.name).toBe('Lap'); // newer prefs win
    expect(m.progress.k1).toMatchObject({ status: 'done', xp: 20, at: 500 }); // done beats started
    expect(m.progress.k2).toMatchObject({ status: 'done', xp: 30 });
    expect(m.quiz.q).toMatchObject({ choice: 2, at: 40 }); // first answer counts
    expect(m.bookmarks.b1).toBeUndefined(); // removed after it was added
    expect(m.notes.n1?.text).toBe('new'); // latest edit
    expect(m.games.g).toMatchObject({ best: 7, plays: 4 }); // 4 distinct plays across both devices
    expect(m.games.g!.history.map((h) => h.at)).toEqual([1, 2, 3, 4]);
    expect(mergeDocs(m, c).notes.n1).toBeUndefined();
  });

  it('counts activity per device, so syncing twice never double-counts', () => {
    const m = mergeDocs(mergeDocs(a, b), mergeDocs(b, a));
    const { ['dev-a']: own = {}, ...rest } = m.activity;
    expect(sumActivity(own, rest)['2026-12-01']).toEqual({ xp: 30, done: 2 });
  });

  it('lets a re-added bookmark survive an older delete', () => {
    const readd = doc({ bookmarks: { b1: { date: 'd', sectionId: 's', type: 'concept', title: 'T', at: 25 } } });
    expect(mergeDocs(b, readd).bookmarks.b1).toBeDefined();
  });
});

describe('sync crypto', () => {
  it('round-trips a code through words and derives the same id and key', async () => {
    const secret = newSecret();
    const code = secretToCode(secret);
    expect(code.split('-')).toHaveLength(16);
    expect(codeToSecret(code.toUpperCase().replaceAll('-', '  '))).toEqual(secret);
    expect(codeToSecret(code.split('-').slice(1).join('-'))).toBeNull();
    expect(codeToSecret(`${code.split('-').slice(1).join('-')}-notaword`)).toBeNull();
    const k1 = await deriveKeys(secret);
    const k2 = await deriveKeys(codeToSecret(code)!);
    expect(k1.id).toMatch(/^[0-9a-f]{64}$/);
    expect(k2.id).toBe(k1.id);
    const blob = await encryptJson(k1.key, { hello: 'world' });
    expect(await decryptJson(k2.key, blob)).toEqual({ hello: 'world' });
    expect(blob).not.toContain('hello');
  });

  it('rejects ciphertext from another code', async () => {
    const k1 = await deriveKeys(newSecret());
    const k2 = await deriveKeys(newSecret());
    await expect(decryptJson(k2.key, await encryptJson(k1.key, { a: 1 }))).rejects.toThrow();
  });

  it('uses 256 distinct words', () => {
    expect(new Set(WORDS).size).toBe(256);
  });
});

describe('sync relay', () => {
  const id = 'a'.repeat(64);
  const req = (method: string, body?: unknown, qid = id, ip = '1.2.3.4') =>
    new Request(`https://x.test/api/sync?id=${qid}`, { method, headers: { 'x-forwarded-for': ip }, body: body === undefined ? undefined : JSON.stringify(body) });

  it('stores blobs with compare-and-set versions', async () => {
    const store = memoryStore();
    expect(await (await handleSync(req('GET'), store)).json()).toEqual({ version: 0, blob: null });
    const first = await handleSync(req('PUT', { base: 0, blob: 'QUJD' }), store);
    expect([first.status, await first.json()]).toEqual([200, { version: 1 }]);
    const stale = await handleSync(req('PUT', { base: 0, blob: 'REVG' }), store);
    expect([stale.status, await stale.json()]).toEqual([409, { version: 1 }]);
    expect(await (await handleSync(req('GET'), store)).json()).toEqual({ version: 1, blob: 'QUJD' });
  });

  it('validates input and limits size and rate', async () => {
    const store = memoryStore();
    expect((await handleSync(req('GET', undefined, 'nothex'), store)).status).toBe(400);
    expect((await handleSync(req('PUT', { base: -1, blob: 'QUJD' }), store)).status).toBe(400);
    expect((await handleSync(req('PUT', { base: 0, blob: '<script>' }), store)).status).toBe(400);
    expect((await handleSync(req('PUT', { base: 0, blob: 'A'.repeat(MAX_BLOB + 1) }), store)).status).toBe(413);
    expect((await handleSync(req('DELETE'), store)).status).toBe(405);
    expect((await handleSync(req('GET'), null)).status).toBe(503);
    let last = 0;
    for (let i = 0; i <= RATE_PER_MINUTE; i++) last = (await handleSync(req('GET', undefined, id, '9.9.9.9'), store)).status;
    expect(last).toBe(429);
  });
});

describe('two devices through the store', () => {
  async function mount() {
    let api!: ReturnType<typeof useStore>;
    function Probe() {
      api = useStore();
      return null;
    }
    const kv = new MemoryKV();
    const root = createRoot(document.createElement('div'));
    const wrap = (c: ReactNode) => <StoreProvider kvFactory={async () => kv}>{c}</StoreProvider>;
    await act(async () => root.render(wrap(<Probe />)));
    await act(async () => new Promise((r) => setTimeout(r, 20)));
    return { get: () => api, kv, unmount: () => root.unmount() };
  }
  const edition = EditionSchema.parse(sampleEditionRaw());
  const [concept, dsa] = edition.sections;

  it('converges, keeps deletions and sums activity without double counting', async () => {
    const lap = await mount();
    const phone = await mount();
    await act(async () => {
      lap.get().markDone(edition.date, concept!);
      lap.get().toggleBookmark(edition.date, dsa!);
      phone.get().markDone(edition.date, dsa!);
    });
    // lap → relay → phone → relay → lap, then once more to check stability
    let relay = lap.get().syncDoc();
    await act(async () => void phone.get().applySyncDoc(relay));
    relay = phone.get().syncDoc();
    await act(async () => void lap.get().applySyncDoc(relay));
    expect(stable(lap.get().syncDoc().progress)).toBe(stable(phone.get().syncDoc().progress));
    expect(phone.get().data.bookmarks[`${edition.date}/${dsa!.id}`]).toBeDefined();
    const today = Object.keys(lap.get().data.activity)[0]!;
    expect(lap.get().data.activity[today]!.done).toBe(2);
    expect(phone.get().data.activity[today]!.done).toBe(2);
    let changed = true;
    await act(async () => void (changed = lap.get().applySyncDoc(phone.get().syncDoc())));
    expect(changed).toBe(false);

    // Removing the bookmark on the phone removes it on the laptop too.
    await act(async () => phone.get().toggleBookmark(edition.date, dsa!));
    await act(async () => void lap.get().applySyncDoc(phone.get().syncDoc()));
    expect(lap.get().data.bookmarks[`${edition.date}/${dsa!.id}`]).toBeUndefined();
    // …and it's persisted, not just in memory.
    await act(async () => new Promise((r) => setTimeout(r, 20)));
    expect(await lap.kv.get('bookmarks', `${edition.date}/${dsa!.id}`)).toBeUndefined();
    expect(await lap.kv.get('meta', 'tombstones')).toBeDefined();
    lap.unmount();
    phone.unmount();
  });

  it("lets a joining device take the other device's preferences", async () => {
    const lap = await mount();
    const phone = await mount();
    await act(async () => lap.get().setPrefs({ name: 'Lap', minutes: 25 }));
    await new Promise((r) => setTimeout(r, 5));
    await act(async () => phone.get().setPrefs({ onboarded: true })); // newer, but only defaults
    await act(async () => void phone.get().applySyncDoc(lap.get().syncDoc(), { preferRemotePrefs: true }));
    expect(phone.get().data.prefs).toMatchObject({ name: 'Lap', minutes: 25 });
    // Without the flag, the newer local change wins as usual.
    await act(async () => phone.get().setPrefs({ name: 'Phone' }));
    await act(async () => void lap.get().applySyncDoc(phone.get().syncDoc()));
    expect(lap.get().data.prefs.name).toBe('Phone');
    lap.unmount();
    phone.unmount();
  });
});
