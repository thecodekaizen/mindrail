import { describe, expect, it } from 'vitest';
import { validateEditionValue, canonicalUrl, type Report } from '../../scripts/lib/repo';
import { sampleEditionRaw } from './fixtures';

const fresh = (): Report => ({ errors: [], warnings: [] });

describe('pipeline validation', () => {
  it('passes the sample edition, including running the DSA reference solution', () => {
    const r = fresh();
    expect(validateEditionValue(sampleEditionRaw(), 'sample', r)).not.toBeNull();
    expect(r.errors).toEqual([]);
  });

  it('catches test cases that disagree with the reference solution', () => {
    const raw = sampleEditionRaw();
    const dsa = raw.sections.find((s) => s.type === 'dsa') as { problem: { tests: { expected: unknown }[] } };
    dsa.problem.tests[0]!.expected = 99;
    const r = fresh();
    validateEditionValue(raw, 'sample', r);
    expect(r.errors.join('\n')).toMatch(/expected 99/);
  });

  it('accepts the new AI-infrastructure and data-engineering topics and rejects unknown tags', () => {
    const raw = sampleEditionRaw();
    const [first, second] = raw.sections as { tags: string[] }[];
    first!.tags = ['llm-inference', 'stream-processing'];
    let r = fresh();
    validateEditionValue(raw, 'sample', r);
    expect(r.errors).toEqual([]);
    second!.tags = ['kv-cachee'];
    r = fresh();
    validateEditionValue(raw, 'sample', r);
    expect(r.errors.join('\n')).toMatch(/unknown tag "kv-cachee"/);
  });

  it('catches an infinite loop in a solution via timeout', () => {
    const raw = sampleEditionRaw();
    const dsa = raw.sections.find((s) => s.type === 'dsa') as { solution: { code: string } };
    dsa.solution.code = 'function lengthOfLongestSubstring(s) { while (true) {} }';
    const r = fresh();
    validateEditionValue(raw, 'sample', r);
    expect(r.errors.join('\n')).toMatch(/timed out/i);
  }, 20000);

  it('requires briefs to cite sources and rejects future-dated sources', () => {
    const raw = sampleEditionRaw();
    const brief = raw.sections.find((s) => s.type === 'brief') as { sources: { publishedAt: string | null }[] };
    brief.sources[0]!.publishedAt = '2999-01-01';
    const r = fresh();
    validateEditionValue(raw, 'sample', r);
    expect(r.errors.join('\n')).toMatch(/future publication date/);
  });

  it('canonicalises URLs for deduplication', () => {
    expect(canonicalUrl('https://www.example.com/post/?utm_source=x&id=3#top')).toBe('https://example.com/post/?id=3');
  });
});
