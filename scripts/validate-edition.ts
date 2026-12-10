/**
 * Validates every edition, the latest pointer, the index and the curriculum graph.
 * Runs before every build, so an invalid edition can never be deployed.
 *   npm run validate                 # whole content tree
 *   npm run validate -- path.json    # one candidate file, checked against the published editions
 */
import { relative } from 'node:path';
import { CONTENT, ROOT, checkManifests, fileForDate, curriculumChecks, loadAllEditions, rebuildChecks, loadCurriculum, readJson, validateEditionValue, type Report } from './lib/repo';

const report: Report = { errors: [], warnings: [] };
const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const cx = loadCurriculum(CONTENT, report);

if (files.length) {
  // Published editions are only history here; their own problems are the full run's job.
  const history = loadAllEditions(CONTENT, { errors: [], warnings: [] });
  for (const f of files) {
    const where = relative(ROOT, f);
    const ed = validateEditionValue(readJson(f), where, report);
    if (ed && cx) {
      curriculumChecks(ed, where, cx, history.filter((h) => h.date !== ed.date), report);
      rebuildChecks(ed, where, cx, report);
    }
  }
} else {
  const editions = loadAllEditions(CONTENT, report);
  if (editions.length === 0) report.errors.push('no valid editions found in content/editions');
  checkManifests(CONTENT, editions, report);
  if (cx)
    for (const ed of editions) {
      const where = relative(ROOT, fileForDate(ed.date));
      curriculumChecks(ed, where, cx, editions, report);
      rebuildChecks(ed, where, cx, report);
    }
  console.log(`checked ${editions.length} edition(s) and ${cx?.curriculum.concepts.length ?? 0} concept(s)`);
}

for (const w of report.warnings) console.warn(`warn  ${w}`);
for (const e of report.errors) console.error(`error ${e}`);
if (report.errors.length) {
  console.error(`\n${report.errors.length} error(s). Nothing was changed.`);
  process.exit(1);
}
console.log('content valid');
