/**
 * Validates every edition, the latest pointer and the index.
 * Runs before every build, so an invalid edition can never be deployed.
 *   npm run validate                 # whole content tree
 *   npm run validate -- path.json    # one candidate file
 */
import { relative } from 'node:path';
import { CONTENT, ROOT, checkManifests, loadAllEditions, readJson, validateEditionValue, type Report } from './lib/repo';

const report: Report = { errors: [], warnings: [] };
const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));

if (files.length) {
  for (const f of files) validateEditionValue(readJson(f), relative(ROOT, f), report);
} else {
  const editions = loadAllEditions(CONTENT, report);
  if (editions.length === 0) report.errors.push('no valid editions found in content/editions');
  checkManifests(CONTENT, editions, report);
  console.log(`checked ${editions.length} edition(s)`);
}

for (const w of report.warnings) console.warn(`warn  ${w}`);
for (const e of report.errors) console.error(`error ${e}`);
if (report.errors.length) {
  console.error(`\n${report.errors.length} error(s). Nothing was changed.`);
  process.exit(1);
}
console.log('content valid');
