export const INTERNAL_RECOVERY_DEBUG_TEXT =
  "Recovered saved assistant response after stream interruption.";

export function isInternalRecoveryDebugText(content: unknown): boolean {
  return String(content ?? "").trim() === INTERNAL_RECOVERY_DEBUG_TEXT;
}

export const hiddenRecoveryDebugMetadata = {
  hiddenFromPatient: true,
  internal: true,
  debugOnly: true,
  visible: false,
};
