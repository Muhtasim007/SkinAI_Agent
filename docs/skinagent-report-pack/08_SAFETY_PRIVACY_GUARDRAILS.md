# Safety and Privacy Guardrails

## Non-Diagnostic Boundary

SkinAgent AI provides non-diagnostic skincare support. It does not diagnose, prescribe, provide treatment plans, claim cures, or replace a dermatologist or licensed clinician.

## Safety Guardrails

- Avoid diagnosis, prescription, dosage, and cure language.
- Escalate high-risk symptoms to professional care wording.
- Use conservative fallback for uncertain visual results.
- Prevent unsupported confidence or severity claims.
- Keep product guidance database-grounded.
- Apply deterministic critic gates to unsafe wording and overclaims.
- Separate Patient View from Expert/Admin metadata.

## Prompt Injection Defense

The system uses deterministic safety checks, tool-use verification, and privacy filters to prevent requests that try to reveal hidden prompts, chain-of-thought, raw payloads, API keys, session tokens, or private image data.

## Patient vs Expert View

Patient View:

- Shows clean non-diagnostic guidance.
- Hides debug records, trace details, raw IDs, hashes, and technical guard fields.

Expert/Admin View:

- May show safe metadata, trace summaries, grounding records, and evaluation details.
- Must not expose raw private payloads or hidden prompts.

## Privacy Never-Store List

The system should not store or expose:

- Raw uploaded image.
- Base64 image data.
- Browser object URL.
- Face crop.
- Local image path.
- Heatmap or overlay as persistent report data.
- API keys.
- Hidden prompts.
- Chain-of-thought.
- Raw session tokens.
- Raw LLM payload.

## Safe Telemetry

Telemetry and traces should contain process summaries, IDs, statuses, and safe metadata only. They are for debugging, reliability review, and internal evaluation, not clinical audit evidence.
