/** Writes content/schemas/edition.schema.json from the zod source of truth (for the AI editor and external tools). */
import { join } from 'node:path';
import { z } from 'zod';
import { EditionSchema } from '../src/lib/schema';
import { CONTENT, writeJsonAtomic } from './lib/repo';

const schema = z.toJSONSchema(EditionSchema, { io: 'input', unrepresentable: 'any' });
writeJsonAtomic(join(CONTENT, 'schemas', 'edition.schema.json'), { $id: 'https://mindrail.app/schemas/edition.schema.json', title: 'MINDRAIL daily edition', ...schema });
console.log('wrote content/schemas/edition.schema.json');
