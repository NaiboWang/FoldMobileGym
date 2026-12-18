# Simulator browser: live websites and offline task pages

In the simulator, open Chrome and enter an HTTP(S) address, or choose **Project Website (Online)** on the start page. The page loads inside the simulator, not as a screenshot. Folding or unfolding resizes the same page to the current app pane without reloading it; responsive layouts depend on the website.

Sites that forbid framing, require first-party storage, or fail for network reasons may not display inside the app. **Open externally** opens the entered URL in a normal tab outside the simulation. The simulator does not proxy websites or override their restrictions. The app's address bar and back/forward buttons track addresses entered in the simulator, not cross-origin links or redirects within the embedded page. No live online content should be used as evidence for offline benchmark reproducibility.

The existing `benchmark://` pages remain local and use the same fixed task data. Live browsing is separate and requires network access.

With the simulator running, from `foldmobilegym/` run `node scripts/verify_browser_live_web.mjs http://127.0.0.1:3100/`. Add `--online` to also check the public project website. The default smoke test serves a temporary local fixture and covers actual interaction, responsive widths, a blocked frame, unsupported URL schemes, and the offline task page.
