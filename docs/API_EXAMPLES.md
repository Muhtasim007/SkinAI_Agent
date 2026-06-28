# API Examples

This document contains concrete `curl` requests and responses for interacting with the backend API.

## 1. Register a User

### Request
```bash
curl -X POST http://localhost:9000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Doe",
    "email": "jane@example.com",
    "password": "SecurePassword123!"
  }'
```

### Response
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

---

## 2. Login (Store Session Cookie)

### Request
```bash
# Save cookie in session_cookie.txt
curl -X POST http://localhost:9000/api/auth/login \
  -H "Content-Type: application/json" \
  -c session_cookie.txt \
  -d '{
    "email": "jane@example.com",
    "password": "SecurePassword123!"
  }'
```

### Response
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

---

## 3. Verify Session Status

### Request
```bash
curl -X GET http://localhost:9000/api/auth/session \
  -b session_cookie.txt
```

### Response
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

---

## 4. Run Face Gatekeeper Quality Check

### Request (Passing Image Specs)
```bash
curl -X POST http://localhost:9000/api/skin/gatekeeper \
  -H "Content-Type: application/json" \
  -b session_cookie.txt \
  -d '{
    "width": 1200,
    "height": 1600,
    "fileSize": 2048
  }'
```

### Response
```json
{
  "qualityStatus": "PASS",
  "qualityScore": 95,
  "warnings": [],
  "failReasons": [],
  "retakeAdvice": []
}
```

### Request (Low Resolution Failing Specs)
```bash
curl -X POST http://localhost:9000/api/skin/gatekeeper \
  -H "Content-Type: application/json" \
  -b session_cookie.txt \
  -d '{
    "width": 120,
    "height": 120,
    "fileSize": 5
  }'
```

### Response
```json
{
  "qualityStatus": "FAIL",
  "qualityScore": 12,
  "warnings": [
    "Resolution is extremely low"
  ],
  "failReasons": [
    "Image dimensions must be at least 480x640"
  ],
  "retakeAdvice": [
    "Ensure you capture under bright, indirect natural lighting.",
    "Hold your camera steady or lean against a support to avoid handshake blur."
  ]
}
```

---

## 5. Generate Skin Report

### Request
```bash
curl -X POST http://localhost:9000/api/reports \
  -H "Content-Type: application/json" \
  -b session_cookie.txt \
  -d '{
    "skinAnalysis": {
      "skinType": "Oily",
      "condition": "acne",
      "severity": "moderate"
    }
  }'
```

### Response
```json
{
  "ok": true,
  "report": {
    "reportId": "rep_7f1c9a",
    "userId": "60d5ec49f3e49e29a8f2f211",
    "skinAnalysis": {
      "skinType": "Oily",
      "condition": "acne",
      "severity": "moderate",
      "apiSourceStatus": {
        "skinType": "simulated",
        "skinCondition": "simulated"
      }
    },
    "recommendations": [
      {
        "productId": "prod_01",
        "name": "Acne Clearing Cleanser",
        "brand": "ClearPath",
        "evidenceLevel": "High"
      }
    ],
    "createdAt": "2026-06-26T14:10:00Z"
  }
}
```
