import hashlib
import json
import unittest
from pathlib import Path
import standalone_media as full
import content_review
import test_standalone_media as standalone_tests

class ContentReviewTests(unittest.TestCase):
    def fixture(self):
        owner = standalone_tests.StandaloneTests('runTest')
        self.addCleanup(owner.doCleanups)
        root = owner.fixture()
        image = root / full.DATA / 'bilibili/synthetic.jpg'
        value = b'synthetic removed fixture; not a real image or private content'
        image.write_bytes(value)
        snapshot_path = root / full.SNAPSHOT
        snapshot = json.loads(snapshot_path.read_text())
        for row in snapshot['files']:
            if row['path'] == 'bilibili/synthetic.jpg':
                row.update(bytes=len(value), sha256=hashlib.sha256(value).hexdigest())
        snapshot['bytes'] = sum(row['bytes'] for row in snapshot['files'])
        snapshot_path.write_text(json.dumps(snapshot), encoding='utf-8')
        return owner, root, value

    def policy(self, root, value):
        target = root / content_review.POLICY
        target.parent.mkdir(parents=True, exist_ok=True)
        fingerprint = hashlib.sha256(value).hexdigest()
        target.write_text(json.dumps({'schema_version': 1, 'removed_text_sha256': [],
            'removed_reference_sha256': [], 'removed_media_sha256': [fingerprint],
            'removed_media_bytes': {fingerprint: len(value)}}), encoding='utf-8')
        return fingerprint

    def test_old_verified_archive_never_installs_removed_image(self):
        owner, root, value = self.fixture()
        archive, release = owner.package(root)
        target = owner.target(root)
        self.policy(target, value)
        self.assertTrue(full.install(archive, target, release)['passed'])
        self.assertFalse((target / full.DATA / 'bilibili/synthetic.jpg').exists())
        self.assertTrue(full.install(archive, target, release, True)['passed'])
        self.assertTrue((target / 'mobilegym/apps/Demo/assets/icon.png').exists())

    def test_old_exact_copy_is_purged_but_user_replacement_is_kept(self):
        owner, root, value = self.fixture()
        archive, release = owner.package(root)
        target = owner.target(root)
        full.install(archive, target, release)
        self.policy(target, value)
        image = target / full.DATA / 'bilibili/synthetic.jpg'
        with self.assertRaisesRegex(RuntimeError, 'Removed image'):
            full.install(archive, target, release, True)
        self.assertTrue(image.exists())
        self.assertGreater(full.install(archive, target, release)['reviewed_copies_removed'], 0)
        self.assertFalse(image.exists())
        image.write_bytes(b'user replacement, unrelated image')
        full.install(archive, target, release)
        self.assertEqual(image.read_bytes(), b'user replacement, unrelated image')

    def test_new_archive_does_not_contain_removed_payload(self):
        owner, root, value = self.fixture()
        fingerprint = self.policy(root, value)
        archive, release = owner.package(root)
        import tarfile
        with tarfile.open(archive, 'r:gz') as bundle:
            index = json.load(bundle.extractfile(full.INDEX))
        self.assertFalse(any(row['sha256'] == fingerprint for row in index['entries']))
        self.assertFalse(any(row['sha256'] == fingerprint for row in index['blobs']))
        target = owner.target(root)
        self.policy(target, value)
        self.assertTrue(full.install(archive, target, release)['passed'])
        self.assertFalse((target / full.DATA / 'bilibili/synthetic.jpg').exists())

    def test_old_snapshot_is_authenticated_but_not_reinstalled(self):
        owner, root, value = self.fixture()
        archive, release = owner.package(root)
        target = owner.target(root)
        self.policy(target, value)
        metadata = root / full.SNAPSHOT
        old_bytes = metadata.read_bytes()
        policy_path = target / content_review.POLICY
        policy = json.loads(policy_path.read_text())
        policy['legacy_media_provenance'] = [{
            'release': 'fixture', 'snapshot_sha256': hashlib.sha256(old_bytes).hexdigest(),
            'manifest_sha256': hashlib.sha256((root / 'media_sources/manifest.json').read_bytes()).hexdigest(),
        }]
        policy['legacy_snapshot_records'] = [{'bytes': len(old_bytes), 'sha256': hashlib.sha256(old_bytes).hexdigest()}]
        policy_path.write_text(json.dumps(policy), encoding='utf-8')
        snapshot = json.loads(old_bytes)
        snapshot['files'] = [row for row in snapshot['files'] if row['path'] != 'bilibili/synthetic.jpg']
        snapshot['bytes'] = sum(row['bytes'] for row in snapshot['files'])
        new_bytes = json.dumps(snapshot).encode()
        (target / full.SNAPSHOT).write_bytes(new_bytes)
        manifest_path = target / 'media_sources/manifest.json'
        manifest = json.loads(manifest_path.read_text())
        manifest['review_note'] = 'Reviewed current metadata'
        manifest_path.write_text(json.dumps(manifest))
        self.assertTrue(full.install(archive, target, release)['passed'])
        self.assertEqual((target / full.SNAPSHOT).read_bytes(), new_bytes)
        self.assertFalse((target / full.DATA / 'bilibili/synthetic.jpg').exists())

    def test_recorded_source_replacement_updates_only_exact_old_index(self):
        owner, root, value = self.fixture()
        archive, release = owner.package(root)
        target = owner.target(root)
        full.install(archive, target, release)
        self.policy(target, value)
        name = full.DATA + 'LICENSE'
        old_file = target / name
        old_bytes = old_file.read_bytes()
        source = target / 'media_sources/reviewed-index.json'
        source.write_bytes(b'reviewed replacement metadata')
        fingerprint = hashlib.sha256(source.read_bytes()).hexdigest()
        snapshot_path = target / full.SNAPSHOT
        old_snapshot = snapshot_path.read_bytes()
        snapshot = json.loads(old_snapshot)
        for row in snapshot['files']:
            if row['path'] == 'LICENSE':
                original = dict(row)
                row.update(bytes=source.stat().st_size, sha256=fingerprint)
        snapshot['bytes'] = sum(row['bytes'] for row in snapshot['files'])
        snapshot_path.write_text(json.dumps(snapshot))
        policy_path = target / content_review.POLICY
        policy = json.loads(policy_path.read_text())
        policy['legacy_media_provenance'] = [{'release':'fixture', 'snapshot_sha256':hashlib.sha256(old_snapshot).hexdigest(), 'manifest_sha256':hashlib.sha256((target/'media_sources/manifest.json').read_bytes()).hexdigest()}]
        policy['legacy_snapshot_records'] = [{'bytes':len(old_snapshot),'sha256':hashlib.sha256(old_snapshot).hexdigest()}]
        policy['reviewed_replacements'] = {name:{'source':'media_sources/reviewed-index.json','original':original,'bytes':source.stat().st_size,'sha256':fingerprint}}
        policy_path.write_text(json.dumps(policy))
        self.assertTrue(full.install(archive, target, release)['passed'])
        self.assertEqual(old_file.read_bytes(), source.read_bytes())
        self.assertTrue(full.install(archive, target, release, True)['passed'])
        old_file.write_bytes(b'user-edited index')
        with self.assertRaisesRegex(RuntimeError, 'differs'):
            full.install(archive, target, release)
        self.assertEqual(old_file.read_bytes(), b'user-edited index')

    def test_current_archive_restores_missing_replacement_without_checkout_copy(self):
        owner, root, value = self.fixture()
        archive, release = owner.package(root)
        target = owner.target(root)
        name = full.DATA + 'bilibili/synthetic.jpg'
        original = b'old synthetic error response'
        self.policy(target, original)
        file = target / content_review.POLICY
        policy = json.loads(file.read_text())
        policy['reviewed_replacements'] = {name: {
            'source': name,
            'original': {'bytes': len(original), 'sha256': hashlib.sha256(original).hexdigest()},
            'bytes': len(value), 'sha256': hashlib.sha256(value).hexdigest(),
        }}
        file.write_text(json.dumps(policy))
        self.assertFalse((target / name).exists())
        self.assertTrue(full.install(archive, target, release)['passed'])
        self.assertEqual((target / name).read_bytes(), value)
        (target / name).write_bytes(original)
        self.assertTrue(full.install(archive, target, release)['passed'])
        self.assertEqual((target / name).read_bytes(), value)
        (target / name).write_bytes(b'user changed these bytes')
        with self.assertRaisesRegex(RuntimeError, 'differs'):
            full.install(archive, target, release)
        self.assertEqual((target / name).read_bytes(), b'user changed these bytes')

    def test_review_checks_nested_jsonl_without_echoing_removed_text(self):
        from unittest.mock import patch
        _, root, _ = self.fixture()
        self.policy(root, b"absent synthetic media")
        file = root / content_review.POLICY
        policy = json.loads(file.read_text())
        text = 'synthetic removed reply only'
        policy['removed_text_sha256'] = [hashlib.sha256(text.encode()).hexdigest()]
        file.write_text(json.dumps(policy))
        name = 'foldmobilegym/apps/Demo/data/details.jsonl'
        path = root / name
        path.parent.mkdir(parents=True)
        row = json.dumps({'replies': [{'message': text}]})
        path.write_text('{}\n' + row + '\n')
        with patch.object(content_review, 'tracked_names', return_value=[name]):
            report = content_review.audit(root)
            self.assertFalse(report['passed'])
            self.assertEqual(report['issues'][0]['field'], '/line/2/replies/0/message')
            self.assertNotIn(text, json.dumps(report))
            path.write_text('{}\n')
            self.assertTrue(content_review.audit(root)['passed'])

    def test_unavailable_cdn_links_are_checked_in_posts_and_manifest_only_by_digest(self):
        from unittest.mock import patch
        _, root, _ = self.fixture()
        self.policy(root, b'absent media')
        url = 'https://example.invalid/deleted-image.jpg'
        policy_file = root / content_review.POLICY
        policy = json.loads(policy_file.read_text())
        policy['unavailable_post_image_sha256'] = [hashlib.sha256(url.encode()).hexdigest()]
        policy_file.write_text(json.dumps(policy))
        names = ['foldmobilegym/apps/Reddit/data/posts.json', 'media_sources/example.json']
        for name in names:
            (root / name).parent.mkdir(parents=True, exist_ok=True)
            (root / name).write_text(json.dumps({'example': url}))
        with patch.object(content_review, 'tracked_names', return_value=names):
            report = content_review.audit(root)
            self.assertEqual(len(report['issues']), 2)
            self.assertNotIn(url, json.dumps(report))
            for name in names:
                (root / name).write_text(json.dumps({'example': ''}))
            self.assertTrue(content_review.audit(root)['passed'])

    def test_unknown_content_policy_fails_closed(self):
        owner, root, value = self.fixture()
        self.policy(root, value)
        target = root / content_review.POLICY
        policy = json.loads(target.read_text())
        policy['removed_media_sha256'] = ['not a digest']
        target.write_text(json.dumps(policy))
        with self.assertRaisesRegex(RuntimeError, 'fingerprint'):
            content_review.removed_media_hashes(root)

if __name__ == '__main__':
    unittest.main()
