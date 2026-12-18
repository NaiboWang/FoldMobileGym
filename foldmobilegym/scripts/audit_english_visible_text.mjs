/** Report visible CJK text on each simulator app's default screen in English mode. */
import { visibleAppIds, reportAudit } from './audit_app_catalog.mjs';
import puppeteer from 'puppeteer';

const siteUrl = process.argv[2] || 'http://127.0.0.1:3100/';
let appIds = [];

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
    for (const appId of appIds) {
      await page.evaluate((id) => window.__OS__.openApp(id), appId);
      try {
        await page.waitForFunction((id) => {
          const app = document.querySelector(`[data-app-id="${id}"]`);
          return app && app.innerText.trim().length > 0 && !app.querySelector('[data-app-launch-splash]');
        }, { timeout: 15000 }, appId);
        await new Promise((resolve) => setTimeout(resolve, 250));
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
          return [...found];
        });
        if (visibleText.length) findings.push({ posture, appId, text: visibleText });
      } catch (error) {
        findings.push({ posture, appId, error: String(error?.message ?? error).split('\n')[0] });
      } finally {
        await page.evaluate((id) => window.__OS__.closeApp(id), appId);
      }
    }
  }
} finally {
  await browser.close();
}

reportAudit({ locale: 'en', postures: ['unfolded', 'folded'], checked: appIds.length * 2, appIds, findings });
if (findings.length) process.exitCode = 1;
