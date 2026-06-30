# SkinAgent AI Evaluation & Ablation Framework

This directory contains the benchmarks, calibration scoring metrics, and safety evaluation runners.

## Subdirectories
* `calibration/` - expected calibration errors calculations and temperature scaling scripts.
* `agentic_consensus/` - council approval ratios and multi-agent latency logs.
* `selective_deferral/` - abstention risk-coverage statistics.
* `rubrics/` - safety check rules and critic JSON templates.

## Usage Guide
* Refer to [DATASET_FORMAT.md](DATASET_FORMAT.md) to structure input data labels.
* Refer to [ABLATION_PLAN.md](ABLATION_PLAN.md) to configure safety modes baseline vs guarded.
