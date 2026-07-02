# Visual Analysis Pipeline

## Boundary Statement

Visual results are model-estimated, non-diagnostic, and may be affected by lighting, angle, image quality, preprocessing, and model uncertainty.

## Pipeline Steps

1. User uploads an image in the chat workspace.
2. Client sends multipart data and safe metadata to the backend.
3. Backend records conversation/message metadata without storing raw image bytes.
4. Input quality checks classify the image as PASS, WARNING, or FAIL.
5. External skin APIs are used first when configured.
6. Optional local visual service can run on port `9100`.
7. Acne severity routing is attempted only when relevant and available.
8. Results are normalized with API source status and quality warnings.
9. Uncertain or failed results trigger conservative support.
10. Reports can be generated from available safe summaries.

## PASS, WARNING, FAIL Handling

| Status | Behavior |
| :--- | :--- |
| PASS | Continue visual analysis and recommendations if safe. |
| WARNING | Continue with image quality caveat and conservative language. |
| FAIL | Ask for retake or provide conservative non-diagnostic support only. |

## External API-First Pipeline

The backend supports external skin type, skin condition, and acne severity services. Calls are wrapped with timeouts and fallback handling so incomplete API results do not crash chat.

## Optional Local Visual Service

`apps/visual-service` is a FastAPI microservice for research use. It can provide local model scaffolding, evidential uncertainty, and YOLO lesion-count support when model weights are configured. If weights are missing, it returns abstention instead of fake inference.

## Conservative Fallback

When the model-estimated result is uncertain, inconsistent, or low quality, the assistant avoids unsupported severity claims and recommends only conservative support if appropriate.

## Limitations

- Image quality can alter model-estimated outputs.
- The system does not provide clinical diagnosis.
- Acne severity and lesion count are model outputs, not clinical measurements.
- Local visual service behavior depends on configured model weights.
