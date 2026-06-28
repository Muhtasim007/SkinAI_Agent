# Security Notes

## Authentication

SkinAgent AI uses database-backed same-app authentication. User accounts are stored in MongoDB with normalized unique email addresses and password hashes. Plain passwords are never stored.

Sessions use opaque random tokens delivered in HttpOnly cookies. MongoDB stores only `sessionTokenHash`, not the raw token. Sessions can be revoked individually through logout or in bulk through logout-all. A TTL index expires old sessions.

## Cookies

The session cookie is:

- HttpOnly
- SameSite=Lax
- Path=/
- Secure in production

The client stores only a safe user object in React state. Auth tokens are not stored in localStorage.

## User-Wise Access Isolation

Protected APIs use the authenticated session user ID. User-owned records are queried with a `userId` filter, including conversations, messages, cart, checkout sessions, orders, reports, recommendation grounding, action traces, tool calls, feedback, evaluation logs, and preferences.

The backend does not trust `x-user-id` for protected production access.

## Demo Mode

Local demo fallback is controlled by:

```env
ALLOW_DEMO_USER=true
```

When disabled, unauthenticated protected requests return `401`. When enabled, unauthenticated local requests use isolated `demo-user` data and the UI shows demo mode.

## Roles

Supported roles are `user`, `admin`, and `researcher`.

- Normal users can access their own data only.
- Admin/researcher views are role-gated on the server.
- `/api/agent-ops` and `/api/evaluation/logs` require `admin` or `researcher`.
- `/api/admin/*` routes require `admin`.
- Researcher metrics avoid user email and raw personal data.
- **Admin Bootstrapping**: Admin users are created via a secure seed script (`bun run seed:admin`). Normal registration always maps to the `user` role, preventing role-elevation exploits.
- **Lockout Protection**: The backend enforces safety guards to block changing the role or disabling the account status of the last active administrator, ensuring system access integrity.

## Audit Logs

Safe audit events are stored for login success/failure, logout, password reset, profile updates, preference updates, report view/download, checkout confirmation, and order view.

Audit logs do not store passwords, raw images, base64 image data, object URLs, face crops, local file paths, API keys, or hidden prompts.

## Privacy Boundaries

The system may store file name, MIME type, file size, upload timestamp, skin summary, selected product IDs/slugs, safety triage, recommendation grounding, report hash, explicitly entered preferences, privacy-safe quality metadata, and agent trace summaries.

It must not store raw image binary, base64 image data, object URLs, face crops, full local file paths, full hidden prompts, API keys, or plaintext passwords.

## XAI Privacy Boundary

- `/api/xai/gradcam` is authenticated and forwards the current session image to the configured external Colab/ngrok XAI service only after the user clicks `Generate visual explanation`.
- Returned heatmap and overlay base64 strings are sent back to the browser as session-only response data.
- XAI image data is not written to MongoDB, audit logs, localStorage, reports, research exports, or standard PDFs.
- The client normalizes XAI image source strings only in React render state. Normalized data URLs are never persisted.
- Original session preview and model input preview are hidden in a collapsed Expert View section by default.
- Safe audit metadata may include method, layer, target class, predicted class, confidence, saliency availability, and storage flags set to false.

## Navigation And Public Surface

- Mobile `More` opens a feature sheet and does not switch panels until the user chooses a shortcut.
- Preferences opens only from the explicit Preferences shortcut.
- The public landing page uses illustrative animations only and does not display real uploaded faces, real heatmaps, or private report data.
- The account menu language selector is a client-side UI preference control. It uses the existing local locale key and does not expose account secrets or private records.
- Public landing admin/research cards are illustrative only; they do not return or display real admin metrics, user records, hidden prompts, API keys, or report payloads.

## Ingredient Evidence Privacy

The ingredient evidence drawer is served by authenticated `/api/evidence/product/:productId` and `/api/evidence/product/slug/:slug` routes. Responses include only product metadata, ingredient names, curated evidence summaries, safety notes, source metadata, missing-evidence lists, and non-diagnostic disclaimers.

Evidence endpoints do not return raw images, private report documents, hidden prompts, API keys, session tokens, or user personal data. Citation safety is enforced by policy: local curated records are used first, external URLs are only returned when explicitly stored, and fake PubMed/guideline citations must not be generated.

## Prototype Limitations

This is a research prototype, not a medical device. Reports and recommendations are non-diagnostic skincare guidance and do not replace a dermatologist or licensed clinician.

Email verification and production email delivery for password reset are placeholders unless an external email provider is configured.

## Agentic Safety & Network Resilience

- **Emergency Flags & Fallbacks**: Emergency environment controls (`AGENTIC_FRAMEWORK_ENABLED` and `CRITIC_REVIEW_ENABLED`) allow runtime disablement of the LLM-agent planner and critic loop, reverting the chat handler to a deterministic validator and standard shopping executor, preventing system hangs or crashes.
- **Fail-Safe Critic Reviews**: LLM safety critiques run within try/catch blocks; API failures automatically fall back to the deterministic safety validator or initial draft response.
- **Robust Client Network Parsing**: Client-side fetch helper `apiFetch` uses `parseJsonSafely` to decode text/json, redirects to login on 401/expired cookies, and outputs user-friendly connection errors when the backend is offline.
- **Animated Skin-Scan Orb**: The landing page's circular CSS-only face outline and moving scan line animations use CSS isolation contexts to render reliably without causing overlaps, page layout shifts, or mobile horizontal overflow.
