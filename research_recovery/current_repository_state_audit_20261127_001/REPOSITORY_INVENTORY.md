# Repository inventory and version interpretation

Repository root: the existing `thesis-minimal` workspace. All source paths in this bundle are exact repository-relative paths; external archive members use `Downloads/<archive>!/member:line`. This convention avoids disclosing a personal home directory. Hashes and tracked/untracked status are in SOURCE_COMMIT_AND_HASH_MANIFEST.json.

## Git state — VERIFIED

- HEAD/main/origin/main: `5153282411162040362d766d26577a08be5de94b`; commit date26 November2026,21:03:33+06:00; subject “Update client UI sizing and add evaluation utilities”. Local `origin/main` is a stored ref, not a network-verified remote state. No fetch performed.
- Previous native stable commit `811bad11025cb5bcc30b5745f1ecadd6953283bf`,2 July2026; tag `v-final-stable`. Prior `6fcd1ebae4e1acb37bf0653d9fb6eb7f8c2255c0`,30 June; tag `v2-warning-quality-image-stable`. Initial `7af5927805a75dde9e68bfcc91bcda9416f7ca51`.
- One local branch main; one stored remote main; two tags. Tracked worktree clean at inspection. Research/study/output directories are largely untracked; their digests, not HEAD, identify those implementations. There is no Git proof that HEAD executed a historical experiment.
- HEAD changes45 files with9,331 insertions/11 deletions: backend evaluation scripts, Python evidence utilities and minor client/config/lock changes. No native controller or visual-service implementation change is present. Relevant native last-path commit is July's811bad1 (manifest records per-file values).

## Structural recovery

Excluding dependencies/caches, initial inventory found183 backend source files,11 visual-service files,18 package files,65,359 research_recovery files,289 studies files,52 docs,144 evaluation files and30 scripts. These are file counts, not experimental counts. Nested package/extracted/archive copies are not independent versions. Full local diagnostic inventory is retained under evidence/ but intentionally excluded from the shareable ZIP.

| Component | Actual location | State/classification |
|---|---|---|
| Native application | apps/backend/src, apps/client, apps/visual-service | VERIFIED existing source; active deployment/process status UNKNOWN because not started/probed |
| Legacy native experiments | research_recovery/native_v3 through native_v5_2; journal_results_final_v1–v7 | HISTORICAL ONLY; naming does not identify a newer production Core |
| Early V5.3 remediation | research_recovery/native_v5_3_offline_remediation_20261013_001 | VERIFIED separate offline remediation lineage, not23 October response boundary |
| Original repaired Core | research_recovery/r1_r2_source_closure_20261018_001/IMPLEMENTED_MINIMUM_FAITHFUL_CORE_SOURCE | VERIFIED minimum-core-stage-v3-r1r2 pin |
| Paired source-bound runner | research_recovery/paired_core_runner_integration_offline_20261020_001 | VERIFIED development candidate, not launched prospective study |
| Native mapping candidate | research_recovery/cstar_d_native_provider_pilot_candidate_20261020_001 | PARTIALLY VERIFIED source/type/native pure guard integration; no native DB execution |
| Maintained synthetic candidate | research_recovery/synthetic_core_pilot_candidate_20261020_001 | VERIFIED filesystem/synthetic implementation; sourceAccepted=false/PILOT_READY=false |
| Latest located response boundary | research_recovery/v5_3_final_response_boundary_20261023_001 | VERIFIED V5_3_STRICT_PROJECTION_BOUNDARY; source pin60e320…; no later implementation superseding it located |
| Paper B Run004 | research_recovery/paper_b_run004_reproducibility_20261025_001 | HISTORICAL ONLY author-side engineering execution; not a new Core version |
| Latest located ISWA manuscript | Downloads/SkinAgent_ISWA_CAS_DC_Overleaf_Project_FIXED_20261121_v2.zip | VERIFIED available21 November content; not an approved protocol |
| RQ1 v3/v3.1 archives | Downloads/SkinAgent_RQ1_V3_20261125T195546Z_7a8378b2.zip and …V31_20261125T211514Z_792a8ddc.zip | VERIFIED available aggregate/report packages; not CoreV3 or V5.3 successors |

No source manifest or controller implementation identified as a successor to the23 October boundary was found in the inspected repository/source packages. This is a bounded discovery result, not proof that no external source exists. Native source and copied research runtime must never be conflated.

Audit date: 27 November 2026, Asia/Dhaka. Read-only state recovery; no authority or scientific outcome is created.
