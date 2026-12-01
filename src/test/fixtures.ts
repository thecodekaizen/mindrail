import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function sampleEditionRaw(): Record<string, unknown> & { sections: Record<string, unknown>[] } {
  return JSON.parse(readFileSync(resolve(import.meta.dirname, '../../content/editions/2026/12/01/edition.json'), 'utf8'));
}
