"""Repack a locally supplied, pinned standalone archive after reviewed removals.

All original payloads are authenticated. Removed bytes are discarded in memory;
the new archive contains current source-owned metadata and no removed payload.
"""
import argparse
import gzip
import hashlib
import io
import json
import os
import re
import subprocess
from pathlib import Path
import tarfile
from media_inventory import ROOT, checked_file, digest
from content_review import load_review, retained_records
from standalone_media import INDEX, PREFIX, KIND, index_records, required_metadata, scan, MAX_ARCHIVE_BYTES, MUTABLE_CHECKOUT_DOCUMENTS
from build_media_package import add_bytes


def repack(source, target, root=ROOT, release=None, *, version="v0.3.1"):
    if not isinstance(version, str) or not re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", version):
        raise RuntimeError("Expected a plain semantic media version")
    target = Path(target).absolute()
    if not target.is_relative_to(root.absolute() / 'artifacts') or target.exists():
        raise RuntimeError('New output must be absent and inside checkout artifacts')
    if release and (Path(source).stat().st_size != release['bytes'] or digest(Path(source)) != release['sha256']):
        raise RuntimeError('Original release checksum mismatch')
    expected, _, provenance = required_metadata(root)
    expected = retained_records(root, expected)
    review = load_review(root)
    target.parent.mkdir(exist_ok=True, parents=True)
    partial = target.with_suffix(target.suffix + '.partial')
    owned = {}
    try:
        with tarfile.open(source, 'r|gz') as original:
            member = original.next()
            if not member or member.name != INDEX or not member.isfile() or member.size > 128 * 1024**2:
                raise RuntimeError('Bad original index')
            index = json.load(original.extractfile(member))
            records, payloads = index_records(index)
            active = retained_records(root, records)
            if index.get('provenance') not in review.get('legacy_media_provenance', []):
                raise RuntimeError('Original provenance is not in reviewed pins')
            if active.keys() != expected.keys():
                raise RuntimeError('Runtime target set changed; review a source migration first')
            for name, row in active.items():
                if records[name] != expected[name]:
                    if name not in {'mobilegym/DATA_SNAPSHOT.json', 'media_sources/manifest.json', *MUTABLE_CHECKOUT_DOCUMENTS, *review.get('reviewed_replacements', {})}:
                        raise RuntimeError('Unexpected changed source pin: ' + name)
                    replacement = review.get('reviewed_replacements', {}).get(name)
                    source_name = replacement['source'] if replacement else name
                    owned[expected[name]['sha256']] = checked_file(root, source_name).read_bytes()
            selected = {r['sha256']: r['bytes'] for r in expected.values()}
            try:
                commit = subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'], stderr=subprocess.DEVNULL).decode().strip()
            except subprocess.CalledProcessError:
                commit = None
            new_index = {**index, 'version': version, 'inputs_commit': commit, 'provenance': provenance,
                         'entries': sorted(expected.values(), key=lambda r: r['path']),
                         'blobs': [{'sha256': sha, 'bytes': size} for sha, size in sorted(selected.items())]}
            seen = set()
            with partial.open('xb') as raw, gzip.GzipFile(fileobj=raw, mode='wb', filename='', mtime=0, compresslevel=6) as compressed:
                with tarfile.open(fileobj=compressed, mode='w|') as output:
                    add_bytes(output, INDEX, (json.dumps(new_index, sort_keys=True, separators=(',', ':'))+'\n').encode())
                    for sha, data in owned.items():
                        add_bytes(output, PREFIX+'blobs/'+sha, data)
                    for number, item in enumerate(original, 1):
                        if item.name == INDEX:
                            continue
                        prefix = PREFIX+'blobs/'
                        if not item.isfile() or not item.name.startswith(prefix):
                            raise RuntimeError('Unsafe original member')
                        sha = item.name[len(prefix):]
                        if sha not in payloads or sha in seen or item.size != payloads[sha]:
                            raise RuntimeError('Unexpected original payload')
                        seen.add(sha)
                        source_stream = original.extractfile(item)
                        class CheckedStream:
                            def __init__(self, stream):
                                self.stream = stream
                                self.checksum = hashlib.sha256()
                            def read(self, size=-1):
                                data = self.stream.read(min(size, 1024*1024) if size >= 0 else 1024*1024)
                                self.checksum.update(data)
                                return data
                        checked = CheckedStream(source_stream)
                        if sha in selected and sha not in owned:
                            info = tarfile.TarInfo(item.name)
                            info.size, info.mode = item.size, 0o644
                            output.addfile(info, checked)
                        else:
                            while checked.read(1024*1024):
                                pass
                        if checked.checksum.hexdigest() != sha:
                            raise RuntimeError('Corrupt original payload')
                        if number % 20000 == 0:
                            print('Verified/repacked payloads:', number, flush=True)
                    if seen != set(payloads):
                        raise RuntimeError('Missing original payloads')
            if partial.stat().st_size > MAX_ARCHIVE_BYTES:
                raise RuntimeError('Archive exceeds release size guard')
            report = scan(partial)
            os.link(partial, target)
            return {**report, 'name': target.name, 'bytes': target.stat().st_size, 'sha256': digest(target),
                    'version': version, 'published': False, 'excluded_images': len(review['removed_media_sha256'])}
    finally:
        partial.unlink(missing_ok=True)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--release-record', type=Path, required=True)
    parser.add_argument('--version', default='v0.3.1')
    args = parser.parse_args()
    release = json.loads(args.release_record.read_text('utf-8'))
    result = repack(args.source, args.output, release=release, version=args.version)
    print(json.dumps(result))
