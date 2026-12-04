// Screen recordings of the deployed app for the video (real footage, not screenshots).
//   node scripts/record.mjs [clip ...]          clips: dig bedtime proof bib (default: all)
//   BASE=http://127.0.0.1:8787/ node scripts/record.mjs bib   (a local `wrangler dev` instead)
// Drives Chrome with puppeteer-core at 1920×1080 and writes public/clips/<clip>.webm (needs ffmpeg).
// The live dig really runs on the public Worker: it takes 3 to 7 minutes; the video speeds it up and says so.
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE ?? 'https://idea-graveyard.aiagencycr.workers.dev/';
const OUT = resolve('public/clips');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Scroll the page smoothly by `dy` pixels over `ms`. */
const glide = (page, dy, ms = 1600) =>
  page.evaluate(
    (dy, ms) =>
      new Promise((done) => {
        const y0 = window.scrollY;
        const t0 = performance.now();
        const step = (now) => {
          const k = Math.min(1, (now - t0) / ms);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          window.scrollTo(0, y0 + dy * e);
          if (k < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      }),
    dy,
    ms,
  );

const toSel = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return false;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140, behavior: 'smooth' });
  return true;
}, sel);

/** Scroll smoothly until the element whose text includes `text` sits near the top. */
const toText = (page, text, sel = 'h2, h3, div, p, span') => page.evaluate((text, sel) => {
  const el = [...document.querySelectorAll(sel)].reverse().find((e) => e.childElementCount < 4 && (e.textContent ?? '').includes(text));
  if (!el) return false;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 160, behavior: 'smooth' });
  return true;
}, text, sel);

const clickText = async (page, sel, text) => {
  for (const el of await page.$$(sel)) {
    if ((await el.evaluate((e) => e.textContent ?? '')).includes(text)) {
      await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      await wait(700);
      await el.click();
      return true;
    }
  }
  return false;
};

const CLIPS = {
  /** A real live dig: the Bible stories example with Theo as a known rival, from the button to the case. */
  async dig(page) {
    await page.goto(BASE + '#/', { waitUntil: 'networkidle2' });
    await wait(2500);
    if (!(await clickText(page, 'button.chip', 'Theo'))) throw new Error('example chip not found');
    await wait(1500);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await wait(1200);
    await clickText(page, 'button[type=submit]', 'Dig');
    const t0 = Date.now();
    while (!page.url().includes('#/case/') && Date.now() - t0 < 9 * 60_000) {
      await wait(2000);
      // keep the progress list in view as it grows
      await page.evaluate(() => {
        const rows = document.querySelectorAll('li, .step, [role=listitem]');
        rows[rows.length - 1]?.scrollIntoView({ block: 'end', behavior: 'smooth' });
      });
    }
    console.log(`dig took ${Math.round((Date.now() - t0) / 1000)} s, at ${page.url()}`);
    await wait(9000);
  },
  /** The graveyard: verdict over the 3D field, then one death certificate. */
  async bedtime(page) {
    await page.goto(BASE + '#/case/ai-bedtime-stories', { waitUntil: 'networkidle2' });
    await wait(7000);
    await page.goto(BASE + '#/case/ai-bedtime-stories/field', { waitUntil: 'networkidle2' });
    await wait(3000);
    for (const row of await page.$$('button.life-row.gone')) {
      await row.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      await wait(600);
      await row.click();
      await wait(1200);
      if ((await page.$eval('#record-name', (e) => e.textContent).catch(() => '')) === 'bedtime-ai.nokk.io') break;
      await page.click('.drawer-x');
      await wait(400);
    }
    await wait(5000);
    await page.evaluate(() => document.querySelector('.drawer, [role=dialog]')?.scrollBy({ top: 500, behavior: 'smooth' }));
    await wait(5000);
  },
  /** How we know: the AI quote the code caught and threw away. */
  async proof(page) {
    await page.goto(BASE + '#/case/ai-bedtime-stories/proof', { waitUntil: 'networkidle2' });
    await wait(3000);
    if (!(await toText(page, 'The AI was caught'))) throw new Error('caught quote not found');
    await wait(4000);
    await glide(page, 350, 2000);
    await wait(5000);
  },
  /** How they grow: review pace per month next to dated promotion signals. */
  async grow(page) {
    await page.goto(BASE + '#/case/biblicuentos/grow', { waitUntil: 'networkidle2' });
    await wait(2500);
    await toText(page, 'How they grow');
    await wait(2500);
    await glide(page, 520, 2500);
    await wait(6000);
  },
  /** The founder case, chapter by chapter. */
  async bib(page) {
    await page.goto(BASE + '#/case/biblicuentos', { waitUntil: 'networkidle2' });
    await wait(7000);
    await glide(page, 700, 2500);
    await wait(2500);
    for (const [hash, text] of [['stand', 'Where you stand'], ['voice', 'unhappy reviews'], ['plan', 'What to try']]) {
      await page.goto(BASE + '#/case/biblicuentos/' + hash, { waitUntil: 'networkidle2' });
      await wait(1500);
      await toText(page, text);
      await wait(3000);
      await glide(page, 650, 2600);
      await wait(3000);
    }
  },
};

const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CLIPS);
await mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  protocolTimeout: 900000,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--window-size=1920,1080'],
});
try {
  for (const name of want) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.goto(BASE + '#/', { waitUntil: 'networkidle2' });
    const rec = await page.screencast({ path: `${OUT}/${name}.webm` });
    try {
      await CLIPS[name](page);
    } finally {
      await rec.stop();
      await page.close();
    }
    console.log('ok', name);
  }
} finally {
  await browser.close();
}
