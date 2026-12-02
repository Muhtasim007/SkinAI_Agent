# RQ1 visual modules and CIOS

**Genuine local inference: UNIMPLEMENTED in the inspected service. Authenticated historical replay: BLOCKED.** No weights loaded, models imported/executed, images opened, protected dataset scanned, environment values read or remote endpoint contacted.

| Component | Classification | Source-grounded result |
|---|---|---|
| Local checkpoint loading | UNIMPLEMENTED | `apps/visual-service/model_loader.py:4–14` checks path existence only; no state_dict/load/eval/preprocessing/hash binding |
| Local severity | UNIMPLEMENTED genuine image inference | `apps/visual-service/severity_classifier.py:5–29` ignores image bytes and uses constant evidence[0.5,3.5,0.1,0]; real Dirichlet arithmetic does not make image inference genuine |
| Local lesion counts | UNIMPLEMENTED | `apps/visual-service/yolo_lesion_detector.py:3–17` ignores image bytes and returns all zeros when paths exist |
| Endpoint success/uncertainty | PARTIALLY VERIFIED | `apps/visual-service/main.py:16–58` missing paths abstain; paths present allow placeholder success and unconditional shouldAbstain=false despite calculated uncertainty |
| Local type/condition | MISSING genuine classifiers in this service | Router assigns acne/oily to local branch; orchestrator additionally maps non-uncertain local severity to acne/oily. `apps/backend/src/services/visual/visual-pipeline-router.ts:157–177`; `apps/backend/src/services/agent-orchestrator.ts:374–385` |
| External skin type/condition/severity | PARTIALLY VERIFIED client paths only | `apps/backend/src/services/skin-apis.ts:122–199` performs multipart calls/routing; retained schema strings and endpoint URLs do not prove current checkpoint/service availability or actual predictions |
| Image validation/preprocessing | PARTIALLY VERIFIED | Native quality metadata/warning logic exists; service only image.read then placeholder functions. The selected inference input size/color/normalization/weight lineage is not bound. `apps/backend/src/routes/chat.ts:430–449`; `apps/backend/src/services/visual/local-visual-service-client.ts:12–34` |
| Skin type historical predictions | HISTORICAL ONLY |592 retained predictions/526 correct; arithmetic accuracy0.8885135/macroF1≈0.8924323, not authenticated checkpoint replay. `studies/skinagent_recovery_20260930/release/CLAIM_TO_EVIDENCE_MAP.csv:45–46`; `Downloads/SkinAgent_ISWA_CAS_DC_Overleaf_Project_FIXED_20261121_v2.zip!/current_body.tex:204` (member SHA-256 `173a18a563e27fa4d7c149bec22036ea268dd56ea079809b171a00ac7285462b`) |
| Condition historical evidence | BLOCKED | Named final manifest and3 seed exports have0 observations; checkpoint SHA null. `studies/skinagent_recovery_20260930/manifests/DATA_AND_MODEL_MANIFESTS/condition.json:1–11`; `Downloads/SkinAgent_ISWA_CAS_DC_Overleaf_Project_FIXED_20261121_v2.zip!/current_body.tex:74` (member SHA-256 `173a18a563e27fa4d7c149bec22036ea268dd56ea079809b171a00ac7285462b`) |
| CIOS historical evidence | BLOCKED |292 membership rows,0 final predictions,13 recorded label conflicts, checkpoint SHA null. Aggregate247/292 is record arithmetic, not clinical validation. `studies/skinagent_recovery_20260930/manifests/DATA_AND_MODEL_MANIFESTS/cios.json:1–9`; `Downloads/SkinAgent_ISWA_CAS_DC_Overleaf_Project_FIXED_20261121_v2.zip!/current_body.tex:206` (member SHA-256 `173a18a563e27fa4d7c149bec22036ea268dd56ea079809b171a00ac7285462b`) |
| Unlinked checkpoint candidate | HISTORICAL ONLY | A saved best_cnn inspection reports unresolved association/no historical hash; file presence cannot authenticate selected visual model. `studies/skinagent_recovery_20260930/recovery/UNLINKED_CHECKPOINT_INSPECTION.json:1–12` |

## CIOS decision retained; exact lineage conflict

Latest located ISWA manuscript states count-derived ordinal support with0–4,5–19,20–49,≥50; this is the selected scientific target, not clinical grading. `Downloads/SkinAgent_ISWA_CAS_DC_Overleaf_Project_FIXED_20261121_v2.zip!/current_body.tex:82` (member SHA-256 `173a18a563e27fa4d7c149bec22036ea268dd56ea079809b171a00ac7285462b`). Available authentic ENSEMBLE_84_59.ipynb SHA`ca828914a8aa9093a56d143adf63db4da74d096032485b9d70f3ca2632fb898e`, code cell1 source lines565–571 and cell2 lines77–86, uses≤5/≤20/≤50/>50. Thus exactly5,20,50 map differently. Source and original file availability were checked; no notebook execution. `CHECKS/CIOS_SOURCE_CONFLICT.json` records this mismatch.

Do not repair by changing labels/cutpoints after results or switching to the separate thesis CG-HAF result. Required evidence is the actual selected CIOS detector/checkpoint/fusion/count export/preprocessing and label manifest that supports the current stated bands; until bound, implementation-to-manuscript identity is **BLOCKED**. No trained architecture redesign is proposed by this audit.

## New25 November data preparation — not new visual performance

V3.1 archive passes ZIP CRC; aggregate report hashes are checked in CHECKS. Its reported source snapshot contains14,181 images; retained8,711 comprise8,141 train variants and285 representatives each for validation/test;2,482 quarantine. It reports1,896 eligible source-proxy groups and1,845 constraint clusters. Actual14,181 images were not opened or rescanned here; copied-image checksum claims are archive reports, not this audit's direct materialization verification.

Zero supplied reviewers, zero completed two-vote reviews;1,252 actionable edges unresolved. Filename/dHash groups are proxies, not verified subject identity. No source/subject metadata coverage, no subject independence, historical-image contamination remains; training_authorized=false. Retrospective partition repairs cannot make the old data untouched independent tests. All counts concern skin-type data preparation, not condition/CIOS prediction recovery. Evidence: `Downloads/SkinAgent_RQ1_V31_20261125T211514Z_792a8ddc.zip!/00_summary.json`, `/05_review_summary.json`; hashes/member provenance in CHECKS/EXTERNAL_NEWER_ARTIFACTS.json.

Audit date: 27 November 2026, Asia/Dhaka. Read-only state recovery; no authority or scientific outcome is created.
