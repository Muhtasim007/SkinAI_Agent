# Deployment Guide

This document details the configuration and commands required to build, orchestrate, and deploy the Skincare Decision Support System.

## Local Orchestration (Docker Compose)
To run the full suite (MongoDB, Hono backend, Next.js client) locally:

1. **Environment Configuration**:
   Copy `.env.example` to `.env` in the root:
   ```bash
   cp .env.example .env
   ```

2. **Start Services**:
   Launch the container stack:
   ```bash
   docker compose up --build -d
   ```
   - Client: `http://localhost:3000`
   - Backend API: `http://localhost:9000`
   - MongoDB: `mongodb://localhost:27017`

3. **Database Seeding**:
   To seed products and diagnostic evidence, exec into the backend container:
   ```bash
   docker exec -it skinagent-backend bun run src/seed.ts
   ```

---

## Production Deployment Checklist

### 1. Secret Key Management
- Never commit active production `.env` files to git.
- Change `JWT_SECRET` to a high-entropy string (e.g. 64 random hex characters).

### 2. Transport Security (SSL)
- Always run the client and backend behind an SSL reverse proxy (e.g., NGINX, Cloudflare, or Traefik).
- In production, set the session cookies header attributes: `HttpOnly; Secure; SameSite=Lax`.

### 3. Database Configurations
- Secure MongoDB with admin username/passwords. Do not expose `27017` publicly.

## Optional External XAI Service

Set the following only when the Colab/ngrok visual explanation service is running:

```env
XAI_API_ENABLED=true
XAI_API_GRADCAM_URL=https://dubbed-machinist-reverend.ngrok-free.dev/xai/acne-severity/gradcam
XAI_API_TIMEOUT_MS=180000
```

The ngrok URL may change unless a reserved domain is used. If `XAI_API_ENABLED=false` or the service is down, Expert View shows an unavailable state and the main app flow continues normally.
- Configure automatic backups using cron jobs calling database backup utilities.
