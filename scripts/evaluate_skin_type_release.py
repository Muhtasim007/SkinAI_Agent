#!/usr/bin/env python3
"""Evaluate the frozen skin-type test split through the configured live API."""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import math
import mimetypes
import random
import statistics
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import requests


CLASSES = ["combination", "dry", "normal", "oily"]
IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def discover_samples(test_root: Path) -> list[dict[str, Any]]:
    samples: list[dict[str, Any]] = []
    for class_name in CLASSES:
        class_dir = test_root / class_name
        if not class_dir.is_dir():
            raise FileNotFoundError(f"Missing class directory: {class_dir}")
        for image_path in sorted(class_dir.iterdir()):
            if image_path.is_file() and image_path.suffix.lower() in IMAGE_SUFFIXES:
                samples.append(
                    {
                        "sample_id": f"{class_name}/{image_path.name}",
                        "true_class": class_name,
                        "image_path": image_path,
                        "image_sha256": sha256_file(image_path),
                        "size_bytes": image_path.stat().st_size,
                    }
                )
    return samples


def load_completed(raw_jsonl: Path) -> dict[str, dict[str, Any]]:
    completed: dict[str, dict[str, Any]] = {}
    if not raw_jsonl.exists():
        return completed
    for line in raw_jsonl.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        if row.get("status") == "ok":
            completed[str(row["sample_id"])] = row
    return completed


def request_prediction(
    sample: dict[str, Any],
    endpoint: str,
    timeout: float,
    retries: int,
) -> dict[str, Any]:
    last_error = "unknown_error"
    for attempt in range(1, retries + 1):
        started = time.perf_counter()
        try:
            with sample["image_path"].open("rb") as handle:
                content_type = mimetypes.guess_type(sample["image_path"].name)[0] or "image/jpeg"
                response = requests.post(
                    endpoint,
                    files={"file": (sample["image_path"].name, handle, content_type)},
                    headers={"ngrok-skip-browser-warning": "true"},
                    timeout=timeout,
                )
            latency_ms = (time.perf_counter() - started) * 1000.0
            response.raise_for_status()
            payload = response.json()
            result = payload.get("result", {})
            probabilities = result.get("all_probs", {})
            if not payload.get("success") or result.get("skin_type") not in CLASSES:
                raise ValueError("API response did not contain a valid skin-type result")
            if set(probabilities) != set(CLASSES):
                raise ValueError("API response probability classes did not match the frozen mapping")
            return {
                "sample_id": sample["sample_id"],
                "true_class": sample["true_class"],
                "image_sha256": sample["image_sha256"],
                "status": "ok",
                "attempts": attempt,
                "latency_ms": round(latency_ms, 3),
                "predicted_class": result["skin_type"],
                "confidence": float(result.get("confidence", 0.0)),
                "probabilities": {name: float(probabilities[name]) for name in CLASSES},
                "model": str(result.get("model", "")),
                "img_size": int(result.get("img_size", 0)),
                "device": str(result.get("device", "")),
            }
        except Exception as exc:  # Preserve a concise failure label without stack traces.
            last_error = f"{type(exc).__name__}: {str(exc)[:180]}"
            if attempt < retries:
                time.sleep(min(2**attempt, 8))
    return {
        "sample_id": sample["sample_id"],
        "true_class": sample["true_class"],
        "image_sha256": sample["image_sha256"],
        "status": "error",
        "attempts": retries,
        "error": last_error,
    }


def append_jsonl(path: Path, row: dict[str, Any], lock: threading.Lock) -> None:
    with lock:
        with path.open("a", encoding="utf-8") as handle:
            handle.write(json.dumps(row, sort_keys=True) + "\n")
            handle.flush()


def confusion_matrix(rows: list[dict[str, Any]]) -> list[list[int]]:
    matrix = [[0 for _ in CLASSES] for _ in CLASSES]
    for row in rows:
        matrix[CLASSES.index(row["true_class"])][CLASSES.index(row["predicted_class"])] += 1
    return matrix


def metrics_from_matrix(matrix: list[list[int]]) -> dict[str, Any]:
    total = sum(sum(row) for row in matrix)
    correct = sum(matrix[i][i] for i in range(len(CLASSES)))
    per_class: dict[str, dict[str, float | int]] = {}
    f1_values: list[float] = []
    for index, name in enumerate(CLASSES):
        tp = matrix[index][index]
        fp = sum(matrix[row][index] for row in range(len(CLASSES))) - tp
        fn = sum(matrix[index]) - tp
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        f1_values.append(f1)
        per_class[name] = {
            "precision": precision,
            "recall": recall,
            "f1": f1,
            "support": sum(matrix[index]),
        }
    return {
        "accuracy": correct / total if total else 0.0,
        "macro_f1": statistics.fmean(f1_values) if f1_values else 0.0,
        "per_class": per_class,
    }


def bootstrap_macro_f1(
    rows: list[dict[str, Any]], iterations: int = 10_000, seed: int = 20260915
) -> tuple[float, float]:
    rng = random.Random(seed)
    values: list[float] = []
    n = len(rows)
    for _ in range(iterations):
        sampled = [rows[rng.randrange(n)] for _ in range(n)]
        values.append(float(metrics_from_matrix(confusion_matrix(sampled))["macro_f1"]))
    values.sort()
    lower = values[math.floor(0.025 * (iterations - 1))]
    upper = values[math.ceil(0.975 * (iterations - 1))]
    return lower, upper


def write_outputs(output_dir: Path, samples: list[dict[str, Any]], rows: list[dict[str, Any]]) -> None:
    manifest_path = output_dir / "test_manifest.csv"
    with manifest_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(
            handle, fieldnames=["sample_id", "true_class", "image_sha256", "size_bytes"]
        )
        writer.writeheader()
        for sample in samples:
            writer.writerow({key: sample[key] for key in writer.fieldnames})

    predictions_path = output_dir / "predictions.csv"
    prediction_fields = [
        "sample_id",
        "true_class",
        "predicted_class",
        "p_combination",
        "p_dry",
        "p_normal",
        "p_oily",
        "confidence",
        "image_sha256",
        "latency_ms",
        "attempts",
    ]
    with predictions_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=prediction_fields)
        writer.writeheader()
        for row in sorted(rows, key=lambda item: item["sample_id"]):
            writer.writerow(
                {
                    "sample_id": row["sample_id"],
                    "true_class": row["true_class"],
                    "predicted_class": row["predicted_class"],
                    **{f"p_{name}": row["probabilities"][name] for name in CLASSES},
                    "confidence": row["confidence"],
                    "image_sha256": row["image_sha256"],
                    "latency_ms": row["latency_ms"],
                    "attempts": row["attempts"],
                }
            )

    matrix = confusion_matrix(rows)
    with (output_dir / "confusion_matrix.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["true\\predicted", *CLASSES])
        for name, values in zip(CLASSES, matrix):
            writer.writerow([name, *values])

    metrics = metrics_from_matrix(matrix)
    lower, upper = bootstrap_macro_f1(rows)
    latencies = sorted(float(row["latency_ms"]) for row in rows)
    metrics.update(
        {
            "sample_count": len(rows),
            "classes": CLASSES,
            "confusion_matrix": matrix,
            "macro_f1_bootstrap_95_ci": [lower, upper],
            "bootstrap_iterations": 10_000,
            "bootstrap_seed": 20260915,
            "latency_ms": {
                "mean": statistics.fmean(latencies),
                "p50": statistics.median(latencies),
                "p95": latencies[math.ceil(0.95 * len(latencies)) - 1],
            },
            "api_response_identity": {
                "models": sorted({row["model"] for row in rows}),
                "image_sizes": sorted({row["img_size"] for row in rows}),
                "devices": sorted({row["device"] for row in rows}),
            },
        }
    )
    (output_dir / "metrics.json").write_text(
        json.dumps(metrics, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--test-root", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--endpoint", required=True)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--timeout", type=float, default=90.0)
    parser.add_argument("--retries", type=int, default=3)
    parser.add_argument("--limit", type=int)
    args = parser.parse_args()

    samples = discover_samples(args.test_root)
    if len(samples) != 592:
        raise ValueError(f"Expected 592 frozen test images, found {len(samples)}")

    args.output_dir.mkdir(parents=True, exist_ok=True)
    raw_jsonl = args.output_dir / "skin_type_api_raw.jsonl"
    completed = load_completed(raw_jsonl)
    pending = [sample for sample in samples if sample["sample_id"] not in completed]
    if args.limit is not None:
        pending = pending[: args.limit]

    lock = threading.Lock()
    print(f"Frozen samples: {len(samples)} | completed: {len(completed)} | pending this run: {len(pending)}")
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as executor:
        futures = {
            executor.submit(request_prediction, sample, args.endpoint, args.timeout, args.retries): sample
            for sample in pending
        }
        done = 0
        for future in as_completed(futures):
            row = future.result()
            append_jsonl(raw_jsonl, row, lock)
            done += 1
            if done % 10 == 0 or done == len(pending):
                print(f"Completed this run: {done}/{len(pending)} | latest status: {row['status']}", flush=True)

    completed = load_completed(raw_jsonl)
    errors = []
    for line in raw_jsonl.read_text(encoding="utf-8").splitlines():
        if line.strip():
            row = json.loads(line)
            if row.get("status") != "ok" and row.get("sample_id") not in completed:
                errors.append(row)

    if len(completed) == len(samples):
        raw_jsonl.write_text(
            "".join(
                json.dumps(completed[sample_id], sort_keys=True) + "\n"
                for sample_id in sorted(completed)
            ),
            encoding="utf-8",
        )
        write_outputs(args.output_dir, samples, list(completed.values()))
        print("SKIN_TYPE_API_EVALUATION_COMPLETE")
        return 0

    print(f"SKIN_TYPE_API_EVALUATION_INCOMPLETE completed={len(completed)} errors={len(errors)}")
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
