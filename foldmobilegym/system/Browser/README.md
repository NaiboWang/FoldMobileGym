# Simulator browser

HTTP(S) addresses and keyword searches open a real page automatically through a local isolated Chromium session. The simulator keeps its existing Chrome-style address field and controls; it does not add mode switches, a duplicate address strip or a second navigation toolbar. Back, forward and reload operate the live page, and its current address is shown in the ordinary address field. Folding resizes the same browser session.

The existing `benchmark://` pages remain unchanged and offline. Local development/preview on localhost and an installed Chromium are required for real websites. Use `npx puppeteer browsers install chrome` if needed, or set `FOLDAGENT_BROWSER_PATH`. Static hosting alone cannot run live Chromium sessions. Each session uses a separate temporary context, not the user's personal Chrome profile.

The remote page is rendered as frequently updated pixels with forwarded input, not native HTML embedded into the simulator origin. Downloads, popup windows, file upload, audio forwarding, text selection and continuous drag are not supported yet. Website logins, network failures and verification pages remain real and must not be bypassed. Captcha or network failure is not a successful search.

Run `node scripts/verify_browser_isolated.mjs http://127.0.0.1:3100/`. It uses a local fixture that prohibits framing, tests real input, search submission, the original navigation buttons, folding and scrolling, and verifies there is no extra mode toolbar. Add `--online` to check the public GitHub page without logging in.
