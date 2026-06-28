# Security Checklist

This document tracks the implemented security layers and threat mitigations configured in the Skincare Decision Support System.

## Transport & Protocol Security
- [x] **Secure Cookies**: Session tokens (`skinagent_session`) are stored inside HttpOnly cookies to prevent client-side script access. In production environments, they are marked `Secure`.
- [x] **CORS Configuration**: Allowed origins are restricted explicitly via `CLIENT_ORIGIN` variables rather than wildcard origins.
- [x] **Strict Transport Security (HSTS)**: Active in production environments to mandate SSL/TLS connections for all subdomains.

## Request Protection
- [x] **CSRF Guard**: State-changing requests (POST, PUT, DELETE, PATCH) validate `Origin` and `Referer` headers against allowed domains.
- [x] **Rate Limiting**: Protects high-resource and authentication endpoints (e.g., login, registration, image quality assessment, and reports) against denial and brute force.
- [x] **Request Size Limiting**: Rejects requests exceeding 5MB to protect backend heap memory from exhaustion attacks.

## Data Privacy & Integrity
- [x] **Raw Image Storage Safeguard**: No raw images, base64 strings, or temporary Object URLs are saved inside database collections. Only transient metadata (width, height, size) is processed during Gatekeeper checks.
- [x] **Encrypted Passwords**: Password hashing uses secure cryptographic stretching functions during register and login.
- [x] **Normalized Fields**: User emails are normalized before matching or storage.
- [x] **Role Gating**: Access to admin control panels or AgentOps analytics is gated by verified token payloads.
