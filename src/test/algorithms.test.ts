import { describe, expect, it } from 'vitest';
import { traceLongestUnique } from '../visualizations/slidingWindowTrace';
import { assign, buildRing, modN } from '../visualizations/ring';
import { capacity, formatBytes } from '../features/design/capacity';
import { binaryRounds, complexityRounds, memorySequence, patternRounds } from '../features/gym/games/generators';
import { mulberry32 } from '../lib/rng';
import { sampleEditionRaw } from './fixtures';
import { EditionSchema } from '../lib/schema';

describe('sliding window trace', () => {
  const dsa = EditionSchema.parse(sampleEditionRaw()).sections.find((s) => s.type === 'dsa')!;
  it.each(dsa.type === 'dsa' ? dsa.problem.tests : [])('agrees with the edition tests: $args', (t) => {
    const frames = traceLongestUnique(t.args[0] as string);
    expect(frames.at(-1)!.best).toBe(t.expected);
  });

  it('records the stale-index case without moving start backwards', () => {
    const frames = traceLongestUnique('abba');
    const stale = frames.find((f) => f.action === 'stale')!;
    expect(stale.start).toBe(2);
    expect(frames.every((f, i) => i === 0 || f.start >= frames[i - 1]!.start)).toBe(true);
  });
});

describe('hash ring', () => {
  const keys = Array.from({ length: 400 }, (_, i) => `key-${i}`);
  const servers = ['a', 'b', 'c', 'd'];

  it('only moves keys onto the new server when one is added', () => {
    const before = assign(buildRing(servers, 32), keys);
    const after = assign(buildRing([...servers, 'e'], 32), keys);
    const moved = keys.filter((k) => before[k] !== after[k]);
    expect(moved.every((k) => after[k] === 'e')).toBe(true);
    expect(moved.length / keys.length).toBeLessThan(0.35);
  });

  it('moves far fewer keys than mod-N', () => {
    const ring = keys.filter((k) => assign(buildRing(servers, 32), [k])[k] !== assign(buildRing([...servers, 'e'], 32), [k])[k]).length;
    const mod = keys.filter((k) => modN([k], servers)[k] !== modN([k], [...servers, 'e'])[k]).length;
    expect(mod).toBeGreaterThan(ring * 2);
  });
});

describe('capacity', () => {
  it('matches the URL shortener back-of-envelope numbers', () => {
    const c = capacity({ writesPerDay: 1e8, readWriteRatio: 100, bytesPerRecord: 500, retentionYears: 5, peakFactor: 3 });
    expect(Math.round(c.writeQps)).toBe(1157);
    expect(Math.round(c.readQps)).toBe(115741);
    expect(c.records).toBe(1.825e11);
    expect(formatBytes(c.bytes)).toBe('91.3 TB');
  });
});

describe('game generators', () => {
  for (const [name, make] of [
    ['complexity', complexityRounds],
    ['binary', binaryRounds],
    ['pattern', patternRounds],
  ] as const) {
    it(`${name}: valid, unique options and deterministic per seed`, () => {
      const a = make(mulberry32(42), 6);
      const b = make(mulberry32(42), 6);
      expect(a).toEqual(b);
      for (const r of a) {
        expect(new Set(r.options).size).toBe(r.options.length);
        expect(r.answer).toBeGreaterThanOrEqual(0);
        expect(r.options.length).toBeGreaterThanOrEqual(2);
      }
    });
  }

  it('binary answers are arithmetically right', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (const r of binaryRounds(mulberry32(seed), 10)) {
        const shown = r.display!;
        const ans = r.options[r.answer]!;
        const value = (s: string) => (s.startsWith('0x') ? parseInt(s.slice(2), 16) : r.prompt.startsWith('Binary') && s === shown ? parseInt(s, 2) : r.prompt.endsWith('binary') && s === ans ? parseInt(s, 2) : Number(s));
        expect(value(shown)).toBe(value(ans));
      }
    }
  });

  it('memory sequences never repeat a tile back-to-back', () => {
    const seq = memorySequence(mulberry32(7), 12);
    expect(seq.every((c, i) => i === 0 || c !== seq[i - 1])).toBe(true);
  });
});
