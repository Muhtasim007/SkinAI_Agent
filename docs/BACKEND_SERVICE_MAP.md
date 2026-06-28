# Backend Service Map - Business Logic Modules

This document details the business services located under `apps/backend/src/services/`, defining their input parameters, outputs, caller modules, and fallback behaviors.

---

## 1. Visual Analysis & Triage Core

### Skin Analysis Service (`skin-apis.ts`)
* **Input**: `filename` (string), `bytes` (Uint8Array), `contentType` (string).
* **Output**: `VisualAnalysisResult` containing estimated skin type, condition, and acne severity.
* **Called By**: Hono routes (`chat.ts`, `skin.ts`).
* **Failure/Fallback**: Captures HTTP errors or timeouts (max 45-60s) and returns a mock object with empty values, mapping `apiSourceStatus` as `"failed"`.
* **Privacy Notes**: Processes image bytes in-memory only. Bytes are never written to disk or the database.

### Safety Triage Classifier (`safety-triage.ts`)
* **Input**: `analysis` (VisualAnalysisResult), `userMessage` (string).
* **Output**: `TriageResult` containing safety risk level (`LOW_RISK`, `MODERATE_RISK`, `HIGH_RISK`, `UNCERTAIN`) and advice warnings.
* **Called By**: `ReportService`, `handleDatabaseGroundedRecommendation`.
* **Failure/Fallback**: Defaults to `UNCERTAIN` and triggers strict clinician-consultation warnings if visual results are incomplete or missing.
* **Privacy Notes**: Read-only evaluation. No biometric details are stored.

---

## 2. Grounded Recommendation Engine

### Product Ranking Service (`product-ranking.ts`)
* **Input**: `products` (Product[]), `profile` (RecommendationProfile), `userBudget` (number), `recentlyRecommendedProductIds` (string[]), `preferences` (UserPreference).
* **Output**: Ranked list of product documents suitable for the user's estimated profile.
* **Called By**: `handleDatabaseGroundedRecommendation`.
* **Failure/Fallback**: Returns base cleansers and moisturizers if no concern matches or if budget rules exclude all candidates.
* **Privacy Notes**: Respects user preference snapshots but prioritizes safety boundaries.

### Product Validation Service (`product-validation.ts`)
* **Input**: `candidateProducts` (Product[]), `selectedProductIdsOrSlugs` (string[]).
* **Output**: Verified lists of valid products, removing any hallucinated entries.
* **Called By**: `handleDatabaseGroundedRecommendation`.
* **Failure/Fallback**: Replaces invalid product references with safe DB fallbacks and writes `hallucinationGuard: "fallback_used"` to the logs.
* **Privacy Notes**: None.

### Recommendation Grounding Service (`recommendation-grounding.ts`)
* **Input**: Grounding parameters (mode, selectedIds, invalidSelections, triageLevel).
* **Output**: Saved `RecommendationGrounding` mongoose document.
* **Called By**: `handleDatabaseGroundedRecommendation`.
* **Failure/Fallback**: None. Writes standard audit traces.
* **Privacy Notes**: Does not link visual uploads to the final grounding record.

---

## 3. Explainability & Reporting Services

### XAI Proxy Service (`xai-service.ts`)
* **Input**: Multipart parameters (`image` file, `method`, `targetClass`).
* **Output**: Base64 heatmap overlays returned by the Grad-CAM generator.
* **Called By**: Hono route `xai.ts`.
* **Failure/Fallback**: Returns an error response if the Colab/ngrok service is unreachable.
* **Privacy Notes**: Skips ngrok browser warning checks. Does not persist image bytes or heatmap strings.

### PDF Report Builder (`pdf-report-service.ts`)
* **Input**: `report` (SkinReport document).
* **Output**: PDF document binary stream (compiled via `pdfmake`).
* **Called By**: Hono route `reports.ts`.
* **Failure/Fallback**: Returns text stream errors if compilation fails.
* **Privacy Notes**: PDF is strictly text-based and contains **no raw faces or visual heatmap overlays**.

---

## 4. Agentic Safety Framework Services

### Deterministic Safety Validator (`non-diagnostic-safety-validator.ts`)
* **Input**: Generated response draft (string).
* **Output**: `ValidationResult` containing passed status and warnings array.
* **Called By**: `CriticRevisionLoop`, `chat.ts` fallback block.
* **Failure/Fallback**: Rule-based regex check. If clinical claims (e.g. *cure*) are found, fails validation and forces revision.
* **Privacy Notes**: Evaluates text content only.

### Critic Review Service (`critic-review-service.ts`)
* **Input**: Generated draft (string).
* **Output**: JSON payload representing rubric audit scores (0-100) and issue codes.
* **Called By**: `CriticRevisionLoop`, `AgentOrchestrator`.
* **Failure/Fallback**: If OpenAI API calls timeout, falls back to the deterministic safety validator rules.
* **Privacy Notes**: Does not expose chain-of-thought prompt templates.

### Critic Revision Loop (`critic-revision-loop.ts`)
* **Input**: Draft response, validation feedback, and query context.
* **Output**: Final safety-approved response text or fallback string.
* **Called By**: `AgentOrchestrator`.
* **Failure/Fallback**: Limits revisions to 2 retries. If the retry count is exceeded, returns a pre-written fallback response.
* **Privacy Notes**: None.
