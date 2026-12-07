/**
 * Prints the practice-coverage brief for the daily editor.
 *   npx tsx scripts/practice-coverage.ts --date 2026-12-08
 */
import { CONTENT, loadAllEditions, type Report } from './lib/repo';
import { coverageBrief, practiceCoverage } from './lib/coverage';

const at = process.argv.indexOf('--date');
const date = at > -1 ? process.argv[at + 1]! : new Date().toISOString().slice(0, 10);
const report: Report = { errors: [], warnings: [] };
const editions = loadAllEditions(CONTENT, report).filter((e) => e.date < date);
console.log(coverageBrief(practiceCoverage(editions), date));
