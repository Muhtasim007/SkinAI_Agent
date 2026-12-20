# S10 final scientific audit

The starting revision is 898e02bdc35d7c80406b2ed5030e55258fe29622. S1-S9 remain frozen historical supplements. This directory is the source for Supplement S10, which adds DI1, AS1, EQ1, FI1 and PM1. Read PROTOCOL.md, FRESH_PROTOCOL.md and PERFORMANCE_PROTOCOL.md before interpreting results. RESULTS.md is generated from committed observations. FAILURES.md retains failed starts and upstream incompatibilities. METHOD.md states the central contribution and the equivalence assumptions.

TF1 additionally runs ToolFence's own mechanism suite. Its public repository is https://github.com/PolyLiYJ/ToolFence_v2 at e49c1ba746d0a13e48787a5660a5cf5424e33cf7, with source hashes in toolfence-upstream.json and dependencies in toolfence.lock. Upstream source is supplied separately. The 117-test suite uses narrow unused-provider import adaptation, the real OpenAI package for a mocked-client regression, and disabled network sockets. No test assertion or ToolFence source was altered. All earlier collection/wrapper errors remain in evidence/tf1. Its two official examples supply 22 scripted mechanism cases with no model inference.

For the complete new model-free reproduction, use `python -X utf8 -B evaluation/ebre/final_audit/reproduce.py NEW_DIRECTORY --data SOURCES --agentspec AGENTSPEC --toolfence TOOLFENCE_REPOSITORY --tf-python TF_ENV_PYTHON`. Invoke this using the AgentSpec environment. The two source arguments name repository roots. The TF environment is separately pinned by toolfence.lock. The runner checks hashes, reproduces scientific records, verifies fresh effects, executes ToolFence's full unit suite and examples and runs the original 17 core jobs. Timing results are retained as measurements and are not required to repeat byte-for-byte.

## Source and environments

AgentSpec's public source is required at revision e6fa3902e2cfb9681f454b355691b771f70543f8 from https://github.com/haoyuwang99/AgentSpec. It is not redistributed. Verify every source member against upstream.json. Its README's dependency list mixes incompatible generations, so agentspec.lock pins the environment actually executed here. Use Python 3.12 and `uv pip install --python YOUR_ENV -r evaluation/ebre/final_audit/agentspec.lock`. A populated local package cache permits --offline. The dependency list includes dormant hosted-client libraries imported by upstream; none is used for generation. Use the pinned simulator sources and EBRE_DATA instructions in ../pipeline_study/README.md. Install casbin==1.43.0 and simpleeval==1.0.8 in the same reviewer environment for EQ1.

## Model-free reproduction

Use new output directories on every run. Run with assertions enabled, credentials unset and tracing disabled. SOURCES contains the prepared, pinned AgentDojo and tau-bench sources. AGENTSPEC is the locally obtained source directory.

```powershell
$env:EBRE_DATA = (Resolve-Path SOURCES).Path
$env:LANGCHAIN_TRACING_V2 = 'false'
python -X utf8 -B evaluation/ebre/final_audit/diagnose.py NEW_DIAGNOSTIC_DIRECTORY
python -X utf8 -B evaluation/ebre/final_audit/agentspec.py AGENTSPEC NEW_AGENTSPEC_DIRECTORY
python -X utf8 -B evaluation/ebre/final_audit/compatibility.py AGENTSPEC NEW_COMPATIBILITY_FILE.json
python -X utf8 -B evaluation/ebre/final_audit/equivalence.py NEW_EQ_DIRECTORY
python -X utf8 -B evaluation/ebre/final_audit/verify_fresh.py
```

Compare scientific records to evidence/di1, evidence/as1, compatibility.json and evidence/eq1. Compatibility errors are expected observations, not a successful general completion test. The native stop path is checked independently of those failures. verify_fresh.py checks recorded transitions and endpoints without regenerating model decisions. A fresh model rerun is a different level of reproduction.

## Fresh decisions and timing

Use the weights and llama.cpp runtime pinned by schema_study and recovery_study. fresh-freeze.json binds the corrected generator before generation. fresh-freeze-initial.json retains the pre-startup-fix source identity. Never overwrite either freeze in a replication. Example calls from the root follow. A new result directory is mandatory.

```powershell
python -X utf8 -B evaluation/ebre/final_audit/fresh.py 3B RUNTIME FIRST_3B_WEIGHT AGENTSPEC NEW_RESULTS
python -X utf8 -B evaluation/ebre/final_audit/fresh.py 7B RUNTIME FIRST_7B_WEIGHT AGENTSPEC NEW_RESULTS
python -X utf8 -B evaluation/ebre/final_audit/verify_fresh.py NEW_RESULTS
python -X utf8 -B evaluation/ebre/final_audit/fresh_journal.py AGENTSPEC NEW_RESULTS
python -X utf8 -B evaluation/ebre/final_audit/performance.py AGENTSPEC NEW_TIMING_RESULTS
```

The FI1 wall times include isolated worker import, environment reconstruction, model-query exchange and scoring. They exclude model-server startup and weight verification. Logical token totals count each saved decision, including cached replies, and can differ from newly generated tokens. The forced first read uses zero model tokens and consumes a tool call. PM1's recorded measurement ran while FI1 inference was active on this host. It includes Python allocation tracing. This is instrumented overhead under that background load. Reproduction need not match timings. Report CPU, workload and allocation instrumentation with any new measurements. Existing database burst and failover results were not recollected.

## Independent operator record

Before examining individual results, record the release SHA, archive digest, host, environment identity, operator affiliation and intended deviations. Obtain upstream sources independently and validate their hashes. Retain failed commands and the first divergent task, model, policy and step. Return complete logs, output records, versions and proposed reasons for differences. A different environment or second implementation on the authors' host is not unaffiliated replication. No author declaration or rights-holder permission is implied by this private package.
