"""Reviewed removal fingerprints; never stores removed text, URLs or image bytes."""
from __future__ import annotations
import argparse
import hashlib
import json
import os
import re
from pathlib import Path
from media_inventory import ROOT, checked_file, checkout_name, tracked_names, IMAGE_EXTS

POLICY = 'foldmobilegym/content-review.json'

def load_review(root: Path) -> dict:
    if not (root / POLICY).exists():
        return {}
    review = json.loads(checked_file(root, POLICY).read_text(encoding='utf-8'))
    if review.get('schema_version') != 1:
        raise RuntimeError('Unsupported content review')
    for key in ('removed_text_sha256', 'removed_reference_sha256', 'removed_media_sha256', 'unavailable_post_image_sha256'):
        rows = review.get(key, [] if key == 'unavailable_post_image_sha256' else None)
        if not isinstance(rows, list) or len(rows) != len(set(rows)) or any(not isinstance(x, str) or not re.fullmatch('[a-f0-9]{64}', x) for x in rows):
            raise RuntimeError('Invalid reviewed fingerprint list')
    return review

def removed_media_hashes(root: Path) -> set[str]:
    return set(load_review(root).get('removed_media_sha256', []))

def retained_records(root: Path, records: dict) -> dict:
    review = load_review(root)
    denied = set(review.get('removed_media_sha256', [])) | set(review.get('retired_dataset_sha256', []))
    result = {}
    for name, row in records.items():
        replacement = review.get('reviewed_replacements', {}).get(name)
        if replacement and row['sha256'] == replacement['original']['sha256'] and row['bytes'] == replacement['original']['bytes']:
            result[name] = {'path': name, 'bytes': replacement['bytes'], 'sha256': replacement['sha256']}
        elif row['sha256'] not in denied:
            result[name] = row
    return result

def reviewed_media_roots(root: Path):
    for name in ('mobilegym/mobilegym-data', 'mobilegym/media_patch', 'mobilegym/public/cdn',
                 'media_sources/overrides', 'mobilegym_overlay/mobilegym-data'):
        folder = root / checkout_name(root, name)
        if folder.exists():
            folder = folder.absolute()
            if not folder.resolve().is_relative_to(root.resolve()) or folder.is_symlink():
                raise RuntimeError('Media cleanup root escapes checkout')
            yield folder

def removed_local_files(root: Path):
    review = load_review(root)
    retired = set(review.get('retired_dataset_sha256', []))
    denied = set(review.get('removed_media_sha256', [])) | retired
    sizes = set(review.get('removed_media_bytes', {}).values())
    if not denied:
        return
    for folder in reviewed_media_roots(root):
        for parent, dirs, files in os.walk(folder, followlinks=False):
            dirs[:] = [name for name in dirs if not (Path(parent) / name).is_symlink()]
            for name in files:
                path = Path(parent) / name
                if path.suffix.lower() not in IMAGE_EXTS | {'.json'} or path.is_symlink():
                    continue
                if not path.resolve().is_relative_to(root.resolve()):
                    raise RuntimeError('Media file escapes checkout')
                if sizes and path.stat().st_size not in sizes:
                    continue
                with path.open('rb') as stream:
                    checksum = hashlib.file_digest(stream, 'sha256').hexdigest()
                if checksum in denied and (path.suffix.lower() in IMAGE_EXTS or checksum in retired):
                    yield path

def purge_removed_media(root: Path) -> int:
    # Only exact reviewed bytes in named generated/media roots are deleted.
    targets = list(removed_local_files(root))
    for path in targets:
        path.unlink()
    return len(targets)

def audit(root: Path) -> dict:
    review = load_review(root)
    denied_text = set(review.get('removed_text_sha256', []))
    denied_refs = set(review.get('removed_reference_sha256', []))
    # Dead CDN URLs apply only to current sources. They are not sensitive
    # payloads; historical release metadata may contain an obsolete example.
    denied_all = denied_text | denied_refs | set(review.get('unavailable_post_image_sha256', []))
    issues, checked = [], 0
    def walk(value, name, location=''):
        if isinstance(value, dict):
            for key, item in value.items():
                walk(item, name, location + '/' + str(key))
        elif isinstance(value, list):
            for i, item in enumerate(value):
                walk(item, name, location + '/' + str(i))
        elif isinstance(value, str):
            checksum = hashlib.sha256(value.encode()).hexdigest()
            if checksum in denied_all:
                issues.append({'path': name, 'field': location, 'issue': 'reviewed content reintroduced'})
    for name in tracked_names(root):
        if not name.startswith(('foldmobilegym/apps/', 'foldmobilegym/system/', 'foldmobilegym/os/', 'media_sources/')) or not name.endswith(('.json', '.jsonl')):
            continue
        path = root / name
        if not path.is_file():
            continue
        with checked_file(root, name).open(encoding='utf-8-sig') as stream:
            if name.endswith('.jsonl'):
                for number, line in enumerate(stream, 1):
                    if line.strip():
                        walk(json.loads(line), name, f'/line/{number}')
            else:
                walk(json.load(stream), name)
        checked += 1
    # Never include removed URLs, text or thumbnails in audit output.
    local = list(removed_local_files(root))
    issues.extend({'path': p.relative_to(root).as_posix(), 'issue': 'removed image bytes still present'} for p in local)
    return {'passed': not issues, 'json_files_checked': checked,
            'reviewed_image_fingerprints': len(review.get('removed_media_sha256', [])),
            'issues': issues, 'scope': 'Known reviewed removals only; not an all-image or history certification'}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--purge', action='store_true', help='Delete exact reviewed image bytes in named media roots')
    args = parser.parse_args()
    if args.purge:
        print(json.dumps({'removed_local_copies': purge_removed_media(args.root)}))
    result = audit(args.root)
    print(json.dumps(result))
    raise SystemExit(0 if result['passed'] else 1)
