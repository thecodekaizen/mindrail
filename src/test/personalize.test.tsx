import { describe, expect, it } from 'vitest';
import { buildCommutePlan, rankSections, byType } from '../lib/personalize';
import { DEFAULT_PREFS } from '../lib/model';
import { EditionSchema } from '../lib/schema';
import { inline } from '../components/RichText';
import { renderToStaticMarkup } from 'react-dom/server';
import { sampleEditionRaw } from './fixtures';

const edition = EditionSchema.parse(sampleEditionRaw());

describe('commute plan', () => {
  it('follows intro → explore → challenge → check → recap', () => {
    const plan = buildCommutePlan(edition, { ...DEFAULT_PREFS, minutes: 15, goal: 'interviews' });
    expect(plan.map((p) => p.kind)).toEqual(['intro', 'explore', 'challenge', 'check', 'recap']);
    expect(plan.reduce((a, p) => a + p.minutes, 0)).toBe(15);
    const challenge = plan[2]!;
    expect(challenge.kind === 'challenge' && challenge.section.type).toBe('dsa');
  });

  it('gives a 10-minute ride something lighter than a DSA problem', () => {
    const plan = buildCommutePlan(edition, { ...DEFAULT_PREFS, minutes: 10 });
    const challenge = plan.find((p) => p.kind === 'challenge')!;
    expect(challenge.kind === 'challenge' && challenge.section.type).not.toBe('dsa');
  });

  it('puts the interactive part in explore, not intro', () => {
    const plan = buildCommutePlan(edition, DEFAULT_PREFS);
    const intro = plan[0]!;
    const explore = plan[1]!;
    expect(intro.kind === 'intro' && intro.blocks.some((b) => b.type === 'visualization')).toBe(false);
    expect(explore.kind === 'explore' && explore.blocks[0]?.type).toBe('visualization');
  });
});

describe('ranking', () => {
  it('puts sections matching interests first', () => {
    const briefs = byType(edition, 'brief');
    const ranked = rankSections(briefs, { ...DEFAULT_PREFS, interests: ['networking'], goal: 'mixed' });
    expect(ranked[0]!.id).toBe('tcp-handshake');
  });
});

describe('inline formatting', () => {
  it('never renders HTML from edition text, and only links https', () => {
    const html = renderToStaticMarkup(<>{inline('<img src=x onerror=alert(1)> **bold** [ok](https://a.dev) [bad](javascript:alert(1))')}</>);
    expect(html).not.toContain('<img');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('href="https://a.dev"');
    expect(html).not.toContain('javascript:');
  });
});
