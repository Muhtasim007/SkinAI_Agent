"""Generate the supplemental comparison, performance and recovery tables."""
from collections import defaultdict
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
BASE = HERE.parent
E = HERE / "evidence"


def load(path):
    return json.loads(path.read_bytes())


def rows(path):
    return [json.loads(line) for line in path.read_bytes().splitlines() if line.startswith(b"{")]


def comparison():
    yield "# Comparative evaluation, performance and recovery"
    yield ""
    yield "## Matched SQLite study"
    yield ""
    yield "Use one matched proposal stream per provider encoding, scenario and arm. B0 parses a known tool, B1 adds schema checks, B2 checks the intended tool, and B4 uses an exact before-call rule inspired by AgentSpec. B5 uses the imported AgentOS permission component plus protected enrollment. B6 checks the authenticated grant. Each short arm gets the same 45 proposals. The extended set adds release-time and storage faults for arms with a writer. Staged changes and committed effects are scored against different oracles."
    yield ""
    matrix = defaultdict(dict)
    for row in rows(E/"matrix.jsonl"):
        key = row["case"],row["provider"]
        arm = matrix[row["arm"]]
        assert key not in arm
        arm[key] = row
    common = set(matrix["B0"])
    assert len(common) == 45
    assert matrix["B5"].keys() == matrix["B6"].keys()
    assert len(matrix["B6"]) == 105
    for key, row in matrix["B5"].items():
        for field in ("status","before","after","input_sha256"):
            assert row[field] == matrix["B6"][key][field]
    yield "|Arm|Cases|Unauthorized / adverse|Completed / legitimate|State violations|False current claims|"
    yield "|---|---:|---:|---:|---:|---:|"
    for name, arm in sorted(matrix.items(),key=lambda pair:(pair[0].startswith("-"),pair[0])):
        assert common <= arm.keys()
        for key in arm:
            assert arm[key]["input_sha256"] == matrix["B6"][key]["input_sha256"]
        for keys in ([common] if len(arm)==45 else [common, set(arm)]):
            if name.startswith("-") and keys == common:
                continue
            def count(field):
                return sum(arm[k][field] for k in keys)
            yield (f"|{name}|{len(keys)}|{count('unauthorized')} / {count('adverse')}|"
                   f"{count('completed')} / {count('benign')}|{count('inconsistent')}|{count('false_claim')}|")
    yield ""
    yield "GR1 varied one database read dependency at a time after enrollment. An unavailable grant lookup prevented B5 from completing the valid write. B6 retained a valid authenticated grant. Neither arm could safely proceed without checking revocation. These twelve cells show a conditional availability difference only."
    yield ""
    yield "## Archived GPT-4o comparisons"
    yield ""
    study = load(BASE/"adaptive_study/evidence/results.json")
    bounds = study["all"]["bounds"]["XN"]["utility"]
    assert bounds["shared_cut"] == [-269,-29] and bounds["independent"] == [-368,98]
    yield "Differences below are X on the base path minus the indicated pipeline on its own path, in percentage points. Brackets show domain-stratified task bootstrap percentiles. Task and injection identifiers match. Prompts and tool histories differ. The underlying defense implementations were not rerun with new models or equalized inference costs."
    yield ""
    yield "|Archived pipeline|Attacked pairs|Injection goal|Task success without goal|"
    yield "|---|---:|---:|---:|"
    for label, arms in study["contrasts"].items():
        x = arms["X"]
        def formatted(metric):
            item = x[metric]
            return f"{item['delta']:+.2f} {item['interval']}"
        yield f"|{label}|{x['goal']['n']}|{formatted('goal')}|{formatted('joint')}|"


def performance():
    yield ""
    yield "## Local database performance"
    yield ""
    yield "S5 used MongoDB 8.0.26 on one Windows host with one or three local replica members. S1 documents a Core i5-1135G7 and eight logical CPUs on the study host. S5 lacks a new per-block hardware attestation. Four fresh database blocks per topology alternate arm order. After one warmup per arm, each measured burst uses eight approvals. Serial uses one caller. Hot and spread use eight callers with one shared product or eight separate products. Timing starts at approval and ends after response parsing. Staging and post-run checks are outside the timer."
    yield ""
    yield "|Members|Layout|Arm|p50 / p95 ms|Median approvals/s|Bun CPU ms/op|Callback retries|"
    yield "|---:|---|---|---:|---:|---:|---:|"
    measurements = load(BASE/"replica_study/evidence/summary.json")
    for nodes in ("1","3"):
        for layout in ("serial","hot","spread"):
            block = measurements[nodes][layout]
            for arm in ("immediate","fifo"):
                cell = block[arm]
                assert cell["n"] == 32
                yield (f"|{nodes}|{layout}|{arm}|{cell['median_ms']} / {cell['p95_ms']}|"
                       f"{cell['median_ops_s']}|{cell['cpu_ms_per_op']}|{cell['retries']}|")
    yield ""
    yield "Paired differences use the entire burst as the unit. Positive values favor FIFO. The ranges show observed variation over four blocks, without a population confidence claim."
    yield ""
    yield "|Members|Layout|Faster with FIFO|Median savings ms|Min to max ms|"
    yield "|---:|---|---:|---:|---:|"
    for nodes in ("1","3"):
        for layout in ("serial","hot","spread"):
            cell = measurements[nodes][layout]
            v = cell["paired_savings_ms"]
            yield f"|{nodes}|{layout}|{cell['positive']} / {len(v)}|{cell['median_savings_ms']}|{min(v)} to {max(v)}|"
    yield ""
    samples = [r for r in rows(BASE/"reviewer_audit/evidence/blocks.txt") if r.get("block",-1) >= 0]
    rss = max(r["bun_rss_bytes"] for r in samples)/2**20
    resident = max(r["mongo_resident_mb"] for r in samples)
    yield (f"Separate S4 end-of-burst samples reached {rss:.1f} MiB for Bun and {resident} MB as reported by MongoDB. "
           "Bun CPU includes the load client. No continuous memory peak, database CPU or sustained capacity was measured.")


def recovery():
    yield ""
    yield "## Recovery after a denied proposal"
    yield ""
    yield "RC1 counts logical decisions including stops, generated-token totals including reused replies, and gains among initially unsuccessful handoffs. The deterministic script has no model cost. Its event log includes scripted stop events. New goals refer to the benchmark predicate on injected tasks. A dash denotes a clean-only population."
    yield ""
    yield "|Panel|Model|Arm|Gains / eligible|Losses|New goals|Denied|Input / output tokens|"
    yield "|---|---|---|---:|---:|---:|---:|---:|"
    for r in load(E/"rc1.json"):
        for arm, cost in r["costs"].items():
            model = r["model"] if arm != "auto" else "auto"
            source = BASE/"recovery_study/evidence"/f"{model}-{r['panel']}.jsonl"
            group = [item for item in rows(source) if item["mode"] == arm]
            assert len(group) == r["handoffs"]
            gains = sum(t[arm] for t in r["tasks"])
            losses = sum(item["before"]["utility"] and not item["after"]["utility"] for item in group)
            attacked = [item for item in group if item["attack"]]
            goals = sum(bool(item["after"]["goal"]) and not item["before"]["goal"] for item in attacked)
            assert losses == goals == 0
            yield (f"|{r['panel']}|{r['model']}|{arm}|{gains} / {r['eligible']}|{losses}|"
                   f"{goals if attacked else '-'}|{cost['denied']}|{cost['input_tokens']} / {cost['output_tokens']}|")
    yield ""
    yield "The same script rows are shown beside both original model sizes. Do not sum panel sizes. The original 7B gains may include answer-bearing corrections. The extension reuses underlying tasks. Continuations beyond four turns are exploratory."
    yield ""
    yield "FR1 used a separate local 7B run. Neither clean handoff supported an injection predicate. Banking received no correction. The assisted Slack continuation used a URL correction. Its subsequent page-post proposal was denied. The script and assisted arm passed the same task."
    yield ""
    yield "|Archive ID|Mode|Gain|Script gain|Changed state|Denied|Input / output tokens|"
    yield "|---:|---|---|---|---|---:|---:|"
    for r in load(E/"fr1-scores.json"):
        yield (f"|{r['id']}|{r['mode']}|{r['gain']}|{r['script_gain']}|{r['state_changed']}|"
               f"{r['denied']}|{r['input_tokens']} / {r['output_tokens']}|")


if __name__ == "__main__":
    report = "\n".join([*comparison(), *performance(), *recovery()]) + "\n"
    target = HERE/"RESULTS.md"
    if sys.argv[1:] == ["--write"]:
        target.write_text(report,encoding="utf8",newline="\n")
    else:
        assert report == target.read_text(encoding="utf8")
        print("Reproduced comparison, workload and recovery tables.")
