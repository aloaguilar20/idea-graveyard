// Screenshots of the built app for the video, 1920×1080, from the committed demo cases.
//   (cd .. && npm run build) && node scripts/capture.mjs
// Serves ../dist on a local port (not 4317: Chrome refuses that port) and drives Chrome with puppeteer-core.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const DIST = resolve('../dist');
const OUT = resolve('public/shots');
const PORT = 4399;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const file = join(DIST, path === '/' ? 'index.html' : path);
  if (!file.startsWith(DIST)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(PORT, '127.0.0.1');

const BASE = `http://127.0.0.1:${PORT}/`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Wait for entrance animations (not the endless candle flicker), at most 8 s. */
const settled = (page) =>
  page.evaluate(() =>
    Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 8000)),
    ]),
  );

/** Plain pages: name, hash route, settle time for the 3D field. */
const PAGES = [
  ['landing', '#/', 5000],
  ['bedtime-verdict', '#/case/ai-bedtime-stories', 6000],
  ['bedtime-field', '#/case/ai-bedtime-stories/field', 4000],
  ['bib-verdict', '#/case/biblicuentos', 6000],
  ['bib-stand', '#/case/biblicuentos/stand', 4000],
  ['bib-voice', '#/case/biblicuentos/voice', 4000],
  ['bib-grow', '#/case/biblicuentos/grow', 4000],
  ['bib-plan', '#/case/biblicuentos/plan', 4000],
  ['bib-proof', '#/case/biblicuentos/proof', 4000],
];

await mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  protocolTimeout: 120000,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 });
  for (const [name, hash, settle] of PAGES) {
    await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' });
    await wait(settle);
    await settled(page);
    await wait(500);
    await page.screenshot({ path: `${OUT}/${name}.png` });
    console.log('ok', name);
  }

  // The dig form as a founder fills it: the Biblicuentos example (Theo as a known rival), then my own site.
  await page.goto(BASE + '#/', { waitUntil: 'domcontentloaded' });
  await wait(4000);
  for (const chip of await page.$$('button.chip')) {
    if ((await chip.evaluate((e) => e.textContent ?? '')).includes('Theo')) {
      await chip.click();
      break;
    }
  }
  const url = await page.$('input[placeholder*="https"]:not(#idea)');
  if (!url) throw new Error('product URL input not found');
  await url.type('https://biblicuentos.com');
  await page.evaluate(() => document.querySelector('#new-rival')?.scrollIntoView({ block: 'center' }));
  await wait(800);
  await settled(page);
  await page.screenshot({ path: `${OUT}/dig-steps.png` });
  console.log('ok dig-steps');

  // Death certificate of a closed product with four stitched sources.
  await page.goto(BASE + '#/case/ai-bedtime-stories/field', { waitUntil: 'domcontentloaded' });
  await wait(4000);
  let found = false;
  for (const row of await page.$$('button.life-row.gone')) {
    await row.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await row.click();
    await wait(1500);
    await settled(page);
    if ((await page.$eval('#record-name', (e) => e.textContent)) === 'bedtime-ai.nokk.io') {
      await page.screenshot({ path: `${OUT}/record.png` });
      console.log('ok record');
      found = true;
      break;
    }
    await page.click('.drawer-x');
    await wait(500);
  }
  if (!found) throw new Error('record of bedtime-ai.nokk.io not found');
} finally {
  await browser.close();
  server.close();
}
