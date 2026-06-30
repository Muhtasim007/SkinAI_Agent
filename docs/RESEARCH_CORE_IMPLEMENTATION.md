# Research Core Implementation - Calibration & Multi-Agent Consensus

This document details the implementation of calibrated multi-agent consensus and selective deferral for acne severity assessments.

---

## 1. Multi-Agent Orchestration Flow

```mermaid
flowchart TD
  Upload[User uploads image] --> Router[Visual Pipeline Router]
  Router --> LocalClient[Local Visual Service Adapter]
  LocalClient --> Deferral[Selective Deferral check]
  
  Deferral -->|Abstain| CouncilAbstain[Consensus Council records ABSTAINED]
  Deferral -->|Accept| Composer[Composer drafts response]
  
  Composer --> Validator[Safety Agent checks wording]
  Validator -->|Unsafe| Critic[Clinical Critic LLM rewrite]
  Validator -->|Safe| finalizer[Finalizer appends disclaimers]
  
  Critic --> finalizer
  finalizer --> Persist[Log AgentRun trace & metrics]
```

## 2. Shared Types and In-Memory Execution
All parameters are managed in-memory to preserve the **Image Privacy Boundary**:
* `LocalVisualPipelineResult`: Captures severity grade, lesion counts, provider labels, confidence probability, and Dirichlet alpha evidence tensors.
* `SelectiveDeferralResult`: Dictates if a visual input should be skipped.
* `ConsensusCouncilResult`: Mapped timeline transitions, signal levels, and revision attempts.
