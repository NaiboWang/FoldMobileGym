"""Read-only triage of built-in JSON content and authenticated media archives.

Keyword candidates require human review. Neither a zero candidate count nor
archive integrity proves visual/semantic safety. Reports never include raw text,
URLs, thumbnails, or extracted media. No network calls or automatic deletions.
"""
from __future__ import annotations
import argparse
import collections
import hashlib
import json
from pathlib import Path
import re
from content_review import load_review
from media_inventory import ROOT, checked_file, tracked_names
from standalone_media import scan

RULES = {
    "adult_content": re.compile(
        r"\b(?:porn(?:hub|ography|ographic)?|hentai|blowjobs?|handjobs?|cumshots?|gangbang|onlyfans|masturbat\w*|incest|nudes?|nsfw|sexual intercourse|sex tapes?|sex videos?|anal sex|oral sex)\b"
        r"|色情(?!感|绪|歌|况)|裸照|裸体|做爱|性交(?!流|织|往)|口交|自慰|强奸|轮奸|约炮|一夜情|禁忌恋|性虐|露点(?!脸)|乳头|阴茎|阴道|精液|淫秽", re.I),
    "adult_promotion": re.compile(
        r"成人(?:精品|视频|电影)|看片网址|黄片网址|关注我主页|视频看我主页|色情直播|内射|射精|痴女|无码|淫妻|找炮友|porn movies|91porn", re.I),
    "possible_phone_in_text": re.compile(r"(?<![a-zA-Z0-9])(?:\+?86[ -]?)?1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?![a-zA-Z0-9])"),
    "graphic_violence": re.compile(
        r"\b(?:behead\w*|dismember\w*|gore|gory|suicide methods?|kill yourself)\b|碎尸|分尸|砍头|自杀教程|血腥视频", re.I),
    "privacy_context": re.compile(
        r"\b(?:doxx?\w*|social security number|my (?:ssn|password)|leaked (?:photos?|videos?|address))\b|身份证号|我的密码|他的住址|开盒|人肉搜索|偷拍|隐私泄露", re.I),
}

def fingerprint(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()

def strings(value, pointer=""):
    """Yield JSON values AND keys; JSON-pointer escaping keeps locations stable."""
    if isinstance(value, dict):
        for key, child in value.items():
            token = str(key).replace("~", "~0").replace("/", "~1")
            # Do not put source URLs or arbitrary long keys in a report location.
            if "://" in str(key) or len(token) > 120:
                token = "sha256:" + fingerprint(str(key))
            location = pointer + "/" + token
            yield location + "/@key", str(key)
            yield from strings(child, location)
    elif isinstance(value, list):
        for number, child in enumerate(value):
            yield from strings(child, pointer + "/" + str(number))
    elif isinstance(value, str):
        yield pointer, value

def data_strings(path: Path):
    with path.open(encoding="utf-8-sig") as stream:
        if path.suffix == ".jsonl":
            for number, line in enumerate(stream, 1):
                if line.strip():
                    yield from strings(json.loads(line), f"/line/{number}")
        else:
            yield from strings(json.load(stream))


def candidates(root: Path = ROOT, names=None) -> dict:
    rows, sources, totals = [], [], collections.Counter()
    for name in tracked_names(root) if names is None else sorted(set(names)):
        if (not name.startswith(("foldmobilegym/apps/", "foldmobilegym/system/"))
                or "/data/" not in name or not name.endswith((".json", ".jsonl"))):
            continue
        path = checked_file(root, name)
        with path.open("rb") as stream:
            source_digest = hashlib.file_digest(stream, "sha256").hexdigest()
        totals["json_files"] += 1
        sources.append({"path": name, "sha256": source_digest})
        for field, text in data_strings(path):
            totals["string_values_and_keys"] += 1
            if text.startswith(("https://", "http://")):
                totals["remote_reference_fields"] += 1
            categories = [label for label, rule in RULES.items() if rule.search(text)]
            if text.startswith(("https://", "http://", "./", "/")) or text.isdecimal():
                categories = [label for label in categories if label != "possible_phone_in_text"]
            if categories:
                rows.append({"path": name, "field": field, "categories": categories,
                             "sha256": fingerprint(text)})
    return {"scope": "Read-only heuristic triage; each candidate needs human context review, not automatic deletion.",
            "all_images_reviewed": False, "statistics": dict(totals),
            "sources": sources, "candidates": rows}

def audit_archive(archive: Path, root: Path = ROOT, release=None) -> dict:
    policy = load_review(root)
    denied_blobs = set(policy.get("removed_media_sha256", [])) | set(policy.get("retired_dataset_sha256", []))
    denied_strings = set(policy.get("removed_text_sha256", [])) | set(policy.get("removed_reference_sha256", []))
    json_blobs, findings = set(), []
    counts = collections.Counter()
    def prepare(index, records):
        for name, record in records.items():
            if record["sha256"] in denied_blobs:
                findings.append({"issue": "reviewed payload still listed", "sha256": record["sha256"]})
            if name.lower().endswith(".json"):
                json_blobs.add(record["sha256"])
        for field, text in strings(index):
            if fingerprint(text) in denied_strings:
                findings.append({"issue": "reviewed string in archive index", "sha256": fingerprint(text)})
    def consume(name, stream, checksum):
        chunks, size = [], 0
        is_json = name in json_blobs
        if name in denied_blobs:
            findings.append({"issue": "reviewed payload present", "sha256": name})
        while block := stream.read(1024 * 1024):
            checksum.update(block)
            if is_json:
                size += len(block)
                if size > 128 * 1024**2:
                    raise RuntimeError("JSON payload exceeds bounded content review size")
                chunks.append(block)
        if is_json:
            data = json.loads(b"".join(chunks).decode("utf-8-sig"))
            counts["json_payloads_checked"] += 1
            for field, text in strings(data):
                counts["json_strings_and_keys_checked"] += 1
                sha = fingerprint(text)
                if sha in denied_strings:
                    findings.append({"issue": "reviewed string in archive JSON", "payload_sha256": name, "sha256": sha})
    integrity = scan(archive, release=release, prepare=prepare, consume=consume)
    return {"integrity": integrity, "known_removals_absent": not findings,
            "all_images_reviewed": False,
            "scope": "Every payload SHA-256 authenticated; known removals checked in all records and JSON payloads. No visual certification or Git-history check.",
            **dict(counts), "issues": findings}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--archive", type=Path)
    parser.add_argument("--release-record", type=Path, help="Optional independently pinned archive checksum JSON")
    parser.add_argument("--report", type=Path, help="Write digest-only results; refuses to overwrite")
    args = parser.parse_args()
    if args.release_record and not args.archive:
        parser.error("--release-record requires --archive")
    release = json.loads(args.release_record.read_text(encoding="utf-8")) if args.release_record else None
    result = audit_archive(args.archive, args.root, release) if args.archive else candidates(args.root)
    if args.report:
        with args.report.open("x", encoding="utf-8") as stream:
            json.dump(result, stream, indent=2)
            stream.write("\n")
        print(json.dumps({key: value for key, value in result.items() if key not in {"sources", "candidates"}}))
    else:
        print(json.dumps(result, indent=2))
    return 1 if result.get("known_removals_absent") is False else 0

if __name__ == "__main__":
    raise SystemExit(main())
