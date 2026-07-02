type ChatAttachment = any;

function stableString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value !== "object") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function getReportAttachmentId(att: ChatAttachment): string {
  return String(att?.reportId ?? att?.id ?? att?.reportHash ?? "");
}

export function getCartAttachmentActionId(att: ChatAttachment): string {
  return String(att?.actionId ?? att?.id ?? "");
}

export function getCartAttachmentProductId(att: ChatAttachment): string {
  return String(att?.productId ?? att?.productSlug ?? att?.productName ?? "");
}

export function getAttachmentDedupeKey(att: ChatAttachment): string {
  if (!att) return "unknown";

  if (att.type === "cart_confirmation") {
    const actionId = getCartAttachmentActionId(att);
    const productId = getCartAttachmentProductId(att);
    return actionId
      ? `cart_confirmation:${actionId}`
      : `cart_confirmation:${productId}:${att.status ?? ""}`;
  }

  if (att.type === "report") {
    return `report:${getReportAttachmentId(att)}`;
  }

  if (att.type === "products") {
    const ids = Array.isArray(att.products)
      ? att.products
          .map((p: any) => p?.productId ?? p?.id ?? p?.slug)
          .filter(Boolean)
          .join(",")
      : "";
    return `products:${ids}`;
  }

  if (att.type === "clarifying_question") {
    return `clarifying_question:${att.question ?? ""}`;
  }

  if (att.type === "ui_action") {
    return `ui_action:${att.action ?? ""}:${att.href ?? ""}`;
  }

  return `${att.type ?? "unknown"}:${att.id ?? att.key ?? stableString(att).slice(0, 80)}`;
}

export function dedupeAttachments(attachments: ChatAttachment[] = []): ChatAttachment[] {
  const map = new Map<string, ChatAttachment>();

  for (const att of attachments) {
    if (!att) continue;
    const key = getAttachmentDedupeKey(att);
    const prev = map.get(key);

    map.set(key, {
      ...prev,
      ...att,
      metadata: {
        ...prev?.metadata,
        ...att?.metadata,
      },
    });
  }

  return Array.from(map.values());
}
