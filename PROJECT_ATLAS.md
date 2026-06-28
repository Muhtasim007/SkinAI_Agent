# Project Atlas - SkinAgent AI

This document is the master engineering reference for the SkinAgent AI project, detailing the architecture, database layout, system interfaces, folder maps, and visual/commerce workflows of the research prototype.

---

## 1. Executive Summary

**SkinAgent AI** is a privacy-first, safety-grounded multimodal skincare e-commerce AI assistant. Developed as an advanced research prototype, it provides evidence-informed skincare decision support through structured model estimations, ingredient citing, and safety-aware product suggestions.

* **Technology Stack**: Hono backend, MongoDB/Mongoose persistence, and a Next.js (Turbopack) web client.
* **Non-Diagnostic Safety Boundary**: The system is strictly a decision-support helper. It **does not diagnose skin conditions, establish clinical treatment plans, prescribe medications, or cure disease**. All estimations represent model-estimated visual concerns and are subject to lighting, angle, and camera limitations. The system does not replace a dermatologist or licensed clinician.
* **Privacy-First Design**: Raw upload images, base64-encoded binary buffers, browser object URLs, and cropped face frames are session-only and **never stored** in MongoDB, client-side localStorage, or reports.

---

## 2. System Overview

The system consists of the following tightly coupled components:
1. **Next.js Client**: Provides an interactive clinical-style workspace incorporating chat panels, carts, orders, routine trackers, diagnostic summaries, and on-demand XAI maps.
2. **Hono Backend**: An ultra-fast runtime routing API that orchestrates user sessions, streams SSE chat responses, manages database collections, and handles visual analysis proxies.
3. **Mongoose/MongoDB Persistence**: Manages session state, user profiles, personalization preferences, commerce history (carts/orders), audit events, and generated report schemas.
4. **Visual Analysis Core**: Connects to external skin type, skin condition, and acne severity APIs under strict timeouts with self-healing conservative fallbacks.
5. **Explainability (XAI) Proxy**: Proxies multipart requests to an external Colab/ngrok service to generate on-demand Grad-CAM, Grad-CAM++, and EigenCAM overlays without persisting image bytes.
6. **Safety-Grounded Agentic AI Framework**: Coordinates user intents, plans, tool routes, and safety kritiks through a state-machine execution graph before streaming responses to the user.

---

## 3. High-Level Architecture Diagram

The diagram below illustrates the modular interfaces connecting the user client to the backend database, external inference, and safety layers:

```mermaid
flowchart TD
  User([Skincare User]) <--> |HTTP / SSE| Client[Next.js Client]
  Client <--> |Multipart / Cookies| Backend[Hono Backend]
  
  subgraph Persistence Layer
    Backend <--> Mongo[(MongoDB / Mongoose)]
  end

  subgraph Safety & Grounding
    Backend <--> Guard[Safety Triage & Hallucination Guard]
    Backend <--> Agent[Safety-Grounded Agentic AI Framework]
  end

  subgraph External Inference & Visual Core
    Backend -->|Timeout Wrapper| SkinAPIs[Skin Type / Condition / Acne APIs]
    Backend -->|On-Demand Proxy| XAIService[External Grad-CAM XAI Service]
  end

  subgraph Commerce Core
    Backend <--> Catalog[(Synthetic Skincare Catalog)]
    Backend <--> Cart[Cart & Sandbox Checkout]
  end
```

---

## 4. App Folder Map

```
thesis-minimal/
├── apps/
│   ├── backend/               # Hono backend application
│   │   └── src/
│   │       ├── agent/         # LLM prompt, execution, and LangChain setup
│   │       ├── db/            # Database initialization and connection helpers
│   │       ├── models/        # Mongoose database schemas
│   │       ├── routes/        # Hono REST & SSE route handlers (27 files)
│   │       ├── scripts/       # DB seeding, bootstrapping, and regression tests
│   │       ├── services/      # Business logic (ranking, PDFs, safety triage, XAI proxy)
│   │       ├── tools/         # LangChain compatible e-commerce tools
│   │       └── types/         # Typescript schemas and interface definitions
│   └── client/                # Next.js web client application
│       ├── app/               # Next.js page routing directories
│       ├── components/        # Isolated modular UI component categories
│       ├── hooks/             # Custom client React hooks (locale, theme, camera)
│       └── lib/               # Client-side API fetchers and state utilities
├── evaluation/                # Ablation and safety test runner frameworks
├── packages/                  # Shared eslint and typescript configs
├── docs/                      # Technical specification cards and guides
└── tests/                     # REST API test scripts
```

---

## 5. Backend Route Map

The Hono backend exposes the following API routes. All endpoints are prefixed with `/api`.

| Method | Route | Auth Required | Role Gate | Purpose | Key File |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **POST** | `/auth/register` | No | - | Registers standard users (sets role to `user`) | `auth.ts` |
| **POST** | `/auth/login` | No | - | Authenticats user, issues cookie session | `auth.ts` |
| **POST** | `/auth/logout` | Yes | - | Revokes active session, clears cookie | `auth.ts` |
| **GET** | `/auth/me` | Yes | - | Returns current user metadata and role | `auth.ts` |
| **POST** | `/auth/forgot-password` | No | - | Generates password reset token | `auth.ts` |
| **POST** | `/auth/reset-password` | No | - | Resets password with valid token | `auth.ts` |
| **POST** | `/auth/logout-all` | Yes | - | Revokes all active sessions for the user | `auth.ts` |
| **PATCH** | `/auth/profile` | Yes | - | Updates name and preferences settings | `auth.ts` |
| **PATCH** | `/auth/password` | Yes | - | Updates current user password | `auth.ts` |
| **POST** | `/chat` | Yes | - | Streams SSE agentic and non-agentic chat replies | `chat.ts` |
| **POST** | `/chat/quality-log` | Yes | - | Logs face quality check warnings and scores | `chat.ts` |
| **GET** | `/reports` | Yes | - | Returns skin report history | `reports.ts` |
| **POST** | `/reports` | Yes | - | Generates a new SkinReport document | `reports.ts` |
| **GET** | `/reports/:reportId` | Yes | - | Returns a specific skin report | `reports.ts` |
| **GET** | `/reports/:reportId/pdf` | Yes | - | Streams generated non-diagnostic PDF report | `reports.ts` |
| **GET** | `/cart` | Yes | - | Returns user's active shopping cart | `cart.ts` |
| **POST** | `/cart/items` | Yes | - | Adds items to cart | `cart.ts` |
| **PATCH** | `/cart/items/:productId`| Yes | - | Updates product quantities in cart | `cart.ts` |
| **DELETE**| `/cart/items/:productId`| Yes | - | Removes product from cart | `cart.ts` |
| **DELETE**| `/cart` | Yes | - | Clears all items in the cart | `cart.ts` |
| **POST** | `/checkout/prepare` | Yes | - | Creates a prepared checkout session snapshot | `checkout.ts` |
| **POST** | `/checkout/confirm` | Yes | - | Finalizes prepared order (sandbox-only) | `checkout.ts` |
| **GET** | `/checkout/:id` | Yes | - | Returns checkout details | `checkout.ts` |
| **GET** | `/orders` | Yes | - | Lists user-level order history | `orders.ts` |
| **GET** | `/orders/latest` | Yes | - | Returns latest order regardless of chat | `orders.ts` |
| **GET** | `/orders/:orderNumber` | Yes | - | Returns detail metadata for an order | `orders.ts` |
| **GET** | `/evidence/product/:id` | Yes | - | Returns curated ingredient evidence for product ID | `evidence.ts` |
| **GET** | `/evidence/product/slug/:slug` | Yes | - | Returns curated ingredient evidence for product slug | `evidence.ts` |
| **POST** | `/xai/gradcam` | Yes | - | Proxies visual analysis to external XAI ngrok | `xai.ts` |
| **GET** | `/preferences` | Yes | - | Loads DB personalization preferences | `preferences.ts` |
| **POST** | `/preferences` | Yes | - | Saves/Updates personalization preferences | `preferences.ts` |
| **DELETE**| `/preferences` | Yes | - | Deletes user personalization preferences | `preferences.ts` |
| **POST** | `/feedback` | Yes | - | Creates user review or system feedback | `feedback.ts` |
| **GET** | `/feedback` | Yes | - | Lists user feedback history | `feedback.ts` |
| **GET** | `/agent-ops` | Yes | Admin/Researcher | Returns telemetry logs and escalations | `evaluation.ts` |
| **POST** | `/evaluation/logs` | Yes | Admin/Researcher | Receives offline test execution results | `evaluation.ts` |
| **GET** | `/evaluation/logs` | Yes | Admin/Researcher | Lists system evaluation benchmarks | `evaluation.ts` |
| **GET** | `/admin/dashboard` | Yes | Admin | Returns system-wide audit telemetry overview | `admin.ts` |
| **GET** | `/admin/users` | Yes | Admin | Lists registered users | `admin.ts` |
| **PATCH** | `/admin/users/:id/role`| Yes | Admin | Modifies user permissions | `admin.ts` |
| **PATCH** | `/admin/users/:id/status`| Yes | Admin | Suspends or activates user accounts | `admin.ts` |
| **GET** | `/admin/products` | Yes | Admin | Displays e-commerce products lists | `admin.ts` |
| **PATCH** | `/admin/products/:id` | Yes | Admin | Edits product availability/safety override fields| `admin.ts` |
| **GET** | `/admin/orders` | Yes | Admin | Returns global order log | `admin.ts` |
| **GET** | `/admin/reports` | Yes | Admin | Displays list of generated skin reports | `admin.ts` |
| **GET** | `/admin/audit-logs` | Yes | Admin | Returns system security logs | `admin.ts` |
| **GET** | `/admin/agent-runs` | Yes | Admin | Lists agentic run traces and loop counts | `admin.ts` |
| **GET** | `/admin/safety` | Yes | Admin | Displays pending dermatological escalation cases | `admin.ts` |

---

## 6. Frontend Route Map

The React Next.js client renders pages on the following routes:

| Route | Page File | Protected? | Main Components | Purpose |
| :--- | :--- | :---: | :--- | :--- |
| `/` | `app/page.tsx` | No | `LandingHero`, `OnboardingTour` | Public portal detailing features, safety policies, and XAI demonstrations |
| `/login` | `app/login/page.tsx` | No | `LoginForm` | User login portal (sets browser cookie) |
| `/register`| `app/register/page.tsx` | No | `RegisterForm` | User account registration |
| `/chat` | `app/chat/page.tsx` | Yes | `MessageBubble`, `PreferencePanel`, `ProductRecommendationCard`, `DeveloperDetailsPanel` | Primary clinical-style chat interface housing diagnostic panels, cart details, and reports |
| `/reports` | `app/reports/page.tsx` | Yes | `ReportHistoryPanel` | Standalone workspace opening reports panel |
| `/orders` | `app/orders/page.tsx` | Yes | `OrderHistoryPanel` | Standalone workspace opening orders tracker |
| `/cart` | `app/cart/page.tsx` | Yes | `CartPanel` | Standalone workspace opening shopping cart |
| `/preferences` | `app/preferences/page.tsx` | Yes | `PreferencePanel`| Standalone workspace opening personalization panel |
| `/account` | `app/account/page.tsx` | Yes | `UserProfileForm` | Personal user settings and account management |
| `/admin` | `app/admin/page.tsx` | Yes (Admin) | `AdminSidebar`, `AuditLogView`, `UserManagementTable` | Global dashboard for system monitoring and roles |
| `/agent-ops` | `app/agent-ops/page.tsx` | Yes (Auth) | `MetricsOverview`, `EscalationsTable` | Developer diagnostic dashboard representing orchestrator loops, tool latencies, and review counts |

---

## 7. Database Model Map

All data models utilize Mongoose for MongoDB schema design.

| Model | Collection | Purpose | User-Scoped? | Sensitive Fields? | Notes |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **User** | `users` | User credentials & roles | Yes | Password hashes | Role defaults to `user`. Can be promoted to `admin` or `researcher` |
| **Session** | `sessions` | Active user auth sessions | Yes | Session tokens (hashed) | Uses TTL indices on `expiresAt` for session expiry |
| **AuditLog** | `auditlogs` | Security & compliance logs | Yes | Hashed IP address | Stores strictly metadata; never stores passwords or image URLs |
| **Conversation** | `conversations` | Grouping container for chat messages | Yes | None | Updated on every message transaction |
| **Message** | `messages` | Individual chat turns | Yes | None | Stores user prompt and final assistant response |
| **Product** | `products` | Skincare catalog details | No | None | Contains active ingredient tags, suitable concerns, and safety profiles |
| **Cart** | `carts` | User shopping basket | Yes | None | Persists product IDs and active quantities |
| **CheckoutSession**| `checkoutsessions` | Temporary checkout state | Yes | None | Captures prepared prices and non-medical disclaimer acceptance flags |
| **Order** | `orders` | Confirmed purchases | Yes | None | Generated after sandbox confirmation; numbers formatted `ORD-YYYYMMDD-XXXX` |
| **SkinReport** | `skinreports` | Generated visual summary | Yes | None | Captures estimated skin type, condition, and SHA-256 hash |
| **RecommendationGrounding** | `recommendationgroundings` | Grounding logs for queries | Yes | None | Audits candidate products vs selected products, tracking guards |
| **IngredientEvidence** | `ingredientevidences` | Curated ingredient literature | No | None | Maps chemical names to safety profiles and routine roles |
| **AgentActionTrace** | `agentactiontraces` | End-to-end agent traces | Yes | None | Logs classified intent, invoked tools, and validation rules |
| **AgentToolCall**| `agenttoolcalls` | Detailed tool telemetry | Yes | None | Records tool parameters, latency duration, and exit status |
| **Feedback** | `feedbacks` | Review logging | Yes | None | Stores rating scores and textual user feedback |
| **EvaluationLog**| `evaluationlogs` | Offline performance records | No | None | Captures run mode, success counts, and failure reason aggregates |
| **UserPreference**| `userpreferences` | Skincare preferences | Yes | None | Captures sensitivity, textures, SPF preference, and avoided ingredients |

---

## 8. Environment Variables

Variables are configured in `apps/backend/.env` and `apps/client/.env`.

| Variable | Scope | Required? | Purpose | Example |
| :--- | :---: | :---: | :--- | :--- |
| `MONGO_URI` | Backend | Yes | Connection string for MongoDB | `mongodb://localhost:27017/thesis_minimal` |
| `CLIENT_ORIGIN` | Backend | Yes | CORS policy configuration origin | `http://localhost:3000` |
| `OPENAI_API_KEY` | Backend | Yes | API credential for OpenAI models | `your_openai_api_key_here` (Must keep secret) |
| `OPENAI_MODEL` | Backend | No | Target LLM model for agent calls | `gpt-4o-mini` |
| `ALLOW_DEMO_USER` | Backend | No | Enables unauthenticated sandbox demo mode | `true` |
| `ADMIN_EMAIL` | Backend | Yes | Bootstrapped admin email address | `admin@skinagent.local` |
| `ADMIN_PASSWORD` | Backend | Yes | Bootstrapped admin login password | `change_me` |
| `RESEARCHER_EMAIL` | Backend | Yes | Bootstrapped researcher email address | `researcher@skinagent.local` |
| `RESEARCHER_PASSWORD`| Backend | Yes | Bootstrapped researcher login password | `change_me` |
| `XAI_API_ENABLED` | Backend | Yes | Enables Colab/ngrok XAI proxy queries | `true` |
| `XAI_API_GRADCAM_URL`| Backend | Yes | Connection URL for external XAI Colab | `https://xxxx.ngrok-free.dev` |
| `NEXT_PUBLIC_BACKEND_URL`| Client | Yes | URL path routing to Hono backend | `http://localhost:9000` |
| `AGENTIC_FRAMEWORK_ENABLED` | Backend | No | Activates safety state-machine agent framework | `true` |
| `CRITIC_REVIEW_ENABLED`| Backend | No | Activates LLM-critic iterative review loops | `true` |
| `DEBUG_IMAGE_UPLOAD`| Both | No | Prints file sizes and latencies without writing raw data | `true` |

---

## 9. AI Agent Workflow

SkinAgent AI supports two processing modes determined by `AGENTIC_FRAMEWORK_ENABLED`:

### Mode A: Text Chat Flow (Agentic Mode)

When text input is submitted, Hono triggers the `runAgentOrchestrator` workflow:

```mermaid
sequenceDiagram
  autonumber
  participant User as Client Browser
  participant Hono as Hono Route (/chat)
  participant Guard as Tool Execution Guard
  participant Executor as Tool Executor (LangChain)
  participant Critic as LLM Critic & Validator
  participant DB as MongoDB

  User->>Hono: POST /api/chat { message }
  Hono->>DB: Fetch user preferences & conversation history
  Hono->>Guard: Evaluate user message for compliance checks
  alt Out-of-scope / Unsafe Wording
    Guard-->>Hono: Refusal decision
    Hono-->>User: Refusal SSE Stream & done signal
  else Approved
    Hono->>Executor: Execute agent planner & select tool pathways
    Executor->>DB: Read/Write collections (Cart, Orders, etc.)
    Executor-->>Hono: Formulate draft response content
    Hono->>Critic: Run safety critics (rubric review & wording check)
    loop Refinement (Max 2 Retries)
      Critic->>Critic: Check for banned medical words / missing citations
    end
    Critic-->>Hono: Approved finalized response
    Hono->>DB: Save assistant response & AgentActionTrace
    Hono-->>User: SSE Token stream & event: metadata
  end
```

### Mode B: Image Upload Flow

The client and backend coordinate file transfers and analysis using the following pipeline:

```mermaid
flowchart TD
  Upload[User uploads image file] --> State[Client stores File in React memory]
  State --> Gatekeeper[Face Gatekeeper v2 checks dimensions, lighting, blur]
  
  Gatekeeper -->|FAIL| Block[Block submit, display Retake Guidance]
  Gatekeeper -->|PASS / WARNING| Submit[Multipart POST to /api/chat]
  
  Submit --> Buffer[Backend receives image as in-memory stream]
  Buffer --> APIs[Visual sub-APIs evaluated skin type, condition, acne severity]
  
  APIs -->|API Timeout / Error| Fallback[Inject UNCERTAIN mock results & fallback warnings]
  APIs -->|API Success| Triage[Safety Triage classifies risk level]
  
  Fallback --> Triage
  Triage --> Grounding[Recommendation Grounding selects safe DB products]
  Grounding --> Report[Generate SkinReport document & SHA-256 Hash]
  Report --> Stream[Stream SSE events: token, skin, metadata, done]
  Stream --> UI[Client clears spinner and displays visual estimations]
```

### Explainability (XAI) Flow
XAI overlays (Grad-CAM, Grad-CAM++, EigenCAM) are generated only **on-demand** in the Expert View panel. The current uploaded `File` object remains in browser memory. When requested, a proxy request is forwarded through the backend to the external Colab/ngrok service. The returned base64 overlay heatmap is rendered immediately and **never stored** in the database, localStorage, or generated PDFs. Saved reports cannot regenerate XAI overlays once the session has expired because the raw image was never persisted.
