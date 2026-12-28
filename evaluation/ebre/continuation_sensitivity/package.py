"""Build Supplement S14 and verify its contents over the pinned S13 package."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BASE_SHA = "ddae4208a3d65ceb3d4baafdccfca558c484f8a4b1885850bdeb337989c15106"
PARENT = "f76a2810bf00eac4cbe40283aeb652d3f90da3e7"
REPORTS = (
    "research/SUPERVISOR_RESPONSE.md", "research/CLAIM_TO_EVIDENCE.md",
    "research/REMAINING_RESEARCH_GAPS.md", "output/pdf/EBRE-supervisor-revision.pdf",
    "evaluation/ebre/release_audit/paper.py", "evaluation/ebre/release_audit/paper.md.in",
    "evaluation/ebre/release_audit/MANUSCRIPT.md",
)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def stable_zip(target, members):
    with zipfile.ZipFile(target, "x", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, data in sorted(members.items()):
            info = zipfile.ZipInfo(name)
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, data)


def build(target):
    paths = [p for p in HERE.rglob("*") if p.is_file() and "__pycache__" not in p.parts]
    paths.extend(ROOT / name for name in REPORTS)
    members = {p.relative_to(ROOT).as_posix(): p.read_bytes() for p in paths}
    manifest = dict(supplement="S14", parent_commit=PARENT, parent_archive_sha256=BASE_SHA,
                    files={name: sha(data) for name, data in sorted(members.items())})
    members["S14-MANIFEST.json"] = (json.dumps(manifest, indent=2) + "\n").encode()
    stable_zip(target, members)
    target.with_suffix(".sha256").write_text(sha(target.read_bytes()) + "  " + target.name + "\n",
                                             encoding="ascii", newline="\n")
    print(f"{len(paths)} S14 files")


def read_checked(path, manifest_name):
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        manifest = json.loads(archive.read(manifest_name))
        entries = manifest["files"]
        assert len(archive.namelist()) == len(entries) + 1
        assert set(archive.namelist()) == set(entries) | {manifest_name}
        members = {}
        for name, digest in entries.items():
            parts = PurePosixPath(name).parts
            assert parts and all(p not in {"..", "/"} for p in parts)
            assert "\\" not in name and ":" not in name and not name.startswith("/")
            data = archive.read(name)
            assert sha(data) == digest, name
            members[name] = data
    return manifest, members


def extract(base, supplement, output):
    assert sha(base.read_bytes()) == BASE_SHA
    assert sha(supplement.read_bytes()) == supplement.with_suffix(".sha256").read_text().split()[0]
    base_manifest, original = read_checked(base, "MANIFEST.json")
    extra_manifest, extra = read_checked(supplement, "S14-MANIFEST.json")
    assert base_manifest["commit"] == extra_manifest["parent_commit"] == PARENT
    assert extra_manifest["parent_archive_sha256"] == BASE_SHA
    assert set(original) & set(extra) == set(REPORTS)
    merged = original | extra
    output.mkdir(parents=True, exist_ok=False)
    for name, data in merged.items():
        path = output / name
        assert path.resolve().is_relative_to(output.resolve()), name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    print(f"{len(merged)} extracted files")


if __name__ == "__main__":
    assert __debug__
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["build", "extract"])
    parser.add_argument("paths", nargs="+", type=Path)
    args = parser.parse_args()
    (build if args.command == "build" else extract)(*(p.resolve() for p in args.paths))
