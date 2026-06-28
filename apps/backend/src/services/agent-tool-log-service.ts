import { Types } from "mongoose";
import { AgentToolCall } from "../models/agent-tool-call";
import { sanitizeForPersistence } from "./privacy";

type ToolLogInput = {
  userId: string;
  conversationId?: string | Types.ObjectId;
  messageId?: string | Types.ObjectId;
  actionTraceId?: string | Types.ObjectId;
  toolName: string;
  toolCategory:
    | "skin"
    | "product"
    | "review"
    | "cart"
    | "checkout"
    | "order"
    | "report"
    | "safety"
    | "other";
  status: "success" | "fallback" | "blocked" | "error";
  inputSummary?: Record<string, unknown>;
  outputSummary?: Record<string, unknown>;
  errorMessage?: string;
};

export async function createToolCallLog(input: ToolLogInput) {
  return AgentToolCall.create({
    userId: input.userId,
    conversationId: toObjectId(input.conversationId),
    messageId: toObjectId(input.messageId),
    actionTraceId: toObjectId(input.actionTraceId),
    toolName: input.toolName,
    toolCategory: input.toolCategory,
    status: input.status,
    inputSummary: sanitizeForPersistence(input.inputSummary ?? {}),
    outputSummary: sanitizeForPersistence(input.outputSummary ?? {}),
    errorMessage: input.errorMessage,
  });
}

function toObjectId(value?: string | Types.ObjectId) {
  if (!value) return undefined;
  if (value instanceof Types.ObjectId) return value;
  return Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : undefined;
}
