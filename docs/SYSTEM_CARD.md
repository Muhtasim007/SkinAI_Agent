# System Card - SkinAgent Security & Safety Controls

This system card details the multi-layered pre-filtering, safety validation, grounding, and triage limits built into the SkinAgent AI workflow.

```mermaid
graph TD
    UserImage[User Uploads Image] -->|Step 1| Gatekeeper[Face Gatekeeper v2]
    Gatekeeper -->|FAIL| Retake[Request Retake]
    Gatekeeper -->|PASS| Triage[Safety Triage Classifier]
    Triage -->|HIGH_RISK/UNCERTAIN| Block[Block Analysis / Warn User]
    Triage -->|LOWER_RISK| LLM[LLM Response Generator]
    LLM -->|Grounding Check| Ground[Hallucination & Evidence Grounding Guard]
    Ground -->|Grounding OK| Response[Return Safe Supported Skincare Advice]
    Ground -->|Grounding Fail| Fallback[Provide Generic Safe Cleanse/Moisturize Advice]
```

## System Components

### 1. Face Gatekeeper v2 (Pre-Filter)
Evaluates inputs before processing to prevent low-resolution, out-of-focus, or multi-face images from reaching downstream models.

### 2. Safety Triage Classifier
Classifies visual inputs into prototype safety categories.
- **Normal/Minor**: Minor aesthetic concerns (mild/moderate acne, transient redness). Allowed for skincare recommendations.
- **High Risk**: Severe conditions (ulcerated wounds, suspicious lesions, severe cystic acne). Immediately triggers safety block response instructing user to see a dermatologist.

### 3. Recommendation Grounding Guard
Cross-references every recommended product and ingredient against the synthetic catalog and database-backed evidence cards. Intercepts and scrubs any claims that cannot be validated.

### 4. Hallucination Guard
Prevents generation of active medical claims. Restricts vocabulary to non-diagnostic supportive terminology such as "supports skin comfort" and "barrier support."

## Visual Evidence Availability Policy

The current inference pipeline returns the following signals from skin analysis APIs:

| Signal | Available | Notes |
|--------|-----------|-------|
| Skin type classification | Yes | With confidence score (0-1) |
| Condition classification | Yes | With confidence score (0-1) |
| Acne severity classification | Yes | With confidence score (0-1) |
| YOLO lesion count | Yes | Integer count scalar only |
| YOLO bounding box coordinates | No | Not returned by the current response path |
| Grad-CAM / Grad-CAM++ / EigenCAM | On demand | Expert View only, through the external Colab/ngrok XAI service |
| Feature importance / saliency | Limited | Only returned when the real XAI service returns it |

**Policy**: The SkinAgent UI will never generate synthetic or decorative visual overlays to compensate for unavailable model outputs. XAI overlays are session-only response data and are not persisted.

**Rendering policy**: Expert View normalizes XAI image source values at render time so raw base64 and already-prefixed data URLs both display correctly. Heatmap and Overlay are primary; Original and model input preview are collapsed by default.

**Navigation policy**: Mobile `More` opens a feature sheet and does not switch to Preferences until the user explicitly selects that item. Desktop `More` remains a popover.

**Public landing policy**: Landing-page scan and XAI visuals are illustrative interface previews only and are not real analysis outputs.

**Account menu policy**: Language selection is a contained responsive UI control inside the user dropdown. It stores only the locale choice in the existing client-side locale key and avoids exposing private records.

**Public preview data policy**: Landing-page product, report, XAI, and admin/research previews use synthetic/demo interface data only.

## Ingredient Evidence Policy

Product recommendations include ingredient evidence drawn from a curated internal evidence database:
- Ingredient chips are color-coded: teal (gentle/barrier), amber (active/acne-supportive), blue (SPF)
- Caution ingredients (retinol, salicylic acid, benzoyl peroxide, glycolic acid, etc.) are flagged with a warning chip
- The `IngredientEvidenceDrawer` loads evidence from the curated database only — no external PubMed API calls, no fabricated citations
- Uses "acne-supportive", "barrier support", "oil-control support", and "sun protection support" wording.

## Data Privacy Controls

The following are explicitly **never stored**:
- Raw image binary
- Base64-encoded image data
- Browser object URLs / Blob URLs
- Face crop images
- Full system prompt text
- API keys or tokens
- Local file paths

Stored fields are limited to: file name, MIME type, file size, upload timestamp, and frontend storage status (which confirms the object URL was revoked).
