import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EditionSchema, type Edition } from '../lib/schema';
import { DEFAULT_PREFS, partKey } from '../lib/model';
import { buildCommutePlan } from '../lib/personalize';
import { validateEditionValue, INTERVIEW_MIX_FROM, type Report } from '../../scripts/lib/repo';
import { coverageBrief, practiceCoverage } from '../../scripts/lib/coverage';
import { sampleEditionRaw } from './fixtures';

type Raw = ReturnType<typeof sampleEditionRaw>;

function practiceSections(): Record<string, unknown>[] {
  const file = resolve(import.meta.dirname, '../../automation/samples/interview-sections.json');
  return (JSON.parse(readFileSync(file, 'utf8')) as { sections: Record<string, unknown>[] }).sections;
}

/** Edition No. 1 plus the reference practice sections, dated on the day the mix became required. */
function withPractice(date = INTERVIEW_MIX_FROM): Raw {
  const raw = sampleEditionRaw();
  raw.date = date;
  raw.publishedAt = `${date}T05:30:00+05:30`;
  raw.sections.push(...practiceSections());
  return raw;
}

const validate = (raw: unknown) => {
  const report: Report = { errors: [], warnings: [] };
  validateEditionValue(raw, 'candidate', report);
  return report;
};

describe('practice sections', () => {
  it('accepts the reference samples the daily editor copies from', () => {
    const r = validate(withPractice());
    expect(r.errors).toEqual([]);
  });

  it('rejects a drill pattern outside the catalogue, so coverage stays countable', () => {
    const raw = withPractice();
    const drill = raw.sections.find((s) => s.type === 'drill') as { items: { pattern: string }[] };
    drill.items[0]!.pattern = 'vibes';
    expect(JSON.stringify(EditionSchema.safeParse(raw).error?.issues)).toContain('unknown pattern');
  });

  it('rejects a scenario step without exactly one best move', () => {
    const raw = withPractice();
    const sc = raw.sections.find((s) => s.type === 'scenario') as { steps: { options: { verdict: string }[] }[] };
    sc.steps[0]!.options.forEach((o) => (o.verdict = 'reasonable'));
    expect(EditionSchema.safeParse(raw).error?.issues.map((i) => i.message)).toContain('step needs exactly one "best" option, found 0');
  });

  it('requires the interview mix from the cut-over date, but not before it', () => {
    const raw = sampleEditionRaw();
    raw.date = INTERVIEW_MIX_FROM;
    raw.publishedAt = `${INTERVIEW_MIX_FROM}T05:30:00+05:30`;
    const errors = validate(raw).errors.join('\n');
    expect(errors).toContain('"drill"');
    expect(errors).toContain('"scenario"');
    expect(errors).toContain('"cards"');
    expect(validate(sampleEditionRaw()).errors).toEqual([]);
  });

  it('rejects a pattern drill that drills one pattern over and over', () => {
    const raw = withPractice();
    const drill = raw.sections.find((s) => s.type === 'drill') as { items: { pattern: string }[] };
    drill.items.forEach((it) => (it.pattern = 'sliding-window'));
    expect(validate(raw).errors.join('\n')).toContain('distinct patterns');
  });
});

describe('practice coverage', () => {
  const edition = EditionSchema.parse(withPractice()) as Edition;

  it('counts drilled patterns and puts never-practised ones first', () => {
    const cov = practiceCoverage([edition]);
    const window = cov.dsa.find((r) => r.id === 'sliding-window')!;
    expect(window.count).toBe(2); // the drill item and the problem of the day's "Sliding window"
    expect(window.lastSeen).toBe(INTERVIEW_MIX_FROM);
    expect(cov.dsa[0]!.lastSeen).toBeNull();
    expect(cov.scenarioLastUsed['fde-customer']).toBe(INTERVIEW_MIX_FROM);
  });

  it('names the weekday focus in the brief', () => {
    expect(coverageBrief(practiceCoverage([edition]), '2026-12-08')).toContain('**fde-customer**'); // a Tuesday
  });
});

describe('commute check step', () => {
  it('adds pattern reps that share answer ids with the drill page', () => {
    const edition = EditionSchema.parse(withPractice()) as Edition;
    const check = buildCommutePlan(edition, { ...DEFAULT_PREFS, minutes: 15 }).find((s) => s.kind === 'check');
    const ids = check?.kind === 'check' ? check.quizzes.map((q) => q.id) : [];
    expect(ids).toContain(partKey('drill-dsa-patterns', 'longest-sum-at-most-k'));
    expect(ids.filter((id) => id.startsWith('drill-dsa-patterns--'))).toHaveLength(3);
  });
});
