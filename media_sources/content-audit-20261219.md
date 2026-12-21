# Built-in content and media review — 2026-12-19

## Reddit media follow-up — 2026-12-21

The Reddit fixture contains 2,997 posts. Of 2,048 distinct original post image URLs, 89 returned a byte-identical 130 × 60 PNG deletion notice with HTTP 404. Another 20 failed both HEAD and GET with 404 and an XML response instead of an image. The latter are unavailable previews, not evidence that the original picture was deleted. One URL was shared between posts. Only these unavailable references were retired: 110 image fields, two matching URLs embedded in otherwise preserved text, and obsolete manifest examples. No post, comment, title, vote or application task was removed. These changes do not recover the original pictures.

Ten network errors and two Imgur references (rate limited or not attempted) were left untouched. The other 1,927 URLs returned HTTP 200 to HEAD; this is not evidence of successful image decoding, suitability, or future availability. An old release manifest can list a superseded external URL as an example, but the installer uses current checkout metadata; it does not fetch those examples. The separately published v0.3.3 media archive is unchanged.

After updating a checkout, run `node scripts/verify_reddit_remote_image.mjs http://127.0.0.1:3100/` from `foldmobilegym` with a local server running. It uses a synthetic response, not real third-party images, to exercise delayed image loading, bounded retry and removal states. Source checks also guard against reintroducing the exact retired links. These tests do not certify every external resource.

## Follow-up — 2026-12-21: built-in posts and comments

Reviewed selected examples of disparaging product and team commentary, including cross-model comparisons, in the bundled social feeds. This is a demo-data edit, not a runtime filter or an assessment of whether the opinions are correct. Neutral product mentions and user input are not blocked.

- X: removed 21 text-only posts, their 151 dependent replies, and 44 individually reviewed replies on other threads. Removed captions from 11 media posts, retaining the original media. Retired the associated source links. Retained 100% of X post image/video references.
- Reddit: removed 15 comments and one image caption with source links, retaining the image. RedBook: removed four leaf comments. Bilibili: removed four leaf comments in both the main data and its JSONL copy. No changes to experimental tasks, scoring, or the standalone media package.
- The RedBook build accepts the exact fingerprint of the previous generated CDN index when upgrading reviewed text; unrelated user edits are still rejected. Added regression tests for index migration, empty posts and orphaned X reply threads.
- Production build and TypeScript passed. Frontend: 4,026 passed, 9 skipped; RedBook static media tests: 11 passed. The reviewed-content check passed on 90 files. Both X timelines were checked in English and Chinese, folded and unfolded (8 combinations). The served X data matched the reviewed source, and no old build assets were retained in the preview.
- This was a targeted review, not a guarantee about all text, pixels, external links, or Git history.

## Follow-up — 2026-12-20

The original audit below is historical. The [v0.3.3 media release](https://github.com/NaiboWang/FoldMobileGym/releases/tag/media-v0.3.3) supersedes the v0.3.2 candidate. The GitHub asset size and SHA-256 matched the local archive, and an anonymous HTTP range request returned the matching first 1,024 bytes. The entire archive was not downloaded a second time. Use the current main branch for the updated installer pin.

- `ef6da6e`: repaired 48 broken JPEG paths (16 filenames across eBay, Taobao, and the Taobao installation patch). Reused existing catalog photos by product type, not filename alone, plus an original trading-card illustration. The same legacy filename represents a phone in eBay and headphones in Taobao. The installer migrates only the exact legacy responses. All 48 JPEGs decoded locally, and all 32 runtime URLs decoded in the browser.
- The released archive has 188,686 targets and 176,577 distinct payloads. Archive SHA-256: `99ed203f585dd0e4e7491fe29e0488b1fec5254f921516df62b3b9470f025ede` (2,069,979,082 bytes). The full installed tree matched in check-only mode. All 131,146 raster paths were readable by the metadata scanner, with zero GPS tags, coordinate pairs, or tested XMP location markers. This checks headers, not the subject matter of every picture. The complete archive also passed the fingerprint audit after the source-data cleanup.
- `bca3e7a`: removed 8 previously missed Bilibili JSONL message copies. Removed 29 spam threads and two previously empty X posts, plus the associated thread replies, standalone spam replies, and empty leaves (411 reply records in total). Preserved the content of surviving posts and replies. No dangling author or parent-post references were introduced. Removed a phone number from the name and status of a built-in nearby-person example and its English mapping. No phone number or spam URL is reproduced here.
- The content gate now reads JSONL as well as JSON. The heuristic pass covered 72 built-in data files, separately from the 90-file known-removal check. Neither gate certifies all external media or all registry entries. No shared Git history was rewritten.
- `c25cf6a`: localized settings, profile editing, feed samples, and offline map controls. The 30 launcher apps across two postures had no detected visible Han text on their entry screens. The extended audit opened 240 app/route/posture combinations, including those 60 entries, with no navigation errors. It still flagged 32 combinations containing Chinese data such as names, search history, file names, place names, mail, and notes. This is not a claim of complete localization. Use `node scripts/audit_english_visible_text.mjs http://127.0.0.1:3254/ --routes` from the frontend to review findings locally. Do not publish raw audit output.
- TypeScript and the production build passed. Full frontend run: 4,025 passed, 9 skipped. Media utilities: 79 passed, 2 skipped. Browser checks covered an isolated public website, an embedded-site restriction test, form submission, back/forward, scrolling, and switching posture. The map terms link stayed unchanged across language switches.

For privacy-sensitive updates, rebuild locally with `MOBILEGYM_RELEASE_HISTORY_LIMIT=0` for that build so cached bundles from earlier releases are not copied into the new output. Refresh already-open tabs. Previously downloaded packages, browser-side storage, external URLs, Git history, and hosted assets have separate lifecycles.

## Status and boundaries

This is a bounded review, **not a full-content, privacy, copyright, or publication clearance**. It covers current built-in JSON data, known-removal fingerprints, selected local image pixels, and the standalone archive described below. It does not certify all image pixels, remote websites, external media, video/audio contents, or Git history.

## Findings and changes

- Reviewed risk candidates from 71 tracked application/system data JSON files (2,960,520 string values in the initial scan). The reusable scanner also visits object keys; its post-cleanup run visited 8,220,725 string values/keys and counted 84,515 HTTP(S) reference fields. These are references, not unique images, and were **not** all fetched or visually reviewed.
- Individually confirmed and cleared 19 inappropriate text fields: 5 X replies, 3 X post bodies, 10 Reddit comments, and 1 RedBook comment. These included explicit adult spam, sexual remarks, and requests encouraging privacy invasion. Record IDs, statistics, relationships, suitable media, and task definitions were preserved; no evaluation conditions were relaxed.
- Added only SHA-256 removal fingerprints and refreshed reviewed dataset hashes. The report does not reproduce removed text, original media URLs, or thumbnails.
- Visually inspected 426 local-image thumbnail entries: 355 RedBook, 36 Bilibili, and 35 gallery. This combined text-risk prioritization, early-feed entries, deterministic random sampling, and gallery examples; it is not exhaustive. Selected document-like images were enlarged to distinguish a blank form, redacted fields, and readable source material. Ordinary fitness, fashion, medical education, news, and discussion were not automatically deleted on keyword matches.
- Found one gallery landscape JPEG with a valid GPS coordinate pair and XMP location markers. Removed EXIF/XMP/IPTC/comment headers without JPEG recompression. Decoded dimensions, mode, and pixel bytes were verified identical before/after. No coordinates or metadata values were printed or retained in reports. The old image fingerprint is denied; its source-owned sanitized replacement is pinned for legacy-package migration.
- The image metadata parser could not read 48 archive target paths. Follow-up established that all 48 point to the **same 29-byte HTML 404 response**, not valid image bytes. These are a separate broken-asset issue, not confirmed inappropriate images; they were not silently deleted or marked reviewed.

## New local media archive

A new `v0.3.2` archive was streamed from the authenticated original bundle, without extracting or duplicating the full dataset. It preserves the nine earlier image removals and excludes the original GPS-bearing image bytes, replacing that landscape with its pixel-identical metadata-stripped version.

- Filename: `foldagent-gui-media-full-v0.3.2.tar.gz`
- Size: 2,069,953,177 bytes
- SHA-256: `a0876097f0cc999862a4ab3c297e3f248a60cca2938f86fea590240a2c6f5d65`
- Indexed targets: 188,686; unique authenticated payloads: 176,577.
- Known removed payloads/references/text: absent from the archive index and all 13 JSON payloads checked (1,914,870 string values/keys).
- Raster targets screened for selected metadata: 131,146 (119,114 unique payloads). Readable paths: 131,098; HTML-error paths: 48. No GPS tags, valid coordinate pairs, or tested XMP location markers were detected in readable image metadata after sanitization.
- This is a locally validated pre-publication candidate. Its package index records the pre-cleanup Git base; rebuild from the final committed source before publishing a source-pinned release.
- **Not uploaded or publicly released by this batch.** The local receipt has `published: false`. Older public release assets and any earlier draft must not be described as equivalent to this archive. Replace the published archive, update download/checksum documentation, and independently verify the hosted asset before claiming the distributed media is updated.

## Reproducible checks

Run from the repository root with Python 3.11+:

```powershell
# Read-only heuristic triage; candidates require context review, not automatic deletion.
python tools/media/screen_content.py --report content-candidates.json

# Current worktree: verify that already confirmed removals have not returned.
python tools/media/content_review.py

# Every archive payload is authenticated; known removals are checked in JSON and indexes.
python tools/media/screen_content.py --archive "PATH_TO_REVIEWED_ARCHIVE" --release-record "PATH_TO_VERIFIED_RECEIPT" --report archive-review.json

# Synthetic fixtures only: no network, actual removed images, or private content.
python -m unittest discover -s tools/media -p "test_*.py" -v
```

The archive check must receive an independently trusted receipt for a checksum pin. Heuristic triage is a review queue, not an automatic safety pass/fail classifier. The JPEG helper is a pure transformation and does not edit files by itself; image-parser and decoded-pixel checks were additionally used when sanitizing the actual source image.

## Validation and remaining work

- Standard production build passed after refreshing only an exactly identified previous generated RedBook CDN manifest. The build's dataset/image integrity checks were not disabled.
- Source-only frontend suite: 3,999 passed, 9 skipped; the same four full-media suites excluded by lightweight CI were excluded here. This is not an assertion that all frontend tests including those four suites ran.
- Media utilities: 78 discovered tests, 2 skipped (see local verification log).
- Temporary visual-review sheets were used only for this audit and are not committed. No removed images, sensitive review screenshots, or original reference recordings are added to Git.
- Remaining work includes exhaustive visual/video/audio review if required, verifying changing external media, the 48 invalid image paths, replacing the public release asset, and a separately coordinated Git-history cleanup. Shared history was not rewritten and no force push was used.
