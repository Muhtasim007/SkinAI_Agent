import type { ChatBubbleMessage } from "../../components/chat/MessageBubble";
import { dedupeAttachments } from "./dedupeAttachments";

export type ChatMessage = ChatBubbleMessage & {
  tempId?: string;
  createdAt?: string;
  metadata?: Record<string, unknown>;
  _id?: string;
};

function getMessageKey(msg: ChatMessage): string | undefined {
  const clientRequestId = (msg as any).metadata?.clientRequestId;
  const key =
    msg.role === "assistant" && clientRequestId
      ? `${clientRequestId}:${msg.role}`
      : msg.id || msg._id || msg.tempId || (clientRequestId ? `${clientRequestId}:${msg.role}` : undefined);
  return key ? String(key) : undefined;
}

function hasDbLikeId(msg: ChatMessage): boolean {
  const key = String(msg.id || (msg as any)._id || "");
  return /^[a-f0-9]{24}$/i.test(key);
}

function isTempAssistantPlaceholder(msg: ChatMessage): boolean {
  return msg.role === "assistant" && Boolean(msg.tempId) && !hasDbLikeId(msg);
}

function mergeMessage(prev: ChatMessage | undefined, msg: ChatMessage): ChatMessage {
  return {
    ...prev,
    ...msg,
    attachments: dedupeAttachments([
      ...(Array.isArray(prev?.attachments) ? prev.attachments : []),
      ...(Array.isArray(msg.attachments) ? msg.attachments : []),
    ]),
    metadata: {
      ...prev?.metadata,
      ...msg.metadata,
    },
  } as ChatMessage;
}

export function byCreatedAtStable(a: ChatMessage, b: ChatMessage): number {
  const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
  if (timeA !== timeB) {
    return timeA - timeB;
  }
  const keyA = String(getMessageKey(a) || "");
  const keyB = String(getMessageKey(b) || "");
  return keyA.localeCompare(keyB);
}

export function mergeMessagesById(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const map = new Map<string, ChatMessage>();
  const order: string[] = [];
  let anonymousIndex = 0;

  const upsert = (msg: ChatMessage) => {
    if (!msg) return;
    const key = getMessageKey(msg) ?? `__anonymous_${anonymousIndex++}`;
    const prev = map.get(key);

    if (!prev) {
      order.push(key);
    }

    map.set(key, mergeMessage(prev, msg));
  };

  existing.forEach(upsert);
  incoming.forEach(upsert);

  const hasIncomingPersistedAssistant = incoming.some(
    (msg) =>
      msg?.role === "assistant" &&
      hasDbLikeId(msg) &&
      Boolean(String(msg.content ?? "").trim()),
  );

  const firstIncomingTempIndex = incoming.findIndex(isTempAssistantPlaceholder);
  const hasIncomingReplacementAfterTemp =
    firstIncomingTempIndex >= 0 &&
    incoming.some(
      (msg, index) =>
        index > firstIncomingTempIndex &&
        msg?.role === "assistant" &&
        hasDbLikeId(msg) &&
        Boolean(String(msg.content ?? "").trim()),
    );
  const hasIncrementalPersistedReplacement =
    existing.length > 0 && hasIncomingPersistedAssistant;

  const result = order.map((key) => map.get(key)).filter(Boolean) as ChatMessage[];
  if (!hasIncrementalPersistedReplacement && !hasIncomingReplacementAfterTemp) return result;

  return result.filter((msg) => !isTempAssistantPlaceholder(msg));
}

export function dedupeMessagesById<T extends ChatMessage>(messages: T[]): T[] {
  return mergeMessagesById([], messages) as T[];
}
