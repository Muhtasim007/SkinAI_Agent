# Model Card - SkinAgent AI

This model card details the performance, evaluation, and appropriate usage constraints of the AI decision support model driving the SkinAgent skincare assistant.

## Model Details
* **Developed By**: Thesis Research Group / Google DeepMind Paired Development
* **Model Date**: June 2026
* **Model Type**: Skincare Decision-Support Assistant (incorporates Large Language Models with specialized skin assessment pre-triage guardrails)
* **License**: Prototype Research License

## Intended Use
* **Primary Intended Use**: Skincare supportive assistance, product ingredient explanations, and routine coordination.
* **Out of Scope Uses**: medical decision-making, prescription-style guidance, disease confirmation, or emergency triage. The system is strictly a non-diagnostic recommendation support tool.

## Technical & Performance Limits
* **Image Quality Sensitivity**: Visual evaluations are highly sensitive to image resolution, blur, lighting, and occlusion.
* **Pre-Filter Threshold**: Checked automatically by the Face Gatekeeper v2 quality triage module.
  - Required width/height: Min 480x640.
  - Target light variance: Well lit, non-shadowed faces.
  - Blur tolerance: Low blur score.
* **Evidence Grounding**: Model responses are grounded using a curated database of 1000+ synthetic products and matched ingredient records. Hallucination guardrails intercept and scrub non-grounded claims.

## Explainability (XAI) Policy

### What IS available from the inference API:
* Skin type classification confidence (0–1 float)
* Condition classification confidence (0–1 float)
* Acne severity confidence (0–1 float)
* YOLO lesion count (integer scalar — count only)
* YOLO mean/sum confidence scalars
* Ensemble class probabilities
* API routing decisions (which sub-APIs were called)
* Input validity status and quality score

### What is available on demand:
* **Grad-CAM / Grad-CAM++ / EigenCAM**: Available in Expert View through the external Colab/ngrok XAI service when the current session image `File` is still available.
* **Session-only overlays**: Heatmap, overlay, original preview, and model-input preview may be returned to the browser as response data only. They are not saved in MongoDB or localStorage.
* **Robust render path**: The client accepts raw base64 and full data URL XAI image strings, then normalizes them only for session display.

### What is NOT available:
* **Saved-report visual regeneration**: Not available for old reports because raw images are not stored.
* **Bounding box coordinates**: Not available from the current YOLO response path. The detector returns a lesion count and aggregate confidence scalars only.

### Policy Enforcement:
* The SkinAgent UI **will never generate fake heatmaps, fake overlays, or decorative visual evidence** to compensate for unavailable model internals.
* Confidence values are shown as progress bars using only actual returned values.
* YOLO lesion count is shown as a numeric count only, never as a visual overlay.
* A clear Expert View panel states exactly what visual evidence is and is not available. Heatmap and Overlay are primary; Original and model input preview are collapsed by default.
* Public landing-page XAI visuals are illustrative interface previews only. They are labeled as not real analysis results and do not use real API output.

## UI Safety Notes

* Account language selection is a contained client UI preference for English, বাংলা, and Banglish.
* Public landing previews use synthetic/demo product, report, and dashboard data and do not expose real user outputs.

## Wording Policy

The SkinAgent UI avoids medical authority, guaranteed-result, prescription, disease-labeling, and unsupported progress-claim language.

Permitted alternative framings:
* `non-diagnostic visual analysis`
* `model-estimated result`
* `quality-controlled input`
* `evidence-informed skincare support`
* `safety-aware recommendation`
* `model-estimated change`
* `may be affected by lighting, angle, image quality, and model uncertainty`
