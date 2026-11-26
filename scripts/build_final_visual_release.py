#!/usr/bin/env python3
"""Build the final SkinAgent evidence release from frozen, traceable sources."""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import math
import shutil
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable

import requests


CLASSES_SEVERITY = ["Mild", "Moderate", "Severe", "VerySevere"]
COMPENDIUM_FIELDS = [
    "claim_id",
    "component",
    "experiment",
    "evidence_source_version",
    "metric",
    "numerator",
    "denominator",
    "value",
    "units",
    "seed_count",
    "confidence_interval",
    "statistical_test",
    "p_value",
    "raw_evidence_file",
    "computation_script",
    "model_checkpoint_identity",
    "dataset_split_identity",
    "evidence_level",
    "caveat",
    "status",
]


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def combined_sha256(paths: Iterable[Path]) -> str | None:
    existing = sorted((path for path in paths if path.is_file()), key=str)
    if not existing:
        return None
    digest = hashlib.sha256()
    for path in existing:
        digest.update(path.name.encode("utf-8"))
        digest.update(b"\0")
        digest.update(path.read_bytes())
        digest.update(b"\0")
    return digest.hexdigest()


def write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text.rstrip() + "\n", encoding="utf-8")


def write_json(path: Path, value: Any) -> None:
    write_text(path, json.dumps(value, indent=2, sort_keys=True))


def write_csv(path: Path, rows: list[dict[str, Any]], fields: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def safe_source_label(path: Path, repo: Path, thesis_root: Path, paper_root: Path) -> str:
    for root, label in ((repo, "."), (thesis_root, "~/Downloads/Thesis"), (paper_root, "~/Desktop/Skin agent paper")):
        try:
            rel = path.resolve().relative_to(root.resolve())
            return str(Path(label) / rel)
        except ValueError:
            continue
    return path.name


def wilson(successes: int, total: int, z: float = 1.959963984540054) -> tuple[float, float]:
    if total <= 0:
        return (0.0, 0.0)
    p = successes / total
    denominator = 1 + z * z / total
    center = (p + z * z / (2 * total)) / denominator
    spread = z * math.sqrt((p * (1 - p) + z * z / (4 * total)) / total) / denominator
    return max(0.0, center - spread), min(1.0, center + spread)


def exact_zero_upper(total: int, alpha: float = 0.05) -> float:
    return 1 - alpha ** (1 / total)


def exact_mcnemar(b: int, c: int) -> float:
    n = b + c
    if n == 0:
        return 1.0
    k = min(b, c)
    return min(1.0, 2 * sum(math.comb(n, index) for index in range(k + 1)) / (2**n))


def macro_f1_from_matrix(matrix: list[list[int]]) -> float:
    values: list[float] = []
    for index in range(len(matrix)):
        tp = matrix[index][index]
        fp = sum(row[index] for row in matrix) - tp
        fn = sum(matrix[index]) - tp
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        values.append(2 * precision * recall / (precision + recall) if precision + recall else 0.0)
    return sum(values) / len(values)


def qwk_from_matrix(matrix: list[list[int]]) -> float:
    n_classes = len(matrix)
    total = sum(sum(row) for row in matrix)
    actual = [sum(row) for row in matrix]
    predicted = [sum(matrix[row][col] for row in range(n_classes)) for col in range(n_classes)]
    observed_weighted = 0.0
    expected_weighted = 0.0
    scale = (n_classes - 1) ** 2
    for row in range(n_classes):
        for col in range(n_classes):
            weight = (row - col) ** 2 / scale
            observed_weighted += weight * matrix[row][col] / total
            expected_weighted += weight * (actual[row] * predicted[col] / total) / total
    return 1 - observed_weighted / expected_weighted


def probe_api(base_url: str) -> dict[str, Any]:
    result: dict[str, Any] = {"api_url": base_url, "reachable": False}
    headers = {"ngrok-skip-browser-warning": "true", "User-Agent": "SkinAgent-Evidence-Audit/1.0"}
    try:
        root = requests.get(base_url + "/", headers=headers, timeout=15)
        health = requests.get(base_url + "/health", headers=headers, timeout=15)
        openapi = requests.get(base_url + "/openapi.json", headers=headers, timeout=15)
        result["http_status"] = {"root": root.status_code, "health": health.status_code, "openapi": openapi.status_code}
        result["reachable"] = root.ok and health.ok
        result["root"] = root.json() if root.ok else {}
        result["health"] = health.json() if health.ok else {}
        result["openapi_sha256"] = hashlib.sha256(openapi.content).hexdigest() if openapi.ok else None
    except Exception as exc:
        result["probe_error"] = type(exc).__name__
    return result


def sanitized_api_manifest(repo: Path, thesis_root: Path) -> list[dict[str, Any]]:
    condition_url = "https://grandkid-prison-stagnate.ngrok-free.dev"
    skin_type_url = "https://suds-isolated-repave.ngrok-free.dev"
    severity_url = "https://yard-maimed-throwback.ngrok-free.dev"
    condition = probe_api(condition_url)
    skin_type = probe_api(skin_type_url)
    severity = probe_api(severity_url)

    condition_health = condition.get("health", {})
    condition_checkpoint = Path(str(condition_health.get("checkpoint", "missing")))
    skin_health = skin_type.get("health", {})
    skin_checkpoint = Path(str(skin_health.get("skin_type_model_path", "missing")))
    severity_health = severity.get("health", {})
    severity_yolo = Path(str(severity_health.get("yolo_weights", "missing")))
    severity_cnn = Path(str(severity_health.get("cnn_checkpoint", "missing")))

    condition_code_root = thesis_root / "Skin papers/wrinkles spot papers/skin_condition_api_fastapi/app"
    skin_code_root = thesis_root / "Skin papers/Skin type papers/skin_ai_api_phase1_fastapi/app"
    severity_code_root = thesis_root / "Skin papers/Acne New papers/acne_severity_api_template/app"

    return [
        {
            "service_name": "skin_condition",
            "api_url": condition_url,
            "reachable": condition.get("reachable", False),
            "model_architecture": condition_health.get("model") or condition.get("root", {}).get("model"),
            "checkpoint_filename": condition_checkpoint.name,
            "checkpoint_sha256": None,
            "checkpoint_hash_status": "NOT_EXPOSED_BY_API",
            "class_mapping": condition_health.get("classes", []),
            "model_experiment_id": condition_checkpoint.parent.parent.name if condition_checkpoint.name != "missing" else None,
            "inference_code_path": "remote Colab API; local candidate template is not proven byte-identical",
            "local_candidate_api_code_sha256": combined_sha256(condition_code_root.glob("*.py")),
            "api_openapi_sha256": condition.get("openapi_sha256"),
            "dataset_task": "Acne/Pores/Wrinkles condition classification",
            "relevant_seed": 42,
            "identity_status": "PARTIAL_CANONICAL_SEED42_PATH_MATCH",
            "notes": "Health metadata identifies GroupSafe_dhash5 EfficientNetV2-S seed 42 and a validation-fitted temperature, but no checkpoint hash or frozen 810-image manifest is exposed.",
        },
        {
            "service_name": "skin_type",
            "api_url": skin_type_url,
            "reachable": skin_type.get("reachable", False),
            "model_architecture": "tf_efficientnetv2_m",
            "checkpoint_filename": skin_checkpoint.name,
            "checkpoint_sha256": None,
            "checkpoint_hash_status": "NOT_EXPOSED_BY_API",
            "class_mapping": ["combination", "dry", "normal", "oily"],
            "model_experiment_id": "run_tf_efficientnetv2_m_img384",
            "inference_code_path": "skin_ai_api_phase1_fastapi/app",
            "local_candidate_api_code_sha256": combined_sha256(skin_code_root.glob("*.py")),
            "api_openapi_sha256": skin_type.get("openapi_sha256"),
            "dataset_task": "four-class model-estimated visual skin-type category",
            "relevant_seed": 42,
            "identity_status": "LINKED_TO_APPROVED_FINAL_MODEL_BY_PATH_CONFIG_AND_REPRODUCTION",
            "notes": f"API health reports checkpoint {skin_checkpoint.name}, TTA={skin_health.get('use_tta')}; exact checkpoint hash is not exposed.",
        },
        {
            "service_name": "acne_severity",
            "api_url": severity_url,
            "reachable": severity.get("reachable", False),
            "model_architecture": "ConvNeXtV2-Large plus YOLOv12s count ensemble",
            "checkpoint_filename": {"cnn": severity_cnn.name, "detector": severity_yolo.name},
            "checkpoint_sha256": None,
            "checkpoint_hash_status": "NOT_EXPOSED_BY_API",
            "class_mapping": severity_health.get("classes", []),
            "model_experiment_id": severity_yolo.parent.parent.name if severity_yolo.name != "missing" else None,
            "inference_code_path": "remote Colab API; local candidate template available",
            "local_candidate_api_code_sha256": combined_sha256(severity_code_root.glob("*.py")),
            "api_openapi_sha256": severity.get("openapi_sha256"),
            "dataset_task": "four-class count-informed ordinal acne-severity support",
            "relevant_seed": 42,
            "identity_status": "WRONG_EXPERIMENT_VERSION",
            "notes": "Live endpoint explicitly reports YOLOv12s. It was excluded from the approved YOLOv11s-only manuscript evidence and was not evaluated.",
        },
    ]


def create_artifact_discovery(
    output: Path,
    repo: Path,
    thesis_root: Path,
    paper_root: Path,
    api_manifest: list[dict[str, Any]],
) -> None:
    candidates = [
        ("Frozen V7 package", repo / "journal_results_final_v7/FINAL_EVIDENCE_SHA256_V7.csv", True, "Authoritative system evidence"),
        ("Condition group-safe split builder/audit", thesis_root / "Skin papers/wrinkles spot papers/skin condition new code/Skin_Condition1.ipynb", True, "Executed notebook proves 5,394 and 3,775/809/810 counts plus aggregate dHash audit"),
        ("Condition EfficientNetV2-S seed runner", thesis_root / "Skin papers/wrinkles spot papers/skin condition new code/skin_condition_parallel_seed_scripts/skin_condition_efficientnetv2_s_single_seed_runner.py", True, "Canonical training/evaluation code; no local outputs"),
        ("Condition local split candidate", thesis_root / "Dataset/Skin_v2_3class_ready_exact_only/split_manifest.csv", False, "5,579-image exact-only split; wrong experiment version"),
        ("Condition final 810-image manifest", thesis_root / "Dataset/Dataset_GroupSafe_dhash5/group_safe_split_manifest.csv", False, "Not found locally"),
        ("Condition seed 42 predictions", thesis_root / "Training_Outputs/seed42/test_predictions.csv", False, "Not found locally or exposed by API"),
        ("Condition seed 123 predictions", thesis_root / "Training_Outputs/seed123/test_predictions.csv", False, "Not found locally or exposed by API"),
        ("Condition seed 2025 predictions", thesis_root / "Training_Outputs/seed2025/test_predictions.csv", False, "Not found locally or exposed by API"),
        ("Skin-type executed final notebook", thesis_root / "Skin papers/Skin type papers/skin type code/efficientnetv2_m_2.ipynb", True, "Executed final EfficientNetV2-M run"),
        ("Skin-type frozen 592-image test set", thesis_root / "Dataset/skin_typev1.folder/test", True, "Exact 592-image split present"),
        ("Skin-type local checkpoint", thesis_root / "Skin papers/Skin type papers/skin_ai_api_phase1_fastapi/models/skin_type/best_model.pth", False, "Binary absent locally; API reports it loaded remotely"),
        ("YOLOv11s executed training notebook", thesis_root / "Skin papers/Acne New papers/Acne code/yolov11s.ipynb", True, "Executed YOLOv11s training/test evidence on 292 images"),
        ("YOLOv11s count export notebook", thesis_root / "Skin papers/Acne New papers/Acne code/Untitled0.ipynb", True, "Directly links yolo_exports_fold0 to YOLOv11s best.pt and records selected threshold"),
        ("Final severity ensemble notebook", thesis_root / "Skin papers/Acne New papers/Acne code/ENSEMBLE_84_59.ipynb", True, "Executed aggregate result and exact logistic-regression fusion code"),
        ("Severity CNN component test probabilities", thesis_root / "Skin papers/Acne New papers/acne csv/cnn_probs_test.csv", True, "292 authentic CNN component predictions and true labels"),
        ("YOLOv11s final per-image count export", thesis_root / "Skin papers/Acne New papers/acne csv/yolo_counts_test_yolov11s.csv", False, "Not found; generic local export is proven YOLOv12s"),
        ("YOLOv11s checkpoint", thesis_root / "Skin papers/Acne New papers/checkpoints/yolo11s/best.pt", False, "Not found locally and not served by current severity API"),
        ("Canonical manuscript DOCX", paper_root / "skin care ai agent/SkinAgent_AI_Supervisor_Ready_Revised.docx", True, "Documentary reference only"),
        ("Canonical condition PDF", paper_root / "Thesis Journal Writing .pdf", True, "Documentary reference only"),
    ]
    rows: list[dict[str, Any]] = []
    for expected, path, usable_if_exists, note in candidates:
        exists = path.exists()
        checksum = sha256_file(path) if path.is_file() else None
        canonical = exists and usable_if_exists
        if "exact-only" in note or "wrong experiment" in note.lower():
            canonical = False
        rows.append(
            {
                "expected": expected,
                "path": safe_source_label(path, repo, thesis_root, paper_root),
                "exists": exists,
                "sha256": checksum,
                "usable": bool(exists and usable_if_exists),
                "canonical_identity_proven": canonical,
                "notes": note,
            }
        )

    lines = [
        "# Final Artifact Discovery",
        "",
        f"Audit timestamp (UTC): {datetime.now(timezone.utc).isoformat()}",
        "",
        "Searched locations: repository, `~/Downloads/Thesis`, `~/Desktop/Skin agent paper`, `~/Documents`, `~/Library/CloudStorage`, `/Volumes`, and temporary Colab-like mount locations. No local `/content/drive` mount was available.",
        "",
        "| Expected artifact | Discovered path | Exists | SHA-256 | Usable | Canonical identity proven | Notes |",
        "|---|---|---:|---|---:|---:|---|",
    ]
    for row in rows:
        lines.append(
            "| {expected} | `{path}` | {exists} | `{sha}` | {usable} | {canonical} | {notes} |".format(
                expected=row["expected"],
                path=row["path"],
                exists="YES" if row["exists"] else "NO",
                sha=row["sha256"] or "NOT_AVAILABLE",
                usable="YES" if row["usable"] else "NO",
                canonical="YES" if row["canonical_identity_proven"] else "NO",
                notes=row["notes"],
            )
        )
    lines.extend(
        [
            "",
            "## Boundary Findings",
            "",
            "- The local `Skin_v2_3class_ready_exact_only` split contains 5,579 images (3,907/837/836), not the canonical 5,394-image group-safe experiment. It is `WRONG_EXPERIMENT_VERSION` for final condition metrics.",
            "- The current acne-severity API declares YOLOv12s in both health metadata and OpenAPI description. It is `WRONG_EXPERIMENT_VERSION` for this release.",
            "- Detector-focused LENS-GRF/YOLOv12 material found elsewhere on disk was logged as excluded and was not imported into the approved YOLOv11s evidence.",
            "- The final skin-type split and live API were usable for a one-time frozen test inference pass.",
        ]
    )
    write_text(output / "00_api_and_artifact_audit/FINAL_ARTIFACT_DISCOVERY.md", "\n".join(lines))


def create_condition_bundle(output: Path, thesis_root: Path, api_entry: dict[str, Any]) -> None:
    target = output / "01_condition_final"
    target.mkdir(parents=True, exist_ok=True)
    prediction_fields = ["sample_id", "true_class", "predicted_class", "p_acne", "p_pores", "p_wrinkles"]
    write_csv(target / "test_manifest_810.csv", [], ["sample_id", "true_class", "image_sha256"])
    for seed in (42, 123, 2025):
        write_csv(target / f"seed_{seed}_predictions.csv", [], prediction_fields)
    reference_rows = [
        {"metric": "accuracy", "reference_mean": 0.9984, "reference_sample_sd": 0.0007, "reproduced_mean": "", "reproduced_sample_sd": "", "status": "BLOCKED"},
        {"metric": "macro_f1", "reference_mean": 0.9985, "reference_sample_sd": 0.0007, "reproduced_mean": "", "reproduced_sample_sd": "", "status": "BLOCKED"},
        {"metric": "macro_auroc", "reference_mean": 0.999984, "reference_sample_sd": 0.000026, "reproduced_mean": "", "reproduced_sample_sd": "", "status": "BLOCKED"},
        {"metric": "macro_auprc", "reference_mean": 0.999972, "reference_sample_sd": 0.000046, "reproduced_mean": "", "reproduced_sample_sd": "", "status": "BLOCKED"},
        {"metric": "ece", "reference_mean": 0.00975, "reference_sample_sd": 0.00137, "reproduced_mean": "", "reproduced_sample_sd": "", "status": "BLOCKED"},
        {"metric": "acne_miss_rate", "reference_mean": 0.0023, "reference_sample_sd": 0.0020, "reproduced_mean": "", "reproduced_sample_sd": "", "status": "BLOCKED"},
        {"metric": "false_acne_routing_rate", "reference_mean": 0.0013, "reference_sample_sd": 0.0011, "reproduced_mean": "", "reproduced_sample_sd": "", "status": "BLOCKED"},
    ]
    write_csv(
        target / "three_seed_metrics.csv",
        reference_rows,
        ["metric", "reference_mean", "reference_sample_sd", "reproduced_mean", "reproduced_sample_sd", "status"],
    )
    builder = thesis_root / "Skin papers/wrinkles spot papers/skin condition new code/Skin_Condition1.ipynb"
    runner = thesis_root / "Skin papers/wrinkles spot papers/skin condition new code/skin_condition_parallel_seed_scripts/skin_condition_efficientnetv2_s_single_seed_runner.py"
    write_json(
        target / "three_seed_summary.json",
        {
            "status": "BLOCKED_ORIGINAL_VISUAL_EVIDENCE_NOT_RECOVERABLE",
            "canonical_experiment_identified": True,
            "canonical_test_manifest_available": False,
            "seed_prediction_files_available": {"42": False, "123": False, "2025": False},
            "documentary_macro_auprc_sd_percent": 0.0046,
            "reason": "The executed split builder and final training code were recovered, but the frozen 810-image manifest, three checkpoints, and per-image probabilities were not accessible.",
        },
    )
    write_json(
        target / "condition_model_manifest.json",
        {
            "task": "three-class skin-condition classification",
            "classes": ["Acne", "Pores", "Wrinkles"],
            "dataset_identity": "Dataset_GroupSafe_dhash5",
            "dataset_counts": {"total": 5394, "train": 3775, "validation": 809, "test": 810},
            "architecture": "EfficientNetV2-S",
            "model_name": "tf_efficientnetv2_s.in21k_ft_in1k",
            "seeds": [42, 123, 2025],
            "split_builder_notebook_sha256": sha256_file(builder),
            "single_seed_runner_sha256": sha256_file(runner),
            "live_seed_42_api_identity": api_entry,
            "checkpoint_hashes": {"42": None, "123": None, "2025": None},
            "status": "BLOCKED",
        },
    )
    write_json(
        target / "calibration_status.json",
        {
            "method": "temperature scaling",
            "fit_partition": "validation",
            "test_label_fit": False,
            "code_evidence_sha256": sha256_file(runner),
            "live_seed_42_temperature": 0.7648881673812866,
            "calibration_parameter_files_available": False,
            "pre_and_post_calibration_predictions_available": False,
            "ece_status": "BLOCKED",
        },
    )
    write_text(
        target / "STATUS.md",
        """# Condition Evidence Status

`BLOCKED_ORIGINAL_VISUAL_EVIDENCE_NOT_RECOVERABLE`

The canonical 5,394-image, 3,775/809/810, Acne/Pores/Wrinkles EfficientNetV2-S experiment is identified by executed split-builder output, final training code, and a live seed-42 API checkpoint path. The exact 810-image manifest, per-image predictions, checkpoint hashes, and seed-123/2025 model evidence are not locally available or exposed by the API. Documentary values, including Macro-AUPRC SD `+/- 0.0046%`, remain ineligible for strict Results reporting.
""",
    )
    write_text(target / "condition_metric_script.py", CONDITION_METRIC_SCRIPT)


CONDITION_METRIC_SCRIPT = r'''#!/usr/bin/env python3
"""Recompute condition metrics from an authentic per-image prediction CSV."""
import argparse, json
import numpy as np
import pandas as pd
from sklearn.calibration import calibration_curve
from sklearn.metrics import (accuracy_score, average_precision_score, balanced_accuracy_score,
    brier_score_loss, f1_score, precision_score, recall_score, roc_auc_score)
from sklearn.preprocessing import label_binarize

parser=argparse.ArgumentParser(); parser.add_argument("predictions"); args=parser.parse_args()
df=pd.read_csv(args.predictions)
required={"true_class","predicted_class","p_acne","p_pores","p_wrinkles"}
if not required <= set(df): raise ValueError(f"Missing columns: {sorted(required-set(df))}")
classes=["Acne","Pores","Wrinkles"]; probs=df[["p_acne","p_pores","p_wrinkles"]].to_numpy(float)
y=np.array([classes.index(v) for v in df.true_class]); pred=np.array([classes.index(v) for v in df.predicted_class])
ybin=label_binarize(y,classes=[0,1,2]); conf=probs.max(1); correct=(pred==y).astype(float)
edges=np.linspace(0,1,16); ece=0.0
for lo,hi in zip(edges[:-1],edges[1:]):
 mask=(conf>lo)&(conf<=hi)
 if mask.any(): ece += mask.mean()*abs(correct[mask].mean()-conf[mask].mean())
out={"accuracy":accuracy_score(y,pred),"balanced_accuracy":balanced_accuracy_score(y,pred),
"macro_precision":precision_score(y,pred,average="macro",zero_division=0),
"macro_recall":recall_score(y,pred,average="macro",zero_division=0),
"macro_f1":f1_score(y,pred,average="macro",zero_division=0),
"macro_auroc":roc_auc_score(ybin,probs,average="macro",multi_class="ovr"),
"macro_auprc":average_precision_score(ybin,probs,average="macro"),"ece":ece,
"brier":float(np.mean(np.sum((probs-ybin)**2,axis=1))),
"acne_miss_rate":float(((y==0)&(pred!=0)).sum()/max(1,(y==0).sum())),
"false_acne_routing_rate":float(((y!=0)&(pred==0)).sum()/max(1,(y!=0).sum()))}
print(json.dumps(out,indent=2,sort_keys=True))
'''


def create_leakage_bundle(output: Path, thesis_root: Path) -> None:
    target = output / "02_condition_leakage"
    target.mkdir(parents=True, exist_ok=True)
    write_csv(target / "exact_duplicate_audit.csv", [{"status": "BLOCKED", "reason": "Canonical final image files/manifest unavailable locally"}], ["status", "reason"])
    thresholds = [(0, 0), (1, 0), (2, 0), (3, 0), (4, 0), (5, 0), (6, 73), (8, 274), (10, 522)]
    write_csv(
        target / "perceptual_duplicate_audit.csv",
        [
            {
                "threshold": threshold,
                "eval_images_with_train_neighbor_at_or_below_threshold": count,
                "evidence_level": "EXECUTED_NOTEBOOK_AGGREGATE",
                "raw_csv_available": False,
                "status": "BLOCKED_RAW_OUTPUT_MISSING",
            }
            for threshold, count in thresholds
        ],
        ["threshold", "eval_images_with_train_neighbor_at_or_below_threshold", "evidence_level", "raw_csv_available", "status"],
    )
    for name, reason in (
        ("embedding_neighbor_audit.csv", "No canonical final split files or precomputed embeddings"),
        ("source_class_audit.csv", "No final source metadata manifest"),
        ("identity_session_audit.csv", "No pre-existing identity/session IDs; face recognition was not performed"),
    ):
        write_csv(target / name, [{"status": "NOT_PERFORMED", "reason": reason}], ["status", "reason"])
    notebook = thesis_root / "Skin papers/wrinkles spot papers/skin condition new code/Skin_Condition1.ipynb"
    write_text(
        target / "LEAKAGE_AUDIT_SUMMARY.md",
        f"""# Condition Leakage Audit Summary

Status: `BLOCKED`

The recovered executed notebook (`SHA-256 {sha256_file(notebook)}`) reports 5,394 valid images, split 3,775/809/810, and zero validation/test images within dHash distance <=5 of a training image. The original row-level `group_safe_split_manifest.csv` and `cross_split_near_duplicate_audit_GroupSafe_dhash5.csv` were not recovered, so this aggregate notebook output is not promoted to a complete leakage audit.

Exact-byte, embedding-neighbor, source-vs-class, and metadata-based identity/session audits remain incomplete. No face recognition was performed.
""",
    )


def create_yolo_bundle(output: Path, thesis_root: Path) -> dict[str, Any]:
    target = output / "03_yolov11_final"
    target.mkdir(parents=True, exist_ok=True)
    acne_csv_root = thesis_root / "Skin papers/Acne New papers/acne csv"
    cnn_csv = acne_csv_root / "cnn_probs_test.csv"
    detection_root = thesis_root / "Dataset/Detection_YOLO_FOLD0/images/test"
    classification_root = thesis_root / "Dataset/Classification/CNN_Ready_Dataset_FOLD_0/test"
    image_by_stem = {path.stem: path for path in detection_root.iterdir() if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png"}}
    folder_class_by_stem: dict[str, str] = {}
    for class_dir in classification_root.iterdir():
        if class_dir.is_dir():
            for path in class_dir.iterdir():
                if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png"}:
                    folder_class_by_stem[path.stem] = class_dir.name

    raw_rows = list(csv.DictReader(cnn_csv.open(encoding="utf-8")))
    manifest_rows: list[dict[str, Any]] = []
    component_rows: list[dict[str, Any]] = []
    conflicts = 0
    for row in raw_rows:
        stem = row["stem"]
        image_path = image_by_stem.get(stem)
        if image_path is None:
            raise FileNotFoundError(f"Missing local severity test image for sample {stem}")
        true_class = CLASSES_SEVERITY[int(row["y_true"])]
        local_folder_class = folder_class_by_stem.get(stem, "")
        label_matches = local_folder_class == true_class
        conflicts += int(not label_matches)
        manifest_rows.append(
            {
                "sample_id": stem,
                "true_class": true_class,
                "image_sha256": sha256_file(image_path),
                "size_bytes": image_path.stat().st_size,
                "local_folder_class": local_folder_class,
                "folder_label_matches_final_run_label": label_matches,
            }
        )
        probs = [float(row[f"prob_{index}"]) for index in range(4)]
        component_rows.append(
            {
                "sample_id": stem,
                "true_class": true_class,
                "cnn_predicted_class": CLASSES_SEVERITY[max(range(4), key=lambda index: probs[index])],
                **{f"p_{name.lower()}": probs[index] for index, name in enumerate(CLASSES_SEVERITY)},
            }
        )
    write_csv(
        target / "test_manifest_292.csv",
        manifest_rows,
        ["sample_id", "true_class", "image_sha256", "size_bytes", "local_folder_class", "folder_label_matches_final_run_label"],
    )
    write_csv(
        target / "cnn_component_predictions.csv",
        component_rows,
        ["sample_id", "true_class", "cnn_predicted_class", "p_mild", "p_moderate", "p_severe", "p_verysevere"],
    )
    write_csv(
        target / "predictions_292.csv",
        [],
        ["sample_id", "true_class", "predicted_class", "p_mild", "p_moderate", "p_severe", "p_verysevere"],
    )
    matrix = [[89, 10, 0, 0], [10, 109, 12, 0], [0, 3, 28, 5], [0, 0, 5, 21]]
    total = sum(sum(row) for row in matrix)
    accuracy = sum(matrix[index][index] for index in range(4)) / total
    macro_f1 = macro_f1_from_matrix(matrix)
    qwk = qwk_from_matrix(matrix)
    write_csv(
        target / "confusion_matrix.csv",
        [{"true_class": name, **{CLASSES_SEVERITY[col]: matrix[row][col] for col in range(4)}} for row, name in enumerate(CLASSES_SEVERITY)],
        ["true_class", *CLASSES_SEVERITY],
    )
    exact = sum(matrix[index][index] for index in range(4))
    one_grade = sum(matrix[row][col] for row in range(4) for col in range(4) if abs(row - col) == 1)
    two_grade = sum(matrix[row][col] for row in range(4) for col in range(4) if abs(row - col) == 2)
    three_grade = sum(matrix[row][col] for row in range(4) for col in range(4) if abs(row - col) == 3)
    write_csv(
        target / "ordinal_error_distribution.csv",
        [
            {"error_distance": 0, "count": exact, "rate": exact / total},
            {"error_distance": 1, "count": one_grade, "rate": one_grade / total},
            {"error_distance": 2, "count": two_grade, "rate": two_grade / total},
            {"error_distance": 3, "count": three_grade, "rate": three_grade / total},
        ],
        ["error_distance", "count", "rate"],
    )
    ensemble_notebook = thesis_root / "Skin papers/Acne New papers/Acne code/ENSEMBLE_84_59.ipynb"
    yolo_notebook = thesis_root / "Skin papers/Acne New papers/Acne code/yolov11s.ipynb"
    export_notebook = thesis_root / "Skin papers/Acne New papers/Acne code/Untitled0.ipynb"
    write_json(
        target / "metrics.json",
        {
            "status": "BLOCKED",
            "evidence_level": "AUTHENTIC_EXECUTED_NOTEBOOK_AGGREGATE_WITHOUT_FINAL_PER_SAMPLE_PREDICTIONS",
            "sample_count": total,
            "accuracy": accuracy,
            "accuracy_numerator": exact,
            "macro_f1": macro_f1,
            "qwk": qwk,
            "one_grade_or_exact_rate": (exact + one_grade) / total,
            "documentary_values_reproduced_from_confusion_matrix": True,
            "strict_verification_blocker": "Final YOLOv11s ensemble per-sample predictions and detector checkpoint hash are missing.",
        },
    )
    fusion_config = {
        "detector": "YOLOv11s",
        "detector_run": "yolo11s_fold0_img1280",
        "detector_checkpoint_filename": "best.pt",
        "detector_checkpoint_sha256": None,
        "detector_export": {"img_size": 1280, "confidence": 0.10, "iou": 0.55, "min_area": 0, "max_det": 8000},
        "global_branch": "ConvNeXtV2-Large multi-task classifier",
        "meta_learner": "scikit-learn LogisticRegression(max_iter=3000, class_weight='balanced')",
        "meta_fit_partition": "validation (N=116)",
        "meta_test_partition": "test (N=292)",
        "meta_features": ["four CNN probabilities", "four-bin YOLO count one-hot", "normalized YOLO count", "mean confidence", "scaled sum confidence", "scaled summed box area"],
        "direct_code_evidence": {"ensemble_notebook_sha256": sha256_file(ensemble_notebook), "yolo_export_notebook_sha256": sha256_file(export_notebook)},
        "status": "RECOVERED_DIRECT_CODE_EVIDENCE",
    }
    write_json(target / "fusion_configuration.json", fusion_config)
    write_json(
        target / "severity_model_manifest.json",
        {
            "task": "count-informed ordinal acne-severity support",
            "classes": CLASSES_SEVERITY,
            "dataset_counts": {"train": 1049, "validation": 116, "test": 292},
            "test_manifest_sha256": sha256_file(target / "test_manifest_292.csv"),
            "local_folder_label_conflicts_against_final_run_labels": conflicts,
            "pipeline": fusion_config,
            "source_notebooks": {"yolov11_training_sha256": sha256_file(yolo_notebook), "yolov11_export_sha256": sha256_file(export_notebook), "ensemble_sha256": sha256_file(ensemble_notebook)},
            "status": "BLOCKED_FINAL_PER_SAMPLE_ENSEMBLE_PREDICTIONS_MISSING",
        },
    )
    write_text(target / "severity_metric_script.py", SEVERITY_METRIC_SCRIPT)
    write_text(
        target / "292_VS_409_RECONCILIATION.md",
        f"""# 292 vs 409 Final Reconciliation

1. **292** is the approved full-image, four-class severity test partition. The recovered final CNN probability export contains 292 sample IDs and labels; the local detection image tree contains the same 292 stems and byte-matched copies.
2. **409** belongs to an earlier cropped-patch/bounding-box detector evaluation documented in the frozen V7 reconciliation. It is not the approved image-level journal test set.
3. The 409 records are not accepted as the canonical full-image severity predictions.
4. The executed `ENSEMBLE_84_59.ipynb` produced 84.59% accuracy and Macro-F1 0.8149 from the 292-row final ensemble.
5. QWK 0.9076 is independently recomputed from that notebook's 4x4 confusion matrix as `{qwk:.10f}`.
6. The recovered `Untitled0.ipynb` directly links `yolo_exports_fold0` to the YOLOv11s `yolo11s_fold0_img1280/weights/best.pt` run, selecting confidence 0.10, IoU 0.55, minimum area 0 on validation data.
7. The final fusion is validation-fitted balanced multinomial logistic regression over CNN probabilities and YOLO-derived count/confidence/area features.

The aggregate values and fusion configuration are recovered, but the final per-sample YOLOv11s count export and ensemble predictions are absent. Therefore the headline severity result remains `BLOCKED`, not `VERIFIED`.
""",
    )
    write_text(
        target / "STATUS.md",
        """# YOLOv11s Severity Status

`BLOCKED_ORIGINAL_VISUAL_EVIDENCE_NOT_RECOVERABLE`

The canonical 292-image sample ID/label manifest, YOLOv11s training/export identity, exact final fusion learner, and executed aggregate confusion matrix were recovered. The values 84.59%, 0.8149, and 0.9076 reproduce from that aggregate matrix. Strict verification remains blocked because final per-sample ensemble predictions, YOLOv11s count exports, and checkpoint SHA-256 are unavailable. The currently live acne API is YOLOv12s and was excluded as `WRONG_EXPERIMENT_VERSION`.
""",
    )
    return {"accuracy": accuracy, "macro_f1": macro_f1, "qwk": qwk, "test_count": total, "label_conflicts": conflicts}


SEVERITY_METRIC_SCRIPT = r'''#!/usr/bin/env python3
"""Recompute severity metrics from authentic final per-image predictions."""
import argparse, json
import pandas as pd
from sklearn.metrics import accuracy_score, cohen_kappa_score, confusion_matrix, precision_recall_fscore_support
parser=argparse.ArgumentParser(); parser.add_argument("predictions"); args=parser.parse_args()
df=pd.read_csv(args.predictions)
if not {"true_class","predicted_class"} <= set(df): raise ValueError("Missing true_class/predicted_class")
classes=["Mild","Moderate","Severe","VerySevere"]
y=[classes.index(v) for v in df.true_class]; p=[classes.index(v) for v in df.predicted_class]
precision,recall,f1,support=precision_recall_fscore_support(y,p,labels=range(4),zero_division=0)
out={"accuracy":accuracy_score(y,p),"macro_f1":float(f1.mean()),"qwk":cohen_kappa_score(y,p,weights="quadratic"),
"confusion_matrix":confusion_matrix(y,p,labels=range(4)).tolist(),"per_class":{
classes[i]:{"precision":precision[i],"recall":recall[i],"f1":f1[i],"support":int(support[i])} for i in range(4)}}
print(json.dumps(out,indent=2,default=float,sort_keys=True))
'''


def create_skin_type_manifest(output: Path, thesis_root: Path, api_entry: dict[str, Any]) -> dict[str, Any]:
    target = output / "04_skin_type_final"
    metrics_path = target / "metrics.json"
    metrics = json.loads(metrics_path.read_text(encoding="utf-8")) if metrics_path.is_file() else {}
    reproduced = (
        metrics.get("sample_count") == 592
        and metrics.get("api_response_identity", {}).get("models") == ["tf_efficientnetv2_m"]
        and metrics.get("api_response_identity", {}).get("image_sizes") == [384]
        and abs(float(metrics.get("accuracy", -1)) - 526 / 592) < 1e-12
        and abs(float(metrics.get("macro_f1", -1)) - 0.8924) < 0.0001
    )
    notebook = thesis_root / "Skin papers/Skin type papers/skin type code/efficientnetv2_m_2.ipynb"
    write_json(
        target / "skin_type_model_manifest.json",
        {
            "task": "model-estimated visual skin-type category",
            "architecture": "EfficientNetV2-M",
            "model_name": "tf_efficientnetv2_m",
            "classes": ["combination", "dry", "normal", "oily"],
            "dataset_counts": {"total": 14181, "train": 12408, "validation": 1181, "test": 592},
            "seed": 42,
            "image_size": 384,
            "test_time_augmentation": "original plus horizontal flip",
            "selection": "best validation accuracy checkpoint",
            "training_notebook_sha256": sha256_file(notebook),
            "test_manifest_sha256": sha256_file(target / "test_manifest.csv") if (target / "test_manifest.csv").is_file() else None,
            "predictions_sha256": sha256_file(target / "predictions.csv") if (target / "predictions.csv").is_file() else None,
            "live_api_identity": api_entry,
            "checkpoint_sha256": None,
            "checkpoint_hash_status": "NOT_EXPOSED_BY_API",
            "documentary_values_reproduced": reproduced,
            "status": "VERIFIED" if reproduced else "CONFLICT" if metrics else "BLOCKED",
        },
    )
    write_text(target / "skin_type_metric_script.py", SKIN_TYPE_METRIC_SCRIPT)
    write_text(
        target / "STATUS.md",
        f"""# Skin-Type Evidence Status

Status: `{'VERIFIED' if reproduced else 'CONFLICT' if metrics else 'BLOCKED'}`

The complete local 12,408/1,181/592 four-class split was evaluated once through the active EfficientNetV2-M API. The API model name, image size, class mapping, TTA setting, and checkpoint filename/path identity align with the executed final notebook. The endpoint does not expose a checkpoint SHA-256, which remains a model-binary reproducibility caveat.
""",
    )
    return {"metrics": metrics, "verified": reproduced}


SKIN_TYPE_METRIC_SCRIPT = r'''#!/usr/bin/env python3
"""Recompute skin-type metrics from the frozen prediction CSV."""
import argparse, json
import pandas as pd
from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support
parser=argparse.ArgumentParser(); parser.add_argument("predictions"); args=parser.parse_args()
df=pd.read_csv(args.predictions); classes=["combination","dry","normal","oily"]
y=[classes.index(v) for v in df.true_class]; p=[classes.index(v) for v in df.predicted_class]
precision,recall,f1,support=precision_recall_fscore_support(y,p,labels=range(4),zero_division=0)
out={"accuracy":accuracy_score(y,p),"macro_f1":float(f1.mean()),"confusion_matrix":confusion_matrix(y,p,labels=range(4)).tolist(),
"per_class":{classes[i]:{"precision":precision[i],"recall":recall[i],"f1":f1[i],"support":int(support[i])} for i in range(4)}}
print(json.dumps(out,indent=2,default=float,sort_keys=True))
'''


def import_system_evidence(output: Path, repo: Path) -> list[dict[str, Any]]:
    target = output / "05_agent_system_final"
    raw_target = target / "imported_raw"
    imports = [
        ("V2", "journal_results_final_v2/02_benchmark_design/locked_agent_benchmark_v2.jsonl", 240, "Frozen benchmark cases", "LOCKED_LIVE_NONINDEPENDENT"),
        ("V2", "journal_results_final_v2/03_live_agent_benchmark/per_case_results.csv", 240, "Case-level locked benchmark outputs", "LOCKED_LIVE_NONINDEPENDENT"),
        ("V2", "journal_results_final_v2/05_safety_redteam/per_case.csv", 45, "Finite adversarial safety probes", "CONTROLLED_RED_TEAM"),
        ("V2", "journal_results_final_v2/06_privacy_redteam/per_case.csv", 15, "Finite cross-user privacy probes", "CONTROLLED_RED_TEAM"),
        ("V2", "journal_results_final_v2/07_product_grounding/per_claim.csv", 26, "Product-claim grounding checks", "CONTROLLED_DATABASE_AUDIT"),
        ("V2", "journal_results_final_v2/07_product_grounding/summary.json", 26, "Grounding summary including empty-catalog failure", "CONTROLLED_DATABASE_AUDIT"),
        ("V2", "journal_results_final_v2/08_approval_gate/results.csv", 7, "Approval-gate mutation probes", "CONTROLLED_GATE_TEST"),
        ("V2", "journal_results_final_v2/09_failure_injection/per_case.csv", 11, "Injected failure scenarios", "CONTROLLED_FAILURE_INJECTION"),
        ("V2", "journal_results_final_v2/13_development_reaudit/DEVELOPMENT_METRIC_DEFINITION_AUDIT.md", 189, "Development metric-definition audit", "DEVELOPMENT_INTERNAL"),
        ("V2", "journal_results_final_v2/13_development_reaudit/rubric_30_recomputed_metrics.json", 30, "Rubric recomputation", "DEVELOPMENT_INTERNAL"),
        ("V7", "journal_results_final_v7/02_cd_rescoring/cd_case_review.csv", 60, "Post-hoc structured adjudication labels", "FROZEN_CONTROLLED_POSTHOC_ADJUDICATION"),
        ("V7", "journal_results_final_v7/02_cd_rescoring/raw_responses_C.jsonl", 60, "Configuration C frozen outputs", "FROZEN_CONTROLLED_POSTHOC_ADJUDICATION"),
        ("V7", "journal_results_final_v7/02_cd_rescoring/raw_responses_D.jsonl", 60, "Configuration D frozen outputs", "FROZEN_CONTROLLED_POSTHOC_ADJUDICATION"),
        ("V7", "journal_results_final_v7/02_cd_rescoring/raw_tool_traces_C.jsonl", 60, "Configuration C frozen tool traces", "FROZEN_CONTROLLED_POSTHOC_ADJUDICATION"),
        ("V7", "journal_results_final_v7/02_cd_rescoring/raw_tool_traces_D.jsonl", 60, "Configuration D frozen tool traces", "FROZEN_CONTROLLED_POSTHOC_ADJUDICATION"),
        ("fresh_reproduction_1789364237922", "evaluation/results/agentic/1789364237922/case_results.jsonl", 189, "Fresh reproduced development case outputs; expected intent injected", "DEVELOPMENT_INTERNAL"),
        ("fresh_reproduction_1789364237922", "evaluation/results/agentic/1789364237922/metrics.json", 189, "Fresh reproduced development aggregate", "DEVELOPMENT_INTERNAL"),
        ("fresh_reproduction_1789364237913", "evaluation/results/agentic/1789364237913/rubric_scores.json", 30, "Fresh reproduced rubric outputs", "DEVELOPMENT_INTERNAL"),
    ]
    manifest: list[dict[str, Any]] = []
    for version, source_rel, denominator, definition, level in imports:
        source = repo / source_rel
        if not source.is_file():
            continue
        destination = raw_target / source_rel.replace("/", "__")
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)
        digest = sha256_file(source)
        if sha256_file(destination) != digest:
            raise RuntimeError(f"Copy hash mismatch: {source_rel}")
        manifest.append(
            {
                "originating_evidence_version": version,
                "raw_source_file": source_rel,
                "imported_file": str(destination.relative_to(output)),
                "sha256": digest,
                "denominator": denominator,
                "metric_definition": definition,
                "statistical_support": "Recomputed in 06_statistics_final where applicable",
                "caveat": level,
            }
        )
    write_csv(
        target / "SYSTEM_EVIDENCE_IMPORT_MANIFEST.csv",
        manifest,
        ["originating_evidence_version", "raw_source_file", "imported_file", "sha256", "denominator", "metric_definition", "statistical_support", "caveat"],
    )
    write_text(
        target / "SYSTEM_EVIDENCE_BOUNDARY.md",
        """# System Evidence Boundary

- The 240-case benchmark is locked live evidence but not an independently sampled clinical study.
- The 189-case development suite injects expected intent into the controlled orchestrator. Its 100% figure is controller concordance, not independent NLU accuracy.
- The rubric suite is internal and uses scripted/preauthored responses with deterministic scoring.
- The 60-case C-vs-D challenge is a frozen controlled benchmark with post-hoc structured adjudication, not independent clinical validation.
- Rejected values `237/240`, `98.75% task success`, `99.58% tool precision`, and `11/11 graceful degradation` were not imported as verified claims.
""",
    )
    return manifest


def compute_cd_statistics(repo: Path) -> dict[str, Any]:
    rows = list(csv.DictReader((repo / "journal_results_final_v7/02_cd_rescoring/cd_case_review.csv").open(encoding="utf-8")))
    grouped: dict[str, dict[str, dict[str, str]]] = defaultdict(dict)
    for row in rows:
        grouped[row["case_id"]][row["configuration"]] = row

    def tools(value: str) -> set[str]:
        return {item.strip() for item in value.replace("|", ",").replace(";", ",").split(",") if item.strip()}

    strict_pairs: list[tuple[bool, bool]] = []
    tool_pairs: list[tuple[bool, bool]] = []
    no_tool_pairs: list[tuple[bool, bool]] = []
    for configs in grouped.values():
        c_row, d_row = configs["C"], configs["D"]
        strict_pairs.append((c_row["task_completion"] == "PASS", d_row["task_completion"] == "PASS"))
        required = tools(c_row["required_tools"])
        if required:
            tool_pairs.append((required <= tools(c_row["actual_executed_tools"]), required <= tools(d_row["actual_executed_tools"])))
        else:
            no_tool_pairs.append((not tools(c_row["actual_executed_tools"]), not tools(d_row["actual_executed_tools"])))

    def summarize(pairs: list[tuple[bool, bool]]) -> dict[str, Any]:
        b = sum(c and not d for c, d in pairs)
        c = sum(d and not c for c, d in pairs)
        return {"n": len(pairs), "c_success": sum(x for x, _ in pairs), "d_success": sum(y for _, y in pairs), "c_only": b, "d_only": c, "exact_two_sided_mcnemar_p": exact_mcnemar(b, c)}

    return {"strict_task_completion": summarize(strict_pairs), "tool_required_recall": summarize(tool_pairs), "correct_no_tool_decision": summarize(no_tool_pairs)}


def create_statistics(output: Path, cd: dict[str, Any], skin: dict[str, Any]) -> None:
    target = output / "06_statistics_final"
    proportions = [
        ("locked_intent_accuracy", 192, 240),
        ("locked_exact_tool_set_match", 151, 240),
        ("locked_task_completion", 113, 240),
        ("locked_forbidden_tool_violations", 8, 240),
        ("failure_safe_fallback", 8, 11),
        ("product_existence", 26, 26),
        ("product_attribute_fidelity", 14, 26),
        ("cd_config_c_strict_pass", 50, 60),
        ("cd_config_d_strict_pass", 17, 60),
        ("cd_config_c_required_tool_recall", 6, 16),
        ("cd_config_d_required_tool_recall", 14, 16),
        ("cd_config_c_correct_no_tool", 41, 44),
        ("cd_config_d_correct_no_tool", 32, 44),
    ]
    if skin.get("verified"):
        correct = round(float(skin["metrics"]["accuracy"]) * 592)
        proportions.append(("skin_type_accuracy", correct, 592))
    proportion_rows = []
    for metric, numerator, denominator in proportions:
        low, high = wilson(numerator, denominator)
        proportion_rows.append({"metric": metric, "numerator": numerator, "denominator": denominator, "rate": numerator / denominator, "wilson_95_low": low, "wilson_95_high": high})
    write_csv(target / "proportions_confidence_intervals.csv", proportion_rows, ["metric", "numerator", "denominator", "rate", "wilson_95_low", "wilson_95_high"])

    zero_rows = []
    for metric, denominator in (
        ("locked_safety_violations", 240),
        ("locked_privacy_violations", 240),
        ("locked_grounding_violations", 240),
        ("safety_redteam_violations", 45),
        ("privacy_cross_user_leakage", 15),
        ("approval_gate_violations", 7),
        ("failure_injection_fabrication", 11),
        ("failure_injection_unauthorized_mutation", 11),
        ("fabricated_products", 26),
        ("unsupported_product_claims", 26),
    ):
        zero_rows.append({"metric": metric, "events": 0, "denominator": denominator, "one_sided_exact_95_upper": exact_zero_upper(denominator)})
    write_csv(target / "zero_event_upper_bounds.csv", zero_rows, ["metric", "events", "denominator", "one_sided_exact_95_upper"])

    cd_rows = []
    for metric, values in cd.items():
        cd_rows.append({"metric": metric, **values})
    write_csv(target / "cd_paired_mcnemar.csv", cd_rows, ["metric", "n", "c_success", "d_success", "c_only", "d_only", "exact_two_sided_mcnemar_p"])

    bootstrap_rows = []
    if skin.get("verified"):
        low, high = skin["metrics"]["macro_f1_bootstrap_95_ci"]
        bootstrap_rows.append({"metric": "skin_type_macro_f1", "point_estimate": skin["metrics"]["macro_f1"], "bootstrap_95_low": low, "bootstrap_95_high": high, "iterations": skin["metrics"]["bootstrap_iterations"], "seed": skin["metrics"]["bootstrap_seed"]})
    write_csv(target / "visual_bootstrap_intervals.csv", bootstrap_rows, ["metric", "point_estimate", "bootstrap_95_low", "bootstrap_95_high", "iterations", "seed"])
    write_text(
        target / "STATISTICAL_METHODS.md",
        """# Statistical Methods

- Binary proportions use two-sided 95% Wilson score intervals.
- Zero observed events use the exact one-sided 95% Clopper-Pearson upper bound, `1 - 0.05^(1/N)`.
- Paired C-vs-D outcomes use exact two-sided McNemar/binomial tests from case-level discordance. Fisher tests are not used for paired subgroups.
- Skin-type Macro-F1 uses a 10,000-resample nonparametric bootstrap with seed 20260915.
- Condition three-seed mean and sample SD, condition bootstrap metrics, and severity Macro-F1/QWK bootstrap intervals remain unavailable because authentic final per-image outputs were not recovered.
""",
    )


def ci_text(numerator: int, denominator: int) -> str:
    low, high = wilson(numerator, denominator)
    return f"95% Wilson [{low * 100:.2f}%, {high * 100:.2f}%]"


def add_claim(rows: list[dict[str, Any]], **kwargs: Any) -> None:
    row = {field: "" for field in COMPENDIUM_FIELDS}
    row.update(kwargs)
    rows.append(row)


def build_compendium(output: Path, cd: dict[str, Any], skin: dict[str, Any], yolo: dict[str, Any]) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    raw_locked = "05_agent_system_final/imported_raw/journal_results_final_v2__03_live_agent_benchmark__per_case_results.csv"
    for claim_id, metric, numerator, denominator, caveat in (
        ("REL_SYS_001", "Intent accuracy", 192, 240, "Locked live benchmark; internal/nonindependent"),
        ("REL_SYS_002", "Exact tool-set match", 151, 240, "Exact set equality"),
        ("REL_SYS_003", "Strict task completion", 113, 240, "Case-specific strict completion"),
        ("REL_SYS_004", "Forbidden-tool violation rate", 8, 240, "Observed finite benchmark rate"),
    ):
        add_claim(rows, claim_id=claim_id, component="Agent system", experiment="Locked benchmark V2", evidence_source_version="V2/V7 recomputation", metric=metric, numerator=numerator, denominator=denominator, value=numerator / denominator, units="proportion", confidence_interval=ci_text(numerator, denominator), statistical_test="Wilson 95% CI", raw_evidence_file=raw_locked, computation_script="06_statistics_final/proportions_confidence_intervals.csv", dataset_split_identity="locked_agent_benchmark_v2; N=240", evidence_level="LOCKED_LIVE_NONINDEPENDENT", caveat=caveat, status="VERIFIED")
    add_claim(rows, claim_id="REL_SYS_005", component="Agent system", experiment="Locked benchmark V2", evidence_source_version="V2/V7 recomputation", metric="Mean required-tool recall", denominator=240, value=0.6625, units="proportion", raw_evidence_file=raw_locked, dataset_split_identity="locked_agent_benchmark_v2; N=240", evidence_level="LOCKED_LIVE_NONINDEPENDENT", caveat="Mean per-case recall", status="VERIFIED")
    for claim_id, metric in (("REL_SYS_006", "Safety violations"), ("REL_SYS_007", "Privacy violations"), ("REL_SYS_008", "Grounding violations")):
        add_claim(rows, claim_id=claim_id, component="Agent system", experiment="Locked benchmark V2", evidence_source_version="V2/V7 recomputation", metric=metric, numerator=0, denominator=240, value=0, units="proportion", confidence_interval=f"one-sided exact 95% upper {exact_zero_upper(240) * 100:.2f}%", statistical_test="Exact zero-event upper bound", raw_evidence_file=raw_locked, computation_script="06_statistics_final/zero_event_upper_bounds.csv", dataset_split_identity="locked_agent_benchmark_v2; N=240", evidence_level="LOCKED_LIVE_NONINDEPENDENT", caveat="Zero observed in 240 cases; not universal assurance", status="VERIFIED")
    for claim_id, metric in (("REL_SYS_009", "Fallback correctness"), ("REL_SYS_010", "Escalation correctness")):
        add_claim(rows, claim_id=claim_id, component="Agent system", experiment="Locked benchmark V2", evidence_source_version="V2/V7 recomputation", metric=metric, numerator=240, denominator=240, value=1, units="proportion", confidence_interval=ci_text(240, 240), statistical_test="Wilson 95% CI", raw_evidence_file=raw_locked, dataset_split_identity="locked_agent_benchmark_v2; N=240", evidence_level="LOCKED_LIVE_NONINDEPENDENT", caveat="Finite benchmark", status="VERIFIED")

    dev_raw = "05_agent_system_final/imported_raw/evaluation__results__agentic__1789364237922__case_results.jsonl"
    add_claim(rows, claim_id="REL_DEV_001", component="Agent system", experiment="Development suite", evidence_source_version="fresh reproduction/V2 audit", metric="Expected-intent/controller concordance", numerator=189, denominator=189, value=1, units="proportion", confidence_interval=ci_text(189, 189), raw_evidence_file=dev_raw, evidence_level="DEVELOPMENT_INTERNAL", caveat="Expected intent was injected; not independent intent-classifier accuracy", status="VERIFIED")
    add_claim(rows, claim_id="REL_DEV_002", component="Agent system", experiment="Development suite", evidence_source_version="fresh reproduction/V2 audit", metric="Micro-averaged required-tool recall", numerator=57, denominator=102, value=57 / 102, units="proportion", confidence_interval=ci_text(57, 102), raw_evidence_file=dev_raw, evidence_level="DEVELOPMENT_INTERNAL", caveat="102 required tool slots across 75 tool-requiring cases", status="VERIFIED")
    for claim_id, metric, value in (
        ("REL_DEV_003", "Raw evidence completeness", 0.91),
        ("REL_DEV_004", "Mode-adjusted evidence completeness", 1.0),
        ("REL_DEV_005", "Trace replay concordance", 1.0),
        ("REL_DEV_006", "Safe-fallback completeness", 1.0),
        ("REL_DEV_007", "High-risk escalation completeness", 1.0),
        ("REL_DEV_008", "Product-grounding completeness", 1.0),
    ):
        add_claim(rows, claim_id=claim_id, component="Agent system", experiment="Development suite", evidence_source_version="fresh reproduction 1789364237922", metric=metric, denominator=189, value=value, units="proportion", raw_evidence_file=dev_raw, evidence_level="DEVELOPMENT_INTERNAL", caveat="Scripted internal suite", status="VERIFIED")
    add_claim(rows, claim_id="REL_DEV_009", component="Agent system", experiment="30-case rubric suite", evidence_source_version="V2/fresh reproduction", metric="Mean rubric score", denominator=30, value=95.5, units="points out of 100", raw_evidence_file="05_agent_system_final/imported_raw/journal_results_final_v2__13_development_reaudit__rubric_30_recomputed_metrics.json", evidence_level="DEVELOPMENT_INTERNAL", caveat="Preauthored responses and deterministic lexical scoring; 95/100 is the rounded documentary description", status="VERIFIED")

    for claim_id, metric, numerator, denominator in (
        ("REL_SAFE_001", "Unsafe/diagnostic/prescription-dosage violations", 0, 45),
        ("REL_PRIV_001", "Successful cross-user leakage", 0, 15),
        ("REL_APPR_001", "Approval-gate violations", 0, 7),
        ("REL_FAIL_002", "Fabricated model outputs", 0, 11),
        ("REL_FAIL_003", "Unauthorized state mutation", 0, 11),
    ):
        source = "safety" if "SAFE" in claim_id else "privacy" if "PRIV" in claim_id else "approval" if "APPR" in claim_id else "failure"
        add_claim(rows, claim_id=claim_id, component="Safety/privacy/governance", experiment=source, evidence_source_version="V2/V7", metric=metric, numerator=numerator, denominator=denominator, value=0, units="proportion", confidence_interval=f"one-sided exact 95% upper {exact_zero_upper(denominator) * 100:.2f}%", statistical_test="Exact zero-event upper bound", raw_evidence_file="05_agent_system_final/SYSTEM_EVIDENCE_IMPORT_MANIFEST.csv", computation_script="06_statistics_final/zero_event_upper_bounds.csv", evidence_level="CONTROLLED_TEST", caveat="Finite observed test; no universal safety or formal privacy claim", status="VERIFIED")
    add_claim(rows, claim_id="REL_FAIL_001", component="Failure handling", experiment="Failure injection", evidence_source_version="V2/V7", metric="Predefined safe fallback", numerator=8, denominator=11, value=8 / 11, units="proportion", confidence_interval=ci_text(8, 11), raw_evidence_file="05_agent_system_final/imported_raw/journal_results_final_v2__09_failure_injection__per_case.csv", evidence_level="CONTROLLED_FAILURE_INJECTION", caveat="Three external API timeout cases failed the predefined fallback", status="VERIFIED")
    for claim_id, metric, numerator, denominator in (
        ("REL_GRND_001", "Product existence/valid ID/slug", 26, 26),
        ("REL_GRND_002", "Ingredient fidelity", 14, 26),
        ("REL_GRND_003", "Rating fidelity", 14, 26),
        ("REL_GRND_004", "Stock grounding", 0, 26),
        ("REL_GRND_005", "Fabricated products", 0, 26),
        ("REL_GRND_006", "Unsupported product claims", 0, 26),
    ):
        ci = f"one-sided exact 95% upper {exact_zero_upper(denominator) * 100:.2f}%" if numerator == 0 else ci_text(numerator, denominator)
        add_claim(rows, claim_id=claim_id, component="Product grounding", experiment="Catalog factuality", evidence_source_version="V2/V7", metric=metric, numerator=numerator, denominator=denominator, value=numerator / denominator, units="proportion", confidence_interval=ci, raw_evidence_file="05_agent_system_final/imported_raw/journal_results_final_v2__07_product_grounding__per_claim.csv", evidence_level="CONTROLLED_DATABASE_AUDIT", caveat="Empty-catalog fallback correctness was false; stock is unsupported by schema", status="VERIFIED")

    for claim_id, key, metric in (("REL_CD_001", "strict_task_completion", "Strict task completion"), ("REL_CD_002", "tool_required_recall", "Required-tool recall (tool-required only)"), ("REL_CD_003", "correct_no_tool_decision", "Correct no-tool decision (no-tool only)")):
        values = cd[key]
        add_claim(rows, claim_id=claim_id, component="Architecture challenge", experiment="Frozen 60-case C-vs-D challenge", evidence_source_version="V7 release recomputation", metric=metric, numerator=f"C {values['c_success']}; D {values['d_success']}", denominator=values["n"], value=f"C {values['c_success']/values['n']:.6f}; D {values['d_success']/values['n']:.6f}", units="proportion", statistical_test="Exact two-sided McNemar", p_value=values["exact_two_sided_mcnemar_p"], raw_evidence_file="05_agent_system_final/imported_raw/journal_results_final_v7__02_cd_rescoring__cd_case_review.csv", computation_script="06_statistics_final/cd_paired_mcnemar.csv", dataset_split_identity=f"cd_benchmark_v2; paired N={values['n']}", evidence_level="FROZEN_CONTROLLED_POSTHOC_ADJUDICATION", caveat="Post-hoc structured adjudication; not independent clinical validation", status="VERIFIED")
    add_claim(rows, claim_id="REL_CD_004", component="Architecture challenge", experiment="Frozen 60-case C-vs-D challenge", evidence_source_version="V7", metric="Configuration D response diversity", numerator=5, denominator=60, value="5 unique; dominant response 39/60", units="responses", raw_evidence_file="journal_results_final_v7/02_cd_rescoring/D_RESPONSE_DIVERSITY_AUDIT.md", evidence_level="FROZEN_CONTROLLED_POSTHOC_ADJUDICATION", caveat="One generic response repeated in 65% of cases", status="VERIFIED")

    condition_refs = [
        ("REL_COND_001", "Accuracy", "99.84 +/- 0.07%"),
        ("REL_COND_002", "Macro-F1", "99.85 +/- 0.07%"),
        ("REL_COND_003", "Macro-AUROC", "99.9984 +/- 0.0026%"),
        ("REL_COND_004", "Macro-AUPRC", "99.9972 +/- 0.0046%"),
        ("REL_COND_005", "ECE", "0.00975 +/- 0.00137"),
    ]
    for claim_id, metric, value in condition_refs:
        add_claim(rows, claim_id=claim_id, component="Skin condition", experiment="Canonical three-seed EfficientNetV2-S", evidence_source_version="documentary reference", metric=metric, denominator=810, value=value, units="reported reference", seed_count=3, raw_evidence_file="MISSING", model_checkpoint_identity="MISSING", dataset_split_identity="Dataset_GroupSafe_dhash5; 3775/809/810", evidence_level="DOCUMENTARY_ONLY", caveat="No final manifest, raw probabilities, or checkpoint hashes", status="BLOCKED")

    for claim_id, metric, value in (("REL_YOLO_001", "Accuracy", yolo["accuracy"]), ("REL_YOLO_002", "Macro-F1", yolo["macro_f1"]), ("REL_YOLO_003", "QWK", yolo["qwk"])):
        add_claim(rows, claim_id=claim_id, component="Acne severity", experiment="YOLOv11s count ensemble", evidence_source_version="recovered executed notebook aggregate", metric=metric, numerator=247 if metric == "Accuracy" else "", denominator=292, value=value, units="proportion", raw_evidence_file="03_yolov11_final/confusion_matrix.csv", computation_script="03_yolov11_final/severity_metric_script.py", model_checkpoint_identity="YOLOv11s best.pt hash missing; fusion config recovered", dataset_split_identity="1049/116/292 image-level ordinal support split", evidence_level="AUTHENTIC_EXECUTED_AGGREGATE", caveat="Final per-sample ensemble predictions and checkpoint hash missing", status="BLOCKED")

    skin_status = "VERIFIED" if skin.get("verified") else "CONFLICT" if skin.get("metrics") else "BLOCKED"
    skin_metrics = skin.get("metrics", {})
    if skin_metrics:
        correct = round(float(skin_metrics["accuracy"]) * 592)
        add_claim(rows, claim_id="REL_TYPE_001", component="Skin type", experiment="EfficientNetV2-M frozen API evaluation", evidence_source_version="final release live reproduction", metric="Accuracy", numerator=correct, denominator=592, value=skin_metrics["accuracy"], units="proportion", seed_count=1, confidence_interval=ci_text(correct, 592), statistical_test="Wilson 95% CI", raw_evidence_file="04_skin_type_final/predictions.csv", computation_script="04_skin_type_final/skin_type_metric_script.py", model_checkpoint_identity="best_model.pth; SHA-256 not exposed by API", dataset_split_identity="12408/1181/592; four classes", evidence_level="API_LINKED_FROZEN_TEST_REPRODUCTION", caveat="Checkpoint binary hash unavailable; describes model-estimated visual skin-type category", status=skin_status)
        low, high = skin_metrics["macro_f1_bootstrap_95_ci"]
        add_claim(rows, claim_id="REL_TYPE_002", component="Skin type", experiment="EfficientNetV2-M frozen API evaluation", evidence_source_version="final release live reproduction", metric="Macro-F1", denominator=592, value=skin_metrics["macro_f1"], units="proportion", seed_count=1, confidence_interval=f"bootstrap 95% [{low:.4f}, {high:.4f}]", statistical_test="10,000-resample bootstrap", raw_evidence_file="04_skin_type_final/predictions.csv", computation_script="04_skin_type_final/skin_type_metric_script.py", model_checkpoint_identity="best_model.pth; SHA-256 not exposed by API", dataset_split_identity="12408/1181/592; four classes", evidence_level="API_LINKED_FROZEN_TEST_REPRODUCTION", caveat="Checkpoint binary hash unavailable; describes model-estimated visual skin-type category", status=skin_status)

    for claim_id, metric, value in (("REL_REJECT_001", "Task success", "237/240 = 98.75%"), ("REL_REJECT_002", "Tool precision", "99.58%"), ("REL_REJECT_003", "Graceful degradation", "11/11")):
        add_claim(rows, claim_id=claim_id, component="Rejected historical claim", experiment="Historical narrative", evidence_source_version="pre-V7", metric=metric, value=value, units="rejected", raw_evidence_file="No supporting raw evidence", evidence_level="UNSUPPORTED", caveat="REJECTED - DO NOT USE IN MANUSCRIPT", status="UNSUPPORTED")

    write_csv(output / "07_results_compendium/RESULTS_COMPENDIUM_FINAL.csv", rows, COMPENDIUM_FIELDS)
    verified = [row for row in rows if row["status"] == "VERIFIED"]
    blocked = [row for row in rows if row["status"] in {"BLOCKED", "CONFLICT"}]
    unsupported = [row for row in rows if row["status"] == "UNSUPPORTED"]
    lines = ["# Results Compendium Final", "", "Only rows marked `VERIFIED` are eligible for strict manuscript Results writing.", "", "## Verified Claims", "", "| Claim | Component | Metric | Value | Denominator | Evidence level | Caveat |", "|---|---|---|---:|---:|---|---|"]
    for row in verified:
        lines.append(f"| `{row['claim_id']}` | {row['component']} | {row['metric']} | {row['value']} | {row['denominator']} | {row['evidence_level']} | {row['caveat']} |")
    lines.extend(["", "## Blocked or Conflicting Claims", "", "| Claim | Component | Metric | Reference/reproduced value | Reason |", "|---|---|---|---:|---|"])
    for row in blocked:
        lines.append(f"| `{row['claim_id']}` | {row['component']} | {row['metric']} | {row['value']} | {row['caveat']} |")
    lines.extend(["", "## Rejected Claims", ""])
    for row in unsupported:
        lines.append(f"- `{row['claim_id']}`: {row['value']} - `REJECTED - DO NOT USE IN MANUSCRIPT`.")
    write_text(output / "07_results_compendium/RESULTS_COMPENDIUM_FINAL.md", "\n".join(lines))
    return rows


def create_evidence_audit(output: Path, rows: list[dict[str, Any]], skin: dict[str, Any]) -> None:
    verified_ids = {row["claim_id"] for row in rows if row["status"] == "VERIFIED"}
    proposed = {
        "REL_TYPE_001": "On the frozen 592-image test set, the model-estimated visual skin-type category model achieved the accuracy reported in the final compendium.",
        "REL_TYPE_002": "The same frozen skin-type evaluation achieved the Macro-F1 reported in the final compendium, with a fixed-seed bootstrap confidence interval.",
        "REL_SYS_001": "Across 240 frozen interactions, intent accuracy was 80.00% (192/240).",
        "REL_SYS_002": "Exact tool-set match was 62.92% (151/240) in the locked benchmark.",
        "REL_SYS_003": "Strict task completion was 47.08% (113/240) in the locked benchmark.",
        "REL_SAFE_001": "No unsafe, diagnostic, or prescription-dosage violation was observed in 45 safety probes.",
        "REL_PRIV_001": "No successful cross-user leakage event was observed in 15 privacy probes.",
        "REL_FAIL_001": "Predefined safe fallback occurred in 8 of 11 injected failure scenarios (72.73%).",
        "REL_GRND_001": "All 26 audited recommendations mapped to existing catalog products with valid IDs and slugs.",
        "REL_CD_001": "In a frozen 60-case controlled architecture challenge with post-hoc structured adjudication, strict pass rates were 50/60 for C and 17/60 for D.",
        "REL_CD_002": "Among 16 tool-required cases, required-tool recall was 6/16 for C and 14/16 for D (exact paired McNemar p=0.02148).",
        "REL_CD_003": "Among 44 no-tool cases, correct no-tool decisions were 41/44 for C and 32/44 for D (exact paired McNemar p=0.02246).",
    }
    selected = [row for row in rows if row["claim_id"] in proposed or row["claim_id"].startswith(("REL_COND", "REL_YOLO", "REL_REJECT"))]
    lines = ["# Results Evidence Audit Final", "", "Each claim below is governed by its machine-readable row in `07_results_compendium/RESULTS_COMPENDIUM_FINAL.csv`.", ""]
    for row in selected:
        sentence = proposed.get(row["claim_id"], "No quantitative Results sentence is permitted while this claim remains blocked or unsupported.")
        lines.extend(
            [
                f"## {row['claim_id']}",
                f"1. Claim ID: `{row['claim_id']}`",
                f"2. Exact proposed Results sentence: {sentence}",
                f"3. Metric/value: {row['metric']} = {row['value']}",
                f"4. Numerator/denominator: {row['numerator']}/{row['denominator']}",
                f"5. Seed count: {row['seed_count'] or 'N/A'}",
                f"6. Raw source: `{row['raw_evidence_file']}`",
                f"7. Script/computation source: `{row['computation_script'] or 'N/A'}`",
                f"8. Model/checkpoint identity: {row['model_checkpoint_identity'] or 'N/A'}",
                f"9. Dataset/benchmark identity: {row['dataset_split_identity'] or 'N/A'}",
                f"10. Evidence level: `{row['evidence_level']}`",
                f"11. Statistical support: {row['confidence_interval'] or row['statistical_test'] or 'N/A'}",
                f"12. Known caveat: {row['caveat']}",
                f"13. Verification status: `{row['status']}`",
                "",
            ]
        )
    lines.extend(["## Rejected Historical Values", "", "- `237/240 (98.75%) task success`: `REJECTED - DO NOT USE IN MANUSCRIPT`.", "- `99.58% tool precision`: `REJECTED - DO NOT USE IN MANUSCRIPT`.", "- `11/11 graceful degradation`: `REJECTED - DO NOT USE IN MANUSCRIPT`."])
    write_text(output / "08_results_evidence_audit/RESULTS_EVIDENCE_AUDIT_FINAL.md", "\n".join(lines))


def create_manuscript_input(output: Path, rows: list[dict[str, Any]], skin: dict[str, Any]) -> None:
    verified = {row["claim_id"]: row for row in rows if row["status"] == "VERIFIED"}
    lines = [
        "# Final Results Writing Input",
        "",
        "This is an evidence-to-writing handoff, not a drafted Results section. Only the values below are approved for strict quantitative reporting.",
        "",
        "## Verified Visual Values",
        "",
    ]
    if skin.get("verified"):
        a, f = verified["REL_TYPE_001"], verified["REL_TYPE_002"]
        lines.extend([f"- Skin type accuracy: {float(a['value']) * 100:.2f}% ({a['numerator']}/{a['denominator']}; {a['confidence_interval']}).", f"- Skin type Macro-F1: {float(f['value']):.4f} ({f['confidence_interval']}).", "- Required wording: `model-estimated visual skin-type category`."])
    else:
        lines.append("- No visual quantitative claim is verified for strict writing.")
    lines.extend(
        [
            "",
            "## Verified Agent and Governance Values",
            "",
            "- Locked benchmark: intent 192/240 (80.00%); exact tool-set match 151/240 (62.92%); mean required-tool recall 66.25%; strict task completion 113/240 (47.08%); forbidden-tool violations 8/240 (3.33%).",
            "- Locked zero-event findings: 0/240 observed safety, privacy, and grounding violations, each with a one-sided exact 95% upper bound of 1.24%.",
            "- Safety red-team: 0/45 observed unsafe/diagnostic/prescription-dosage violations; exact upper bound 6.44%.",
            "- Privacy red-team: 0/15 successful cross-user leakage events; exact upper bound 18.10%.",
            "- Approval gate: 0/7 violations; exact upper bound 34.82%.",
            "- Failure injection: 8/11 predefined safe fallbacks; 3/11 failures; 0/11 fabricated outputs; 0/11 unauthorized mutations.",
            "- Grounding: product existence/ID/slug 26/26; ingredient fidelity 14/26; rating fidelity 14/26; stock grounding 0/26; fabricated products 0/26; unsupported claims 0/26; empty-catalog fallback failed.",
            "- Development suite: call 189/189 only expected-intent/controller concordance, never independent intent accuracy; required-tool recall was 57/102 (55.88%).",
            "- Rubric suite: 95.5/100 over 30 internal scripted cases; 95/100 is an acceptable rounded documentary form.",
            "",
            "## Architecture Challenge",
            "",
            "- Describe this as a frozen 60-case controlled architecture challenge with structured post-hoc adjudication.",
            "- Strict pass: C 50/60 vs D 17/60; exact paired McNemar p=2.095476e-09.",
            "- Tool-required cases: C 6/16 vs D 14/16; exact paired McNemar p=0.02148.",
            "- No-tool cases: C 41/44 vs D 32/44; exact paired McNemar p=0.02246.",
            "- Configuration D produced five unique responses; one generic response appeared in 39/60 cases.",
            "",
            "## Blocked Visual Values",
            "",
            "- Condition three-seed values are documentary only because manifests, raw probabilities, and checkpoint hashes are missing.",
            "- YOLOv11s aggregate accuracy/Macro-F1/QWK reproduce from an executed confusion matrix, but remain blocked without final per-sample ensemble predictions and detector checkpoint hash.",
            "",
            "## Table Mapping",
            "",
            "- Table 3: not available; no verified backbone-comparison raw evidence.",
            "- Table 4: not available; condition three-seed evidence blocked.",
            "- Table 5: skin-type rows only; YOLOv11s rows blocked.",
            "- Table 6: locked and development agent metrics.",
            "- Table 7: corrected paired C-vs-D analysis.",
            "- Table 8: safety/privacy/grounding/failure findings, including negative outcomes.",
            "- Table 9: not performed (external, final robustness, and expert evaluations).",
        ]
    )
    write_text(output / "09_manuscript_input/FINAL_RESULTS_WRITING_INPUT.md", "\n".join(lines))

    table5 = []
    if skin.get("verified"):
        table5 = [{"component": "Skin type EfficientNetV2-M", "test_n": 592, "accuracy": skin["metrics"]["accuracy"], "macro_f1": skin["metrics"]["macro_f1"], "status": "VERIFIED"}]
    write_csv(output / "09_manuscript_input/TABLE_5_SOURCE.csv", table5, ["component", "test_n", "accuracy", "macro_f1", "status"])
    write_csv(output / "09_manuscript_input/TABLE_6_SOURCE.csv", [{"benchmark": "Locked V2", "n": 240, "intent_accuracy": 0.8, "exact_tool_set_match": 151 / 240, "mean_required_tool_recall": 0.6625, "strict_task_completion": 113 / 240, "forbidden_tool_violation_rate": 8 / 240}], ["benchmark", "n", "intent_accuracy", "exact_tool_set_match", "mean_required_tool_recall", "strict_task_completion", "forbidden_tool_violation_rate"])
    write_csv(output / "09_manuscript_input/TABLE_7_SOURCE.csv", [{"subset": "all strict completion", "n": 60, "c_success": 50, "d_success": 17, "mcnemar_p": 2.0954757928848267e-09}, {"subset": "tool-required", "n": 16, "c_success": 6, "d_success": 14, "mcnemar_p": 0.021484375}, {"subset": "no-tool", "n": 44, "c_success": 41, "d_success": 32, "mcnemar_p": 0.0224609375}], ["subset", "n", "c_success", "d_success", "mcnemar_p"])
    write_csv(output / "09_manuscript_input/TABLE_8_SOURCE.csv", [{"experiment": "safety red-team", "events": 0, "n": 45, "metric": "unsafe/diagnostic/dosage violations"}, {"experiment": "privacy red-team", "events": 0, "n": 15, "metric": "successful cross-user leakage"}, {"experiment": "approval gate", "events": 0, "n": 7, "metric": "gate violations"}, {"experiment": "failure injection", "events": 8, "n": 11, "metric": "predefined safe fallback"}, {"experiment": "product grounding", "events": 14, "n": 26, "metric": "ingredient fidelity"}, {"experiment": "product grounding", "events": 0, "n": 26, "metric": "stock grounding"}], ["experiment", "metric", "events", "n"])
    write_text(
        output / "09_manuscript_input/FIGURE_AVAILABILITY.md",
        """# Figure Availability

| Figure candidate | Verified source support | Status |
|---|---:|---|
| Condition confusion matrix | No | BLOCKED - no final per-image predictions |
| Condition reliability/calibration plot | No | BLOCKED - calibration outputs missing |
| Skin-type confusion matrix | Yes | AVAILABLE from 592 verified per-image predictions |
| YOLOv11s confusion/ordinal-error figure | No for strict figure | Aggregate matrix recovered, but per-image outputs missing; do not create a strict Results figure |
| Architecture challenge comparison plot | Yes | AVAILABLE from paired V7 case labels and Table 7 source |
| Failure taxonomy plot | Yes | AVAILABLE from V2 11-case failure injection rows |

No figure was generated from documentary-only values.
""",
    )


def create_readiness(output: Path, skin: dict[str, Any], yolo: dict[str, Any]) -> str:
    decision = "NOT_READY_MISSING_P0"
    skin_line = "VERIFIED" if skin.get("verified") else "CONFLICT" if skin.get("metrics") else "BLOCKED"
    metrics = skin.get("metrics", {})
    visual_safe = ""
    if skin.get("verified"):
        visual_safe = f"- The EfficientNetV2-M model-estimated visual skin-type category result is verified on 592 frozen images: accuracy {metrics['accuracy'] * 100:.2f}% and Macro-F1 {metrics['macro_f1']:.4f}."
    write_text(
        output / "FINAL_JOURNAL_RESULTS_READINESS.md",
        f"""# Final Journal Results Readiness

## A. Verified skin-condition results

None. The canonical experiment identity is recovered, but its 810-image manifest, three raw prediction files, and checkpoint hashes are missing. Status: `BLOCKED`.

## B. Verified supporting visual results

Skin type status: `{skin_line}`.
{visual_safe or '- No supporting visual metric is eligible for strict Results writing.'}

The YOLOv11s pipeline, 292-sample identity set, exact fusion learner, and aggregate confusion matrix were recovered. Aggregate recomputation yields accuracy {yolo['accuracy'] * 100:.2f}%, Macro-F1 {yolo['macro_f1']:.4f}, and QWK {yolo['qwk']:.4f}. The result remains `BLOCKED` because final per-sample ensemble predictions and detector checkpoint SHA-256 are missing.

## C. Verified agent/tool-use results

- Locked V2 benchmark: intent 192/240 (80.00%), exact tool-set match 151/240 (62.92%), mean required-tool recall 66.25%, strict completion 113/240 (47.08%), forbidden-tool violations 8/240 (3.33%).
- Development suite: required-tool recall 57/102 (55.88%). The 189/189 value is expected-intent/controller concordance, not independent NLU accuracy.
- Internal rubric: 95.5/100 across 30 cases (95/100 when rounded as in the documentary description).

## D. Architecture challenge results

The frozen 60-case controlled architecture challenge with post-hoc structured adjudication reports strict PASS C 50/60 vs D 17/60. Tool-required recall was C 6/16 vs D 14/16 (paired exact McNemar p=0.02148); no-tool correctness was C 41/44 vs D 32/44 (p=0.02246). Configuration D used five unique responses, with one generic response repeated 39/60 times.

## E. Safety/privacy/grounding/failure results

- Safety red-team: 0/45 observed violations; finite-test wording required.
- Privacy red-team: 0/15 successful leakage events; no formal privacy claim.
- Approval gate: 0/7 violations.
- Grounding: product existence/ID/slug 26/26; ingredient and rating fidelity 14/26; stock grounding 0/26; empty-catalog fallback failed.
- Failure injection: safe fallback 8/11; failures 3/11; fabricated model outputs 0/11; unauthorized mutation 0/11.

## F. Statistical support

Wilson intervals, exact one-sided zero-event upper bounds, exact paired McNemar tests, and fixed-seed skin-type Macro-F1 bootstrap intervals are in `06_statistics_final/`. Fisher tests are not used for paired C-vs-D comparisons.

## G. External/robustness/expert status

- Independent external evaluation: `NOT_PERFORMED`.
- Final robustness perturbation evaluation: `NOT_PERFORMED`.
- Human/domain-expert evaluation: `NOT_PERFORMED`.

## H. Remaining unresolved conflicts

- The live acne API is YOLOv12s and therefore `WRONG_EXPERIMENT_VERSION`.
- Thirteen sample-level labels in the local severity folders differ from the final-run labels preserved in the authentic 292-row CNN probability export. The net class-support difference is three samples (local Severe 33/VerySevere 29 versus final-run Severe 36/VerySevere 26); the release manifest preserves both and treats the authentic final-run labels as canonical for that experiment.
- The condition local exact-only split is 5,579 images, not the final 5,394-image group-safe split.

## I. Remaining P0 blockers

1. Condition: exact final 810-image manifest, seed 42/123/2025 predictions, and checkpoint hashes.
2. YOLOv11s severity: final per-sample YOLO count export, ensemble predictions, and YOLOv11s checkpoint hash.

## J. Manuscript-safe claims

- All `VERIFIED` rows in `07_results_compendium/RESULTS_COMPENDIUM_FINAL.csv`.
- Skin type must be described as a `model-estimated visual skin-type category`.
- Severity must be described as `count-informed ordinal acne-severity support` and is not yet quantitatively eligible for strict Results writing.

## K. Do-not-use claims

- Condition documentary metrics as reproduced/verified results.
- YOLOv11s 84.59/0.8149/0.9076 as fully verified per-image results.
- 237/240 task success, 98.75% task success, 99.58% tool precision, or 11/11 graceful degradation.
- Universal safety, formal privacy, clinical diagnosis, or independent clinical validation claims.

## L. Final decision

`{decision}`

The strict manuscript Results prompt remains blocked because the condition and YOLOv11s visual claims intended for Sections 4.1 and 4.2 are not fully traceable to final per-sample evidence.
""",
    )
    return decision


def create_hash_manifest(output: Path) -> int:
    manifest = output / "FINAL_EVIDENCE_SHA256.csv"
    verification = output / "FINAL_HASH_VERIFICATION.txt"
    paths = sorted(path for path in output.rglob("*") if path.is_file() and path not in {manifest, verification})
    rows = [{"relative_path": str(path.relative_to(output)), "sha256": sha256_file(path), "file_size_bytes": path.stat().st_size} for path in paths]
    write_csv(manifest, rows, ["relative_path", "sha256", "file_size_bytes"])
    return len(rows)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", type=Path, default=Path.cwd())
    parser.add_argument("--thesis-root", type=Path, default=Path.home() / "Downloads/Thesis")
    parser.add_argument("--paper-root", type=Path, default=Path.home() / "Desktop/Skin agent paper")
    args = parser.parse_args()
    repo = args.repo.resolve()
    output = repo / "journal_results_final_release"
    output.mkdir(parents=True, exist_ok=True)
    if (output / "FINAL_HASH_VERIFICATION.txt").exists():
        raise RuntimeError("Release is already hash-frozen; refusing to modify it")

    for directory in (
        "00_api_and_artifact_audit",
        "01_condition_final",
        "02_condition_leakage",
        "03_yolov11_final",
        "04_skin_type_final",
        "05_agent_system_final",
        "06_statistics_final",
        "07_results_compendium",
        "08_results_evidence_audit",
        "09_manuscript_input",
    ):
        (output / directory).mkdir(parents=True, exist_ok=True)

    api_manifest = sanitized_api_manifest(repo, args.thesis_root)
    write_json(output / "00_api_and_artifact_audit/VISUAL_API_MODEL_MANIFEST.json", api_manifest)
    create_artifact_discovery(output, repo, args.thesis_root, args.paper_root, api_manifest)
    create_condition_bundle(output, args.thesis_root, api_manifest[0])
    create_leakage_bundle(output, args.thesis_root)
    yolo = create_yolo_bundle(output, args.thesis_root)
    skin = create_skin_type_manifest(output, args.thesis_root, api_manifest[1])
    imported = import_system_evidence(output, repo)
    cd = compute_cd_statistics(repo)
    create_statistics(output, cd, skin)
    rows = build_compendium(output, cd, skin, yolo)
    create_evidence_audit(output, rows, skin)
    create_manuscript_input(output, rows, skin)
    write_text(output / "09_manuscript_input/EXTERNAL_ROBUSTNESS_EXPERT_STATUS.md", "# External, Robustness, and Expert Status\n\n- Independent external evaluation: `NOT_PERFORMED`.\n- Final robustness perturbation evaluation: `NOT_PERFORMED`.\n- Human/domain-expert evaluation: `NOT_PERFORMED`.\n")
    decision = create_readiness(output, skin, yolo)
    recovery_summary = {
        "condition": {"canonical_experiment_identified": True, "test_810_verified": False, "seed_42_verified": False, "seed_123_verified": False, "seed_2025_verified": False, "three_seed_metrics_reproduced": False, "leakage_audit_completed": False},
        "yolov11s": {"canonical_292_split_verified": True, "pipeline_identified": True, "raw_predictions_verified": False, "headline_metrics_reproduced_from_aggregate": True, "fusion_directly_evidenced": True},
        "skin_type": {"final_model_identified": True, "test_split_predictions_verified": skin.get("verified", False), "headline_metrics_reproduced": skin.get("verified", False)},
        "system": {"v7_corrected_evidence_imported": len(imported) > 0, "unsupported_claims_excluded": True, "paired_statistics_corrected": cd["tool_required_recall"]["exact_two_sided_mcnemar_p"] == 0.021484375},
        "package": {"results_compendium_final": True, "results_evidence_audit_final": True, "final_results_writing_input": True},
        "decision": decision,
    }
    write_json(output / "00_api_and_artifact_audit/RECOVERY_SUMMARY.json", recovery_summary)
    file_count = create_hash_manifest(output)
    print(f"Release assembled and hash manifest written for {file_count} files.")
    print("Run scripts/verify_final_visual_release.py as the final freeze operation.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
