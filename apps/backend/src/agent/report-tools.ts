import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { Feedback } from "../models/feedback";
import { Message } from "../models/message";
import { createSkinReport, listReports } from "../services/report-service";
import type { StoredSkinAnalysis } from "../services/skin-apis";
import type { ToolContext } from "./ecommerce-tools";

export function createReportTools(ctx: ToolContext) {
  const reportGenerate = new DynamicStructuredTool({
    name: "report_generate",
    description:
      "Generate and persist a database-backed skin analysis report using the latest safe skin-analysis summary.",
    schema: z.object({}),
    func: async () => {
      const skinAnalysis = await latestSkinAnalysis(ctx.userId, ctx.conversationId);
      const result = await createSkinReport({
        userId: ctx.userId,
        conversationId: ctx.conversationId,
        messageId: ctx.messageId,
        skinAnalysis,
      });
      return JSON.stringify({
        report: result.report,
        pdfUrl: `/api/reports/${result.report.reportId}/pdf`,
      });
    },
  });

  const reportHistory = new DynamicStructuredTool({
    name: "report_history",
    description: "Return database-backed report history for the user.",
    schema: z.object({}),
    func: async () => JSON.stringify({ reports: await listReports(ctx.userId) }),
  });

  const reportPdfLink = new DynamicStructuredTool({
    name: "report_pdf_link",
    description: "Return the PDF download API path for a report id.",
    schema: z.object({ reportId: z.string().min(1) }),
    func: async (input) =>
      JSON.stringify({
        reportId: input.reportId,
        pdfUrl: `/api/reports/${input.reportId}/pdf`,
      }),
  });

  const feedbackCreate = new DynamicStructuredTool({
    name: "feedback_create",
    description:
      "Persist user feedback about a report, order, or recommendation.",
    schema: z.object({
      reportId: z.string().optional(),
      rating: z.number().int().min(1).max(5).optional(),
      helpful: z.boolean().optional(),
      comment: z.string().max(2000).optional(),
    }),
    func: async (input) => {
      const feedback = await Feedback.create({
        userId: ctx.userId,
        reportId: input.reportId,
        rating: input.rating,
        helpful: input.helpful,
        comment: input.comment,
      });
      return JSON.stringify({ feedback });
    },
  });

  return [reportGenerate, reportHistory, reportPdfLink, feedbackCreate] as const;
}

async function latestSkinAnalysis(userId: string, conversationId?: string) {
  const filter: Record<string, unknown> = {
    userId,
    role: "tool",
    toolName: "skin_analysis",
  };
  if (conversationId) filter.conversationId = conversationId;
  const latest = await Message.findOne(filter)
    .sort({ createdAt: -1 })
    .select({ toolResult: 1 })
    .lean();
  return latest?.toolResult as StoredSkinAnalysis | undefined;
}
