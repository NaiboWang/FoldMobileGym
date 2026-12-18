import assert from 'node:assert/strict';
import fs from 'node:fs';
import puppeteer from 'puppeteer';

const siteUrl = process.argv[2] || 'http://127.0.0.1:3250/';
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const checks = [];
const defaults = JSON.parse(fs.readFileSync(new URL('../apps/Reddit/data/defaults.json', import.meta.url), 'utf8'));
try {
  await page.goto(siteUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__OS__ && window.__FOLDAGENT__));
  await page.evaluate(() => window.__OS__.locale.setLocale('en'));
  const cases = [
    { app: 'bilibili', route: '/video/BVmg00002349', english: 'New release: a wealthy heiress falls for a delivery rider', chinese: '最新大片上线！霸道千金爱上普通骑手？剧情太离谱笑不活了', labels: ['About', 'Comments', 'Follow', 'watching'] },
    { app: 'redbook', route: '/note/xpctqzmeh', english: 'Finally tried these hearty northeastern dishes on my second visit', chinese: '蹲了好久才轮到这顿东北大份菜，头一回跑去没赶上，第二次总算吃上了', labels: ['Quiet Island'] },
    { app: 'reddit', route: '/post/my_post_1', english: 'Does anyone else suddenly feel like cleaning their room at midnight?', chinese: defaults.posts.my_post_1.title, labels: ["I am already sleepy"] },
  ];
  for (const posture of ['unfolded', 'folded']) {
    await page.evaluate(value => window.__FOLDAGENT__.setPosture(value), posture);
    for (const test of cases) {
      await page.evaluate(({ app, route }) => window.__OS__.openApp(app, route), test);
      const selector = `[data-app-id="${test.app}"]`;
      await page.waitForFunction(({ selector, text }) => document.querySelector(selector)?.innerText.includes(text), { timeout: 20000 }, { selector, text: test.english });
      await page.waitForFunction(({ selector, labels }) => labels.every(label => document.querySelector(selector)?.innerText.includes(label)), { timeout: 10000 }, { selector, labels: test.labels }).catch(async error => { console.log(test.app, await page.$eval(selector, app => app.innerText), await page.evaluate(app => window.__OS__.getAppRoute(app), test.app)); throw error; });
      const englishText = await page.$eval(selector, app => app.innerText);
      assert(!englishText.includes(test.chinese), `${test.app}: original title leaked into English`);
      for (const label of test.labels) assert(englishText.includes(label), `${test.app}: missing ${label}`);
      await page.evaluate(() => window.__OS__.locale.setLocale('zh-Hans'));
      await page.waitForFunction(({ selector, text }) => document.querySelector(selector)?.innerText.includes(text), {}, { selector, text: test.chinese });
      await page.evaluate(() => window.__OS__.locale.setLocale('en'));
      await page.waitForFunction(({ selector, text }) => document.querySelector(selector)?.innerText.includes(text), {}, { selector, text: test.english });
      await page.evaluate(app => window.__OS__.closeApp(app), test.app);
      checks.push(`${posture}/${test.app}: English details, Chinese restoration, English restoration`);
    }
  }
  for (const [query, labels] of [
    ['coinDialog=open', ['1 coin', '2 coins', 'Coin balance:', 'Also like this video']],
    ['menu=true', ['Add to special following', 'Set group', 'Unfollow', 'Cancel']],
  ]) {
    await page.evaluate(query => window.__OS__.openApp('bilibili', `/video/BVmg00002349?tab=intro&${query}`), query);
    await page.waitForFunction(labels => labels.every(label => document.querySelector('[data-app-id="bilibili"]')?.innerText.includes(label)), { timeout: 10000 }, labels);
    checks.push(`folded/bilibili: ${query} English labels`);
    await page.evaluate(() => window.__OS__.closeApp('bilibili'));
  }
  assert.deepEqual(errors, [], 'browser runtime errors');
  console.log(JSON.stringify({ passed: checks.length, checks, errors }, null, 2));
} finally {
  await browser.close();
}
