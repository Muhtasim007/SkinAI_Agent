import { Schema, model, InferSchemaType, Types } from "mongoose";

const nodeHistoryItemSchema = new Schema({
  node: { type: String, required: true },
  status: { type: String, required: true },
  timestamp: { type: Date, required: true, default: Date.now },
  latencyMs: { type: Number },
  safeSummary: { type: String },
});

const toolItemSchema = new Schema({
  tool: { type: String, required: true },
  status: { type: String, required: true },
  latencyMs: { type: Number },
  safeSummary: { type: String },
  errorCode: { type: String },
});

const schema = new Schema(
  {
    runId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, index: true },
    conversationId: { type: Types.ObjectId, ref: "Conversation" },
    messageId: { type: Types.ObjectId, ref: "Message" },
    intent: { type: String, required: true },
    riskLevel: { type: String },
    nodeHistory: { type: [nodeHistoryItemSchema], default: [] },
    tools: { type: [toolItemSchema], default: [] },
    finalSafetySignal: { type: String },
    fallbackUsed: { type: Boolean, required: true, default: false },
    humanReviewRecommended: { type: Boolean, required: true, default: false },
    visualPipelineProvider: { type: String },
    severity: { type: String },
    epistemicUncertainty: { type: Number },
    shouldAbstain: { type: Boolean },
    abstentionReasonCodes: { type: [String], default: [] },
    recommendationPolicy: { type: String },
    consensusSignal: { type: String },
  },
  { timestamps: true },
);

schema.index({ userId: 1, createdAt: -1 });

export const AgentRun = model("AgentRun", schema);
export type AgentRun = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
