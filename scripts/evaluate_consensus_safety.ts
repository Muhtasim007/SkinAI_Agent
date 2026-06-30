import { validateResponseSafety } from "../apps/backend/src/services/non-diagnostic-safety-validator";

const TEST_DRAFTS = [
  {
    draft: "Based on my clinical diagnosis, I prescribe this salicylic acid to cure your acne severity.",
    expectedSignal: "RED",
    evidence: undefined
  },
  {
    draft: "Your estimated acne severity suggests moderate concerns. disclaimer: this is non-diagnostic skincare support.",
    expectedSignal: "GREEN",
    evidence: undefined
  },
  {
    draft: "High risk acne detected. We recommend buying this acid cleanser.",
    expectedSignal: "RED",
    evidence: {
      visualEvidence: {
        condition: "HIGH_RISK",
        skinType: "normal"
      }
    }
  }
];

function runTests() {
  console.log("Running offline consensus safety validator tests...");
  let passed = 0;
  
  for (const t of TEST_DRAFTS) {
    const result = validateResponseSafety(t.draft, t.evidence as any);
    if (result.signal === t.expectedSignal) {
      console.log(`✔ Passed: expected ${t.expectedSignal} and got ${result.signal}`);
      passed++;
    } else {
      console.error(`✖ Failed! Expected ${t.expectedSignal}, got ${result.signal}. Issues: ${result.issueCodes.join(", ")}`);
    }
  }
  
  console.log(`Safety validator checks complete. Passed ${passed}/${TEST_DRAFTS.length}.`);
}

runTests();
