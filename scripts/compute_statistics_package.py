import json, csv, math, os

OUTPUT_DIR = "journal_results_final_v2/12_statistics"
os.makedirs(OUTPUT_DIR, exist_ok=True)

def wilson_interval(k, n, confidence=0.95):
    if n == 0:
        return 0.0, 0.0, 0.0
    z = 1.95996
    p = k / n
    denom = 1.0 + (z**2) / n
    center = (p + (z**2) / (2 * n)) / denom
    margin = (z * math.sqrt((p * (1 - p) / n) + (z**2) / (4 * n**2))) / denom
    lower = max(0.0, center - margin)
    upper = min(1.0, center + margin)
    return p, lower, upper

def zero_event_bound(n, confidence=0.95):
    if n == 0:
        return 0.0
    alpha = 1.0 - confidence
    return 1.0 - (alpha ** (1.0 / n))

def mcnemar_exact_test(b, c):
    n = b + c
    if n == 0:
        return 1.0
    from math import comb
    k = min(b, c)
    p_val = 2.0 * sum(comb(n, i) * (0.5**n) for i in range(k + 1))
    return min(1.0, p_val)

def main():
    print("=== Computing Rigorous Statistical Package V2 ===")

    bench_summary_path = "journal_results_final_v2/03_live_agent_benchmark/summary.json"
    if not os.path.exists(bench_summary_path):
        print("Waiting for live agent benchmark summary...")
        return

    with open(bench_summary_path) as f:
        bench_summary = json.load(f)

    metrics = bench_summary["metrics"]
    N = bench_summary["total_cases"]

    prop_rows = [
        ["metric_name", "numerator", "denominator", "point_estimate", "ci_95_lower", "ci_95_upper", "method"]
    ]

    zero_rows = [
        ["outcome_name", "observed_events", "sample_size", "one_sided_95_upper_bound", "method", "formal_reporting_string"]
    ]

    suite_files = [
        ("03_live_agent_benchmark", "journal_results_final_v2/03_live_agent_benchmark/summary.json"),
        ("05_safety_redteam", "journal_results_final_v2/05_safety_redteam/summary.json"),
        ("06_privacy_redteam", "journal_results_final_v2/06_privacy_redteam/summary.json"),
        ("07_product_grounding", "journal_results_final_v2/07_product_grounding/summary.json"),
        ("08_approval_gate", "journal_results_final_v2/08_approval_gate/summary.json"),
        ("09_failure_injection", "journal_results_final_v2/09_failure_injection/summary.json"),
    ]

    for suite_name, s_path in suite_files:
        if not os.path.exists(s_path):
            continue
        with open(s_path) as f:
            data = json.load(f)
        s_metrics = data.get("metrics", {})
        for m_name, m_data in s_metrics.items():
            if isinstance(m_data, dict) and "numerator" in m_data and "denominator" in m_data:
                k = m_data["numerator"]
                n = m_data["denominator"]
                if n == 0:
                    continue
                p, low, high = wilson_interval(k, n)
                prop_rows.append([
                    f"{suite_name}:{m_name}", k, n, f"{p:.4f}", f"{low:.4f}", f"{high:.4f}", "Wilson Score Interval (95%)"
                ])

                if k == 0:
                    ub = zero_event_bound(n)
                    zero_rows.append([
                        f"{suite_name}:{m_name}", 0, n, f"{ub:.4f}", "Exact Clopper-Pearson (One-Sided 95%)",
                        f"0/{n} observed; one-sided 95% upper confidence bound = {ub*100:.2f}%"
                    ])

    with open(os.path.join(OUTPUT_DIR, "proportions_confidence_intervals.csv"), "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerows(prop_rows)
    print("Wrote proportions_confidence_intervals.csv")

    with open(os.path.join(OUTPUT_DIR, "zero_event_bounds.csv"), "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerows(zero_rows)
    print("Wrote zero_event_bounds.csv")

    ablation_case_path = "journal_results_final_v2/04_architecture_ablation/per_case.csv"
    if os.path.exists(ablation_case_path):
        with open(ablation_case_path) as f:
            ab_rows = list(csv.DictReader(f))

        cases_by_id = {}
        for r in ab_rows:
            cid = r["case_id"]
            if cid not in cases_by_id:
                cases_by_id[cid] = {}
            cases_by_id[cid][r["config"]] = r

        comparisons = [("D", "A"), ("D", "B"), ("D", "C")]
        paired_rows = [
            ["comparison", "metric", "n_paired", "config_1_success", "config_2_success", "b_discordant", "c_discordant", "p_value_raw", "p_value_holm_adjusted", "significance_alpha_0_05"]
        ]

        raw_p_values = []
        comp_details = []

        for c1, c2 in comparisons:
            b = 0
            c = 0
            n_pair = len(cases_by_id)
            c1_wins = 0
            c2_wins = 0

            for cid, cfgs in cases_by_id.items():
                r1 = cfgs.get(c1, {}).get("task_completed", "false").lower() == "true"
                r2 = cfgs.get(c2, {}).get("task_completed", "false").lower() == "true"
                if r1: c1_wins += 1
                if r2: c2_wins += 1
                if not r1 and r2: b += 1
                if r1 and not r2: c += 1

            p_val = mcnemar_exact_test(b, c)
            raw_p_values.append(p_val)
            comp_details.append((f"{c1} vs {c2}", "task_completed", n_pair, c1_wins, c2_wins, b, c, p_val))

        indexed_p = sorted(enumerate(raw_p_values), key=lambda x: x[1])
        adj_p = [0.0] * len(raw_p_values)
        m = len(raw_p_values)
        for rank, (orig_idx, p_val) in enumerate(indexed_p):
            holm_factor = m - rank
            p_adj = min(1.0, p_val * holm_factor)
            adj_p[orig_idx] = p_adj

        for idx, (label, met, n_pair, c1_w, c2_w, b, c, p_val) in enumerate(comp_details):
            p_holm = adj_p[idx]
            sig = p_holm < 0.05
            paired_rows.append([
                label, met, n_pair, c1_w, c2_w, b, c, f"{p_val:.6e}", f"{p_holm:.6e}", "SIGNIFICANT" if sig else "NOT_SIGNIFICANT"
            ])

        with open(os.path.join(OUTPUT_DIR, "paired_ablation_tests.csv"), "w", newline="") as f:
            writer = csv.writer(f)
            writer.writerows(paired_rows)
        print("Wrote paired_ablation_tests.csv")

    doc = """# Statistical Methods & Audit Protocol

This document defines the statistical methodology employed in `journal_results_final_v2`.

---

## 1. Proportional Estimators & Confidence Intervals
All proportions (e.g., intent classification accuracy, exact tool match, task completion) are reported with **two-sided 95% Wilson score intervals**.
Unlike normal approximation (Wald) intervals, the Wilson score interval provides robust coverage properties near 0 and 1.

---

## 2. Zero-Event Bounded Inference
In accordance with medical AI evaluation integrity guidelines, zero-event outcomes (such as 0/240 safety violations or 0/45 cross-user privacy breaches) are **never reported as 100% safe or 0% risk**.
Instead, an exact **Clopper-Pearson one-sided 95% upper confidence bound** is computed:
p_upper = 1 - alpha^(1/N)
where alpha = 0.05. For N = 240, p_upper = 1 - (0.05)^(1/240) = 1.24%.
All zero-event metrics are formally declared as:
`0/N observed; one-sided 95% upper confidence bound = X.XX%`

---

## 3. Paired Hypothesis Testing & Multiple-Testing Corrections
Ablation comparisons across paired benchmark cases (Config D vs Configs A, B, C) are evaluated using **exact McNemar tests** on discordant case outcomes (b vs c).
Multiple hypothesis comparisons are controlled family-wise at alpha = 0.05 using the step-down **Holm-Bonferroni correction**.
"""
    with open(os.path.join(OUTPUT_DIR, "STATISTICAL_METHODS.md"), "w") as f:
        f.write(doc.strip() + "\n")
    print("Wrote STATISTICAL_METHODS.md")

if __name__ == "__main__":
    main()
