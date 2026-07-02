const HIDDEN_PATIENT_DEBUG_MESSAGES = new Set([
  "Recovered saved assistant response after stream interruption.",
]);

export const GENERIC_IMAGE_ANALYSIS_FAILURE_TEXT =
  "I could not complete the image analysis because the connection or analysis service failed. Please try again, or retake the image in bright, even lighting.";

export function isHiddenPatientDebugMessage(message: any): boolean {
  const content = String(message?.content ?? message?.text ?? "").trim();

  if (HIDDEN_PATIENT_DEBUG_MESSAGES.has(content)) return true;

  if (
    message?.internal === true ||
    message?.debugOnly === true ||
    message?.visible === false ||
    message?.metadata?.internal === true ||
    message?.metadata?.debugOnly === true ||
    message?.metadata?.visible === false ||
    message?.metadata?.hiddenFromPatient === true ||
    message?.type === "recovery_status" ||
    message?.eventType === "recovery_status"
  ) {
    return true;
  }

  return false;
}

export function isGenericImageAnalysisFailureMessage(message: any): boolean {
  const content = String(message?.content ?? message?.text ?? "").trim();
  return content === GENERIC_IMAGE_ANALYSIS_FAILURE_TEXT;
}

export function removeFalseGenericImageFailure<T extends { role?: string; content?: string; metadata?: any }>(
  messages: T[],
): T[] {
  const hasRealAssistantAfterImage = messages.some((message) => {
    const content = String(message?.content ?? "").trim();
    return (
      message?.role === "assistant" &&
      Boolean(content) &&
      content !== GENERIC_IMAGE_ANALYSIS_FAILURE_TEXT &&
      !isHiddenPatientDebugMessage(message) &&
      message?.metadata?.debugOnly !== true
    );
  });

  if (!hasRealAssistantAfterImage) return messages;

  return messages.filter((message) => !isGenericImageAnalysisFailureMessage(message));
}
