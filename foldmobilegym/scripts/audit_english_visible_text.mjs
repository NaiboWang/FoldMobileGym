/** Report visible CJK text on each simulator app's default screen in English mode. */
import { visibleAppIds, reportAudit } from './audit_app_catalog.mjs';
import puppeteer from 'puppeteer';

const siteUrl = process.argv[2] || 'http://127.0.0.1:3100/';
let appIds = [];
// Read-only direct navigation. Never submit a form or initiate a call/payment.
const extraRoutes = {
  alipay: ['/finance', '/messages', '/my', '/bank-cards'],
  appstore: ['/apps', '/search'],
  bilibili: ['/following', '/me', '/search', '/profile/edit', '/profile/edit/name', '/profile/edit/sign', '/video/BVmg00002349'],
  calendar: ['/todos/new', '/new-event', '/settings', '/search'],
  clock: ['/settings', '/world', '/stopwatch', '/timer'],
  compass: ['/level'],
  contacts: ['/contacts', '/contacts/new', '/settings/contacts'],
  ebay: ['/categories', '/settings', '/cart', '/inbox'],
  file_manager: ['/search', '/settings', '/recent'],
  gallery: ['/favorites', '/search'],
  mail: ['/search', '/compose/to'],
  map: ['/settings', '/search', '/settings/app-display'],
  meituan_waimai: ['/cart', '/me', '/orders'],
  notes: ['/todo', '/folders', '/settings'],
  railway12306: ['/my', '/station-select', '/orders', '/date-select'],
  redbook: ['/me', '/search', '/publish/text', '/note/xpctqzmeh'],
  reddit: ['/inbox', '/me', '/create', '/post/my_post_1'],
  settings: ['/search'],
  sms: ['/new', '/settings', '/settings/free-network-sms', '/settings/advanced', '/settings/5g-message'],
  spotify: ['/search', '/library', '/player', '/settings'],
  taobao: ['/messages', '/cart', '/orders', '/me'],
  tencent_meeting: ['/me', '/schedule', '/contacts'],
  theme_store: ['/ranking'],
  weather: ['/cities', '/settings', '/cities/search'],
  wechat: ['/me', '/contacts', '/discover', '/start-group'],
  wechat_reading: ['/me', '/bookshelf', '/edit-profile'],
  x: ['/search', '/notifications', '/profile', '/compose', '/settings'],
};
const includeRoutes = process.argv.includes('--routes');
let checked = 0;

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
const findings = [];
try {
  await page.goto(siteUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__OS__), { timeout: 30000 });
  await page.evaluate(() => window.__OS__.locale.setLocale('en'));
  await page.waitForSelector('[data-launcher="true"]', { timeout: 30000 });

  appIds = await visibleAppIds(page);
  for (const posture of ['unfolded', 'folded']) {
    await page.evaluate((value) => window.__FOLDAGENT__.setPosture(value), posture);
    for (const appId of appIds) for (const route of [undefined, ...(includeRoutes ? extraRoutes[appId] ?? [] : [])]) {
      checked++;
      await page.evaluate((id, path) => window.__OS__.openApp(id, path), appId, route);
      try {
        await page.waitForFunction((id) => {
          const app = document.querySelector(`[data-app-id="${id}"]`);
          return app && app.innerText.trim().length > 0 && !app.querySelector('[data-app-launch-splash]');
        }, { timeout: 15000 }, appId);
        await new Promise((resolve) => setTimeout(resolve, appId === 'map' ? 1500 : 350));
        const actual = await page.evaluate(id => window.__OS__.getAppRoute(id)?.path, appId);
        const expected = appId === 'contacts' && route === '/settings/contacts' ? '/settings/page/preference_settings' : route;
        if (route && actual?.split('?')[0] !== expected) findings.push({ posture, appId, route, redirected: actual });
        const visibleText = await page.$eval(`[data-app-id="${appId}"]`, (app) => {
          const appRect = app.getBoundingClientRect();
          const viewport = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
          const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
          const found = new Set();
          while (walker.nextNode()) {
            const node = walker.currentNode;
            const text = node.textContent?.trim();
            if (!text || !/[\u3400-\u9fff]/u.test(text)) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const rect of range.getClientRects()) {
              let left = Math.max(rect.left, appRect.left, viewport.left);
              let right = Math.min(rect.right, appRect.right, viewport.right);
              let top = Math.max(rect.top, appRect.top, viewport.top);
              let bottom = Math.min(rect.bottom, appRect.bottom, viewport.bottom);
              let hidden = false;
              for (let parent = node.parentElement; parent && parent !== app.parentElement; parent = parent.parentElement) {
                const style = getComputedStyle(parent);
                if (style.display === 'none' || style.visibility !== 'visible' || Number(style.opacity) === 0) {
                  hidden = true;
                  break;
                }
                const box = parent.getBoundingClientRect();
                if (/(hidden|clip|scroll|auto)/.test(style.overflowX)) {
                  left = Math.max(left, box.left);
                  right = Math.min(right, box.right);
                }
                if (/(hidden|clip|scroll|auto)/.test(style.overflowY)) {
                  top = Math.max(top, box.top);
                  bottom = Math.min(bottom, box.bottom);
                }
              }
              if (!hidden && right - left > 2 && bottom - top > 2) {
                found.add(text.replace(/\s+/gu, ' ').slice(0, 100));
                break;
              }
            }
          }
          for (const field of app.querySelectorAll('input[placeholder],textarea[placeholder]')) {
            if (!field.value && field.checkVisibility() && /[\u3400-\u9fff]/u.test(field.placeholder)) found.add(field.placeholder);
          }
          return [...found];
        });
        if (visibleText.length) findings.push({ posture, appId, route, text: visibleText });
      } catch (error) {
        findings.push({ posture, appId, route, error: String(error?.message ?? error).split('\n')[0] });
      } finally {
        await page.evaluate((id) => window.__OS__.closeApp(id), appId);
      }
    }
  }
} finally {
  await browser.close();
}

reportAudit({ locale: 'en', postures: ['unfolded', 'folded'], checked, appIds, findings });
if (findings.length) process.exitCode = 1;
