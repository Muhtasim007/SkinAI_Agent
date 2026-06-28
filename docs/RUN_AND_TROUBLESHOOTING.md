# Run & Troubleshooting Guide - SkinAgent AI

This document provides system setup steps, launch scripts, database shell commands, port mappings, and a detailed troubleshooting matrix.

---

## 1. Launch & Seed Procedures

Follow these commands to configure, seed, and launch the backend and client workspaces.

### Step 1: Backend Setup
Configure your environment variables in `apps/backend/.env` (use `.env.example` as a template). Then seed the product database, bootstrap the admin/researcher accounts, and start the development API:

```bash
# Navigate to backend directory
cd apps/backend

# Seed the 1000+ synthetic product catalog
bun run seed

# Seed the curated active ingredient evidence notes
bun run seed:evidence

# Bootstrap initial Admin and Researcher accounts
# (Make sure to export ADMIN_PASSWORD, ADMIN_EMAIL, RESEARCHER_EMAIL before running)
export ADMIN_EMAIL="admin@skinagent.local"
export ADMIN_PASSWORD="change_me"
export RESEARCHER_EMAIL="researcher@skinagent.local"
export RESEARCHER_PASSWORD="HighlySecureP@ss99!"
bun run seed:admin

# Start Hono development server on port 9000
bun run dev
```

### Step 2: Client Setup
Ensure client environment variables are configured in `apps/client/.env`. Then start the client development server:

```bash
# Navigate to client directory
cd apps/client

# Start Next.js development server on port 3000
bun run dev
```

### Step 3: MongoDB Verification
You can connect to your local MongoDB server to inspect active collections:

```bash
# Start MongoDB shell
mongosh

# Switch to the project database
use thesis_minimal

# List collections to verify seeding
show collections
# Expected output includes: products, users, sessions, auditlogs, skinreports, etc.
```

---

## 2. Port Mappings & Server Management

* **Hono Backend API Port**: `9000`
* **Next.js Client Port**: `3000` (Switches to `3001` if `3000` is occupied)

### Killing Duplicate Processes
If you receive `EADDRINUSE` errors, kill orphaned node or bun servers occupying the target ports:

```bash
# Kill process running on client port 3000
lsof -ti:3000 | xargs kill -9

# Kill process running on client fallback port 3001
lsof -ti:3001 | xargs kill -9

# Kill process running on backend port 9000
lsof -ti:9000 | xargs kill -9
```

---

## 3. Common Issues & Resolution Matrix

| Problem | Likely Cause | How to Check | Resolution |
| :--- | :--- | :--- | :--- |
| **Client loads on `3001`** | Port `3000` is occupied by another process | View browser address bar or terminal launch logs | Run `lsof -ti:3000 \| xargs kill -9` and restart the client. |
| **401 Unauthorized API error** | Session cookie is missing, expired, or CORS forbids cookie delivery | View Chrome DevTools Network panel request headers | Ensure credentials are set to `include` in fetch calls, and `CLIENT_ORIGIN` matches client port exactly. |
| **MongoDB Connection Refused** | Local MongoDB service is offline | Backend terminal outputs connection errors | Run `brew services start mongodb-community` (macOS) or `sudo systemctl start mongod` (Linux). |
| **Visual API endpoint timeout** | ngrok endpoint for skin condition or type is offline | View backend console logs for timeout exceptions | The system self-heals by returning `UNCERTAIN` fallbacks. Update visual endpoints in `.env` if needed. |
| **XAI proxy Ngrok down** | Colab backend is offline or ngrok tunnel expired | POST `/api/xai/gradcam` returns 404 / 502 | Restart the external Colab notebook, generate a new ngrok URL, and update `XAI_API_GRADCAM_URL` in `.env`. |
| **PDF download fails** | `pdfmake` library font registration or layout compilation failed | View backend logs for layout builder exceptions | Re-run `bun run build` to verify packages build successfully. Ensure PDF schema fits non-diagnostic metrics. |
| **Empty product recommendation**| Database was not seeded, or safety filters blocked all items | Check `/api/admin/products` or product list | Run `bun run seed` to populate products. Verify that moderate/high risk users have compliant supportive products in database. |
| **TypeScript compile errors** | Code changes violated TS rules or imported wrong path | Run `npx tsc --noEmit` from root | Verify workspace tsconfig scopes. Cast objects where types differ (e.g. `as GuardrailDecision` in mock routes). |

---

## 4. Image Upload Diagnostics

If image scans or chat submissions do not return responses, utilize this debug checklist:

1. **Verify DevTools Network panel**:
   * Inspect the multipart request sent to `POST /api/chat`.
   * Assert that the payload contains a key named `image` containing the binary file.
   * **Important**: Ensure the request headers do **NOT** manually specify `Content-Type`. The browser must automatically set it as `multipart/form-data; boundary=...`.
2. **Enable Backend Debug Mode**:
   * Set `DEBUG_IMAGE_UPLOAD=true` in `apps/backend/.env`.
   * Submit an image upload through the UI.
   * Observe backend console logs. It should output:
     `[image-upload] { routeReached: true, mimeType: 'image/jpeg', size: 124500, qualityStatus: 'PASS' }`
   * Confirm that no raw image bytes are logged or written to files.
3. **Verify API timeouts**:
   * Downstream visual APIs are capped with timeouts. If visual APIs fail, the orchestrator bypasses them and injects an `UNCERTAIN` mock visual analysis. Confirm that this fallback response streams correctly.
