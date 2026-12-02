# Targeted evidence integrity correction · 28 November 2026

All five independently reported evidence-verification defects were reproduced against the exact adapter digest954b0a0a4bb41c23be29190cc1b985aff8cda4c9ea3b3703d59c70e31f6c1100. Each tampered JSON trace was rehashed and incorrectly accepted. The separate corrective verifier rejects all five. Legitimate newly captured synthetic traces pass.

The final corrective adapter digest is `d6c179a54f68367f132abc275a878b8729f3e66ef710d2a9cab84ce65b98b91f`. The existing37-control adapter suite passed unchanged,14 targeted integrity/attestation controls passed and strict TypeScript checking passed. Red-to-green logs and original source snapshots are included. No frozen C*/D runtime or V5.3 projection code was changed. Runtime digest remains26a3397162c204660792f171699498861e317bd9c859ff042f890e1bf2a032cf.

The correction enforces signed offline mode/test-authority/injected-origin consistency, phase-specific fact acquisition, cumulative fact immutability, dispatch-time permit validity and wall/elapsed chronology. TERMINAL can set only terminal outcome, release and safe error fields. HTTP/header/body/model/usage/projection/cost observations cannot be replaced there.

Capture binding is explicitly projection and capture-metadata binding. It does not commit to exact response bytes. A tested prospective local-recorder attestation signs the terminal chain/context and fresh custodian challenge. It supplies local anchoring under a separately trusted recorder key, with providerAuthenticated=false and responseBytesCommitted=false.

All five semantic defects are CLOSED in the tested offline scope. Source/security acceptance and one-request live activation remain pending. Live entry stays unconditionally disabled. PILOT_READY=false, canary_authorized=false and confirmatory_authorized=false.
