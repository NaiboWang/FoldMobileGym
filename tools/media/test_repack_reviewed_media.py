import hashlib
import json
import tarfile
import unittest
from pathlib import Path
import test_content_review as fixtures
from standalone_media import INDEX, scan
from repack_reviewed_media import repack

class RepackTests(unittest.TestCase):
    def fixture(self):
        owner = fixtures.ContentReviewTests('runTest')
        self.addCleanup(owner.doCleanups)
        helper, root, value = owner.fixture()
        archive, receipt = helper.package(root)
        fingerprint = owner.policy(root, value)
        with tarfile.open(archive, 'r:gz') as bundle:
            index = json.load(bundle.extractfile(INDEX))
        policy_path = root / 'foldmobilegym/content-review.json'
        policy = json.loads(policy_path.read_text())
        policy['legacy_media_provenance'] = [index['provenance']]
        policy_path.write_text(json.dumps(policy))
        return root, archive, receipt, fingerprint

    def test_clean_package_removes_all_aliases_and_payload(self):
        root, source, receipt, removed = self.fixture()
        target = root / 'artifacts/reviewed.tar.gz'
        result = repack(source, target, root, receipt)
        self.assertTrue(result['passed'])
        self.assertTrue(scan(target)['passed'])
        with tarfile.open(target, 'r:gz') as bundle:
            index = json.load(bundle.extractfile(INDEX))
        self.assertFalse(any(r['sha256'] == removed for r in index['entries']))
        self.assertFalse(any(r['sha256'] == removed for r in index['blobs']))
        self.assertTrue(source.exists())

    def test_wrong_original_digest_never_produces_new_archive(self):
        root, source, receipt, _ = self.fixture()
        target = root / 'artifacts/rejected.tar.gz'
        receipt['sha256'] = '0' * 64
        with self.assertRaisesRegex(RuntimeError, 'checksum'):
            repack(source, target, root, receipt)
        self.assertFalse(target.exists())

    def test_repack_refuses_overwrite_and_outside_artifacts(self):
        root, source, receipt, _ = self.fixture()
        with self.assertRaisesRegex(RuntimeError, 'output'):
            repack(source, root / 'unexpected.tar.gz', root, receipt)
        target = root / 'artifacts/existing.tar.gz'
        target.write_bytes(b'keep')
        with self.assertRaisesRegex(RuntimeError, 'output'):
            repack(source, target, root, receipt)
        self.assertEqual(target.read_bytes(), b'keep')

    def test_new_version_is_explicit_in_archive_and_receipt(self):
        root, source, receipt, _ = self.fixture()
        target = root / 'artifacts/reviewed-version.tar.gz'
        result = repack(source, target, root, receipt, version='v0.3.2')
        with tarfile.open(target, 'r:gz') as bundle:
            index = json.load(bundle.extractfile(INDEX))
        self.assertEqual(index['version'], 'v0.3.2')
        self.assertEqual(result['version'], 'v0.3.2')

    def test_bad_version_refused_before_output(self):
        root, source, receipt, _ = self.fixture()
        target = root / 'artifacts/rejected-version.tar.gz'
        with self.assertRaisesRegex(RuntimeError, 'version'):
            repack(source, target, root, receipt, version='../bad')
        self.assertFalse(target.exists())
