import csv

rows = list(csv.DictReader(open('journal_results_final_v5/07_results_compendium/RESULTS_COMPENDIUM_V5.csv')))

lines = [
    '# SKINAGENT AI RESULTS COMPENDIUM (V5 FINAL)',
    '',
    '**Audit Release:** V5 Final Evidence Package  ',
    '**Date:** 2026-09-15  ',
    '**Governing Principle:** Strict segregation between verified live empirical results and blocked documentary visual claims. Only VERIFIED claims are authorized for inclusion in the final journal manuscript.',
    '',
    '---',
    '',
    '## Complete Claims Registry',
    '',
    '| Claim ID | Component | Metric | Claimed Value | Confidence Interval | Stat Test & P-Value | Verification Status | Caveat |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |'
]

for r in rows:
    stat_str = f"{r['statistical_test']} (p={r['p_value']})" if r['p_value'] != 'N/A' else r['statistical_test']
    status_str = f"**`{r['status']}`**"
    lines.append(f"| **{r['claim_id']}** | {r['component']} | {r['metric']} | **{r['value']}** | {r['confidence_interval']} | {stat_str} | {status_str} | {r['caveat']} |")

ver_count = sum(1 for r in rows if r['status'] == 'VERIFIED')
blk_count = sum(1 for r in rows if r['status'] == 'BLOCKED')
cnf_count = sum(1 for r in rows if r['status'] == 'CONFLICT')

lines.extend([
    '',
    '---',
    '',
    '## Verification Summary',
    '',
    f"* **Total Claims Audited:** {len(rows)}",
    f"* **VERIFIED Live Claims:** {ver_count} (Authorized for Manuscript Results Section)",
    f"* **BLOCKED Documentary Claims:** {blk_count} (Missing Model Weights / Predictions — DO NOT CITE AS EMPIRICALLY VERIFIED)",
    f"* **CONFLICT Claims:** {cnf_count}",
    ''
])

with open('journal_results_final_v5/07_results_compendium/RESULTS_COMPENDIUM_V5.md', 'w') as f:
    f.write('\n'.join(lines) + '\n')

print(f"Successfully generated RESULTS_COMPENDIUM_V5.md with {len(rows)} claims ({ver_count} verified, {blk_count} blocked).")
