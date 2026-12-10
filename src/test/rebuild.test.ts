import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EditionSchema, type Edition } from '../lib/schema';
import { CONTENT, REBUILD_FROM, curriculumBrief, curriculumChecks, loadCurriculum, rebuildChecks, validateEditionValue, type Report } from '../../scripts/lib/repo';
import { sampleEditionRaw } from './fixtures';

type Raw = ReturnType<typeof sampleEditionRaw>;
type Section = Raw['sections'][number];

const fresh = (): Report => ({ errors: [], warnings: [] });
const cx = loadCurriculum(CONTENT, fresh())!;

function practice(type: string): Section {
  const file = resolve(import.meta.dirname, '../../automation/samples/interview-sections.json');
  const sections = (JSON.parse(readFileSync(file, 'utf8')) as { sections: Section[] }).sections;
  return structuredClone(sections.find((s) => s.type === type)!);
}

/** A weekday edition that meets every rebuild-mode rule: easy concepts, words first, commute-sized. */
function rebuildRaw(date = REBUILD_FROM): Raw {
  const raw = sampleEditionRaw();
  raw.date = date;
  raw.publishedAt = `${date}T16:30:00.000Z`;
  const pick = (type: string) => structuredClone(raw.sections.find((s) => s.type === type)!);
  const concept = pick('concept') as { blocks: unknown[] };
  concept.blocks.unshift({
    type: 'terms',
    items: ['array', 'index', 'hash map', 'lookup'].map((term) => ({ term, definition: `what ${term} means, in plain words` })),
  });
  const drill = practice('drill') as { items: { id: string; pattern: string }[] };
  drill.items = drill.items.slice(0, 5);
  ['sliding-window', 'prefix-sum', 'hashing', 'two-pointers', 'intervals'].forEach((p, i) => (drill.items[i]!.pattern = p));
  raw.sections = [concept as Section, pick('dsa'), pick('system-design'), pick('brief'), pick('game'), drill as Section, practice('cards')];
  for (const s of raw.sections) s.conceptIds = ['dsa-hashing'];
  raw.buildsOn = ['dsa-hashing'];
  return raw;
}

const before = (() => {
  const raw = sampleEditionRaw();
  for (const s of raw.sections) s.conceptIds = ['dsa-hashing'];
  return EditionSchema.parse(raw) as Edition;
})();

function check(raw: Raw): Report {
  const r = fresh();
  const ed = validateEditionValue(raw, 'candidate', r);
  if (ed) (curriculumChecks(ed, 'candidate', cx, [before], r), rebuildChecks(ed, 'candidate', cx, r));
  return r;
}

/** A copy under a new id, so only the rule under test fails. */
const dup = <T extends object>(x: T, id: string): T => ({ ...structuredClone(x), id });

const errorsOf = (patch: (raw: Raw) => void, date?: string) => {
  const raw = rebuildRaw(date);
  patch(raw);
  return check(raw).errors.join('\n');
};

describe('rebuild mode', () => {
  it('accepts an easy, words-first, commute-sized edition without a scenario', () => {
    expect(check(rebuildRaw()).errors).toEqual([]);
  });

  it('rejects a concept above the level ceiling', () => {
    expect(errorsOf((raw) => (raw.sections[1]!.conceptIds = ['be-caching']))).toContain('"be-caching" is difficulty 3');
  });

  it('requires the concept section to open with enough terms', () => {
    expect(errorsOf((raw) => (raw.sections[0] as { blocks: unknown[] }).blocks.shift())).toContain('open with a "terms" block');
  });

  it('keeps drills short and on-level', () => {
    const drill = (raw: Raw) => raw.sections.find((s) => s.type === 'drill') as { items: { id: string; pattern: string }[] };
    expect(errorsOf((raw) => (drill(raw).items[0]!.pattern = 'trie'))).toContain('"trie" is above the rebuild level');
    expect(errorsOf((raw) => (drill(raw).items[0]!.pattern = 'union-find'))).toContain('"union-find" is above the rebuild level');
    expect(errorsOf((raw) => drill(raw).items.push(dup(drill(raw).items[0]!, 'extra-a'), dup(drill(raw).items[1]!, 'extra-b')))).toContain('at most 6');
  });

  it('allows one brief, one game, and tech radar only on Sundays', () => {
    const sample = sampleEditionRaw();
    const radar = () => structuredClone(sample.sections.find((s) => s.type === 'tech-radar')!);
    expect(errorsOf((raw) => raw.sections.push(dup(raw.sections[3]!, 'brief-b')))).toContain('2 briefs');
    expect(errorsOf((raw) => raw.sections.push(dup(raw.sections[4]!, 'game-b')))).toContain('2 games');
    expect(errorsOf((raw) => raw.sections.push(radar()))).toContain('Sundays only');
    expect(errorsOf((raw) => raw.sections.push(radar()), '2026-12-13')).not.toContain('Sundays only');
  });

  it('does not apply before the cut-over date', () => {
    const r = fresh();
    rebuildChecks(before, 'old', cx, r);
    expect(r.errors).toEqual([]);
  });

  it('restarts "ready to teach next" from the cut-over, within the ceiling', () => {
    const brief = curriculumBrief(cx, [before], REBUILD_FROM);
    const ready = brief.split('\n').find((l) => l.includes('Ready to teach next'))!;
    expect(ready).toContain('`dsa-complexity`');
    expect(ready).not.toMatch(/`(be-caching|aiinf-[\w-]+)`/);
  });
});
