# Data Flow Map - SkinAgent AI

This document maps data transactions across the Next.js frontend, Hono routes, backend services, Mongoose models, and external APIs.

---

## 1. Text Chat Data Flow

* **Source**: Client Chat text box.
* **Backend Route**: `POST /api/chat`
* **Services Used**: `AgentOrchestrator`, `AgentIntentClassifier`, `AgentPlanner`, `CriticReviewService`, `NonDiagnosticSafetyValidator`.
* **Models Read/Written**: Reads `UserPreference`, `Conversation`; writes `Message`, `AgentActionTrace`, `AgentToolCall`.
* **Frontend Components**: `MessageBubble`, `InputBox` (under `/chat` page).
* **Privacy Risk**: Exposure of user queries in logs.
* **Safety Guard**: Intent Gatekeeper blocks unsafe queries. Draft validation checks for non-diagnostic vocabulary compliance before output.
* **Fallback Behavior**: If critic validation fails 2 times, outputs standard gentle skincare advice.

---

## 2. Image Upload Data Flow

* **Source**: Local camera upload or camera scan.
* **Backend Route**: `POST /api/chat` (multipart form-data)
* **Services Used**: `SkinApis` (`analyzeSkinFromImage`), `SafetyTriage`, `ReportService`.
* **Models Read/Written**: Writes `SkinReport`, `Message`.
* **Frontend Components**: `CameraCapture`, `FaceOverlay`, `UploadSelector` (under `/chat` page).
* **Privacy Risk**: Storage of biometric data.
* **Safety Guard**: **Image Privacy Boundary** enforces session-only memory lifecycles. Buffers are parsed in RAM and discarded immediately. No raw bytes, base64 data, or Blob URLs are written to database files.
* **Fallback Behavior**: If skin APIs time out or ngrok connection fails, returns `UNCERTAIN` skin condition parameters and logs errors safely behind `DEBUG_IMAGE_UPLOAD=true`.

---

## 3. Explainability (XAI) Data Flow

* **Source**: Expert View panel generate click.
* **Backend Route**: `POST /api/xai/gradcam` (multipart form-data)
* **Services Used**: `XaiService` (proxy).
* **Models Read/Written**: None (visual-only proxy).
* **Frontend Components**: `XaiViewer`, `DeveloperDetailsPanel`.
* **Privacy Risk**: Biometric image exposure to proxy tunnel.
* **Safety Guard**: Ngrok browser warning skip header is attached. Overlays are returned as temporary base64 strings that live only in React client memory. They are not stored in database reports or generated PDFs.
* **Fallback Behavior**: Displays alert stating "XAI visual service is currently unavailable. Please verify connection to model-gradient server."

---

## 4. Skincare Recommendation Data Flow

* **Source**: Triggered by user intent classification or skin reports.
* **Backend Route**: Included in metadata payload of `POST /api/chat` or `POST /api/reports`.
* **Services Used**: `ProductRanking`, `ProductValidation`, `RecommendationGroundingService`.
* **Models Read/Written**: Reads `Product`, `UserPreference`; writes `RecommendationGrounding`.
* **Frontend Components**: `ProductRecommendationCard`, `ProductRecommendationGrid`.
* **Privacy Risk**: Product history association.
* **Safety Guard**: **Hallucination Guard** validates selected product IDs/slugs against the active database catalog. Filters out active chemicals for moderate-to-high risk skin.
* **Fallback Behavior**: If selections are invalid or empty, returns generic base cleansers, SPF, and moisturizers.

---

## 5. Report & PDF Generation Data Flow

* **Source**: Click on "Generate Report" or automatic generation on image upload.
* **Backend Route**: `POST /api/reports` & `GET /api/reports/:reportId/pdf`
* **Services Used**: `ReportService`, `PdfReportService` (using `pdfmake`).
* **Models Read/Written**: Reads `Message`, `Product`; writes `SkinReport`.
* **Frontend Components**: `SkinReportCard`, `ReportDocumentView`.
* **Privacy Risk**: Information leakage in PDF sharing.
* **Safety Guard**: Report contains a SHA-256 validation hash. PDF generation is strictly text-based and **does not contain any raw face images or XAI heatmaps**.
* **Fallback Behavior**: Returns a clean text-based estimation report with an explicit medical disclaimer.

---

## 6. Commerce Basket & Checkout Data Flow

* **Source**: Product card click to cart or cart panel submission.
* **Backend Route**: `POST /api/cart/items`, `POST /api/checkout/prepare`, `POST /api/checkout/confirm`
* **Services Used**: `CartService`, `CheckoutService`, `OrderService`.
* **Models Read/Written**: Reads/Writes `Cart`, `CheckoutSession`, `Order`.
* **Frontend Components**: `CartPanel`, `CheckoutModal`, `OrderHistoryPanel`.
* **Privacy Risk**: Address/billing leakage.
* **Safety Guard**: Checkout requires confirmation of sandbox mode. No real payment processors are connected.
* **Fallback Behavior**: Orders remain in `prepared` state until sandbox flags are validated.

---

## 7. Curated Evidence Data Flow

* **Source**: Click "View Evidence" on a product card.
* **Backend Route**: `GET /api/evidence/product/:productId`
* **Services Used**: `IngredientEvidenceService`.
* **Models Read/Written**: Reads `IngredientEvidence`.
* **Frontend Components**: `EvidenceDrawer`.
* **Privacy Risk**: None (read-only catalog data).
* **Safety Guard**: Database contains only curated, verifiable ingredient profiles. No external PubMed or guideline API calls are fabricated.
* **Fallback Behavior**: Displays clean "No curated citation available for this ingredient" card instead of creating fake recommendations.

---

## 8. Auth & Session Data Flow

* **Source**: Registration or Login submission.
* **Backend Route**: `/api/auth/register`, `/api/auth/login`
* **Services Used**: `AuthService`.
* **Models Read/Written**: Reads/Writes `User`, `Session`.
* **Frontend Components**: `LoginForm`, `RegisterForm`, `UserAvatarMenu`.
* **Privacy Risk**: Password or session theft.
* **Safety Guard**: Passwords are hashed using bcrypt/scrypt. Cookie is `HttpOnly`, `Secure` (in production), and `SameSite=Lax`.
* **Fallback Behavior**: Invalid attempts return clear `401 Unauthorized` without revealing database indices.

---

## 9. Admin & Developer Telemetry Data Flow

* **Source**: Workspace page load or action logs audit query.
* **Backend Route**: `/api/admin/dashboard`, `/api/agent-ops`
* **Services Used**: `AgentRunLogger`, `AuditLogService`.
* **Models Read/Written**: Reads `AuditLog`, `AgentRun`, `HumanReviewCase`.
* **Frontend Components**: `MetricsOverview`, `AuditLogView`, `DeveloperDetailsPanel`.
* **Privacy Risk**: Overexposure of user activities to admin role.
* **Safety Guard**: Email fields are anonymized/removed in researcher views. Logs capture only counts, latencies, and triage levels.
* **Fallback Behavior**: Returns cached aggregates if logs collections are too large.
