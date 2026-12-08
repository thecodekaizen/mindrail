/**
 * Prints the practice-coverage brief for the daily editor, or with --summary a one-line
 * account of one edition's practice sections for the run report.
 *   npx tsx scripts/practice-coverage.ts --date 2026-12-08
 *   npx tsx scripts/practice-coverage.ts --date 2026-12-08 --summary
 */
import { CONTENT, curriculumBrief, loadAllEditions, loadCurriculum, type Report } from './lib/repo';
import { coverageBrief, practiceCoverage } from './lib/coverage';

const at = process.argv.indexOf('--date');
const date = at > -1 ? process.argv[at + 1]! : new Date().toISOString().slice(0, 10);
const report: Report = { errors: [], warnings: [] };
const all = loadAllEditions(CONTENT, report);

if (process.argv.includes('--summary')) {
  const e = all.find((x) => x.date === date);
  const parts = (e?.sections ?? []).flatMap((s) => {
    if (s.type === 'drill') return [`${s.domain} drill (${new Set(s.items.map((i) => i.pattern)).size} patterns)`];
    if (s.type === 'scenario') return [`${s.domain} scenario (${s.steps.length} steps)`];
    if (s.type === 'cards') return [`${s.cards.length} cards`];
    return [];
  });
  console.log(`practice: ${parts.length ? parts.join(', ') : 'none'}`);
} else {
  console.log(coverageBrief(practiceCoverage(all.filter((e) => e.date < date)), date));
  const cx = loadCurriculum(CONTENT, report);
  if (cx) console.log(`\n${curriculumBrief(cx, all, date)}`);
}
