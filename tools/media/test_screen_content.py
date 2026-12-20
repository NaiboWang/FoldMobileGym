"""Synthetic content-review tests; no real removed text, images, or URLs."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import content_review
import media_inventory
import screen_content
import standalone_media as full
import test_standalone_media as fixtures

class ScreenContentTests(unittest.TestCase):
    def fixture(self, valid_json=True):
        owner = fixtures.StandaloneTests("runTest")
        self.addCleanup(owner.doCleanups)
        root = owner.fixture()
        # The older generic media fixture deliberately uses arbitrary bytes for
        # local.json; this content-parser fixture needs actual JSON instead.
        if valid_json:
            (root / "mobilegym/media_patch/local.json").write_text('{"fixture":"synthetic"}', encoding="utf-8")
            manifest_path = root / "media_sources/manifest.json"
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            manifest["local_layers"] = media_inventory.local_inventory(root)
            manifest_path.write_text(json.dumps(manifest), encoding="utf-8")
        archive, release = owner.package(root)
        return root, archive, release

    def policy(self, root, **overrides):
        policy = {"schema_version": 1, "removed_text_sha256": [],
                  "removed_reference_sha256": [], "removed_media_sha256": []}
        policy.update(overrides)
        path = root / content_review.POLICY
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(policy), encoding="utf-8")

    def test_pointer_escape_and_url_key_redaction(self):
        value = {"a/b~c": {"https://example.invalid/synthetic": "synthetic value"}}
        result = list(screen_content.strings(value))
        self.assertEqual(result[0], ("/a~1b~0c/@key", "a/b~c"))
        self.assertNotIn("example.invalid", " ".join(field for field, text in result))
        self.assertIn("https://example.invalid/synthetic", [text for field, text in result])

    def test_readonly_candidates_have_no_raw_text_or_urls(self):
        with tempfile.TemporaryDirectory(prefix="fold-content-test-") as temp:
            root = Path(temp)
            name = "foldmobilegym/apps/Demo/data/defaults.json"
            path = root / name
            path.parent.mkdir(parents=True)
            raw = json.dumps({"body": "NSFW synthetic moderation fixture", "image": "https://example.invalid/private"}).encode()
            path.write_bytes(raw)
            report = screen_content.candidates(root, [name])
            self.assertEqual(len(report["candidates"]), 1)
            self.assertFalse(report["all_images_reviewed"])
            self.assertEqual(report["statistics"]["remote_reference_fields"], 1)
            self.assertNotIn("NSFW", json.dumps(report))
            self.assertNotIn("example.invalid", json.dumps(report))
            self.assertEqual(path.read_bytes(), raw)

    def test_jsonl_triage_is_line_scoped_and_does_not_echo_contact_data(self):
        with tempfile.TemporaryDirectory(prefix="fold-content-test-") as temp:
            root = Path(temp)
            name = "foldmobilegym/apps/Demo/data/details.jsonl"
            path = root / name
            path.parent.mkdir(parents=True)
            sample = "Phone: " + "13" + "0" * 9
            path.write_text('{}\n' + json.dumps({'bio': sample}) + '\n', encoding="utf-8")
            report = screen_content.candidates(root, [name])
            self.assertEqual(report['candidates'][0]['field'], '/line/2/bio')
            self.assertEqual(report['candidates'][0]['categories'], ['possible_phone_in_text'])
            self.assertNotIn(sample, json.dumps(report))

    def test_common_words_are_not_explicit_sex(self):
        for text in ["理性交流", "角色情感", "暮色情歌", "火候与上色情况", "多露点脸", "Dick Van Dyke", "Moby Dick"]:
            self.assertIsNone(screen_content.RULES["adult_content"].search(text), text)

    def test_whole_archive_checks_without_network_or_extraction(self):
        root, archive, release = self.fixture()
        before = set(root.rglob("*"))
        with patch("urllib.request.urlopen", side_effect=AssertionError("Network forbidden")):
            report = screen_content.audit_archive(archive, root, release)
        self.assertTrue(report["integrity"]["passed"])
        self.assertTrue(report["known_removals_absent"])
        self.assertFalse(report["all_images_reviewed"])
        self.assertEqual(set(root.rglob("*")), before)

    def test_denied_media_aliases_detected_without_deletion(self):
        root, archive, release = self.fixture()
        image = root / full.DATA / "bilibili/synthetic.jpg"
        sha = hashlib.sha256(image.read_bytes()).hexdigest()
        self.policy(root, removed_media_sha256=[sha])
        report = screen_content.audit_archive(archive, root, release)
        self.assertTrue(report["integrity"]["passed"])
        self.assertFalse(report["known_removals_absent"])
        self.assertTrue(image.exists())
        self.assertIn(sha, {row["sha256"] for row in report["issues"]})

    def test_denied_json_keys_and_values_detected_in_archive(self):
        root, archive, release = self.fixture()
        # The pinned snapshot is one JSON payload in the synthetic bundle.
        value = json.loads((root / full.SNAPSHOT).read_text(encoding="utf-8"))["release"]
        self.policy(root, removed_text_sha256=[screen_content.fingerprint(value)],
                    removed_reference_sha256=[screen_content.fingerprint("schema_version")])
        report = screen_content.audit_archive(archive, root, release)
        self.assertFalse(report["known_removals_absent"])
        self.assertGreater(report["json_payloads_checked"], 0)
        self.assertNotIn(value, json.dumps(report["issues"]))

    def test_malformed_json_cannot_be_reported_clean(self):
        root, archive, release = self.fixture(valid_json=False)
        with self.assertRaises(json.JSONDecodeError):
            screen_content.audit_archive(archive, root, release)

    def test_wrong_archive_pin_rejected(self):
        root, archive, release = self.fixture()
        with self.assertRaisesRegex(RuntimeError, "checksum"):
            screen_content.audit_archive(archive, root, {**release, "sha256": "0" * 64})

if __name__ == "__main__":
    unittest.main()
