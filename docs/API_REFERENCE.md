# API Reference

This document provides a detailed overview of the REST API endpoints exposed by the Skincare Decision Support System.

## Authorization & Security

All protected routes require an HTTP session authenticated via the `skinagent_session` cookie. This cookie is set with the `HttpOnly`, `Secure` (in production), and `SameSite=Lax` options to mitigate Cross-Site Scripting (XSS) and Cross-Site Request Forgery (CSRF) vulnerabilities.

## XAI

### `POST /api/xai/gradcam`

Authenticated multipart route for on-demand Expert View visual explanation.

Fields:

- `image`: current session image file.
- `method`: `gradcam`, `gradcamplusplus`, or `eigencam`.
- `layer`: `last_stage` or `second_last_stage`.
- `targetClass`: `predicted`, `Mild`, `Moderate`, `Severe`, or `Very Severe`.

The backend proxies to the configured Colab/ngrok endpoint using `target_class` for the external API and includes `ngrok-skip-browser-warning: true`. Raw images and returned base64 overlays are never persisted.

---

## Authentication Endpoints

### Register User
* **URL**: `/api/auth/register`
* **Method**: `POST`
* **Content-Type**: `application/json`
* **Request Body**:
  * `name` (string, required): Full name.
  * `email` (string, required): Valid email address (normalized on write).
  * `password` (string, required): Password (minimum 10 characters).
* **Response (201 Created)**:
  ```json
  {
    "ok": true,
    "user": {
      "id": "60d5ec49f3e49e29a8f2f211",
      "name": "Jane Doe",
      "email": "jane@example.com"
    }
  }
  ```

### Login & Create Session
* **URL**: `/api/auth/login`
* **Method**: `POST`
* **Content-Type**: `application/json`
* **Request Body**:
  * `email` (string, required): Registered email.
  * `password` (string, required): Account password.
* **Response (200 OK)**:
  * *Sets cookie* `skinagent_session=<token>`
  ```json
  {
    "ok": true,
    "user": {
      "id": "60d5ec49f3e49e29a8f2f211",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "user"
    }
  }
  ```

### Logout & Revoke Session
* **URL**: `/api/auth/logout`
* **Method**: `POST`
* **Response (200 OK)**:
  * *Clears cookie* `skinagent_session`
  ```json
  {
    "ok": true,
    "message": "Logged out successfully"
  }
  ```

---

## Decision Support & Skin Reports

### Face Gatekeeper (Image Quality Assessment)
Evaluate uploaded face image specifications prior to initiating skin analysis. Guards LLM backend from low-quality, blurry, or improperly framed inputs.
* **URL**: `/api/skin/gatekeeper`
* **Method**: `POST`
* **Content-Type**: `application/json`
* **Request Body**:
  * `width` (number, required): Width of image in pixels.
  * `height` (number, required): Height of image in pixels.
  * `fileSize` (number, required): Size of image file in KB.
* **Response (200 OK)**:
  ```json
  {
    "qualityStatus": "PASS",
    "qualityScore": 92,
    "warnings": [],
    "failReasons": [],
    "retakeAdvice": []
  }
  ```

### Create Skin Report
* **URL**: `/api/reports`
* **Method**: `POST`
* **Content-Type**: `application/json`
* **Request Body**:
  * `skinAnalysis` (object, required):
    * `skinType` (string, required): E.g., `Oily`, `Dry`, `Combination`.
    * `condition` (string, required): Primary concern, e.g., `acne`, `redness`.
    * `severity` (string, required): Severity level, e.g., `moderate`, `mild`.
* **Response (200 OK)**:
  ```json
  {
    "ok": true,
    "report": {
      "reportId": "rep_7f1c9a",
      "userId": "60d5ec49f3e49e29a8f2f211",
      "skinAnalysis": {
        "skinType": "Oily",
        "condition": "acne",
        "severity": "moderate"
      },
      "recommendations": [
        {
          "productId": "prod_01",
          "name": "Clarifying Salicylic Acid Cleanser",
          "evidenceLevel": "High"
        }
      ]
    }
  }
  ```

### Get User's Skin Reports
* **URL**: `/api/reports`
* **Method**: `GET`
* **Response (200 OK)**:
  ```json
  [
    {
      "reportId": "rep_7f1c9a",
      "skinAnalysis": {
        "skinType": "Oily",
        "condition": "acne",
        "severity": "moderate"
      },
      "createdAt": "2026-06-26T14:00:00.000Z"
    }
  ]
  ```

---

## Products & Catalog

### List Products
Query the skincare product database. Supports pagination, filters, and concern lookups.
* **URL**: `/api/products`
* **Method**: `GET`
* **Query Parameters**:
  * `page` (integer, optional): Current page number (default: `1`).
  * `limit` (integer, optional): Items per page (default: `20`, max: `100`).
  * `skinType` (string, optional): Filter by suitable skin types (e.g. `Oily`).
  * `concern` (string, optional): Filter by skin concerns (e.g. `acne`).
* **Response (200 OK)**:
  ```json
  {
    "ok": true,
    "products": [
      {
        "id": "prod_01",
        "name": "Clarifying Salicylic Acid Cleanser",
        "brand": "PureSkin",
        "skinTypes": ["Oily", "Combination"],
        "concerns": ["acne", "oiliness"]
      }
    ],
    "total": 1,
    "page": 1,
    "pages": 1
  }
  ```

---

## Privacy & Auditing

### Data Summary
* **URL**: `/api/privacy/data-summary`
* **Method**: `GET`
* **Response (200 OK)**:
  ```json
  {
    "ok": true,
    "summary": {
      "reportsCount": 3,
      "routinesCount": 1,
      "hasStoredRawImages": false
    }
  }
  ```

---

## XAI Grad-CAM Proxy

### Generate Visual Explanation
* **URL**: `/api/xai/gradcam`
* **Method**: `POST`
* **Auth**: Required.
* **Body**: `multipart/form-data` with `image`, `method`, `layer`, and `targetClass`.
* **Behavior**:
  * Proxies the current session image to the configured external Colab/ngrok XAI service.
  * Adds `ngrok-skip-browser-warning: true`.
  * Returns session-only heatmap/overlay response strings when the real XAI service returns them.
  * Does not persist raw image data, heatmaps, overlays, object URLs, face crops, local paths, hidden prompts, or API keys.
* **Client rendering**: The client normalizes either raw base64 or full `data:image/png;base64,...` values for display only.
