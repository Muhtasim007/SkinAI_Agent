# Evaluation Protocol

This project is evaluated as a database-backed journal prototype, not a UI-only demo.

## Setup

1. Start MongoDB and set `MONGO_URI`.
2. Seed products and reviews with `cd apps/backend && bun run seed`.
3. Start the backend on port `9000`.
4. Start the client and open `/chat`.
5. Register or log in with a database-backed user account. For local demo-only testing, set `ALLOW_DEMO_USER=true` to enable isolated demo-user fallback.

## Manual Scenarios

1. Upload a clear facial image and ask for analysis plus recommendations.
2. Confirm `RecommendationGrounding`, `AgentActionTrace`, and `AgentToolCall` documents are created.
3. Add a recommended product to cart and confirm the `Cart` document updates.
4. Prepare checkout and confirm a `CheckoutSession` exists before order creation.
5. Confirm checkout with all three required flags and verify `Order` creation.
6. Track the latest order and verify data comes from MongoDB.
7. Generate a skin report and download the PDF. Confirm the "Image Quality / Input Validity" section contains real quality metrics instead of placeholders.
8. Confirm report history loads from `/api/reports`.
9. Confirm no raw image binary, base64, object URL, face crop, or local path is stored, and only privacy-safe quality metadata is persisted. Verify using the following MongoDB privacy check:
    ```javascript
    db.skinreports.find({
      $or: [
        { rawImage: { $exists: true } },
        { base64: { $exists: true } },
        { objectUrl: { $exists: true } },
        { faceCrop: { $exists: true } },
        { localPath: { $exists: true } }
      ]
    })
    ```
    Expected: no documents.
10. Test Face Gatekeeper v2 scenarios:
    - Valid clear single-face image → PASS, checklist shows pass, and analysis proceeds.
    - Clear face but slightly dark → WARNING, checklist shows warnings/recapture advice, analysis proceeds.
    - No face image or multiple faces → FAIL, checklist shows fail reasons, blocks skin analysis, no backend chat file upload.
    - Blur warning or face too far → WARNING or FAIL depending on threshold.
    - Verify PDF and Report Quick Look show real quality metadata instead of placeholders.
11. Test missing OpenAI key and visual API partial failures.
12. Cross-chat order history:
    - Create chat A.
    - Add a product to cart.
    - Prepare checkout.
    - Confirm sandbox checkout.
    - Verify the order appears in the Orders panel.
    - Create chat B.
    - Open the Orders panel.
    - Verify the same previous order still appears.
    - Track latest order from chat B.
    - Verify it returns the order created in chat A.
12. Condition-wise recommendation profiles:
    - Test acne mild/moderate, acne high risk, pores, wrinkles, spots/dark spots, normal, and unknown.
    - Confirm cleanser/moisturizer/sunscreen quota and optional support slot behavior.
    - Repeat the same condition to verify recently recommended products receive a novelty penalty when safe alternatives exist.
    - Confirm safety still overrides diversity.
13. Authentication and user-wise isolation:
    - Register user A.
    - Log in as user A and create a chat/report/cart/order/preference.
    - Log out.
    - Register or log in as user B.
    - Confirm user B cannot see user A's conversations, reports, cart, orders, preferences, traces, or recommendation records.
    - Confirm unauthenticated protected API requests return `401` when `ALLOW_DEMO_USER` is not enabled.
    - Confirm a normal user cannot access role-gated evaluation metrics or the `/admin` portal (returns Access Restricted/403).
    - Run `bun run seed:admin` in the backend. Confirm the admin user (and optional researcher user) exists in the MongoDB `users` collection.
    - Log in at `/login` using the seeded admin credentials. Verify `/api/auth/me` returns `role: "admin"`, and the "Admin" link appears in the navbar.
    - Open the `/admin` portal. Confirm all tabs (Dashboard, Users, Products, Orders, Reports, Agent Runs, Safety, Audit Logs, Evaluation) load successfully.
    - Verify MongoDB collection counts are displayed on the Dashboard tab, verifying that `users`, `sessions`, and `auditlogs` collections exist alongside existing commerce/chat collections.
    - Test lockout protection: try to disable or demote the last active admin and verify that the system blocks the action with a validation error.
    - Log in as the seeded researcher credentials. Verify access is allowed for `/agent-ops` and evaluation logs (anonymized), but blocked for the `/admin` dashboard and admin user/product management.
14. Password reset:
    - Request reset with an email.
    - Confirm the response is generic.
    - In local/dev, use the console reset link.
    - Reset password and confirm previous sessions are revoked.
15. Reports panel UX:
    - Open `/chat` and the Reports panel.
    - Confirm every saved/current report card shows `Quick Look`, `Open Full Report`, and `Download PDF Report`.
    - Confirm Quick Look opens the selected report without leaving `/chat`.
    - Confirm Open Full Report navigates to `/reports/:reportId`.
    - Confirm PDF download still calls `/api/reports/:reportId/pdf`.
    - Confirm Patient View hides hashes, hallucination guard, safety recommendation guard, fallback reason, long product IDs, and raw JSON.
    - Confirm Expert View exposes technical details in a controlled/collapsed area.
    - Confirm the top clinical-style preview no longer shows ugly `unknown`, `not available`, or failed API default values.
16. Ingredient evidence drawer:
    - Run `cd apps/backend && bun run seed:evidence`.
    - Confirm a recommended product card shows `View Evidence`.
    - Click `View Evidence` and confirm the drawer opens without navigating away from chat.
    - Confirm evidence loads from MongoDB and shows ingredient notes, safety notes, source metadata, and the non-diagnostic disclaimer.
    - Confirm ingredients without curated evidence are disclosed clearly.
    - Confirm no fake citation or PubMed URL is generated.
    - Confirm `HIGH_RISK` or `UNCERTAIN` active ingredients are not recommended or are flagged as incompatible by the drawer.
    - Confirm Patient View keeps source metadata behind `Sources` and Expert View shows evidence strength, source type, concern tags, and triage compatibility.

## Real XAI Evaluation

1. Start the Colab/ngrok XAI endpoint and verify `/health` if available.
2. Upload a valid image, run analysis, switch to Expert View, and click `Generate visual explanation`.
3. Confirm `POST /api/xai/gradcam` forwards to the configured ngrok URL with `ngrok-skip-browser-warning: true`.
4. Test `gradcam`, `gradcamplusplus`, and `eigencam`.
5. Test target classes `predicted`, `Mild`, `Moderate`, `Severe`, and `Very Severe`.
6. Confirm raw base64 and full data URL image payloads both render without broken browser image icons.
7. Confirm Heatmap and Overlay are primary cards while Original and model input preview are collapsed under Advanced image references.
8. Confirm heatmap/overlay/class probabilities render only from the real API response.
9. Stop the external service and confirm the unavailable message appears while reports/PDF/recommendations still work.
10. Confirm saved reports say visual explanation is unavailable because raw images are not stored.
11. Confirm MongoDB and audit logs contain no raw image, base64 heatmap, overlay, object URL, face crop, local path, API key, hidden prompt, or session token.
    - Confirm unauthenticated requests to `/api/evidence/product/:productId` return `401` when demo mode is disabled.
    - Confirm the evidence endpoint does not return raw image data, private report data, hidden prompts, or API keys.

## Mobile Navigation And Landing Evaluation

1. Resize to mobile and click `More` in the bottom dock.
2. Confirm a feature sheet opens above the dock and Preferences does not open automatically.
3. Click Preferences inside the sheet and confirm the Preferences panel opens.
4. Reopen `More` and confirm the feature sheet opens again without stale panel state.
5. Log out and open `/`; confirm the redesigned landing page renders, animations are gentle, and reduced-motion mode keeps the layout usable.
6. Confirm landing XAI visuals are labeled as illustrative preview content.

## Account Menu And Landing Polish Evaluation

1. Open the account menu on desktop and confirm the Language selector stays inside the dropdown.
2. Confirm long user names and emails truncate rather than overflowing.
3. Select English, বাংলা, and Banglish; confirm the active option changes and no menu width shift occurs.
4. Confirm Preferences, Privacy Center, Theme Mode, and Logout remain visible and usable.
5. Repeat at mobile widths and confirm language options stack cleanly.
6. Confirm `/` includes hero, feature showcase, workflow, XAI preview, product intelligence, report preview, admin/research preview, privacy, and CTA sections.
7. Confirm public landing preview data is illustrative only and contains no real user/report/admin data.

## Catalog And Recommendation Evaluation

- Seed includes at least 1000 synthetic skincare SKUs with safety metadata.
- The synthetic catalog is demo/research data unless connected to a real e-commerce catalog.
- Product recommendations are non-diagnostic skincare guidance and not medical treatment.
- Ranking uses condition-aware safety-first diversity ranking.
- Explicit skin-condition-wise recommendation profiles determine core categories, optional categories, allowed safety profiles, and excluded concerns/keywords.
- Recently recommended products receive a novelty penalty only when safety-compatible alternatives exist.
- Ingredient evidence records are curated/local first. Missing evidence must be disclosed instead of generating fake citations.

## Automated/Recorded Evidence

Use `/api/evaluation/logs` with an admin or researcher account to persist journal testing notes. Store scenario, feature, pass/fail/blocked status, and non-sensitive metadata only.

## Research Result Interpretation

The application smoke tests and scripted fixtures establish behavior only for the tested application paths and author-defined cases. Report agreement as agreement on the named fixture set, not as general security accuracy. The internal 189-case agentic harness and the historical 178-case manuscript fixture set are separate datasets and must not be combined.

For the source-pinned study documented in [research/ebre/](research/ebre/README.md):

- **C\*** is the bounded tool-grounded controller; **D** adds governed planning, draft verification, and receipt-aware finalization. These are controller configurations, not different providers or independently developed agents.
- **10 of 40 workflow dispositions** is not a task-success rate. Report those workflow dispositions separately from the 40 mechanical oracle results.
- **Five killed mutants among six valid mutants** is an 83.33% mutation-kill rate, not comprehensive security validation.
- A pending cart action is staged. Approval and cart mutation are application effects, not checkout completion, payment, or an external provider transaction.
- The standalone evidence-bound release study and its archived experiments are not an end-to-end run of this application's cart, checkout, or payment integrations.

Cross-provider generalizability, independent replication, adaptive adversarial evaluation, and realistic external transactions remain evidence requirements; they cannot be inferred from local fixtures or simulated tools.
