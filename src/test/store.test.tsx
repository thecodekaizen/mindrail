import { describe, expect, it } from 'vitest';
import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryKV, openKV } from '../lib/db';
import { BackupSchema } from '../lib/model';
import { StoreProvider, useStore } from '../lib/store';
import { EditionSchema } from '../lib/schema';
import { sampleEditionRaw } from './fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function mount(kvFactory: () => Promise<import('../lib/db').KV>) {
  let api!: ReturnType<typeof useStore>;
  function Probe() {
    api = useStore();
    return null;
  }
  const el = document.createElement('div');
  const root = createRoot(el);
  const wrap = (c: ReactNode) => <StoreProvider kvFactory={kvFactory}>{c}</StoreProvider>;
  await act(async () => root.render(wrap(<Probe />)));
  await act(async () => new Promise((r) => setTimeout(r, 20)));
  return { get: () => api, unmount: () => root.unmount() };
}

const edition = EditionSchema.parse(sampleEditionRaw());
const concept = edition.sections[0]!;
const dsa = edition.sections[1]!;

describe('local store', () => {
  it('persists progress to IndexedDB across a reload', async () => {
    const factory = () => openKV();
    const a = await mount(factory);
    await act(async () => a.get().markDone(edition.date, concept));
    await act(async () => a.get().toggleBookmark(edition.date, dsa));
    await act(async () => new Promise((r) => setTimeout(r, 20)));
    a.unmount();

    const b = await mount(factory);
    expect(b.get().data.progress[`${edition.date}/${concept.id}`]?.status).toBe('done');
    expect(b.get().data.bookmarks[`${edition.date}/${dsa.id}`]).toBeTruthy();
    b.unmount();
  });

  it('never awards XP twice for the same item', async () => {
    const s = await mount(async () => new MemoryKV());
    await act(async () => s.get().markDone(edition.date, concept));
    await act(async () => s.get().markDone(edition.date, concept));
    expect(s.get().data.progress[`${edition.date}/${concept.id}`]?.xp).toBe(20);
    const today = Object.values(s.get().data.activity)[0]!;
    expect(today).toEqual({ xp: 20, done: 1 });
    // a later bonus tops up only the difference
    await act(async () => s.get().markDone(edition.date, dsa, 20));
    await act(async () => s.get().markDone(edition.date, dsa, 20));
    expect(s.get().data.progress[`${edition.date}/${dsa.id}`]?.xp).toBe(40);
    s.unmount();
  });

  it('round-trips export → import and rejects foreign files', async () => {
    const s = await mount(async () => new MemoryKV());
    await act(async () => s.get().setPrefs({ name: 'Ada', minutes: 25 }));
    await act(async () => s.get().saveNote(edition.date, concept, 'ring > mod N'));
    const backup = JSON.parse(JSON.stringify(s.get().exportBackup()));
    expect(BackupSchema.safeParse(backup).success).toBe(true);

    await act(async () => s.get().resetAll());
    expect(s.get().data.prefs.name).toBe('');

    let res!: ReturnType<ReturnType<typeof useStore>['importBackup']>;
    await act(async () => {
      res = s.get().importBackup(backup);
    });
    expect(res.ok).toBe(true);
    expect(s.get().data.prefs.minutes).toBe(25);
    expect(Object.values(s.get().data.notes)[0]?.text).toBe('ring > mod N');

    await act(async () => {
      res = s.get().importBackup({ hello: 'world' });
    });
    expect(res.ok).toBe(false);
    s.unmount();
  });

  it('combines a backup with local data instead of replacing it, and never double-counts', async () => {
    const phone = await mount(async () => new MemoryKV());
    const lap = await mount(async () => new MemoryKV());
    await act(async () => {
      phone.get().markDone(edition.date, concept);
      phone.get().toggleBookmark(edition.date, concept);
      lap.get().markDone(edition.date, dsa);
    });
    const fromPhone = JSON.parse(JSON.stringify(phone.get().exportBackup()));
    let res!: ReturnType<ReturnType<typeof useStore>['importBackup']>;
    await act(async () => void (res = lap.get().importBackup(fromPhone)));
    expect(res).toEqual({ ok: true, added: 1 });
    const today = Object.keys(lap.get().data.activity)[0]!;
    expect(Object.values(lap.get().data.progress).filter((p) => p.status === 'done')).toHaveLength(2);
    expect(lap.get().data.bookmarks[`${edition.date}/${concept.id}`]).toBeDefined();
    expect(lap.get().data.activity[today]!.done).toBe(2);

    // Same file again, then the laptop's file back to the phone: totals stay exact.
    await act(async () => void (res = lap.get().importBackup(fromPhone)));
    expect(res).toEqual({ ok: true, added: 0 });
    expect(lap.get().data.activity[today]!.done).toBe(2);
    await act(async () => phone.get().toggleBookmark(edition.date, concept)); // removed on the phone
    await act(async () => void phone.get().importBackup(JSON.parse(JSON.stringify(lap.get().exportBackup()))));
    expect(phone.get().data.activity[today]!.done).toBe(2);
    expect(phone.get().data.bookmarks[`${edition.date}/${concept.id}`]).toBeUndefined(); // newer removal kept

    // Old (v1) backups still import and combine.
    const v1 = { ...fromPhone, version: 1, data: { ...fromPhone.data, sync: undefined } };
    const fresh = await mount(async () => new MemoryKV());
    await act(async () => void (res = fresh.get().importBackup(v1)));
    expect(res.ok).toBe(true);
    expect(fresh.get().data.activity[today]!.done).toBe(1);
    phone.unmount();
    lap.unmount();
    fresh.unmount();
  });

  it('persists spaced-review outcomes across reload and backup import', async () => {
    const kv = new MemoryKV();
    const s1 = await mount(async () => kv);
    await act(async () => {
      s1.get().markDone(edition.date, concept);
      s1.get().recordReview(edition.date, concept.id, true);
    });
    const key = `${edition.date}/${concept.id}`;
    expect(s1.get().data.reviews[key]).toMatchObject({ stage: 0, streak: 1 });

    await act(async () => {
      s1.get().recordReview(edition.date, concept.id, true);
    });
    expect(s1.get().data.reviews[key]).toMatchObject({ stage: 1, streak: 2 });

    const backup = JSON.parse(JSON.stringify(s1.get().exportBackup()));
    s1.unmount();

    const s2 = await mount(async () => kv);
    expect(s2.get().data.reviews[key]).toMatchObject({ stage: 1, streak: 2 });

    await act(async () => {
      s2.get().recordReview(edition.date, concept.id, false);
    });
    expect(s2.get().data.reviews[key]).toMatchObject({ stage: 0, streak: 0 });
    s2.unmount();

    const imported = await mount(async () => new MemoryKV());
    let res!: ReturnType<ReturnType<typeof useStore>['importBackup']>;
    await act(async () => void (res = imported.get().importBackup(backup)));
    expect(res.ok).toBe(true);
    expect(imported.get().data.reviews[key]).toMatchObject({ stage: 1, streak: 2 });
    imported.unmount();
  });
});
