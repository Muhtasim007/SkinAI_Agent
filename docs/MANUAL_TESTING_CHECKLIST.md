# Manual Testing Checklist - SkinAgent AI

This document outlines manual testing protocols to verify authentication, chat interactions, image pre-filtering, explainability mapping, commerce flows, admin settings, and privacy compliance.

---

## 1. Authentication & Security
* [ ] **Registration**: Verify registering via `/register` creates an account. Check MongoDB `users` to confirm role is set to `user`.
* [ ] **Login**: Log in via `/login`. Assert that the session cookie `skinagent_session` is set as `HttpOnly`.
* [ ] **Access Controls**: Try to access `/chat` or `/reports` without a session. Assert the page redirects to `/login` and API calls return `401`.
* [ ] **Profile & Password Updates**: Update user name in `/account`. Change password. Verify both audit logs record these modifications.
* [ ] **Logout**: Log out of the session. Verify the `skinagent_session` cookie is cleared from the browser.
* [ ] **Logout All**: Click "Logout all devices". Verify all active session records for the user are deleted in MongoDB.

---

## 2. Chat & Visual Image Uploads
* [ ] **Text Chat**: Send a message inquiring about ingredients. Verify tokens stream word-by-word.
* [ ] **Image Scan (Valid)**: Capture or upload a valid facial photo. Verify the spinner triggers and the backend returns a skin analysis panel.
* [ ] **Empty Message + Image**: Upload a valid photo and click submit without typing text. Verify the client appends `"Please analyze this image."` and visual APIs run correctly.
* [ ] **Low Quality Pre-Filter (FAIL)**: Upload a blurry, dark, or low-resolution image. Verify the Face Gatekeeper v2 blocks submission and displays retake warnings.
* [ ] **OOD Block (Non-Face)**: Upload an image of a cat or an object. Verify the Face Gatekeeper v2 blocks the query and prompts the user to upload a face.
* [ ] **Visual API Offline Fallback**: Simulate a skin API timeout by changing visual URLs to dummy addresses. Verify the backend does not hang or throw, returns `UNCERTAIN` triage, and streams response metadata.
* [ ] **Loading Reset**: Trigger a connection error during chat streaming. Assert that the client spinner stops and loading states reset in the `finally` block.

---

## 3. Skincare Reports & Explainability (XAI)
* [ ] **Generate Report**: Generate a skincare report from analysis. Verify report displays skin parameters and product recommendations.
* [ ] **PDF Download**: Click "Download PDF". Verify the PDF downloads successfully and contains no raw images or overlays.
* [ ] **Patient/Expert Toggle**: View a report. Toggle between Patient and Expert view. Verify the Expert View displays confidence progress bars and developer metrics.
* [ ] **On-Demand XAI overlays**: In Expert View, select a CAM method (Grad-CAM, Grad-CAM++, EigenCAM) and click generate. Verify the proxy overlay returns the heatmap correctly.
* [ ] **XAI Service Offline Alert**: Shut down the external Colab/ngrok backend. Click generate CAM in the UI. Verify the UI displays an alert warning the user the XAI proxy is offline.
* [ ] **Saved Report XAI Disabled State**: Open a previously saved report from the database. Verify the XAI generate buttons are disabled and the panel displays: "Visual explanation overlays are session-only and cannot be generated for saved reports."

---

## 4. Skincare Products & Citations
* [ ] **Product Recommendations Grid**: Confirm recommended cards show matching active ingredients and warning badges for cautions (e.g. retinoids).
* [ ] **Evidence Drawer**: Click "View Evidence". Verify the drawer displays curated ingredients notes and a medical disclaimer.
* [ ] **Missing Evidence State**: Select a product that has no ingredient evidence recorded in the database. Verify the drawer displays a clear "No curated evidence literature available for this formulation" card.

---

## 5. Commerce flows
* [ ] **Cart Actions**: Click "Add to Cart" on a product. Verify the cart badge increments.
* [ ] **Checkout Prepare**: Click Checkout. Verify a summary modal appears showing items, prices, and a non-medical disclaimer.
* [ ] **Sandbox Confirmation**: Check the non-medical acceptance checkbox and click confirm. Verify the sandbox purchase completes and an order ID (`ORD-YYYYMMDD-XXXX`) is shown.
* [ ] **Order Status & Tracking**: Go to `/orders` or ask the bot to track your order. Verify tracking numbers (`TRK-XXXXXX`) and shipping updates are displayed.

---

## 6. UI Navigation
* [ ] **Locale Switcher**: Open the user dropdown menu. Toggle languages between English, বাংলা, and Banglish. Verify text translations update instantly.
* [ ] **Mobile Responsive Menu**: Resize window to mobile. Open the `More` bottom sheet. Select preferences or routins, and verify they navigate.
* [ ] **App Guide Checklist Dismissal**: Click the dismiss (`X`) button on the guide checklist card. Refresh the page. Verify the checklist card stays hidden.
* [ ] **Checklist Reset**: Open preferences. Click "Reset Features Guide Checklist". Verify page reloads and the guide checklist card reappears.

---

## 7. Admin & Research Diagnostics
* [ ] **Admin Pages**: Log in with an admin role. Access `/admin`. Verify audit logs, users list, global orders list, and safety escalations load.
* [ ] **User Role & Status Updates**: Change a user's role to researcher or suspend an account. Verify updates reflect in the database.
* [ ] **AgentOps Analytics**: Access `/agent-ops`. Verify orchestrator retries and visual API response times display on the developer dashboard.

---

## 8. Database Privacy Audit
* [ ] **Biometric Data Check**: Run a database query:
  `db.skinreports.find({ "rawImage": { $exists: true } })`
  Confirm that 0 documents are returned.
* [ ] **Audit Logs Privacy Check**: Verify that `db.auditlogs.find()` contains only safe metadata (e.g. hashed context, resource counts) and no prompt text or tokens.
