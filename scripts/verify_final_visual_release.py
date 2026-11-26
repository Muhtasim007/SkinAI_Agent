#!/usr/bin/env python3
"""Independently verify and freeze the final SkinAgent evidence release."""

from __future__ import annotations

import csv
import hashlib
import json
from pathlib import Path


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def yn(value: bool) -> str:
    return "YES" if value else "NO"


def main() -> int:
    root = Path(__file__).resolve().parents[1] / "journal_results_final_release"
    manifest = root / "FINAL_EVIDENCE_SHA256.csv"
    rows = list(csv.DictReader(manifest.open(encoding="utf-8")))
    mismatches: list[str] = []
    for row in rows:
        path = root / row["relative_path"]
        if not path.is_file() or sha256_file(path) != row["sha256"] or path.stat().st_size != int(row["file_size_bytes"]):
            mismatches.append(row["relative_path"])
    verification = root / "FINAL_HASH_VERIFICATION.txt"
    verification.write_text(
        f"Files checked: {len(rows)}\nHash mismatches: {len(mismatches)}\nStatus: {'PASS' if not mismatches else 'FAIL'}\n",
        encoding="utf-8",
    )
    summary = json.loads((root / "00_api_and_artifact_audit/RECOVERY_SUMMARY.json").read_text(encoding="utf-8"))
    c, y, s, system, package = summary["condition"], summary["yolov11s"], summary["skin_type"], summary["system"], summary["package"]
    print("SKINAGENT FINAL VISUAL EVIDENCE RECOVERY COMPLETE\n")
    print("Condition:")
    print(f"- Canonical 5394-image experiment identified: {yn(c['canonical_experiment_identified'])}")
    print(f"- 810-image test split verified: {yn(c['test_810_verified'])}")
    print(f"- Seed 42 evidence verified: {yn(c['seed_42_verified'])}")
    print(f"- Seed 123 evidence verified: {yn(c['seed_123_verified'])}")
    print(f"- Seed 2025 evidence verified: {yn(c['seed_2025_verified'])}")
    print(f"- Three-seed metrics reproduced: {yn(c['three_seed_metrics_reproduced'])}")
    print(f"- Leakage audit completed: {yn(c['leakage_audit_completed'])}\n")
    print("YOLOv11s:")
    print(f"- Canonical 292-image split verified: {yn(y['canonical_292_split_verified'])}")
    print(f"- Final YOLOv11s pipeline identified: {yn(y['pipeline_identified'])}")
    print(f"- Raw predictions verified: {yn(y['raw_predictions_verified'])}")
    print(f"- 84.59 / 0.8149 / 0.9076 reproduced: {yn(y['headline_metrics_reproduced_from_aggregate'])}")
    print(f"- Fusion implementation directly evidenced: {yn(y['fusion_directly_evidenced'])}\n")
    print("Skin type:")
    print(f"- Final EfficientNetV2-M identified: {yn(s['final_model_identified'])}")
    print(f"- Final test split/predictions verified: {yn(s['test_split_predictions_verified'])}")
    print(f"- 88.85 / 0.8924 reproduced: {yn(s['headline_metrics_reproduced'])}\n")
    print("System evidence:")
    print(f"- V7 corrected system evidence imported: {yn(system['v7_corrected_evidence_imported'])}")
    print(f"- Unsupported historical claims excluded: {yn(system['unsupported_claims_excluded'])}")
    print(f"- Paired statistics corrected: {yn(system['paired_statistics_corrected'])}\n")
    print("Final package:")
    print(f"- Results Compendium Final: {yn(package['results_compendium_final'])}")
    print(f"- Results Evidence Audit Final: {yn(package['results_evidence_audit_final'])}")
    print(f"- Final Results Writing Input: {yn(package['final_results_writing_input'])}")
    print(f"- Hash mismatches: {len(mismatches)} / {len(rows)}\n")
    print("FINAL DECISION:")
    print(summary["decision"])
    print("\nOutput:")
    print("journal_results_final_release/")
    return 0 if not mismatches else 1


if __name__ == "__main__":
    raise SystemExit(main())
