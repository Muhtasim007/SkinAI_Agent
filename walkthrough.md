# Walkthrough - Reports Panel Actions and Ingredient Evidence

## Reports Panel

- `/chat` renders the Reports drawer through `RightPanelDrawer`.
- The top current report card is `apps/client/components/chat/SkinReportCard.tsx`.
- Saved report history cards are rendered by `apps/client/components/chat/ReportHistoryPanel.tsx`.
- Current and saved report cards expose `Quick Look`, `Open Full Report`, and `Download PDF Report`.
- Patient View hides hashes, hallucination guard fields, safety guard fields, fallback reasons, raw JSON, and long product identifiers.
- Expert View exposes those technical report fields in a controlled details block.
- The clinical-style preview now shows an empty/incomplete state instead of placeholder `unknown`, `not available`, or failed API default values when no valid reportable analysis exists.

## Ingredient Evidence Drawer

- Product cards show `View Evidence`.
- The drawer fetches authenticated curated evidence from `/api/evidence/product/:productId`.
- Evidence comes from local `IngredientEvidence` records seeded by `cd apps/backend && bun run seed:evidence`.
- The drawer shows product metadata, routine role, ingredient breakdown, why selected, safety notes, source metadata, missing-evidence disclosure, and a non-diagnostic disclaimer.
- Patient View keeps source metadata behind `Sources`; Expert View shows source type, evidence strength, concern tags, and triage compatibility.

## Expert View Visual Explanation

- Upload a valid facial image and run analysis.
- Switch to Expert View and click `Generate visual explanation`.
- Choose Grad-CAM, Grad-CAM++, or EigenCAM, then select layer and target class.
- Heatmap and Overlay are the primary image cards. Original session preview and model input preview are collapsed under Advanced image references.
- The viewer supports raw base64 and full data URL response strings. Broken image icons should not appear; a controlled unavailable state is shown instead.
- The overlay appears only when the real external XAI service returns it. Saved reports show an unavailable message because raw images are not stored.
- No fake PubMed or guideline citation is generated. Missing curated evidence is disclosed instead.
- `HIGH_RISK` and `UNCERTAIN` active/caution ingredients are flagged as incompatible under the prototype safety policy.

## Mobile More And Public Landing

- On mobile, tap `More` in the bottom dock to open the feature sheet.
- Preferences opens only after selecting the Preferences shortcut inside the sheet.
- The public `/` page is a premium animated SkinAgent landing page with illustrative-only XAI preview content and safe non-diagnostic wording.

## Account Menu Language Selector

- Open the user/account menu from the top navigation.
- The Language section uses stacked option cards for English, বাংলা, and Banglish.
- The selected language is highlighted with a check badge and remains inside the dropdown at desktop and mobile widths.
- Language selection uses the existing local `skinagent.locale` preference bridge; it does not write private account data.

## Spacing and Mobile UI Polish

- **Landing Hero Spacing**: Re-ordered layout to static flow for the top feature pills and center badge, and shifted the scanning orb to the background (`-z-10`), eliminating text overlaps on desktop, tablet, and mobile (390px).
- **Account Dropdown Navigation**: Wrapped the user profile header block inside `UserMenu.tsx` in a Next.js `Link` to `/account`, letting users navigate directly to their account settings page.
- **Mobile More Grid card text overflow**: Converted the mobile features drawer grid to a vertical `grid-cols-2 gap-3 sm:grid-cols-3` layout, shortened card descriptions, and added strict inline CSS line-clamping (`line-clamp-2`) to keep all feature cards readable and contained.

## Core Agentic AI Safety & Network/Type Error Resilience

- **Emergency Feature Flags**: Integrated env-controlled feature flags (`AGENTIC_FRAMEWORK_ENABLED` and `CRITIC_REVIEW_ENABLED`) defaulting to stable fallback paths when not explicitly set to `"true"`.
- **Resilient Critic Review**: Wrapped the LLM safety critic loop inside `runAgentOrchestrator` with robust try/catch blocks. If the external critic service encounters errors or is disabled, the system falls back immediately to the deterministic safety validator or initial draft response.
- **Stable Chat Fallback**: Configured a reliable fallback channel that routes chat messages through the previous stable flow (utilizing `tryHandleJournalShortcut` and LangChain executors) when the advanced agentic framework is disabled.
- **Robust JSON Parsing & Offline Checks**: Upgraded `apiFetch` in the client with a `parseJsonSafely` utility to handle empty, malformed, or non-JSON HTTP error bodies without crashing the client. Integrated user-friendly connection warnings (`Connection issue detected...`) when the backend is offline, and added automatic login redirects when sessions expire.
- **Restored Animated Skin-Scan Orb**: Resolved visual stacking context issues in `LandingHero.tsx` by adding the `isolate` class to the hero container, restoring the high-tech CSS-only animated face-scanning orb. All landing page decorative visuals are clearly labeled as illustrative only.

## Q1 Research Core: Calibrated Multi-Agent Consensus and Selective Deferral

* **Local Visual Pipeline Scaffolding**: Built a modular visual adapter client and pipeline router that forwards scans to a local FastAPI service when enabled, falling back to external ngrok APIs or safe defaults upon failure.
* **FastAPI Visual Service (`apps/visual-service`)**: Scaffolder FastAPI microservice implementing local severity predictions, YOLO lesion detection, and evidential Dirichlet uncertainty calculation functions (cpu/gpu support, strictly in-memory processing).
* **Calibrated Selective Deferral**: Created an uncertainty evaluator checking input quality metrics (Face Gatekeeper), epistemic thresholds ($u \ge 0.45$), softmax confidence ($p_k < 0.60$), and severe acne exclusions to defer recommendations when predictions are ambiguous.
* **Consensus Council Orchestrator**: Constructed a multi-agent council (Safety Agent, perception summary, clinical critic, guideline verifier, finalizer) that audits response drafts against wording guidelines and catalog configurations.
* **Anonymized Analytics & Telemetry**: Extended the `AgentRun` schema to audit consensus signals, epistemic uncertainty, and selective deferral metrics, exposing timeline traces in the Expert View panel without logging biometric assets.
* **Ablation & Calibration Scripts**: Added python and typescript evaluation files (`evaluate_calibration.py`, `evaluate_selective_deferral.py`, `evaluate_consensus_safety.ts`) to run offline dataset calibrations.

## API-First Visual Pipeline Routing & Patient View Cleaning

* **API-First Routing Policy**: Restored default pipeline provider to `external`, meaning the system utilizes the existing external ngrok skin APIs by default. Local model modes are strictly optional research components. If local service is disabled or models are unavailable (`models_available:false`), it gracefully uses external API routing or returns a clean uncertain result without blocking UX.
* **Fixed Greeting and General Help Intent**: Added deterministic regex patterns and LLM classifiers for `greeting` and `general_help` intents. Greeting queries like `hello` or `hi` now receive instant, static greetings, and `what can you do` queries return checklist feature support info, bypassing out-of-scope refusals and unnecessary shopping recommendations.
* **Clean Patient View Rendering**: Added a client-side text filter helper in `MessageBubble.tsx` that strips debug lines (mode, LLM attempted, fallback reason, product source, selected IDs, database records created/updated) when the active mode is set to Patient View. Expert View preserves all logs.
* **Precision API Source Status Labels**: Extended status arrays to map `"completed_uncertain" | "timeout" | "disabled" | "unavailable"`. API calls returning unknown categories or missing severities now correctly show `completed_uncertain` instead of misleading `success` status labels.
* **Conditional Confidence Display**: Updated `ConfidenceBar.tsx`, `SkinAnalysisSummaryCard.tsx`, and `LiveDiagnosticPanel.tsx` to completely hide progress bars and display `"confidence not available"` if acne severity is not applicable, unknown, or uncertain.
* **Strict Image Upload Stability**: Ensured `FormData` fields map safely, timeout handlers are caught cleanly, and loading indicators resolve in `finally` blocks for optimal upload stability.

## New Chat First Image Sync & Mismatched Severity Confidence Display Fixes

* **Start of Stream `"conversation"` Event**: Updated the backend chat route to stream a `"conversation"` event instantly at the beginning of the SSE stream for both refusal and agentic runs. This provides the frontend with the newly created conversation ID immediately upon image upload.
* **Immediate Client State and Sidebar Sync**: Implemented support for parsing `"conversation"` events on the client. It updates the state `conversationId` and reloads the conversations list in the sidebar immediately when the stream starts.
* **Non-Destructive History URL Sync**: Added a reactive `useEffect` hook that synchronizes the active `conversationId` state with browser history search parameters using `window.history.replaceState`, preventing page resets/refresh discrepancies without losing state.
* **Dynamic Initial Load Selector**: Added a mount/auth `useEffect` hook that automatically loads the active conversation's messages on load/refresh if the URL contains a `conversationId` parameter.
* **Acne Severity and Confidence Validation Helpers**: Created a library `severity-validation.ts` defining shared helpers (`isValidSeverity`, `isValidConfidence`, `shouldShowSeverityConfidence`).
* **Conditional UI Confidence Overrides**: Integrated validation helpers across `ConfidenceBar.tsx`, `SkinAnalysisSummaryCard.tsx`, and `LiveDiagnosticPanel.tsx` to replace numeric confidence percentages with `"confidence not available"` and hide progress indicators if acne severity is not applicable, unknown, or uncertain.

## Emergency WARNING Quality Image Upload Fixes

* **Fixed Input Quality Status Typo mapping**: Corrected the nested lookup typo for client-submitted image quality objects in `evidence-grounder.ts` by checking `input.skinAnalysis.inputQuality?.quality?.status` as well as `input.skinAnalysis.inputQuality?.status`.
* **Resolved Safety Validation Feedback Loops**: Modified `CONSERVATIVE_FALLBACK_TEXT` inside `critic-revision-loop.ts` to include warning keywords (`suboptimal lighting`, `resolution quality`), satisfying safety validation rules and preventing infinite LLM self-correction rewrites.
* **Persistent SSE Streaming Error Fallback**: Configured the backend catch-all streaming handler in `chat.ts` to log and create a database record of the assistant fallback response in the `Message` collection. This prevents client connection drops and ensures state remains fully consistent on page reload.
* **Immediate Conversation Event Delivery**: Validated the order of stream actions ensuring the client is notified of the `conversationId` metadata immediately when starting the stream, bypassing slow visual API calls or LLM analysis.
* **Added Regression Smoke Test Case**: Integrated a `new_chat_first_image_warning_quality` case in `smoke-image-upload.ts` to simulate client-side warning quality payloads and assert SSE stream delivery.
