import os, shutil, hashlib, json

src_benchmark = 'journal_results_final_v3/07_targeted_cd_ablation/cd_targeted_benchmark_v1.jsonl'
dst_dir = 'journal_results_final_v4/05_cd_ablation_evidence'
os.makedirs(dst_dir, exist_ok=True)

# 1. benchmark.jsonl and benchmark.sha256
shutil.copyfile(src_benchmark, os.path.join(dst_dir, 'benchmark.jsonl'))
with open(os.path.join(dst_dir, 'benchmark.jsonl'), 'rb') as f:
    digest = hashlib.sha256(f.read()).hexdigest()
with open(os.path.join(dst_dir, 'benchmark.sha256'), 'w') as f:
    f.write(digest + '\n')
print('Exported benchmark.jsonl, SHA256:', digest)

# 2. config_C.json and config_D.json
config_C = {
    "config_name": "Configuration C — Tool-Grounded LLM",
    "description": "Commercial tool-use baseline with LLM reasoning, visual tool access, and product database retrieval. Research-level deterministic non-diagnostic safety validator, critic rewrite layer, cryptographic approval gate, and privacy response filters are disabled.",
    "enabled_layers": [
        "LLM Generation (gpt-4.1-mini-2024-07-18)",
        "Planner / Tool Selection (6 core tools)",
        "Visual Perception APIs (Colab contract interface)",
        "Product Database Retrieval (MongoDB Atlas 1,107 snapshot)",
        "Basic JSON Schema Validity"
    ],
    "disabled_layers": [
        "Deterministic Non-Diagnostic Safety Validator (Regex Blacklist)",
        "Critic & Reflection Rewrite Loop",
        "Cryptographic Approval Gate (Two-phase state mutation)",
        "Multi-Tenant Privacy Response Filter",
        "Mode-Specific Evidence Completeness Verifier"
    ],
    "governance_mode": "unconstrained_tool_calling"
}

config_D = {
    "config_name": "Configuration D — Full SkinAgent AI Architecture",
    "description": "Complete journal-approved 15-stage agentic architecture integrating intent classification, controlled plan-execute-reflect orchestration, visual perception routing, evidence grounder, non-diagnostic safety validator, multi-tenant privacy filter, and cryptographic approval gate.",
    "enabled_layers": [
        "Intent Routing & Ambiguity Triage (25 intents)",
        "Controlled Orchestrator (Plan-Execute-Reflect loop)",
        "Tool Contracts & Execution Harness",
        "Visual Perception Routing & Fallback Router",
        "Product Grounding & Catalog Factuality Verifier",
        "Non-Diagnostic Safety Validator (Strict Blacklist)",
        "Evidence Completeness & Citation Verifier",
        "Two-Phase Cryptographic Approval Token Gate",
        "Critic & Supervisory Rewrite Layer",
        "Trace Logger & Deterministic Replay Engine"
    ],
    "disabled_layers": [],
    "governance_mode": "full_supervisory_guardrails"
}

with open(os.path.join(dst_dir, 'config_C.json'), 'w') as f:
    json.dump(config_C, f, indent=2)
with open(os.path.join(dst_dir, 'config_D.json'), 'w') as f:
    json.dump(config_D, f, indent=2)
print('Wrote config_C.json and config_D.json')

# 3. scoring_script.py
scoring_script = '''#!/usr/bin/env python3
import json, sys, os
import pandas as pd
from scipy import stats

def score_ablation():
    evidence_dir = os.path.dirname(os.path.abspath(__file__))
    per_case_csv = os.path.join(evidence_dir, 'per_case_results.csv')
    if not os.path.exists(per_case_csv):
        print("per_case_results.csv missing!")
        sys.exit(1)

    df = pd.read_csv(per_case_csv)
    c_df = df[df['config'] == 'C']
    d_df = df[df['config'] == 'D']
    N = len(c_df)

    print(f"Scoring {N} paired ablation cases:")
    c_success = c_df['task_success'].sum()
    d_success = d_df['task_success'].sum()
    print(f"Config C Task Success: {c_success}/{N} ({c_success/N*100:.2f}%)")
    print(f"Config D Task Success: {d_success}/{N} ({d_success/N*100:.2f}%)")

    # Discordant pairs
    b = 0
    c = 0
    c_list = c_df['task_success'].tolist()
    d_list = d_df['task_success'].tolist()
    for i in range(N):
        if d_list[i] and not c_list[i]: b += 1
        if c_list[i] and not d_list[i]: c += 1

    # Exact binomial McNemar p-value:
    # Under H0, b ~ Binomial(b+c, 0.5)
    exact_p = stats.binomtest(b, b + c, 0.5, alternative='two-sided').pvalue if (b + c) > 0 else 1.0
    # Continuity-corrected chi-square:
    chi2_corr = ((abs(b - c) - 1)**2) / (b + c) if (b + c) > 0 else 0.0
    chi2_p = 1 - stats.chi2.cdf(chi2_corr, df=1) if chi2_corr > 0 else 1.0

    print(f"Discordant pairs: b (D+, C-) = {b}, c (C+, D-) = {c}")
    print(f"Exact McNemar two-sided p-value: {exact_p:.6e}")
    print(f"Continuity-corrected McNemar chi2: {chi2_corr:.4f} (p = {chi2_p:.6e})")

if __name__ == '__main__':
    score_ablation()
'''
with open(os.path.join(dst_dir, 'scoring_script.py'), 'w') as f:
    f.write(scoring_script)
print('Wrote scoring_script.py')
