import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    conversationId: { type: Types.ObjectId, ref: "Conversation" },
    messageId: { type: Types.ObjectId, ref: "Message" },
    actionTraceId: { type: Types.ObjectId, ref: "AgentActionTrace" },
    toolName: { type: String, required: true, trim: true },
    toolCategory: {
      type: String,
      enum: [
        "skin",
        "product",
        "review",
        "cart",
        "checkout",
        "order",
        "report",
        "safety",
        "other",
      ],
      required: true,
    },
    status: {
      type: String,
      enum: ["success", "fallback", "blocked", "error"],
      required: true,
    },
    inputSummary: { type: Schema.Types.Mixed, default: {} },
    outputSummary: { type: Schema.Types.Mixed, default: {} },
    errorMessage: { type: String, trim: true },
  },
  { timestamps: true },
);

schema.index({ userId: 1, createdAt: -1 });
schema.index({ actionTraceId: 1, createdAt: 1 });

export const AgentToolCall = model("AgentToolCall", schema);
export type AgentToolCall = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
