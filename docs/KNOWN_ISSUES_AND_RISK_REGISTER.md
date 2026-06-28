# Known Issues & Risk Register - SkinAgent AI

This register documents system risks, technical limitations, mitigations, and implementation statuses.

---

## 1. System Risks & Technical Issues Matrix

| Risk / Issue | Severity | Area | Symptom | Root Cause | Mitigation | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| **External XAI Tunnel Downtime** | High | Explainability (XAI) | UI displays "XAI visual service is currently unavailable" when requesting CAM overlays | The external Google Colab or ngrok tunnel has expired or is offline | The UI catches proxy connection failures and disables overlays, stating service is unreachable. | **Mitigated** |
| **Skin API Connection Timeout** | High | Visual Analysis | Uploading an image causes the route to hang or throw exceptions | ngrok visual endpoints are offline or the API server is overloaded | Enforces 45-60s timeout loops. The system self-heals by returning `UNCERTAIN` triage and mock data. | **Mitigated** |
| **Port Conflicts (3000/3001)** | Low | Development Env | Client starts on port `3001` causing CORS preflight blocks | Port `3000` is occupied by a duplicate next server process | Kill the duplicate server using `lsof -ti:3000 \| xargs kill -9` and restart the workspace. | **Documented** |
| **MongoDB Service Offline** | High | Persistence | Backend throws database connection refused errors on startup | The mongod service is not running locally | Bootstrapping script guides users to check mongo connectivity before starting. | **Mitigated** |
| **Synthetic Product Catalog** | Medium | Commerce | Recommendations are limited to mock/synthetic brands | Database product catalog is seeded with mock inventory data | Research prototype boundary. Can be connected to a production database catalog when needed. | **Planned** |
| **Wording Overclaim Risk** | High | Medical Compliance | Assistant might claim clinical diagnoses or offer treatment guidelines | LLM responses might generate overly authoritative terms | Enforces deterministic safety checks (`guardUserInput` and safety validator loops) to sanitize drafts. | **Mitigated** |
| **Image Biometric Leakage** | High | Privacy | User face photos could be stored or leaked in database backups | Retaining uploaded files on servers | **Image Privacy Boundary** enforces session-only memory buffers. No files are written to disk or DB. | **Mitigated** |
| **Mobile Horizontal Overflow** | Low | UI Layout | Mobile screens show side scrolling or overlapping circular overlays | Scan line animations or absolute circular wrappers | CSS context isolation and responsive layout wrappers prevent structural overflows. | **Mitigated** |
| **LLM Hallucinations** | High | Grounding | Composer recommends products that do not exist | Generative LLMs create plausible but incorrect product references | **Hallucination Guard** validates selected product IDs/slugs against the Mongoose DB catalog. | **Mitigated** |
| **Orchestration Latency** | Medium | Performance | Chat replies take over 10 seconds to begin streaming | Critic review loops and revision iterations consume API call time | Limits safety loop retries to a maximum of 2. If it exceeds, triggers conservative fallbacks instantly. | **Mitigated** |
