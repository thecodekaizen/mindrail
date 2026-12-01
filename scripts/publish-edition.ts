/**
 * Publish a validated candidate edition into content/ and refresh the manifests.
 *
 *   npm run publish-edition -- candidate.json [--force] [--commit]
 *   npm run publish-edition -- --reindex
 *
 * Guarantees:
 *  - Validation runs first; on any error nothing on disk changes.
 *  - Never overwrites an existing edition unless --force (re-running with an
 *    identical file is a no-op, so the automation is idempotent per date).
 *  - Writes are atomic (temp file + rename).
 *  - --commit creates a git commit containing only content/ changes. It never pushes.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { CONTENT, ROOT, buildIndex, buildLatest, fileForDate, loadAllEditions, readJson, validateEditionValue, writeJsonAtomic, type Report } from './lib/repo';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const [candidatePath] = args.filter((a) => !a.startsWith('--'));

function fail(report: Report, msg: string): never {
  for (const e of report.errors) console.error(`error ${e}`);
  console.error(msg);
  process.exit(1);
}

const report: Report = { errors: [], warnings: [] };
const existing = loadAllEditions(CONTENT, report);
if (report.errors.length) fail(report, 'Existing content is invalid; fix it before publishing.');

let editions = existing;
let target: string | null = null;

if (candidatePath) {
  const raw = readJson(candidatePath);
  const edition = validateEditionValue(raw, relative(ROOT, candidatePath) || candidatePath, report);
  for (const w of report.warnings) console.warn(`warn  ${w}`);
  if (!edition || report.errors.length) fail(report, 'Candidate rejected. The last valid edition is untouched.');

  target = fileForDate(edition.date);
  if (existsSync(target)) {
    const same = readFileSync(target, 'utf8').trim() === JSON.stringify(edition, null, 2).trim();
    if (same) {
      console.log(`${edition.date} is already published with identical content. Nothing to do.`);
      process.exit(0);
    }
    if (!flags.has('--force')) fail(report, `${relative(ROOT, target)} already exists. Use --force to replace it.`);
  }
  const others = existing.filter((e) => e.date !== edition.date);
  const clash = others.find((e) => e.editionNumber === edition.editionNumber);
  if (clash) fail(report, `edition number ${edition.editionNumber} is already used by ${clash.date}`);
  const before = others.filter((e) => e.date < edition.date).at(-1);
  const after = others.find((e) => e.date > edition.date);
  if ((before && before.editionNumber >= edition.editionNumber) || (after && after.editionNumber <= edition.editionNumber))
    fail(report, `edition number ${edition.editionNumber} is out of order for ${edition.date}`);

  writeJsonAtomic(target, edition);
  editions = [...others, edition].sort((a, b) => a.date.localeCompare(b.date));
  console.log(`wrote ${relative(ROOT, target)}`);
} else if (!flags.has('--reindex')) {
  console.error('usage: publish-edition <candidate.json> [--force] [--commit] | --reindex');
  process.exit(2);
}

const latest = buildLatest(editions);
writeJsonAtomic(join(CONTENT, 'editions', 'index.json'), buildIndex(editions));
if (latest) writeJsonAtomic(join(CONTENT, 'latest.json'), latest);
console.log(`index: ${editions.length} edition(s); latest → ${latest?.date ?? 'none'}`);

if (flags.has('--commit') && target) {
  const ed = editions.find((e) => fileForDate(e.date) === target)!;
  execFileSync('git', ['add', 'content'], { cwd: ROOT, stdio: 'inherit' });
  const staged = execFileSync('git', ['diff', '--cached', '--name-only'], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (!staged) console.log('no content changes to commit');
  else {
    try {
      // Bounded: commit signing that waits for an interactive approval must not hang an unattended run.
      execFileSync('git', ['commit', '-m', `edition: ${ed.date} No. ${ed.editionNumber}: ${ed.headline}`, '--', 'content'], { cwd: ROOT, stdio: 'inherit', timeout: 120_000 });
      console.log('committed (not pushed)');
    } catch (e) {
      console.error(`git commit failed or timed out (${(e as Error).message}). The edition is written to disk; commit it by hand. If commits are signed, make sure the signing agent can sign without a prompt during scheduled runs.`);
      process.exit(1);
    }
  }
}
