import { Types } from "mongoose";
import { AgentActionTrace } from "../models/agent-action-trace";
import type { AgentActionTracePayload } from "../types/journal";
import { sanitizeForPersistence } from "./privacy";

type TraceInput = Partial<AgentActionTracePayload> & {
  userId: string;
  conversationId?: string | Types.ObjectId;
  messageId?: string | Types.ObjectId;
  reportId?: string;
};

export async function createActionTrace(input: TraceInput) {
  return AgentActionTrace.create({
    userId: input.userId,
    conversationId: toObjectId(input.conversationId),
    messageId: toObjectId(input.messageId),
    reportId: input.reportId,
    intent: input.intent ?? "unknown",
    tools: input.tools ?? [],
    visualApis: input.visualApis ?? [],
    productFiltersUsed: sanitizeForPersistence(input.productFiltersUsed ?? {}),
    safetyRulesTriggered: input.safetyRulesTriggered ?? [],
    finalStatus: input.finalStatus ?? "success",
    userSafeNotes: input.userSafeNotes ?? [],
  });
}

export async function listActionTraces(userId: string, limit = 20) {
  return AgentActionTrace.find({ userId })
    .sort({ createdAt: -1 })
    .limit(Math.max(1, Math.min(100, limit)))
    .lean();
}

export async function findActionTrace(userId: string, traceId: string) {
  if (!Types.ObjectId.isValid(traceId)) return null;
  return AgentActionTrace.findOne({ _id: new Types.ObjectId(traceId), userId }).lean();
}

export async function latestActionTrace(userId: string) {
  return AgentActionTrace.findOne({ userId }).sort({ createdAt: -1 }).lean();
}

export async function queryActionTraces(input: {
  userId: string;
  conversationId?: string;
  reportId?: string;
  limit?: number;
}) {
  const filter: Record<string, unknown> = { userId: input.userId };
  if (input.conversationId && Types.ObjectId.isValid(input.conversationId)) {
    filter.conversationId = new Types.ObjectId(input.conversationId);
  }
  if (input.reportId) filter.reportId = input.reportId;
  return AgentActionTrace.find(filter)
    .sort({ createdAt: -1 })
    .limit(Math.max(1, Math.min(100, input.limit ?? 50)))
    .lean();
}

function toObjectId(value?: string | Types.ObjectId) {
  if (!value) return undefined;
  if (value instanceof Types.ObjectId) return value;
  return Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : undefined;
}
