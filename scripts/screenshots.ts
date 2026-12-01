/**
 * Regenerates the README screenshots in docs/screenshots from a fresh browser profile,
 * so they never contain anyone's name, notes or progress.
 *
 *   npm run screenshots                       # against a local `npm run preview` (port 4173)
 *   npm run screenshots -- https://<your-app>.vercel.app
 *
 * Uses the Chrome already installed on this machine (puppeteer-core downloads nothing).
 * Set CHROME_PATH if it lives somewhere else.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer, { type Page } from 'puppeteer-core';
import { ROOT } from './lib/repo';

const BASE = (process.argv[2] ?? 'http://localhost:4173').replace(/\/$/, '');
const OUT = join(ROOT, 'docs', 'screenshots');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 1 };
const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function clickText(page: Page, selector: string, text: string) {
  const ok = await page.evaluate(
    (sel, t) => {
      const el = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.textContent?.includes(t));
      el?.click();
      return !!el;
    },
    selector,
    text,
  );
  if (!ok) throw new Error(`no ${selector} containing "${text}"`);
  await sleep(400);
}

async function open(page: Page, path: string, theme: 'light' | 'dark') {
  await page.evaluateOnNewDocument((t) => localStorage.setItem('mindrail-theme', t), theme);
  await page.goto(BASE + path, { waitUntil: 'networkidle0' });
  await sleep(600);
}

async function scrollTo(page: Page, selector: string, offset = 80) {
  await page.evaluate(
    (sel, off) => {
      const el = document.querySelector(sel);
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off);
    },
    selector,
    offset,
  );
  await sleep(400);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars'] });
  const shot = async (page: Page, name: string) => {
    await page.screenshot({ path: join(OUT, `${name}.png`) as `${string}.png` });
    console.log(`docs/screenshots/${name}.png`);
  };
  try {
    // One fresh profile; finish onboarding with the defaults (no name).
    const page = await browser.newPage();
    await page.setViewport(DESKTOP);
    await open(page, '/', 'light');
    await clickText(page, 'button', 'Skip, use defaults');

    await open(page, '/', 'light');
    await shot(page, 'today-desktop');

    await open(page, '/read/2026-12-01/consistent-hashing', 'light');
    await scrollTo(page, '.viz, [aria-label*="Hash ring"]', 120);
    await clickText(page, 'button', '+ Add server');
    await shot(page, 'hash-ring');

    await open(page, '/dsa/2026-12-01/longest-unique-substring', 'light');
    await shot(page, 'dsa-challenge');

    await open(page, '/design/2026-12-01/url-shortener', 'light');
    await scrollTo(page, '#architecture');
    await clickText(page, 'button', 'Trace:');
    await shot(page, 'system-design-lab');

    await open(page, '/progress', 'light');
    await shot(page, 'progress');

    await page.setViewport(PHONE);
    await open(page, '/', 'dark');
    await shot(page, 'today-phone-dark');

    await open(page, '/commute', 'light');
    await clickText(page, 'button', 'Continue');
    await shot(page, 'commute-phone');

    await open(page, '/gym/complexity-race', 'dark');
    await page.evaluate(() => (document.querySelector('.answer-grid button') as HTMLElement | null)?.click());
    await sleep(400);
    await shot(page, 'brain-gym-phone');
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
