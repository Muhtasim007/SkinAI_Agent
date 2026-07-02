# SkinAgent AI: A Non-Diagnostic Multimodal Agentic Skincare Support System

## Short Summary

SkinAgent AI is a chat-based skincare support application that combines text chat, facial image upload, model-estimated visual analysis, database-grounded product recommendations, report generation, and approval-based cart workflows. The system is designed for non-diagnostic support and education, with Patient View for clean user-facing guidance and Expert/Admin views for safe metadata, traces, and reliability review.

The project includes a Hono backend, MongoDB persistence, a Next.js client, optional visual service support, report/PDF generation, Ingredient Notes, product comparison, cart approval, admin dashboards, and internal scripted agentic evaluation.

## Problem Statement

Users often need accessible skincare support, but facial images may be low quality, ambiguous, or unsuitable for confident model output. Product guidance must be grounded in an available catalog and filtered through safety profiles rather than invented by the assistant. Agentic systems also need traceability, privacy controls, and process-level evaluation so developers can inspect how responses were routed, guarded, and generated.

## Objectives

- Provide non-diagnostic facial image support.
- Present model-estimated visual signals with uncertainty boundaries.
- Continue conservatively for uncertain images when safe.
- Recommend products from a database-backed catalog.
- Generate non-diagnostic reports and PDF downloads.
- Require approve/decline confirmation before cart mutation.
- Enforce safety and privacy guardrails.
- Support internal scripted agentic evaluation and trace replay.

## Scope

In scope:

- Non-diagnostic skincare guidance.
- Educational support and routine suggestions.
- Product recommendation, product comparison, and review summaries grounded in available data.
- User-scoped reports, carts, orders, and preferences.
- Internal agentic evaluation, admin telemetry, and research-support views.

Out of scope:

- Diagnosis.
- Prescription or dosage guidance.
- Treatment plans.
- Dermatologist replacement.
- Clinical validation claims.
- Emergency medical triage replacement.

## User Roles

| Role | Main experience | Notes |
| :--- | :--- | :--- |
| Normal user / Patient View | Chat, image upload, product cards, reports, cart approval | Clean non-diagnostic wording; debug details hidden. |
| Expert / Research View | Safe trace metadata, grounding, evidence panels | Shows process details without private raw payloads. |
| Admin / Research Console | Admin dashboard, agentic reliability page, audit/evaluation views | Intended for system monitoring and research reporting. |

## Key Contributions

- Multimodal non-diagnostic skincare assistant.
- Quality-aware image upload and visual result handling.
- Safety-aware, database-grounded recommendation pipeline.
- Approval-first cart workflow for recommended products.
- Report generation with report history and PDF export.
- Process-aware agentic architecture with deterministic guards.
- Trace replay and internal scripted reliability evaluation.
- Report-ready documentation and paper-claims guide.
