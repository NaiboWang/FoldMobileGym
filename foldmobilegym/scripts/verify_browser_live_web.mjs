import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import puppeteer from 'puppeteer';

const base = process.argv[2] || 'http://127.0.0.1:3100/';
const online = process.argv.includes('--online');
let visits = 0;
const site = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (req.url === '/blocked') res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
  if (req.url === '/responsive') visits++;
  res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
    <style>#wide{display:none}@media(min-width:600px){#wide{display:block}#narrow{display:none}}</style>
    <h1 id="wide">Wide layout</h1><h1 id="narrow">Narrow layout</h1>
    <button onclick="this.dataset.clicked='yes'">Try</button>`);
});
site.listen(0, '127.0.0.1');
await once(site, 'listening');
const testUrl = `http://127.0.0.1:${site.address().port}`;
let browser;
try {
  browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1000 });
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__OS__ && window.__FOLDAGENT__));
  await page.evaluate(() => { window.__OS__.locale.setLocale('en'); window.__FOLDAGENT__.setPosture('unfolded'); window.__OS__.openApp('browser'); });
  const app = '[data-app-id="browser"]';
  const frameSelector = `${app} [data-browser-live-frame]`;
  const open = async (value) => {
    const field = await page.waitForFunction(selector => [...document.querySelectorAll(`${selector} input`)]
      .find(element => element.checkVisibility()), {}, app);
    const input = field.asElement();
    await input.click({ clickCount: 3 });
    await input.press('Backspace');
    await input.type(value);
    await input.press('Enter');
  };
  await open(`${testUrl}/responsive`);
  const frame = await (await page.waitForSelector(frameSelector)).contentFrame();
  await frame.waitForSelector('#wide', { visible: true });
  await frame.click('button');
  assert.equal(await frame.$eval('button', el => el.dataset.clicked), 'yes');
  const wide = await frame.evaluate(() => innerWidth);
  await page.evaluate(() => window.__FOLDAGENT__.setPosture('folded'));
  await frame.waitForSelector('#narrow', { visible: true });
  const narrow = await frame.evaluate(() => innerWidth);
  assert.ok(wide >= 600 && narrow < 600);
  assert.equal(await frame.$eval('button', el => el.dataset.clicked), 'yes');
  assert.equal(visits, 1, 'folding resizes the same page instead of reopening it');
  await page.evaluate(() => window.__FOLDAGENT__.setPosture('unfolded'));
  await frame.waitForSelector('#wide', { visible: true });
  assert.equal(visits, 1);
  await open(`${testUrl}/blocked`);
  await page.waitForFunction(url => [...document.querySelectorAll('[data-browser-live-page] a')].some(el => el.href === url), {}, `${testUrl}/blocked`);
  assert.deepEqual(await page.$eval('[data-browser-live-page] a', a => [a.target, a.rel]), ['_blank', 'noopener noreferrer']);
  await open('javascript:alert(1)');
  await page.waitForSelector(`${app} [role="alert"]`, { visible: true });
  assert.equal(await page.$eval(frameSelector, el => el.src), `${testUrl}/blocked`);
  await open('benchmark://qinghe_print');
  await page.waitForSelector('[data-benchmark-page="qinghe_print"]', { visible: true });
  assert.equal(await page.$(frameSelector), null, 'offline task pages are not loaded into the live frame');
  if (online) {
    await open('https://naibowang.github.io/FoldMobileGym/');
    await page.waitForFunction(sel => document.querySelector(sel)?.src.startsWith('https://naibowang.github.io/'), {}, frameSelector);
    const live = await (await page.waitForSelector(frameSelector)).contentFrame();
    await live.waitForSelector('main h1', { visible: true, timeout: 30000 });
    await page.evaluate(() => window.__FOLDAGENT__.setPosture('folded'));
    await live.waitForFunction(() => innerWidth < 600);
    await live.waitForSelector('main h1', { visible: true });
    console.log('Public project site loaded inside the simulator.');
  }
  console.log(`Live browser verified: ${wide}px unfolded, ${narrow}px folded; no reload, blocked-site fallback, URL validation and offline page intact.`);
} finally {
  if (browser) await browser.close();
  site.close();
}
