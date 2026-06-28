import { Hono } from "hono";
import { z } from "zod";
import { Types } from "mongoose";
import { Feedback } from "../models/feedback";

export const feedbackRoutes = new Hono();

const feedbackSchema = z.object({
  targetType: z.enum(["report", "recommendation", "product", "evidence", "routine"]).optional(),
  targetId: z.string().optional(),
  reportId: z.string().optional(),
  productId: z.string().optional(),
  orderId: z.string().optional(),
  recommendationGroundingId: z.string().optional(),
  rating: z.number().int().min(1).max(5).optional(),
  helpful: z.boolean().optional(),
  clarity: z.number().int().min(1).max(5).optional(),
  safetyConcern: z.boolean().optional(),
  irritationReported: z.boolean().optional(),
  comment: z.string().max(2000).optional(),
});

feedbackRoutes.post("/feedback", async (c) => {
  const { userId } = c.get("auth");
  const body = feedbackSchema.parse(await c.req.json());
  const feedback = await Feedback.create({
    userId,
    targetType: body.targetType,
    targetId: body.targetId,
    reportId: body.reportId,
    productId: toObjectId(body.productId),
    orderId: toObjectId(body.orderId),
    recommendationGroundingId: toObjectId(body.recommendationGroundingId),
    rating: body.rating,
    helpful: body.helpful,
    clarity: body.clarity,
    safetyConcern: body.safetyConcern,
    irritationReported: body.irritationReported,
    comment: body.comment,
  });
  return c.json({ ok: true, feedback: serializeFeedback(feedback) });
});

feedbackRoutes.get("/feedback", async (c) => {
  const { userId } = c.get("auth");
  const feedback = await Feedback.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
  return c.json({ ok: true, feedback: feedback.map(serializeFeedback) });
});

feedbackRoutes.get("/feedback/my", async (c) => {
  const { userId } = c.get("auth");
  const feedback = await Feedback.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
  return c.json({ ok: true, feedback: feedback.map(serializeFeedback) });
});

feedbackRoutes.get("/admin/feedback-summary", async (c) => {
  const [totalFeedback, avg, irritationReportedCount, safetyConcernCount, helpfulCount] = await Promise.all([
    Feedback.countDocuments(),
    Feedback.aggregate([
      { $match: { rating: { $type: "number" } } },
      { $group: { _id: null, averageRating: { $avg: "$rating" }, averageClarity: { $avg: "$clarity" } } },
    ]),
    Feedback.countDocuments({ irritationReported: true }),
    Feedback.countDocuments({ safetyConcern: true }),
    Feedback.countDocuments({ helpful: true }),
  ]);
  return c.json({
    ok: true,
    summary: {
      totalFeedback,
      averageHelpfulRating: Math.round((avg[0]?.averageRating ?? 0) * 10) / 10,
      averageClarity: Math.round((avg[0]?.averageClarity ?? 0) * 10) / 10,
      irritationReportedCount,
      safetyConcernCount,
      helpfulCount,
    },
  });
});

function serializeFeedback(feedback: any) {
  return {
    id: String(feedback._id),
    targetType: feedback.targetType,
    targetId: feedback.targetId,
    reportId: feedback.reportId,
    productId: feedback.productId ? String(feedback.productId) : undefined,
    orderId: feedback.orderId ? String(feedback.orderId) : undefined,
    recommendationGroundingId: feedback.recommendationGroundingId
      ? String(feedback.recommendationGroundingId)
      : undefined,
    rating: feedback.rating,
    helpful: feedback.helpful,
    clarity: feedback.clarity,
    safetyConcern: feedback.safetyConcern,
    irritationReported: feedback.irritationReported,
    comment: feedback.comment,
    createdAt: feedback.createdAt,
    updatedAt: feedback.updatedAt,
  };
}

function toObjectId(value?: string) {
  if (!value) return undefined;
  return Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : undefined;
}
