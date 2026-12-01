import { describe, expect, it } from 'vitest';
import { EditionSchema } from '../lib/schema';
import { sampleEditionRaw } from './fixtures';

describe('edition schema', () => {
  it('accepts the sample edition', () => {
    const r = EditionSchema.safeParse(sampleEditionRaw());
    expect(r.success).toBe(true);
  });

  it('rejects unknown block types (no arbitrary content reaches the renderer)', () => {
    const raw = sampleEditionRaw();
    (raw.sections[0] as { blocks: unknown[] }).blocks.push({ type: 'html', html: '<script>alert(1)</script>' });
    expect(EditionSchema.safeParse(raw).success).toBe(false);
  });

  it('rejects a quiz whose answer index is out of range', () => {
    const raw = sampleEditionRaw();
    const blocks = (raw.sections[0] as { blocks: { type: string; answer?: number }[] }).blocks;
    blocks.find((b) => b.type === 'quiz')!.answer = 9;
    expect(EditionSchema.safeParse(raw).success).toBe(false);
  });

  it('rejects architecture edges that reference unknown nodes', () => {
    const raw = sampleEditionRaw();
    const lab = raw.sections.find((s) => s.type === 'system-design') as { lab: { edges: { from: string; to: string }[] } };
    lab.lab.edges.push({ from: 'client', to: 'ghost' });
    const r = EditionSchema.safeParse(raw);
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain('unknown node');
  });

  it('rejects duplicate section ids and non-https sources', () => {
    const dup = sampleEditionRaw();
    dup.sections.push({ ...dup.sections[1]! });
    expect(EditionSchema.safeParse(dup).success).toBe(false);

    const http = sampleEditionRaw();
    (http.sections[0] as { sources: { url: string }[] }).sources[0]!.url = 'http://example.com/x';
    expect(EditionSchema.safeParse(http).success).toBe(false);
  });
});
