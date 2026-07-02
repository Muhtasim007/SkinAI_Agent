# SkinAgent Local Visual Service

FastAPI-based Python host microservice for running evidential uncertainty estimation and YOLO lesion detection locally.

For report-ready visual-pipeline documentation, see:

```text
../../docs/skinagent-report-pack/07_VISUAL_ANALYSIS_PIPELINE.md
```

## Config Options

Environment variables can configure model devices and weights paths:
* `VISUAL_MODEL_DEVICE` (default: `cpu`) - target inference device (e.g. `cpu`, `cuda`).
* `YOLO_LESION_WEIGHTS_PATH` - absolute file path to custom trained YOLO lesion weights.
* `EDL_SEVERITY_WEIGHTS_PATH` - absolute file path to trained Evidential Deep Learning weights.
* `VISUAL_SERVICE_MAX_IMAGE_MB` (default: `10`) - maximum file upload size boundary.

## Launch Commands

Ensure Python venv is initialized and dependencies installed:

```bash
# Setup environment
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Start FastAPI server on port 9100
uvicorn main:app --host 0.0.0.0 --port 9100
```

## Missing Weights Fallback Model Setup
If the weights path variables are empty or the target files do not exist, the service launches successfully and responds to `/health`. Prediction endpoints dynamically return `MODEL_WEIGHTS_MISSING` and set the deferral flag `shouldAbstain` to `True`. No fake inferences are generated.
