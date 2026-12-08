import { describe, expect, it } from 'vitest';
import { checkCurriculum, findCycle, type Curriculum } from '../lib/curriculum';
import { EditionSchema, type Edition } from '../lib/schema';
import { CONTENT, CURRICULUM_FROM, conceptsCovered, curriculumChecks, loadCurriculum, type Report } from '../../scripts/lib/repo';
import { sampleEditionRaw } from './fixtures';

const fresh = (): Report => ({ errors: [], warnings: [] });

const concept = (id: string, prerequisites: string[] = [], extra: Partial<Curriculum['concepts'][number]> = {}) => ({
  id,
  title: id,
  summary: 'a concept used only by this test',
  domain: 'dsa' as const,
  difficulty: 1,
  prerequisites,
  objectives: [{ id: `${id}-o`, verb: 'explain' as const, statement: 'explain this concept well' }],
  interview: 'high' as const,
  production: 'low' as const,
  related: [],
  patterns: [],
  ...extra,
});

const graph = (concepts: ReturnType<typeof concept>[], order = concepts.map((c) => c.id)): Curriculum => ({
  version: '1',
  concepts,
  tracks: [{ id: 't', title: 't', description: 't', priority: 1, status: 'active' }],
  paths: [{ id: 'p', title: 'p', description: 'p', trackIds: ['t'], conceptIds: order, assumes: [] }],
});

describe('curriculum graph', () => {
  it('ships a valid graph and legacy map', () => {
    const r = fresh();
    const cx = loadCurriculum(CONTENT, r);
    expect(r.errors).toEqual([]);
    expect(cx?.curriculum.concepts.length).toBeGreaterThan(40);
  });

  it('accepts a well-ordered graph', () => {
    expect(checkCurriculum(graph([concept('a'), concept('b', ['a'])]))).toEqual([]);
  });

  it('finds prerequisite cycles', () => {
    const cs = [concept('a', ['c']), concept('b', ['a']), concept('c', ['b'])];
    expect(findCycle(cs)).toEqual(['a', 'c', 'b', 'a']);
    expect(checkCurriculum(graph(cs)).join('\n')).toMatch(/prerequisite cycle/);
  });

  it('reports unknown references and duplicate ids', () => {
    const errors = checkCurriculum(graph([concept('a', ['zzz'], { related: ['nope'], patterns: ['not-a-pattern'] }), concept('a')])).join('\n');
    expect(errors).toMatch(/duplicate concept id "a"/);
    expect(errors).toMatch(/unknown prerequisite "zzz"/);
    expect(errors).toMatch(/unknown related concept "nope"/);
    expect(errors).toMatch(/unknown pattern "not-a-pattern"/);
  });

  it('rejects a path that teaches a concept before its prerequisite', () => {
    const errors = checkCurriculum(graph([concept('a'), concept('b', ['a'])], ['b', 'a']));
    expect(errors.join('\n')).toMatch(/"b" comes before its prerequisite "a"/);
  });
});

describe('edition curriculum links', () => {
  const cx = loadCurriculum(CONTENT, fresh())!;
  const edition = (date: string, patch: (raw: ReturnType<typeof sampleEditionRaw>) => void = () => {}): Edition => {
    const raw = sampleEditionRaw();
    raw.date = date;
    raw.publishedAt = `${date}T16:30:00.000Z`;
    patch(raw);
    return EditionSchema.parse(raw) as Edition;
  };
  const linkAll = (ids: string[]) => (raw: ReturnType<typeof sampleEditionRaw>) => {
    for (const s of raw.sections) s.conceptIds = ids;
  };
  const before = edition('2026-12-09', linkAll(['dsa-hashing']));

  it('does not require links before the cutover', () => {
    const r = fresh();
    curriculumChecks(edition('2026-12-09'), 'old', cx, [], r);
    expect(r.errors).toEqual([]);
  });

  it('requires conceptIds and buildsOn from the cutover', () => {
    const r = fresh();
    curriculumChecks(edition(CURRICULUM_FROM), 'new', cx, [before], r);
    expect(r.errors.join('\n')).toMatch(/need "conceptIds"/);
    expect(r.errors.join('\n')).toMatch(/needs "buildsOn"/);
  });

  it('passes a linked edition that builds on an earlier one', () => {
    const r = fresh();
    const ed = edition(CURRICULUM_FROM, (raw) => {
      linkAll(['dsa-sliding-window'])(raw);
      raw.buildsOn = ['dsa-hashing'];
    });
    curriculumChecks(ed, 'new', cx, [before], r);
    expect(r.errors).toEqual([]);
    // dsa-two-pointers, the other prerequisite, has not appeared yet.
    expect(r.warnings.join('\n')).toMatch(/before its prerequisites dsa-two-pointers/);
  });

  it('rejects unknown concepts, foreign objectives and unseen buildsOn', () => {
    const r = fresh();
    const ed = edition(CURRICULUM_FROM, (raw) => {
      linkAll(['dsa-hashing'])(raw);
      raw.sections[0]!.conceptIds = ['not-a-concept'];
      raw.sections[1]!.objectiveIds = ['ds-raft-commit'];
      raw.buildsOn = ['ds-consensus-raft'];
    });
    curriculumChecks(ed, 'new', cx, [before], r);
    const errors = r.errors.join('\n');
    expect(errors).toMatch(/unknown concept "not-a-concept"/);
    expect(errors).toMatch(/objective "ds-raft-commit" is not an objective/);
    expect(errors).toMatch(/buildsOn "ds-consensus-raft" has not appeared/);
  });

  it('counts legacy-mapped sections as covered', () => {
    const ed = edition('2026-12-01', (raw) => {
      raw.sections[0]!.id = 'consistent-hashing';
    });
    expect(conceptsCovered(ed, cx).has('ds-consistent-hashing')).toBe(true);
  });
});
