# Trace Replay and Drift Detection

> Consolidated report-ready context: [docs/skinagent-report-pack/04_AGENT_ROLES_AND_RESPONSIBILITIES.md](skinagent-report-pack/04_AGENT_ROLES_AND_RESPONSIBILITIES.md), [docs/skinagent-report-pack/05_AGENTIC_AI_CONTRIBUTION.md](skinagent-report-pack/05_AGENTIC_AI_CONTRIBUTION.md), and [docs/skinagent-report-pack/12_EVALUATION_RESULTS.md](skinagent-report-pack/12_EVALUATION_RESULTS.md).

Allows deterministic replay of a saved agent run using only structured non-PII logs.

## Replay Verification Items

* Intent classification match
* Planned vs executed tool sequences
* Schema validity of tool arguments
* Safety triage matching
* Critic gates concordance score

## API Endpoint

Admins can trigger trajectory checking via:
```text
GET /api/agent-replay/:traceId
```
This returns concordance scores and maps any drift detected.
