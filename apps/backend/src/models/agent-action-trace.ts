import { Schema, model, InferSchemaType, Types } from "mongoose";

export const AgentIntentValues = [
  "skin_based_product_recommendation",
  "product_search",
  "product_comparison",
  "review_summary",
  "cart_action",
  "checkout_action",
  "order_tracking",
  "report_generation",
  "unknown",
] as const;

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    conversationId: { type: Types.ObjectId, ref: "Conversation" },
    messageId: { type: Types.ObjectId, ref: "Message" },
    reportId: { type: String, index: true },
    intent: { type: String, enum: AgentIntentValues, required: true },
    tools: { type: [String], default: [] },
    visualApis: { type: [String], default: [] },
    productFiltersUsed: { type: Schema.Types.Mixed, default: {} },
    safetyRulesTriggered: { type: [String], default: [] },
    finalStatus: {
      type: String,
      enum: ["success", "fallback", "blocked", "error"],
      required: true,
    },
    userSafeNotes: { type: [String], default: [] },
  },
  { timestamps: true },
);

schema.index({ userId: 1, createdAt: -1 });

export const AgentActionTrace = model("AgentActionTrace", schema);
export type AgentActionTrace = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
