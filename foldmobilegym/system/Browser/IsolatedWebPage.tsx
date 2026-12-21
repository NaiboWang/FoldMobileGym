import { LiveBrowserContext } from './liveBrowserContext';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useAppStrings } from '../../os/useAppStrings';
import { strings } from './res/strings';
import { stringsEn } from './res/strings.en';
type Shot = { image: string; url: string; title: string; width: number; height: number; canGoBack: boolean; canGoForward: boolean };
type Session = { id: string; token: string };
class BrowserStartError extends Error {}
async function request(action: string, body: object, token: string) {
  const response = await fetch(`/api/browser-session/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Browser-Token': token }, body: JSON.stringify(body) });
  if (action === 'create' && response.status === 503) throw new BrowserStartError();
  if (!response.ok) throw Error('Session unavailable');
  return response.json();
}
export function IsolatedWebPage({ url }: { url: string }) {
  const bridge = useContext(LiveBrowserContext);
  const s = useAppStrings(strings, stringsEn);
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLTextAreaElement>(null);
  const session = useRef<Session | null>(null), pending = useRef(Promise.resolve());
  const dimensions = useRef({ width: 400, height: 700 });
  const [shot, setShot] = useState<Shot>(), current = useRef<Shot | undefined>(undefined);
  const [failed, setFailed] = useState<boolean | 'startup'>(false), [retry, setRetry] = useState(0);
  const command = (value: object) => {
    const owner = session.current;
    if (!owner) return;
    pending.current = pending.current.then(async () => { if (session.current === owner) await request('input', { id: owner.id, command: value }, owner.token); }).catch(() => setFailed(true));
  };
  useEffect(() => {
    let alive = true, timer: ReturnType<typeof setTimeout>;
    let owned: Session | undefined;
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      dimensions.current = { width: Math.min(1600, Math.max(240, Math.round(width))), height: Math.min(1800, Math.max(200, Math.round(height))) };
    });
    if (root.current) observer.observe(root.current);
    setFailed(false); setShot(undefined); current.current = undefined;
    (async () => {
      const response = await fetch('/api/browser-session/capabilities');
      if (!response.ok) throw Error('Unavailable');
      const { token } = await response.json();
      if (typeof token !== 'string') throw Error('Unavailable');
      const { id } = await request('create', { url, ...dimensions.current }, token);
      owned = { id, token };
      if (!alive) { await request('close', { id }, token); return; }
      session.current = owned;
      const controls = { command: (type: 'back' | 'forward' | 'reload') => command({ type }) };
      if (bridge) bridge.controls.current = controls;
      let viewport = '';
      let failures = 0;
      const refresh = async () => {
        if (!alive || session.current !== owned) return;
        try {
          if (!document.hidden && root.current?.checkVisibility()) {
            const next = JSON.stringify(dimensions.current);
            if (next !== viewport) { await request('resize', { id, ...dimensions.current }, token); viewport = next; }
            const nextShot = await request('frame', { id }, token) as Shot;
            if (alive) { current.current = nextShot; setShot(nextShot); setFailed(false); failures = 0;
              bridge?.report({ url: nextShot.url, canGoBack: nextShot.canGoBack, canGoForward: nextShot.canGoForward }); }
          }
          if (alive) timer = setTimeout(refresh, 350);
        } catch {
          // A form submission destroys the old document's execution context.
          // Keep polling during navigation instead of freezing the last frame.
          if (alive && ++failures <= 5) timer = setTimeout(refresh, 600);
          else if (alive) setFailed(true);
        }
      };
      await refresh();
    })().catch(error => { if (alive) setFailed(error instanceof BrowserStartError ? 'startup' : true); });
    return () => { if (bridge) { bridge.controls.current = null; bridge.report(null); } alive = false; clearTimeout(timer); observer.disconnect(); if (session.current === owned) session.current = null; if (owned) void request('close', { id: owned.id }, owned.token).catch(() => {}); };
  }, [url, retry, bridge]);
  function coordinates(x: number, y: number) {
    const rect = root.current?.getBoundingClientRect(), image = root.current?.querySelector('img');
    const frame = image?.naturalWidth ? { width: image.naturalWidth, height: image.naturalHeight } : current.current;
    if (!rect || !frame) return null;
    return { x: Math.max(0, Math.min(frame.width, (x - rect.left) * frame.width / rect.width)), y: Math.max(0, Math.min(frame.height, (y - rect.top) * frame.height / rect.height)) };
  }
  useEffect(() => {
    const node = root.current;
    const wheel = (event: WheelEvent) => { event.preventDefault(); const point = coordinates(event.clientX, event.clientY); if (point) command({ type: 'wheel', ...point, deltaY: Math.max(-2000, Math.min(2000, event.deltaY)), deltaX: Math.max(-2000, Math.min(2000, event.deltaX)) }); };
    node?.addEventListener('wheel', wheel, { passive: false });
    return () => node?.removeEventListener('wheel', wheel);
  }, []);
  return <section className="browser-isolated-page" data-browser-isolated-page>
    {failed && <div role="alert" className="browser-page-error">
      <h1>{s.page_unavailable}</h1><p>{failed === 'startup' ? s.browser_start_hint : s.page_connection_hint}</p>
      <button type="button" onClick={() => setRetry(v => v + 1)}>{s.reload_page}</button>
    </div>}
    <div ref={root} className="browser-session-surface" data-browser-session-surface data-keep-keyboard data-keyboard-scroll="none" onPointerDown={event => { event.preventDefault(); const point = coordinates(event.clientX, event.clientY); if (point) { command({ type: 'click', ...point }); input.current?.focus({ preventScroll: true }); } }}>
      {shot ? <img src={`data:image/jpeg;base64,${shot.image}`} alt={shot.title || s.live_web_title} draggable={false} /> : !failed && <p role="status">{s.loading_web}</p>}
      <textarea ref={input} className="browser-session-input" aria-label={s.web_keyboard}
        onChange={event => { if ((event.nativeEvent as InputEvent).isComposing) return; const text = event.target.value; if (text) command({ type: 'text', text }); event.target.value = ''; }}
        onCompositionEnd={event => { if (event.data) command({ type: 'text', text: event.data }); event.currentTarget.value = ''; }}
        onKeyDown={event => { if (event.nativeEvent.isComposing) return;
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') { event.preventDefault(); command({ type: 'key', key: 'Control+A' }); }
          else if (['Enter','Tab','Backspace','Delete','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(event.key)) { event.preventDefault(); command({ type: 'key', key: event.key }); }
        }} />
    </div></section>;
}
