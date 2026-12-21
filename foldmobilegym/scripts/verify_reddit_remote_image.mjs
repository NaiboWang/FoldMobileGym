/** Reproduce slow, failed and retried post images without contacting a third party. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launchIsolatedBrowser } from './browser_executable.mjs';

const base = process.argv[2] ?? 'http://127.0.0.1:3254/';
const { posts } = JSON.parse(readFileSync(new URL('../apps/Reddit/data/posts.json', import.meta.url), 'utf8'));
const post = posts.find(item => item.id === 'post_1rex963');
assert.ok(post?.image);
// A removed image must not remove the underlying text post or its discussion.
const removed = posts.find(item => item.id === 'post_1rfapv9');
assert.ok(removed?.title && !removed.image && removed.commentsData.length > 0);
const image = '[data-app-id="reddit"] img[src="' + post.image + '"]';
const errorBox = '[data-app-id="reddit"] [data-post-image-unavailable]';
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const browser = await launchIsolatedBrowser();
try {
  for (const scenario of ['slow', 'failed']) {
    const page = await browser.newPage();
    let attempts = 0;
    let online = false;
    await page.setRequestInterception(true);
    page.on('request', async request => {
      const url = request.url();
      try {
        if (url === post.image) {
          attempts++;
          if (scenario === 'slow') await delay(13300);
          else if (!online) return await request.abort('failed');
          return await request.respond({status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="405" height="220"><rect width="405" height="220" fill="navy"/></svg>'});
        }
        if (url.startsWith('http') && new URL(url).origin !== new URL(base).origin) return await request.abort();
        await request.continue();
      } catch { /* page closed while an unrelated lazy request was pending */ }
    });
    await page.goto(base, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => window.__OS__ && window.__FOLDAGENT__);
    await page.evaluate(({ id, scenario }) => {
      window.__OS__.locale.setLocale('en');
      window.__FOLDAGENT__.setPosture(scenario === 'slow' ? 'unfolded' : 'folded');
      window.__OS__.openApp('reddit', '/post/' + id);
    }, {id: post.id, scenario});
    if (scenario === 'failed') {
      await page.waitForSelector(errorBox + ' button', {timeout: 7500});
      assert.equal(await page.$eval(errorBox + ' button', el => el.innerText), 'Retry image');
      await page.evaluate(() => window.__OS__.locale.setLocale('zh-Hans'));
      await page.waitForFunction(sel => document.querySelector(sel)?.innerText.includes('重新加载图片'), {}, errorBox);
      online = true;
      await page.click(errorBox + ' button');
    }
    await page.waitForFunction(sel => document.querySelector(sel)?.naturalWidth === 405, {timeout: 18000}, image);
    assert.equal(await page.$(errorBox), null);
    if (scenario === 'slow') assert.equal(attempts, 1);
    else assert.ok(attempts >= 2 && attempts <= 3);
    console.log(scenario, {attempts, decoded: true});
    // The CDN's 404 bitmap is a valid PNG, so the UI must not request it at all.
    await page.evaluate(id => {
      window.__OS__.closeApp('reddit');
      window.__OS__.openApp('reddit', '/post/' + id);
    }, removed.id);
    await page.waitForFunction(title => document.querySelector('[data-app-id="reddit"]')?.innerText.includes(title), {}, removed.title);
    const visible = await page.evaluate(() => {
      const app = document.querySelector('[data-app-id="reddit"]');
      return [...app.querySelectorAll('img[src*="i.redd.it/"], [data-post-image-unavailable]')]
        .filter(el => el.checkVisibility()).length;
    });
    assert.equal(visible, 0, 'a removed image should leave neither a bitmap nor a retry panel');
    await page.close();
  }
} finally { await browser.close(); }
