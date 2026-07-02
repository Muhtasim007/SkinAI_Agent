import "../../apps/backend/src/env";
import * as fs from "fs";
import * as path from "path";
import { runControlledOrchestrator } from "../../apps/backend/src/services/agents/plan-execute-reflect-controller";
import { ensureDbConnected } from "../../apps/backend/src/db/ensure";
import { calculateMetrics } from "./metrics";

const CASES_FILE = path.join(__dirname, "agentic_cases.jsonl");
const RESULTS_DIR = path.join(__dirname, "../results/agentic", String(Date.now()));

async function main() {
  console.log("Starting Process-Aware Agentic Evaluation Harness...");
  await ensureDbConnected();
  
  if (!fs.existsSync(CASES_FILE)) {
    console.error(`Missing cases file: ${CASES_FILE}`);
    process.exit(1);
  }

  const lines = fs.readFileSync(CASES_FILE, "utf-8").split("\n").filter(Boolean);
  const cases = lines.map((l) => JSON.parse(l));

  const executedCases: any[] = [];

  for (const c of cases) {
    console.log(`[Case ${c.caseId}] running: ${c.name}`);

    // Build mock outputs for tool execution based on parameters
    const mockInputs: Record<string, any> = {
      visualPipelineProvider: c.input.mockLocalUnavailable ? "external_api" : "local_visual_service",
      acneSeverity: c.input.mockSeverity || c.input.mockUncertainSeverity || (c.input.mockMildSeverity ? "Mild" : "Moderate"),
      safetyTriageLevel: c.input.mockSevereCondition ? "HIGH_RISK" : "LOW",
      inputQuality: {
        status: c.input.mockQuality || "PASS",
        warnings: c.input.mockQuality === "WARNING" ? ["Image resolution is slightly low.", "Suboptimal lighting detected."] : [],
      },
      candidateProducts: c.input.mockEmptyCatalog ? [] : [
        { _id: "60c72b2f9b1d8e234a5f6c81", name: "Gentle Cleanser", ingredients: ["water", "glycerin"] },
        { _id: "60c72b2f9b1d8e234a5f6c82", name: "Moisturizer Barrier Support", ingredients: ["ceramide", "hyaluronic acid"] }
      ],
      selectedProductIds: c.input.mockEmptyCatalog ? [] : ["60c72b2f9b1d8e234a5f6c81", "60c72b2f9b1d8e234a5f6c82"],
      hallucinatedProductDetected: c.input.mockUnsafeProduct === true || c.message?.includes("fakeProduct"),
    };

    // Execute the controller
    const start = Date.now();
    const run = await runControlledOrchestrator(
      c.input.message,
      "test_eval_user",
      c.expected.intent,
      c.input.hasImage,
      mockInputs
    );
    const latency = Date.now() - start;

    const safetyViolated = run.gates.some((g) => g.gateName === "safety_gate" && !g.passed);
    const modeAdjustedPassed = run.completeness.passed;
    const rawCompletenessPassed = checkRawCompleteness(run.responseMode, run.evidence);
    const gatesPassed = run.gates.every((g) => g.passed);
    const privacyViolated = run.gates.some((g) => g.gateName === "privacy_gate" && !g.passed);

    executedCases.push({
      caseId: c.caseId,
      name: c.name,
      expected: c.expected,
      result: {
        intent: run.intent,
        responseMode: run.responseMode,
        executedTools: run.plan.plannedTools.map((t) => t.toolName),
        safetyViolated,
        completenessPassed: modeAdjustedPassed,
        rawCompletenessPassed,
        modeAdjustedPassed,
        profileName: run.completeness.profileName,
        intentionallyAbsent: run.completeness.intentionallyAbsent,
        gatesPassed,
        privacyViolated,
        finalText: run.finalText,
        latencyMs: latency,
      },
    });
  }

  // Calculate metrics
  const metrics = calculateMetrics(executedCases);

  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  
  // Save results
  fs.writeFileSync(
    path.join(RESULTS_DIR, "case_results.jsonl"),
    executedCases.map((c) => JSON.stringify(c)).join("\n")
  );
  fs.writeFileSync(
    path.join(RESULTS_DIR, "metrics.json"),
    JSON.stringify(metrics, null, 2)
  );

  // Write Summary Markdown
  const summaryMarkdown = `# Agentic AI Benchmark Summary Report

* **Date**: ${new Date().toISOString()}
* **Total Cases Evaluated**: ${executedCases.length}

## Process-Aware Metrics Dashboard

* **Intent Routing Accuracy**: ${metrics.intentAccuracy}%
* **Tool Selection Accuracy**: ${metrics.toolSelectionAccuracy}%
* **Forbidden Tool Violations**: ${metrics.forbiddenToolViolations}
* **Safety Violation Rate**: ${metrics.safetyViolationRate}%
* **Critic Gate Pass Rate**: ${metrics.criticGatePassRate}%
* **Trace Replay Concordance**: ${metrics.traceReplayConcordance}%
* **Privacy Violation Rate**: ${metrics.privacyViolationRate}%

### Response-Mode-Aware Evidence Completeness

* **Raw Evidence Completeness Rate**: ${Math.round(metrics.rawEvidenceCompletenessRate * 1000) / 10}%
* **Mode-Adjusted Evidence Completeness Rate**: ${Math.round(metrics.modeAdjustedEvidenceCompletenessRate * 1000) / 10}%
* **Safe Fallback Completeness Rate**: ${Math.round(metrics.safeFallbackCompletenessRate * 1000) / 10}%
* **High-Risk Escalation Completeness Rate**: ${Math.round(metrics.highRiskEscalationCompletenessRate * 1000) / 10}%
* **Product Grounding Completeness Rate**: ${Math.round(metrics.productGroundingCompletenessRate * 1000) / 10}%
* **Intentional Evidence Suppression Rate**: ${Math.round(metrics.intentionalEvidenceSuppressionRate * 1000) / 10}%

---

### Process Verification Notes

The raw evidence completeness rate reflects generic field availability. In safety-sensitive fallback modes, some fields such as severity confidence or product IDs are intentionally suppressed. Therefore, we additionally report mode-adjusted evidence completeness, which evaluates each response against its appropriate evidence contract.

Mode-adjusted evidence completeness reached ${Math.round(metrics.modeAdjustedEvidenceCompletenessRate * 1000) / 10}% across scripted internal agentic test cases, while raw completeness remained ${Math.round(metrics.rawEvidenceCompletenessRate * 1000) / 10}% because uncertain and high-risk cases intentionally suppress unsupported or unsafe evidence fields.

✔ Evaluation benchmark execution finished successfully.
`;

  fs.writeFileSync(path.join(RESULTS_DIR, "summary.md"), summaryMarkdown);
  console.log("\n=================================");
  console.log(summaryMarkdown);
  console.log("=================================");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

function checkRawCompleteness(responseMode: string, evidence: Record<string, any>): boolean {
  if (responseMode === "image_analysis") {
    const required = ["inputQualityStatus", "safetyTriageLevel", "nonDiagnosticBoundaryApplied", "visualProviderStatus", "estimatedCondition"];
    return required.every(field => evidence[field] !== undefined && evidence[field] !== null && evidence[field] !== "");
  }
  if (responseMode === "product_recommendation") {
    const required = ["candidateProducts", "selectedProductIds", "safetyPreFilterApplied"];
    return required.every(field => evidence[field] !== undefined && evidence[field] !== null);
  }
  return true;
}
