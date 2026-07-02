import { Hono } from "hono";
import { ensureDbConnected } from "../db/ensure";
import { requireAuth, requireRole } from "../middleware/auth";
import { adminRoutes } from "./admin";
import { authRoutes } from "./auth";
import { cartRoutes } from "./cart";
import { chatRoutes } from "./chat";
import { checkoutRoutes } from "./checkout";
import { conversationRoutes } from "./conversations";
import { feedbackRoutes } from "./feedback";
import { healthRoutes } from "./health";
import { orderRoutes } from "./orders";
import { preferenceRoutes } from "./preferences";
import { recommendationGroundingRoutes } from "./recommendation-grounding";
import { reportRoutes } from "./reports";
import { skinRoutes } from "./skin";
import { agentTraceRoutes } from "./agent-traces";
import { agentReplayRoutes } from "./agent-replay";
import { evaluationRoutes } from "./evaluation";
import { agentActionRoutes } from "./agent-actions";
import { evidenceRoutes } from "./evidence";
import { skinJourneyRoutes } from "./skin-journey";
import { routineRoutes } from "./routines";
import { productRoutes } from "./products";
import { searchRoutes } from "./search";
import { researchExportRoutes } from "./research-export";
import { notificationRoutes } from "./notifications";
import { reminderRoutes } from "./reminders";
import { privacyRoutes } from "./privacy";
import { openapiRoutes } from "../openapi";
import { xaiRoutes } from "./xai";
import { ingredientNotesRoutes } from "./ingredient-notes";

export const api = new Hono();

api.route("/", healthRoutes);
api.route("/", openapiRoutes);

api.use("*", async (c, next) => {
  await ensureDbConnected();
  await next();
});

api.route("/", authRoutes);

api.use("*", requireAuth());

api.use("/evaluation/*", requireRole(["admin", "researcher"]));
api.use("/agent-ops", requireRole(["admin", "researcher"]));
api.use("/agent-ops/*", requireRole(["admin", "researcher"]));
api.route("/", evaluationRoutes);

api.use("/admin/*", requireRole("admin"));
api.route("/", adminRoutes);

api.use("/research/*", requireRole(["admin", "researcher"]));

api.route("/", chatRoutes);
api.route("/", conversationRoutes);
api.route("/", skinRoutes);
api.route("/", cartRoutes);
api.route("/", checkoutRoutes);
api.route("/", orderRoutes);
api.route("/", preferenceRoutes);
api.route("/", recommendationGroundingRoutes);
api.route("/", reportRoutes);
api.route("/", agentTraceRoutes);
api.route("/", agentReplayRoutes);
api.route("/", feedbackRoutes);
api.route("/", agentActionRoutes);
api.route("/", evidenceRoutes);
api.route("/", skinJourneyRoutes);
api.route("/", routineRoutes);
api.route("/", productRoutes);
api.route("/", searchRoutes);
api.route("/", researchExportRoutes);
api.route("/", notificationRoutes);
api.route("/", reminderRoutes);
api.route("/", privacyRoutes);
api.route("/", xaiRoutes);
api.route("/", ingredientNotesRoutes);
