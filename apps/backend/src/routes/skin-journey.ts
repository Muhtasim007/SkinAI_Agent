import { Hono } from "hono";
import { SkinReport } from "../models/skin-report";

export const skinJourneyRoutes = new Hono();

skinJourneyRoutes.get("/skin-journey", async (c) => {
  const { userId } = c.get("auth");
  const reports = await SkinReport.find({ userId })
    .sort({ generatedAt: 1 })
    .select({
      reportId: 1,
      generatedAt: 1,
      skinAnalysisSummary: 1,
      safetyTriage: 1,
      inputQuality: 1,
      selectedProductEvidence: 1,
      routineGuidance: 1,
      recommendationGroundingSummary: 1,
    })
    .lean();

  const timeline = reports.map((report) => ({
    reportId: report.reportId,
    generatedAt: report.generatedAt,
    skinType: report.skinAnalysisSummary?.skinType,
    condition: report.skinAnalysisSummary?.estimatedCondition,
    severity: report.skinAnalysisSummary?.acneSeverity,
    severityConfidence: report.skinAnalysisSummary?.severityConfidence,
    conditionConfidence: report.skinAnalysisSummary?.conditionConfidence,
    yoloCount: report.skinAnalysisSummary?.yoloCount,
    safetyTriage: report.safetyTriage?.level,
    qualityStatus: report.inputQuality?.qualityStatus,
    qualityScore: report.inputQuality?.qualityScore,
    selectedProductCount: report.selectedProductEvidence?.length ?? 0,
    routineSummary: summarizeRoutine(report.routineGuidance),
    recommendationMode: report.recommendationGroundingSummary?.mode,
  }));
  const latest = timeline.at(-1);

  return c.json({
    ok: true,
    reports: timeline,
    summary: {
      totalReports: timeline.length,
      firstReportAt: timeline[0]?.generatedAt,
      latestReportAt: latest?.generatedAt,
      latestSafetyTriage: latest?.safetyTriage,
      latestCondition: latest?.condition,
      latestSeverity: latest?.severity,
      qualityWarningCount: timeline.filter((r) => r.qualityStatus === "WARNING").length,
      highRiskCount: timeline.filter((r) => r.safetyTriage === "HIGH_RISK").length,
      uncertainCount: timeline.filter((r) => r.safetyTriage === "UNCERTAIN").length,
    },
  });
});

function summarizeRoutine(routine: any) {
  const morning = Array.isArray(routine?.morning) ? routine.morning.length : 0;
  const evening = Array.isArray(routine?.evening) ? routine.evening.length : 0;
  if (!morning && !evening) return "No routine steps saved.";
  return `${morning} morning step(s), ${evening} evening step(s)`;
}
