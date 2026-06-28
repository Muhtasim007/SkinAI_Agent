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
