const GENERIC_IMAGE_FAILURE =
  "I could not complete the image analysis because the connection or analysis service failed. Please try again, or retake the image in bright, even lighting.";

export function removeFalseGenericImageFailures(messages: any[]): any[] {
  const hasRealAssistant = messages.some((m) =>
    m.role === "assistant" &&
    String(m.content ?? "").trim() &&
    String(m.content ?? "").trim() !== GENERIC_IMAGE_FAILURE &&
    !m.metadata?.debugOnly &&
    !m.metadata?.internal
  );

  if (!hasRealAssistant) return messages;

  return messages.filter(
    (m) => String(m.content ?? "").trim() !== GENERIC_IMAGE_FAILURE
  );
}
