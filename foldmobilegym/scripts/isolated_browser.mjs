/** Local-only, opt-in independent Chromium sessions. Does not rewrite website headers. */
import crypto from 'node:crypto';
import { launchIsolatedBrowser } from './browser_executable.mjs';

export function checkedWebUrl(value, serverOrigin) {
  if (typeof value !== 'string' || value.length > 4096 || !/^https?:\/\//i.test(value) || /[\s\\\x00-\x1f]/.test(value)) throw Error('Invalid web address');
  const url = new URL(value);
  if (url.username || url.password || (url.port === new URL(serverOrigin).port)) throw Error('Address not available in isolated browsing');
  return url.href;
}
const bounded = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
export function validateBrowserCommand(command, viewport) {
  if (!command || typeof command !== 'object') throw Error('Invalid command');
  if (command.type === 'click' && bounded(command.x, 0, viewport.width) && bounded(command.y, 0, viewport.height)) return;
  if (command.type === 'wheel' && bounded(command.x, 0, viewport.width) && bounded(command.y, 0, viewport.height)
      && bounded(command.deltaY, -2000, 2000) && bounded(command.deltaX ?? 0, -2000, 2000)) return;
  if (command.type === 'text' && typeof command.text === 'string' && command.text.length <= 4096) return;
  if (command.type === 'key' && /^(Enter|Tab|Backspace|Delete|Escape|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|PageUp|PageDown|Control\+A|Meta\+A)$/.test(command.key)) return;
  if (['back', 'forward', 'reload'].includes(command.type)) return;
  throw Error('Unsupported command');
}

export function isolatedBrowserPlugin({ launch } = {}) {
  let browserPromise;
  let creating = 0;
  const sessions = new Map();
  const token = crypto.randomBytes(32).toString('hex');
  let sweeper;
  async function browser() {
    if (!browserPromise) {
      const starting = Promise.resolve().then(launch ?? launchIsolatedBrowser);
      browserPromise = starting;
      const reset = () => { if (browserPromise === starting) browserPromise = null; };
      starting.then(instance => instance.once?.('disconnected', reset), reset);
    }
    return browserPromise;
  }
  async function closeSession(id) {
    const session = sessions.get(id);
    sessions.delete(id);
    if (session) await session.context.close().catch(() => {});
  }
  async function close() {
    clearInterval(sweeper);
    await Promise.all([...sessions.keys()].map(closeSession));
    if (browserPromise) { const b = await browserPromise.catch(() => null); await b?.close(); browserPromise = null; }
  }
  const send = (res, status, body) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(JSON.stringify(body));
  };
  async function body(req) {
    let value = '';
    for await (const chunk of req) { value += chunk; if (Buffer.byteLength(value) > 16384) throw Error('Request too large'); }
    return JSON.parse(value || '{}');
  }
  async function serialize(s, task) {
    const pending = s.queue.then(task);
    s.queue = pending.catch(() => {});
    return pending;
  }
  async function snapshot(s) {
    const image = await s.page.screenshot({ type: 'jpeg', quality: 75, encoding: 'base64' });
    const url = s.page.url();
    const history = await s.cdp.send('Page.getNavigationHistory');
    const canGoBack = history.currentIndex > 0 && history.entries[history.currentIndex - 1]?.url !== 'about:blank';
    const canGoForward = history.currentIndex + 1 < history.entries.length;
    return { image, canGoBack, canGoForward, url: /^https?:/.test(url) ? url : '', title: await s.page.title(), ...s.viewport };
  }
  async function middleware(req, res, next) {
    if (!req.url?.startsWith('/api/browser-session/')) return next();
    // A remote visitor or DNS-rebinding host must not control the local browser.
    const peer = req.socket.remoteAddress;
    const host = req.headers.host || '';
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer) || !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) return send(res, 403, { error: 'Local browser sessions only' });
    const origin = `http://${host}`;
    if (req.headers.origin && req.headers.origin !== origin) return send(res, 403, { error: 'Origin rejected' });
    if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return send(res, 403, { error: 'Origin rejected' });
    if (req.url === '/api/browser-session/capabilities' && req.method === 'GET') return send(res, 200, { token });
    if (req.headers['x-browser-token'] !== token || req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) return send(res, 403, { error: 'Request rejected' });
    try {
      const input = await body(req);
      const action = req.url.slice('/api/browser-session/'.length);
      if (action === 'create') {
        if (sessions.size + creating >= 4) return send(res, 429, { error: 'Close another browser session first' });
        if (!bounded(input.width, 240, 1600) || !bounded(input.height, 200, 1800)) throw Error('Invalid viewport');
        const url = checkedWebUrl(input.url, origin);
        creating++;
        let context;
        try {
          context = await (await browser()).createBrowserContext();
        } catch {
          creating--;
          console.warn('[Browser] Could not start a local browser session. Check Chrome or Edge on the Vite host and FOLDAGENT_BROWSER_PATH.');
          return send(res, 503, { error: 'Local browser unavailable' });
        }
        let page;
        try {
          page = await context.newPage();
          // The isolated site has no access to simulator APIs, profile or cookies.
          await page.setRequestInterception(true);
          page.on('request', request => {
            try {
              const target = new URL(request.url());
              const simulatorHost = target.port === new URL(origin).port;
              if (simulatorHost || !['http:', 'https:', 'data:', 'blob:'].includes(target.protocol)) void request.abort().catch(() => {});
              else void request.continue().catch(() => {});
            } catch { void request.abort().catch(() => {}); }
          });
          context.on('targetcreated', async target => { if (target.type() === 'page') { const popup = await target.page(); if (popup !== page) await popup?.close(); } });
          const viewport = { width: Math.min(1600, Math.max(240, Math.round(input.width || 400))), height: Math.min(1800, Math.max(200, Math.round(input.height || 700))) };
          await page.setViewport(viewport);
          const id = crypto.randomUUID();
          const cdp = await page.createCDPSession();
          const session = { page, cdp, context, viewport, touched: Date.now(), queue: Promise.resolve() };
          sessions.set(id, session);
          // Return the handle promptly so a slow site cannot leak an unowned context.
          session.queue = page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
          return send(res, 200, { id });
        } catch (error) { await context.close(); throw error; } finally { creating--; }
      }
      const s = sessions.get(input.id);
      if (!s) return send(res, 404, { error: 'Session expired' });
      s.touched = Date.now();
      if (action === 'close') { await closeSession(input.id); return send(res, 200, { closed: true }); }
      const result = await serialize(s, async () => {
        if (action === 'resize') {
          if (!bounded(input.width, 240, 1600) || !bounded(input.height, 200, 1800)) throw Error('Invalid viewport');
          s.viewport = { width: Math.round(input.width), height: Math.round(input.height) };
          await s.page.setViewport(s.viewport);
          return { resized: true };
        }
        if (action === 'frame') return snapshot(s);
        if (action !== 'input') throw Error('Unknown action');
        validateBrowserCommand(input.command, s.viewport);
        await s.page.bringToFront();
        const c = input.command;
        if (c.type === 'click') await s.page.mouse.click(c.x, c.y);
        if (c.type === 'wheel') { await s.page.mouse.move(c.x, c.y); await s.page.mouse.wheel({ deltaY: c.deltaY, deltaX: c.deltaX || 0 }); }
        if (c.type === 'text') await s.page.keyboard.sendCharacter(c.text);
        if (c.type === 'key') await s.page.keyboard.press(c.key);
        if (c.type === 'back') await s.page.goBack({ waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
        if (c.type === 'forward') await s.page.goForward({ waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
        if (c.type === 'reload') await s.page.reload({ waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
        return { accepted: true };
      });
      return send(res, 200, result);
    } catch (error) { return send(res, 400, { error: 'Browser unavailable or request failed. Check Chromium installation and network.' }); }
  }
  function attach(server) {
    server.middlewares.use(middleware);
    sweeper = setInterval(() => { for (const [id, s] of sessions) if (Date.now() - s.touched > 120000) void closeSession(id); }, 30000);
    sweeper.unref();
    server.httpServer?.once('close', () => void close());
  }
  return { name: 'isolated-browser', configureServer: attach, configurePreviewServer: attach, closeBundle: close };
}
