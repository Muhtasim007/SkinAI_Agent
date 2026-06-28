# Fairness and Limitations

This document tracks known fairness considerations, skin tone sensitivities, and clinical limitations of the visual analysis system.

## Skin Tone Representation
* **Sensitivity**: Skin analysis models may demonstrate varying sensitivity levels when assessing different skin tones (e.g. Fitzpatrick scale types I-VI).
* **Mitigation**: Recommendation engines rely on user-reported skin types (Oily, Dry, Combination) and self-reported concerns rather than purely computer-vision derived skin classifications.

## Occlusions & Makeup
* **Constraint**: Visual models cannot distinguish between active skin lesions and cosmetic enhancements, makeup, tattoos, or dirt.
* **Retake Recommendation**: Users are instructed to cleanse their face and remove all makeup, glasses, or hair occlusions before capturing.

## Non-Diagnostic Disclaimer
* **Mandate**: Under no circumstances should the output of the SkinAgent software be considered a clinical evaluation or a substitute for professional care.
* **Recommendation**: Users experiencing severe discomfort, active bleeding, or suspicious growing moles should consult a board-certified dermatologist.

## Model Confidence and Uncertainty

* **Confidence scores** are model-estimated probabilities from classification APIs and may not reflect true biological accuracy.
* **Confidence bars** are rendered in the Expert View of the Live Analysis Snapshot using only actual values returned by the API. No confidence scores are fabricated or extrapolated.
* **YOLO lesion count** is a count scalar only — it does not indicate severity of individual lesions and should not be interpreted as a clinical finding.
* **UNCERTAIN triage**: When the model cannot confidently classify the input, the system flags the result as UNCERTAIN and keeps product recommendations conservative. Users are advised to retake the image in better lighting to improve reliability.

## Visual Evidence Limitations

* **Real Grad-CAM / Grad-CAM++ / EigenCAM only**: Expert View can request model-gradient visualizations from the configured external Colab/ngrok XAI service when the current session image is still available. The UI never generates fake or decorative visual evidence.
* **No bounding box overlay**: The YOLO detector returns an aggregate lesion count only — no pixel-level coordinate arrays are returned. No bounding box overlay is rendered.
* **Model-estimated changes** (e.g., in Skin Journey comparisons) may be affected by lighting conditions, camera angle, image resolution, make-up removal, and model uncertainty. These are not clinical measurements.

## XAI Privacy Limits

* Raw images are forwarded to the external XAI service only when the user clicks "Generate visual explanation" in Expert View.
* Heatmap and overlay base64 values are session-only response data and are not stored in MongoDB, localStorage, reports, audit logs, or PDFs.
* Saved reports cannot regenerate visual overlays because raw images are not stored.

## Journey / Report Compare Disclaimer

When comparing reports across time periods:
> Model-estimated changes may be affected by lighting, angle, image quality, and model uncertainty. These comparisons are non-diagnostic and do not constitute clinical progress measurements.

## HIGH_RISK Guidance
When the safety triage level is HIGH_RISK:
> Consultation-first guidance applies. Product suggestions are limited to gentle, supportive skincare only. Please consult a board-certified dermatologist before starting any targeted active products.

## UNCERTAIN Result Guidance
When the safety triage level is UNCERTAIN:
> Retaking the image in better lighting may improve reliability. Product suggestions are kept conservative.
