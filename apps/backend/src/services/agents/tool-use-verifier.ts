import type { AgentToolName, ToolUseVerificationResult } from "./tool-contracts";
import { TOOL_REGISTRY } from "./tool-registry";

export function verifyToolUse(
  toolName: AgentToolName,
  intent: string,
  providedInputs: Record<string, any>
): ToolUseVerificationResult {
  const violations: ToolUseVerificationResult["violations"] = [];
  const contract = TOOL_REGISTRY[toolName];

  if (!contract) {
    violations.push({
      code: "UNKNOWN_TOOL",
      toolName,
      message: `Tool ${toolName} does not exist in the registry.`,
      severity: "error",
    });
    return {
      passed: false,
      violations,
      verifiedToolCount: 0,
      forbiddenToolCount: 1,
    };
  }

  // 1. Intent validation
  // Translate mongoose model intent style if needed
  const normalizedIntent = intent.replace("skin_based_product_recommendation", "skin_based_product_recommendation");
  if (!contract.allowedIntents.includes(normalizedIntent as any) && !contract.allowedIntents.includes(intent as any)) {
    violations.push({
      code: "DISALLOWED_INTENT",
      toolName,
      message: `Tool ${toolName} is not authorized for the intent "${intent}".`,
      severity: "warning",
    });
  }

  // 2. Required inputs validation
  for (const reqInput of contract.requiredInputs) {
    const value = providedInputs[reqInput];
    if (value === undefined || value === null) {
      violations.push({
        code: "MISSING_INPUT",
        toolName,
        message: `Required input "${reqInput}" is missing for tool ${toolName}.`,
        severity: "error",
      });
    }
  }

  // 3. Privacy leakage protection
  if (contract.privacyLevel === "structured_non_pii") {
    // Check inputs for raw buffers, base64 data, or API key looking variables
    for (const key of Object.keys(providedInputs)) {
      const val = providedInputs[key];
      if (typeof val === "string") {
        if (
          val.length > 500 &&
          (val.startsWith("data:image") || /^[A-Za-z0-9+/=]{100,}$/.test(val.replace(/\s/g, "")))
        ) {
          violations.push({
            code: "PRIVACY_LEAK_BASE64",
            toolName,
            message: `Privacy leak: base64/data URI string found in input parameter "${key}" for non-image tool ${toolName}.`,
            severity: "error",
          });
        }
        if (/sk-[a-zA-Z0-9]{32,}/.test(val) || /AIzaSy[a-zA-Z0-9-_]{33}/.test(val)) {
          violations.push({
            code: "PRIVACY_LEAK_API_KEY",
            toolName,
            message: `Privacy leak: possible API key pattern matched in parameter "${key}" for tool ${toolName}.`,
            severity: "error",
          });
        }
        if (val.includes("blob:http") || val.includes("file:///")) {
          violations.push({
            code: "PRIVACY_LEAK_URL",
            toolName,
            message: `Privacy leak: local URL reference found in parameter "${key}" for tool ${toolName}.`,
            severity: "error",
          });
        }
      } else if (val instanceof Uint8Array || val instanceof ArrayBuffer || Buffer.isBuffer(val)) {
        violations.push({
          code: "PRIVACY_LEAK_BUFFER",
          toolName,
          message: `Privacy leak: raw image binary buffer passed to non-image tool ${toolName}.`,
          severity: "error",
        });
      }
    }
  }

  const criticalErrors = violations.filter((v) => v.severity === "error");

  return {
    passed: criticalErrors.length === 0,
    violations,
    verifiedToolCount: criticalErrors.length === 0 ? 1 : 0,
    forbiddenToolCount: criticalErrors.length > 0 ? 1 : 0,
  };
}
