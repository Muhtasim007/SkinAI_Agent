import { Hono } from "hono";
import { z } from "zod";
import { Types } from "mongoose";
import { Routine } from "../models/routine";
import { RoutineLog } from "../models/routine-log";
import { SkinReport } from "../models/skin-report";

export const routineRoutes = new Hono();

const stepSchema = z.object({
  stepId: z.string().optional(),
  label: z.string().min(1),
  productId: z.string().optional(),
  productName: z.string().optional(),
  category: z.string().optional(),
  instructions: z.string().optional(),
  order: z.number().int().optional(),
});

const routineSchema = z.object({
  sourceReportId: z.string().optional(),
  name: z.string().min(1).optional(),
  status: z.enum(["active", "paused", "archived"]).optional(),
  safetyTriage: z.string().optional(),
  morningSteps: z.array(stepSchema).optional(),
  eveningSteps: z.array(stepSchema).optional(),
  cautionNotes: z.array(z.string()).optional(),
  avoidNotes: z.array(z.string()).optional(),
});

routineRoutes.get("/routines", async (c) => {
  const { userId } = c.get("auth");
  const routines = await Routine.find({ userId }).sort({ updatedAt: -1 }).limit(50).lean();
  return c.json({ ok: true, routines: routines.map(serializeRoutine) });
});

routineRoutes.get("/routines/active", async (c) => {
  const { userId } = c.get("auth");
  let routine = await Routine.findOne({ userId, status: "active" }).sort({ updatedAt: -1 }).lean();
  if (!routine) {
    const latestReport = await SkinReport.findOne({ userId }).sort({ generatedAt: -1 }).lean();
    if (latestReport) routine = (await Routine.create(buildRoutineFromReport(userId, latestReport))).toObject();
  }
  return c.json({ ok: true, routine: routine ? serializeRoutine(routine) : null });
});

routineRoutes.post("/routines", async (c) => {
  const { userId } = c.get("auth");
  const body = routineSchema.parse(await c.req.json().catch(() => ({})));
  const routine = await Routine.create({ ...normalizeRoutineInput(body), userId });
  return c.json({ ok: true, routine: serializeRoutine(routine) }, 201);
});

routineRoutes.patch("/routines/:routineId", async (c) => {
  const { userId } = c.get("auth");
  const routineId = c.req.param("routineId");
  if (!Types.ObjectId.isValid(routineId)) return c.json({ ok: false, error: "invalid_routine_id" }, 400);
  const body = routineSchema.parse(await c.req.json().catch(() => ({})));
  const routine = await Routine.findOneAndUpdate(
    { _id: new Types.ObjectId(routineId), userId },
    { $set: normalizeRoutineInput(body) },
    { new: true },
  ).lean();
  if (!routine) return c.json({ ok: false, error: "routine_not_found" }, 404);
  return c.json({ ok: true, routine: serializeRoutine(routine) });
});

const logSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  morningCompletedStepIds: z.array(z.string()).optional(),
  eveningCompletedStepIds: z.array(z.string()).optional(),
  irritationNote: z.string().max(2000).optional(),
  skippedReason: z.string().max(1000).optional(),
});

routineRoutes.post("/routines/:routineId/log", async (c) => {
  const { userId } = c.get("auth");
  const routineId = c.req.param("routineId");
  if (!Types.ObjectId.isValid(routineId)) return c.json({ ok: false, error: "invalid_routine_id" }, 400);
  const routine = await Routine.findOne({ _id: new Types.ObjectId(routineId), userId }).lean();
  if (!routine) return c.json({ ok: false, error: "routine_not_found" }, 404);
  const body = logSchema.parse(await c.req.json().catch(() => ({})));
  const log = await RoutineLog.findOneAndUpdate(
    { userId, routineId: new Types.ObjectId(routineId), date: body.date },
    { $set: { ...body, userId, routineId: new Types.ObjectId(routineId) } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  return c.json({ ok: true, log: serializeLog(log) });
});

routineRoutes.get("/routines/:routineId/logs", async (c) => {
  const { userId } = c.get("auth");
  const routineId = c.req.param("routineId");
  if (!Types.ObjectId.isValid(routineId)) return c.json({ ok: false, error: "invalid_routine_id" }, 400);
  const logs = await RoutineLog.find({ userId, routineId: new Types.ObjectId(routineId) }).sort({ date: -1 }).limit(60).lean();
  return c.json({ ok: true, logs: logs.map(serializeLog) });
});

function buildRoutineFromReport(userId: string, report: any) {
  const products = Array.isArray(report.selectedProductEvidence) ? report.selectedProductEvidence : [];
  const productStep = (product: any, index: number) => ({
    stepId: `product-${String(product.productId ?? product.slug ?? index)}`,
    label: String(product.name ?? product.productName ?? "Supportive product"),
    productId: Types.ObjectId.isValid(product.productId) ? new Types.ObjectId(product.productId) : undefined,
    productName: String(product.name ?? product.productName ?? ""),
    category: product.category,
    instructions: product.safetyNote ?? "Patch test first and introduce gradually.",
    order: index + 10,
  });
  return {
    userId,
    sourceReportId: report.reportId,
    name: `Routine from ${report.reportId}`,
    status: "active",
    safetyTriage: report.safetyTriage?.level,
    morningSteps: [
      { stepId: "am-cleanse", label: "Gentle cleanse", order: 1 },
      ...products.filter((p: any) => p.category === "sunscreen").map(productStep),
    ],
    eveningSteps: [
      { stepId: "pm-cleanse", label: "Gentle cleanse", order: 1 },
      ...products.filter((p: any) => p.category !== "sunscreen").map(productStep),
    ],
    cautionNotes: report.routineGuidance?.useWithCaution ?? [],
    avoidNotes: report.routineGuidance?.suggestedNextSteps ?? [],
  };
}

function normalizeRoutineInput(input: z.infer<typeof routineSchema>) {
  return {
    ...input,
    morningSteps: input.morningSteps?.map(normalizeStep),
    eveningSteps: input.eveningSteps?.map(normalizeStep),
  };
}

function normalizeStep(step: z.infer<typeof stepSchema>, index: number) {
  return {
    ...step,
    stepId: step.stepId || crypto.randomUUID(),
    productId: step.productId && Types.ObjectId.isValid(step.productId) ? new Types.ObjectId(step.productId) : undefined,
    order: step.order ?? index,
  };
}

function serializeRoutine(routine: any) {
  return {
    id: String(routine._id),
    sourceReportId: routine.sourceReportId,
    name: routine.name,
    status: routine.status,
    safetyTriage: routine.safetyTriage,
    morningSteps: routine.morningSteps ?? [],
    eveningSteps: routine.eveningSteps ?? [],
    cautionNotes: routine.cautionNotes ?? [],
    avoidNotes: routine.avoidNotes ?? [],
    createdAt: routine.createdAt,
    updatedAt: routine.updatedAt,
  };
}

function serializeLog(log: any) {
  return {
    id: String(log._id),
    routineId: String(log.routineId),
    date: log.date,
    morningCompletedStepIds: log.morningCompletedStepIds ?? [],
    eveningCompletedStepIds: log.eveningCompletedStepIds ?? [],
    irritationNote: log.irritationNote,
    skippedReason: log.skippedReason,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  };
}
