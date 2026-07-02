# Project Report Draft

## 1. Abstract

SkinAgent AI is a non-diagnostic multimodal skincare support system that combines chat, image upload, model-estimated visual results, database-grounded product recommendation, report generation, and approval-based cart workflows. The system uses one primary LLM-backed orchestrator supported by deterministic guards, retrieval scaffolds, tool modules, and internal process-aware evaluation.

## 2. Introduction

Consumer skincare support systems need safe boundaries, product grounding, privacy controls, and transparent process evaluation. SkinAgent AI explores these requirements in a research prototype.

## 3. Motivation

Users may want accessible skincare education, but free-form AI can overclaim, invent product facts, or mishandle uncertain images. This project focuses on safe, traceable, non-diagnostic support.

## 4. Problem Statement

How can a multimodal assistant provide useful skincare support while avoiding diagnosis, prescription, unsupported product claims, and private data leakage?

## 5. Objectives

- Support text and image-based skincare questions.
- Treat visual results as model-estimated and non-diagnostic.
- Recommend only database-grounded products.
- Generate safe reports and PDFs.
- Require cart approval before mutation.
- Evaluate agentic process behavior with internal scripted cases.

## 6. Literature/Background Placeholder

Add background on multimodal AI, consumer health safety, uncertainty communication, product grounding, and agentic process evaluation.

## 7. System Architecture

Summarize the Next.js client, Hono backend, MongoDB data layer, agent orchestrator, visual APIs, optional local visual service, and local guideline corpus.

## 8. Methodology

Describe the development of the chat workflow, visual pipeline, safety triage, recommendation pipeline, report generation, and evaluation harness.

## 9. Agent Roles and Responsibilities

Reference `04_AGENT_ROLES_AND_RESPONSIBILITIES.md`. State that the system has one primary LLM-backed orchestrator and supporting deterministic/tool/retrieval/evaluation modules.

## 10. Visual Analysis Pipeline

Describe quality gates, PASS/WARNING/FAIL handling, API source status, uncertain fallback, and optional local visual service.

## 11. Product Recommendation and Cart Workflow

Describe database-grounded product selection, safety profiles, product comparison, review summaries, and approval-first add-to-cart flow.

## 12. Report Generation

Describe report modes, report ID, PDF generation, latest report opening, and report history.

## 13. Safety and Privacy Guardrails

Describe non-diagnostic wording, high-risk escalation, privacy never-store list, prompt-injection defenses, and Patient/Expert separation.

## 14. Agentic AI Evaluation

Describe internal scripted evaluation, response-mode-aware evidence profiles, trace replay, and rubric scoring.

## 15. Results

Insert the latest verified metric table from `12_EVALUATION_RESULTS.md`.

## 16. Discussion

Discuss strengths: safety wording, process traceability, product grounding, approval workflows, and report-ready artifacts. Discuss limits: internal-only evaluation, product catalog dependency, API variability, no clinical validation.

## 17. Limitations

- No clinical/user study yet.
- No dermatologist feedback study yet.
- External APIs may vary.
- Local visual models require configured weights.
- Product data may be synthetic/demo depending deployment.

## 18. Future Work

- Larger external evaluation.
- Optional clinician feedback study.
- Expanded product evidence and guideline corpus.
- Stronger retrieval evaluation.
- More UX studies for Patient/Expert modes.

## 19. Conclusion

SkinAgent AI demonstrates a non-diagnostic, process-aware agentic skincare support prototype with safety guardrails, product grounding, report generation, and internal reliability evaluation.

## Placeholders To Complete

- Dataset/model details.
- Clinical/user study if performed later.
- Dermatologist feedback if performed later.
- Screenshots.
- Final tables and appendix exports.
