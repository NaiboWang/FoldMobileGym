import unittest
from jpeg_privacy import strip_private_metadata

class JpegPrivacyTests(unittest.TestCase):
    def segment(self, marker, payload):
        return bytes([255, marker]) + (len(payload)+2).to_bytes(2, "big") + payload

    def test_metadata_removed_while_scan_and_color_profiles_preserved(self):
        start = b"\xff\xd8"
        jfif = self.segment(224, b"JFIF synthetic")
        icc = self.segment(226, b"ICC synthetic")
        scan = self.segment(218, b"scan header") + b"synthetic scan \xff\x00 data\xff\xd9"
        metadata = b"".join(self.segment(m, b"synthetic private metadata") for m in [225,237,254])
        self.assertEqual(strip_private_metadata(start+jfif+metadata+icc+scan), start+jfif+icc+scan)
        self.assertEqual(strip_private_metadata(start+jfif+icc+scan), start+jfif+icc+scan)

    def test_invalid_or_ambiguous_streams_fail_closed(self):
        for raw in [b"not jpeg", b"\xff\xd8\xff", b"\xff\xd8\xff\xe1\x00\x01", b"\xff\xd8\xff\xe1\x00\xffx", b"\xff\xd8\xff\x00", b"\xff\xd8\xff\xd9trailer"]:
            with self.assertRaises(ValueError):strip_private_metadata(raw)

if __name__ == "__main__":unittest.main()
