# FoldMobileGym project page

A small English/Chinese GitHub Pages showcase, not a hosted copy of the full simulator. It contains the project overview, folded/unfolded screenshot comparison, public demonstration video, representative app interfaces, task/agent information, installation links, and MobileGym attribution.

## Build and preview

From the repository root, with Node.js 24.14.0 or later:

```bash
node --test website/test/*.test.mjs
node website/build.mjs
python -m http.server 3198 --bind 127.0.0.1 --directory .site
```

Open `http://127.0.0.1:3198/`. No npm install, model endpoint, full media archive, or frontend build is needed for this showcase. The full simulator has its own installation instructions in the root README.

For a project-subpath check, build with `node website/build.mjs --out-dir .site/FoldMobileGym`, serve `.site`, and open `http://127.0.0.1:3198/FoldMobileGym/`. Use an empty `.site` layout for each of these two preview modes; the builder rejects unexpected existing files rather than deleting them.

The builder copies only six static site files, nine existing public screenshots, and the existing `media_sources/demo-readme.mp4`. It adds an empty `.nojekyll`. There are no network downloads, new dependencies, external fonts, analytics, model weights, or private recordings. Inputs and output cannot be symlinks; generated files are confined to `.site/`, checked against an explicit allowlist, and limited to 25 MiB. Existing screenshots and video retain their original rights and are not relicensed by this page.

## Enable GitHub Pages (repository admin)

Expected address after successful deployment:

<https://naibowang.github.io/FoldMobileGym/>

1. Open the repository **Settings → Pages**.
2. Select **GitHub Actions** as the publishing source. This is not the branch/Jekyll deployment mode.
3. Open **Actions → Project page → Run workflow** on `main`.
4. Wait for both build and deployment to succeed, then open the address and check the images and video.
5. Only after the page works, edit the repository's **About → Website** field to use the address above.

The workflow tests/builds on relevant pull requests and pushes. Pull requests never deploy. If Pages is not enabled, the main-branch build uploads an artifact and explicitly reports **deployment pending**; a skipped deployment is not a live website. Enabling Pages requires the appropriate repository admin access; code push permission alone is insufficient.

## Repository topics (admin or maintainer)

GitHub supports at most 20 repository topics. The proposed descriptive topics and target homepage are in [`repository-settings.json`](repository-settings.json). Preserve existing topics if they are changed independently; do not silently replace someone else's settings.

```text
foldable, foldable-phones, foldable-simulator, gui-agents, gui-automation,
mobile-agent, mobile-gui, multimodal-agents, vision-language-models,
human-computer-interaction, agent-benchmark, web-simulator, split-screen,
multi-window, react, typescript, playwright, llm-agents, mobilegym,
reproducible-research
```

Edit **About → Topics** in the repository. The JSON records desired settings, not proof they have been applied. A collaborator without settings access should ask the owner to make these changes rather than create another repository or change permissions implicitly.

## Maintaining content

- Update text in `index.html` and the matching Chinese entries in `site.js`.
- Reuse only already-public screenshots listed in `build.mjs`; do not add frames from private reference videos or meeting recordings.
- Keep app counts and task counts aligned with the simulator README and task manifest.
- Retain the fixed-unfolded task scope, per-task validation caveat, simulation safety note, and MobileGym attribution.
- Do not claim a hosted interactive simulator, integrated model checkpoints, benchmark scores, or complete real-device fidelity on this showcase.
- Static project-page checks do not replace simulator builds, task validation, full-media tests, or actual agent experiments.

Official settings references: [repository topics](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics), [Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
