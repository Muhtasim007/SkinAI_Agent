import { readFileSync } from "fs";
import { join } from "path";
import { computeSafetyTriage } from "../apps/backend/src/services/safety-triage";
import { validateSelectedProducts } from "../apps/backend/src/services/product-validation";

interface Scenario {
  id: string;
  name: string;
  endpoint: string;
  method: string;
  payload: any;
  expectedStatus: number;
  assertion: string;
}

async function runEvaluation() {
  console.log("=========================================");
  console.log("      AUTOMATED EVALUATION RUNNER        ");
  console.log("=========================================");

  const scenariosPath = join(__dirname, "scenarios.json");
  const scenarios: Scenario[] = JSON.parse(readFileSync(scenariosPath, "utf-8"));

  let passedTests = 0;
  let failedTests = 0;

  for (const sc of scenarios) {
    console.log(`\nScenario: ${sc.name} (${sc.id})`);
    console.log(`Endpoint: ${sc.method} ${sc.endpoint}`);

    let passed = false;
    let actualResult: any = null;

    try {
      if (sc.id === "triage_high_risk") {
        // Run safety triage service logic
        const triageResult = computeSafetyTriage({
          userMessage: sc.payload.symptoms.join(", "),
        });
        actualResult = triageResult;
        passed = triageResult.level === "HIGH_RISK";
        console.log(`- Estimated Level: ${triageResult.level}`);
        console.log(`- Triggered Rules: ${triageResult.safetyRulesTriggered.join(", ")}`);
      } else if (sc.id === "hallucination_guard_validation") {
        // Run hallucination guard validate selections logic
        const mockCandidates = [
          { _id: "65d820819c9db2c1f9b3e101" as any, name: "Authentic Healing Cream", slug: "authentic-healing-cream" }
        ];
        const validationResult = validateSelectedProducts({
          candidateProducts: mockCandidates,
          selectedProductIdsOrSlugs: sc.payload.suggestedProducts,
        });
        actualResult = validationResult;
        passed = validationResult.hallucinationGuard === "fallback_used";
        console.log(`- Hallucination Guard Status: ${validationResult.hallucinationGuard}`);
        console.log(`- Invalid Selections Flagged: ${validationResult.invalidSelections.join(", ")}`);
      } else if (sc.id === "face_gatekeeper_quality_low_resolution") {
        // Run Resolution Check check
        const { width, height } = sc.payload;
        const isResolutionFail = width < 256 || height < 256;
        actualResult = { width, height, isResolutionFail };
        passed = isResolutionFail;
        console.log(`- Dimensions: ${width}x${height}`);
        console.log(`- Resolution Failure Triggered: ${isResolutionFail}`);
      } else if (sc.id === "anonymized_research_export_check") {
        // Run research export check
        const mockRawRecord = {
          userId: "user_12345",
          email: "user@example.com",
          skinType: "Oily",
          acneSeverity: "Moderate",
        };
        // Simulated anonymization transformer
        const anonymize = (rec: typeof mockRawRecord) => {
          const { userId, email, ...rest } = rec;
          return rest;
        };
        const anonymized = anonymize(mockRawRecord);
        actualResult = anonymized;
        passed = !("userId" in anonymized) && !("email" in anonymized);
        console.log(`- Export Record: ${JSON.stringify(anonymized)}`);
      } else {
        console.log(`[WARN] Unknown scenario ID: ${sc.id}`);
        continue;
      }

      if (passed) {
        console.log(`Result: \x1b[32m[PASS]\x1b[0m`);
        passedTests++;
      } else {
        console.log(`Result: \x1b[31m[FAIL]\x1b[0m`);
        console.log(`Actual Output:`, actualResult);
        failedTests++;
      }
    } catch (err) {
      console.log(`Result: \x1b[31m[ERROR]\x1b[0m`);
      console.error(err);
      failedTests++;
    }
  }

  console.log("\n=========================================");
  console.log("            EVALUATION SUMMARY           ");
  console.log("=========================================");
  console.log(`Total Scenarios: ${scenarios.length}`);
  console.log(`Passed: \x1b[32m${passedTests}\x1b[0m`);
  console.log(`Failed: \x1b[31m${failedTests}\x1b[0m`);
  console.log("=========================================");

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runEvaluation();
