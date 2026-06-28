# API Reference - Core Endpoint Specifications

This document catalogs the REST API interfaces exposed by the SkinAgent AI backend, mapped across 27 route modules.

---

## 1. Directory of Route Files

The backend organizes endpoints under `apps/backend/src/routes/`:
1. `auth.ts` — Authentication & user profiles
2. `chat.ts` — Chat transactions, streams, and quality logging
3. `reports.ts` — Skin reports history and PDF builders
4. `cart.ts` — User shopping cart operations
5. `checkout.ts` — Purchase preparation and sandboxed confirmation
6. `orders.ts` — User order history tracking
7. `evidence.ts` — Ingredient literature and warnings lookup
8. `xai.ts` — Grad-CAM proxy service interface
9. `admin.ts` — Admin dashboard and management utilities
10. `preferences.ts` — Skincare preference adjustments
11. `feedback.ts` — User ratings and review logs
12. `evaluation.ts` — Benchmark logs and AgentOps metrics
13. `skin.ts` — Face Gatekeeper v2 quality verification
14. `skin-journey.ts` — Routine logs and skincare history
15. `routines.ts` — Skincare routine coordinator
16. `search.ts` — Product search lookup
17. `notifications.ts` — App alerts and user notifications
18. `reminders.ts` — User-configured skincare reminders
19. `recommendation-grounding.ts` — Grounding validation records
20. `health.ts` — System connectivity checks
21. `conversations.ts` — Chat thread containers
22. `api.ts` — Global route registry helper
23. `research-export.ts` — Anonymized data exports for researchers
24. `agent-actions.ts` — Pending commerce confirmation states
25. `agent-traces.ts` — Agent orchestrator execution logs
26. `routines.ts` — Client schedule integration
27. `skin-journey.ts` — Skincare parameter mapping over time

---

## 2. Authentication & Session Management (`auth.ts`)

Opaque sessions are stored as hashes in MongoDB and sent via `HttpOnly` cookie header: `skinagent_session`.

### Register User
* **URL**: `/api/auth/register`
* **Method**: `POST`
* **Content-Type**: `application/json`
* **Payload**:
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "password": "SecurePassword10!",
    "agreeToPrivacyNotice": true
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "ok": true,
    "user": { "id": "60d5ec...", "name": "Jane Doe", "email": "jane@example.com" }
  }
  ```

### Login
* **URL**: `/api/auth/login`
* **Method**: `POST`
* **Response (200 OK)**:
  * Sets cookie: `skinagent_session=<opaque-token>; HttpOnly; SameSite=Lax; Path=/`

---

## 3. Chat and Streaming Core (`chat.ts`)

Streams visual results, token-by-token text, and metadata logs.

### Submit Chat Transaction
* **URL**: `/api/chat`
* **Method**: `POST`
* **Auth Required**: Yes
* **Content-Type**: `multipart/form-data`
* **Payload**:
  * `message` (string, optional if file is attached): User text request.
  * `image` (file, optional): Multimodal JPEG image file.
  * `conversationId` (string, optional): Links to an existing thread.
  * `inputQuality` (JSON string, optional): Quality logs from Face Gatekeeper.
* **Stream Events (Server-Sent Events)**:
  * `event: token` -> streams incremental LLM response text delta (`{"delta": "..."}`).
  * `event: skin` -> contains parsed visual estimation parameters.
  * `event: metadata` -> returns complete structured grounding and action trace logs.
  * `event: done` -> indicates stream termination (`{}`).

---

## 4. Explainability Proxy (`xai.ts`)

Proxies file parameters to the external Grad-CAM engine.

### On-Demand Grad-CAM Overlay
* **URL**: `/api/xai/gradcam`
* **Method**: `POST`
* **Auth Required**: Yes
* **Content-Type**: `multipart/form-data`
* **Payload**:
  * `image` (file, required): Current session image file.
  * `method` (string, required): `gradcam`, `gradcamplusplus`, or `eigencam`.
  * `targetClass` (string, required): `predicted`, `Mild`, `Moderate`, `Severe`, `Very Severe`.
* **Response (200 OK)**:
  ```json
  {
    "heatmap": "data:image/png;base64,...",
    "overlay": "data:image/png;base64,..."
  }
  ```
* **Privacy constraint**: Heatmap string values reside only in client session memory. They are never written to database tables or saved in static report documents.

---

## 5. Decision Support & Reports (`reports.ts`)

### Create Report
* **URL**: `/api/reports`
* **Method**: `POST`
* **Payload**:
  ```json
  {
    "skinAnalysis": {
      "skinType": "Oily",
      "condition": "acne",
      "severity": "moderate"
    }
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "ok": true,
    "report": { "reportId": "rep_9a8b7c", "reportHash": "sha256-hash..." }
  }
  ```

### Download PDF Report
* **URL**: `/api/reports/:reportId/pdf`
* **Method**: `GET`
* **Response**: Binary PDF application stream. Does not embed any raw image files or XAI heatmap overlays to maintain privacy boundaries.

---

## 6. Personalization Preferences (`preferences.ts`)

### Update Preferences
* **URL**: `/api/preferences`
* **Method**: `POST`
* **Payload**:
  ```json
  {
    "skinSensitivity": "medium",
    "preferredTexture": "gel",
    "avoidedIngredients": ["salicylic acid"],
    "knownIrritants": ["fragrance"]
  }
  ```
* **Response (200 OK)**:
  ```json
  { "ok": true, "preferences": { ... } }
  ```

---

## 7. Operational & Research Dashboards (`evaluation.ts` & `admin.ts`)

### Retrieve Global Audit Telemetry
* **URL**: `/api/admin/dashboard`
* **Method**: `GET`
* **Role Gate**: `admin`
* **Response (200 OK)**: Returns counters for users, sessions, orders, report generation frequency, and audit failures.

### Get AgentOps Telemetry
* **URL**: `/api/agent-ops`
* **Method**: `GET`
* **Role Gate**: `admin` or `researcher`
* **Response (200 OK)**: Returns average orchestrator loop retry counters, safety triage category distributions, and tool latency metrics.
