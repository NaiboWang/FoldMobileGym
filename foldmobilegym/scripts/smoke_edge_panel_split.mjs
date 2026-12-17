import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1100 });
  await page.goto(process.argv[2] ?? 'http://127.0.0.1:3100/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.__OS__ && window.__FOLDAGENT__, { timeout: 90000 });
  await page.evaluate(() => {
    window.__FOLDAGENT__.setPosture('unfolded');
    window.__OS__.launchApp('calculator');
  });

  const icon = app => `[data-edge-app-id="${app}"]`;
  const openPanel = async () => {
    await page.locator('.foldagent-edge-handle').click();
    await page.waitForSelector('.foldagent-edge-panel', { visible: true });
  };
  const center = selector => page.$eval(selector, el => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  });
  const drag = async (app, side) => {
    const start = await center(icon(app));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x - 220, start.y - 100, { steps: 12 });
    await page.waitForSelector('.foldagent-split-drop-overlay', { visible: true });
    const end = side ? await center(`.foldagent-split-drop-${side}`) : { x: 10, y: 10 };
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await page.mouse.up();
    await page.waitForSelector('.foldagent-split-drop-overlay', { hidden: true });
  };
  const taskIds = () => page.evaluate(() => Object.fromEntries(
    window.__OS__.state.tasks.map(task => [task.rootAppId, task.taskId])
  ));
  const checkPane = async (app, pane) => {
    await page.waitForSelector(`[data-app-id="${app}"][data-foldagent-pane="${pane}"]`, { visible: true });
  };

  await checkPane('calculator', 'fullscreen');
  await openPanel();
  const before = await taskIds();
  assert.equal(before.wechat, undefined);
  await drag('wechat', null);
  assert.deepEqual(await taskIds(), before);
  await checkPane('calculator', 'fullscreen');

  await drag('wechat', 'secondary');
  await checkPane('calculator', 'primary');
  await checkPane('wechat', 'secondary');
  await openPanel();
  assert.equal(await page.$eval(icon('wechat'), el => el.draggable), false);
  assert.equal((await taskIds()).alipay, undefined);
  await drag('alipay', 'primary');
  await checkPane('alipay', 'tertiary');
  await openPanel();
  assert.equal(await page.$('.foldagent-edge-app[draggable="true"]'), null);

  // A click still opens the app normally. Dragging a background task keeps its identity.
  await page.click(icon('ebay'));
  await checkPane('ebay', 'fullscreen');
  const existing = await taskIds();
  await openPanel();
  assert.equal(await page.$eval(icon('ebay'), el => el.draggable), false);
  await drag('wechat', 'primary');
  await checkPane('wechat', 'primary');
  await checkPane('ebay', 'secondary');
  assert.deepEqual(await taskIds(), existing);
  console.log('Edge panel split drag passed');
} finally {
  await browser.close();
}
