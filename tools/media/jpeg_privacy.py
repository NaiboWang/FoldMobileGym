"""Remove EXIF/XMP/IPTC/comments from JPEG headers without recompressing pixels.

Pure byte transformation, no filesystem writes. APP0/JFIF, APP2/ICC and scan data
are preserved. Ambiguous/malformed marker streams fail closed.
"""

def strip_private_metadata(data: bytes) -> bytes:
    if data[:2] != b"\xff\xd8":
        raise ValueError("Expected JPEG SOI")
    output = bytearray(data[:2])
    offset = 2
    while offset < len(data):
        start = offset
        if data[offset] != 255:
            raise ValueError("Invalid JPEG marker boundary")
        while offset < len(data) and data[offset] == 255:
            offset += 1
        if offset >= len(data):
            raise ValueError("Truncated JPEG marker")
        marker = data[offset]
        offset += 1
        if marker == 0 or marker == 216 or 208 <= marker <= 215:
            raise ValueError("Unexpected marker before JPEG scan")
        if marker == 217:
            if offset != len(data):
                raise ValueError("Trailing data before JPEG scan")
            output.extend(data[start:offset])
            return bytes(output)
        if marker == 1:
            output.extend(data[start:offset])
            continue
        if offset + 2 > len(data):
            raise ValueError("Truncated JPEG segment length")
        length = int.from_bytes(data[offset:offset + 2], "big")
        end = offset + length
        if length < 2 or end > len(data):
            raise ValueError("Invalid JPEG segment length")
        if marker == 218:
            # JPEG entropy/progressive scan stream stays byte-for-byte intact.
            # Caller must verify no metadata remains with the image parser.
            if not data.endswith(b"\xff\xd9"):
                raise ValueError("Missing final JPEG EOI")
            output.extend(data[start:])
            return bytes(output)
        if marker not in {225, 237, 254}:  # APP1(EXIF/XMP), APP13(IPTC), COM
            output.extend(data[start:end])
        offset = end
    raise ValueError("JPEG has no terminal marker")
