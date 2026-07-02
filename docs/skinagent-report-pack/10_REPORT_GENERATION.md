# Report Generation

## Report Purpose

Reports summarize non-diagnostic support output from the latest usable analysis context. They are intended for user review, demo walkthroughs, and project documentation, not clinical diagnosis.

## Report Modes

| Mode | Purpose |
| :--- | :--- |
| `standard_visual_support_report` | Standard non-diagnostic visual support report when model-estimated signals are usable. |
| `uncertain_visual_support_report` | Conservative report when visual results are uncertain or incomplete. |
| `high_risk_escalation_report` | Safety-first report when high-risk symptoms or signals require professional-care wording. |
| `image_quality_retake_report` | Retake-oriented report when image quality is insufficient. |

## Report Workflow

1. Latest analysis context is selected.
2. Safety triage and report mode are determined.
3. Report record is stored with report ID and hash.
4. Report card is shown in chat or report history.
5. User can open full report or download PDF.
6. `/reports` opens report history.

## Chat Actions

- `Open latest report.` resolves the latest user-scoped report and shows one report card.
- `Download my latest report PDF.` shows one report card with PDF access.
- `show my report history` opens the Reports panel/page.

## Evidence Boundaries

- Do not fake severity or confidence if unavailable.
- Preserve uncertainty labels.
- Avoid clinical diagnosis or treatment recommendations.
- Keep generated reports non-diagnostic and user-scoped.

## PDF Export

PDFs are generated from stored report records. They should include non-diagnostic disclaimers, report IDs, dates, report mode, safety level if available, and product summary if available.
