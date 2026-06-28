# Frontend Component Map - React UI Directory

This document provides a catalog of UI components in `apps/client/components/`, detailing their files, purposes, states, and backend API interactions.

---

## 1. Chat Workspace Components (`components/chat/`)

These components manage the primary Clinical Workspace conversation layouts.

| Component | Key File | Purpose | Key Props & Local State | Backend APIs Called |
| :--- | :--- | :--- | :--- | :--- |
| **ChatArea** | `ChatArea.tsx` | Main conversation bubble feed list | Props: `messages`, `isStreaming`. State: `scrollLock` | None |
| **MessageBubble**| `MessageBubble.tsx`| Renders user prompts, markdown replies, and developer traces | Props: `message`, `sessionImageFile`. State: `xaiOpen` | None |
| **PreferencePanel**| `PreferencePanel.tsx`| Form controls for sensitivity, texture, SPF preferences, and checklist resets | Props: `preferences`, `onSave`, `onDelete`. State: `draft` | `POST /preferences`, `DELETE /preferences` |
| **DeveloperDetailsPanel**| `DeveloperDetailsPanel.tsx`| Houses tracing and safety evaluation outputs under Expert View | Props: `trace`, `safetyTriage`, `recommendationGrounding` | None |

---

## 2. Onboarding & Tour Components (`components/onboarding/`)

These guide users through features and checklist requirements.

| Component | Key File | Purpose | Key Props & Local State | Backend APIs Called |
| :--- | :--- | :--- | :--- | :--- |
| **OnboardingChecklist**| `OnboardingChecklist.tsx`| Renders the bottom features guide card and manages close/dismiss actions | Props: `hasSkinAnalysis`, `reportsCount`. State: `isOpen`, `dismissed` | None (reads/writes `localStorage` keys) |
| **OnboardingTour**| `OnboardingTour.tsx` | Coordinates step-by-step UI tooltip popups | State: `activeStep`, `tourDismissed` | None |

---

## 3. Explainability (XAI) Components (`components/xai/`)

| Component | Key File | Purpose | Key Props & Local State | Backend APIs Called |
| :--- | :--- | :--- | :--- | :--- |
| **XaiViewer** | `XaiViewer.tsx` | Requests and displays Grad-CAM, Grad-CAM++, and EigenCAM overlays | Props: `imageFile`. State: `selectedMethod`, `targetClass`, `base64Overlay` | `POST /xai/gradcam` |
| **CriticReviewSummaryCard**| `CriticReviewSummaryCard.tsx`| Renders safety critic metrics and rewrite logs in Expert View | Props: `criticLog` | None |
| **AgentTraceReplayCard**| `AgentTraceReplayCard.tsx`| Displays a visual timeline of transition states and planner paths | Props: `trace` | None |

---

## 4. Camera & Face Scan Components (`components/camera/`)

| Component | Key File | Purpose | Key Props & Local State | Backend APIs Called |
| :--- | :--- | :--- | :--- | :--- |
| **CameraCapture** | `CameraCapture.tsx` | Launches WebRTC camera feeds and handles snapshot captures | Props: `onCapture`. State: `stream`, `facingMode`, `guidance` | None |
| **FaceOverlay** | `FaceOverlay.tsx` | CSS scan line animations and frame dimensions overlay | Props: `guidanceStatus` | None |
| **FaceGatekeeperFeedback**| `FaceGatekeeperFeedback.tsx`| Renders blur and lighting warnings for captured frames | Props: `qualityResult` | `POST /chat/quality-log` |

---

## 5. Catalog & Product Cards (`components/products/`)

| Component | Key File | Purpose | Key Props & Local State | Backend APIs Called |
| :--- | :--- | :--- | :--- | :--- |
| **ProductRecommendationCard**| `ProductRecommendationCard.tsx`| Renders suitable products, active ingredients, SPF indices, and cautions | Props: `product`, `evidence`. State: `drawerOpen` | None |
| **EvidenceDrawer**| `EvidenceDrawer.tsx` | Slid-out drawer showing curated ingredient evidence and disclaimers | Props: `productId`, `isOpen`. State: `evidenceData` | `GET /evidence/product/:id` |

---

## 6. Reports & PDF Components (`components/reports/`)

| Component | Key File | Purpose | Key Props & Local State | Backend APIs Called |
| :--- | :--- | :--- | :--- | :--- |
| **SkinReportCard**| `SkinReportCard.tsx`| Displays skin summary and report hashes | Props: `report`. State: `expanded` | None |
| **ReportDocumentView**| `ReportDocumentView.tsx`| Structured full page report displaying visual indicators and safety disclaimers | Props: `reportId`. State: `reportData` | `GET /reports/:reportId` |

---

## 7. Commerce Basket Components (`components/cart/`)

| Component | Key File | Purpose | Key Props & Local State | Backend APIs Called |
| :--- | :--- | :--- | :--- | :--- |
| **CartPanel** | `CartPanel.tsx` | Displays item quantities and triggers sandboxed checkout | Props: `cart`. State: `checkoutPrepared` | `GET /cart`, `POST /checkout/prepare` |
| **CheckoutModal** | `CheckoutModal.tsx` | Enforces non-medical disclaimer acceptance and completes sandbox purchase | Props: `checkoutSession`. State: `disclaimerAccepted` | `POST /checkout/confirm` |

---

## 8. Language Selection & Navigation (`components/navigation/` & `components/i18n/`)

| Component | Key File | Purpose | Key Props & Local State | Backend APIs Called |
| :--- | :--- | :--- | :--- | :--- |
| **LanguageSelector**| `LanguageSelector.tsx`| Stacked translation option cards (English, বাংলা, Banglish) in account dropdown | State: `locale` | None (bridges via `skinagent.locale` event) |
| **Navbar** | `Navbar.tsx` | Main responsive navigation menu (collapses for mobile) | State: `mobileOpen` | `GET /auth/me`, `POST /auth/logout` |
