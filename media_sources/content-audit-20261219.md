# Built-in content and media review — 2026-12-19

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
