# Simulator browser: live websites and offline task pages

In the simulator, open Chrome and enter an HTTP(S) address, or choose **Project Website (Online)** on the start page. The page loads inside the simulator, not as a screenshot. Folding or unfolding resizes the same page to the current app pane without reloading it; responsive layouts depend on the website.

Sites that forbid framing, require first-party storage, or fail for network reasons may not display inside the app. **Open externally** opens the entered URL in a normal tab outside the simulation. The simulator does not proxy websites or override their restrictions. The app's address bar and back/forward buttons track addresses entered in the simulator, not cross-origin links or redirects within the embedded page. No live online content should be used as evidence for offline benchmark reproducibility.

The existing `benchmark://` pages remain local and use the same fixed task data. Live browsing is separate and requires network access.

With the simulator running, from `foldmobilegym/` run `node scripts/verify_browser_live_web.mjs http://127.0.0.1:3100/`. Add `--online` to also check the public project website. The default smoke test serves a temporary local fixture and covers actual interaction, responsive widths, a blocked frame, unsupported URL schemes, and the offline task page.

## Isolated browsing for sites that block embedding

For a site that will not render in an iframe, choose **Isolated browsing** above the web page. A separate temporary Chromium context loads the actual site as its top-level page. Its rendered pixels are displayed in the simulator, and clicks, scrolling, text input and basic keys are forwarded. The viewport follows folding, unfolding and pane resizing without reloading the site. The small navigation controls in this mode operate its own browsing history, including links clicked within the site.

Run through the local Vite dev or preview server on `127.0.0.1` or `localhost`. This mode is unavailable on static hosting or to remote visitors. Install the locked frontend dependencies and Chromium with `npx puppeteer browsers install chrome` if Chrome is not already installed by Puppeteer; alternatively set `FOLDAGENT_BROWSER_PATH` to a compatible Chromium executable. The server launches no browser until this mode is explicitly selected. Each session has a new cookie store, no access to the simulator origin, and no connection to your personal browser profile. Closing its view closes the context; unused sessions expire. Stop the local server to close the browser process.

This is screenshot-based interactive browsing, not a native WebView: frames update a few times per second. It does not yet support downloads, popup windows, file uploads, audio forwarding, text selection or continuous drag gestures. Login requirements, CAPTCHAs, network restrictions and site policies still apply. No promise that every website works is made. Use this mode only for tasks that explicitly allow live network access. Existing offline benchmark pages and evaluation rules are unchanged.

Run `node scripts/verify_browser_isolated.mjs http://127.0.0.1:3100/` to test against a local fixture that sends both `X-Frame-Options: DENY` and a restrictive `frame-ancestors` header. The test verifies real page-side input/click receipts, unchanged navigation count when folding, and denial of unauthenticated API commands. It does not depend on a third-party website.

## Keyword search

Typing keywords into the simulator address bar opens a Baidu results URL. Baidu URLs default to isolated browsing because an opaque embedded frame cannot reliably provide the site's normal storage and form behavior. A page navigation may briefly invalidate its screenshot; the viewer retries rather than permanently freezing the old page. Baidu may still require an interactive security check or fail due to network/site policy. A successful HTTP response alone is not proof that results were displayed. Do not treat verification pages as successful searches or attempt to bypass them.
