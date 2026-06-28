import { Hono } from "hono";
import { Types } from "mongoose";
import mongoose from "mongoose";
const { connection } = mongoose;
import { z } from "zod";
import { getAiRuntimeDiagnostics } from "../agent/agent";
import { User } from "../models/user";
import { Session } from "../models/session";
import { AuditLog } from "../models/audit-log";
import { Conversation } from "../models/conversation";
import { Message } from "../models/message";
import { Cart } from "../models/cart";
import { CheckoutSession } from "../models/checkout-session";
import { Order } from "../models/order";
import { SkinReport } from "../models/skin-report";
import { RecommendationGrounding } from "../models/recommendation-grounding";
import { AgentActionTrace } from "../models/agent-action-trace";
import { AgentToolCall } from "../models/agent-tool-call";
import { Product } from "../models/product";
import { IngredientEvidence } from "../models/ingredient-evidence";
import { SystemEvent } from "../models/system-event";
import { Review } from "../models/review";
import { Feedback } from "../models/feedback";
import { EvaluationLog } from "../models/evaluation-log";
import { UserPreference } from "../models/user-preference";
import { revokeAllSessions } from "../services/auth-service";
import { createAuditLog } from "../services/audit-log-service";
import { AppError } from "../services/errors";

export const adminRoutes = new Hono();

adminRoutes.get("/admin/dashboard", async (c) => {
  const [
    // Collection Counts
    usersCount,
    sessionsCount,
    auditlogsCount,
    conversationsCount,
    messagesCount,
    cartsCount,
    checkoutsessionsCount,
    ordersCount,
    skinreportsCount,
    recommendationgroundingsCount,
    agentactiontracesCount,
    agenttoolcallsCount,
    productsCount,
    reviewsCount,
    feedbacksCount,
    evaluationlogsCount,
    userpreferencesCount,

    // Metric Stats
    activeUsersCount,
    syntheticProductsCount,
    llmUsedCount,
    fallbackCount,
    hallucinationPassed,
    safetyPassed,
    safetyFallback,
    safetyBlocked,
    highRiskCount,
    uncertainCount,
    moderateRiskCount,
    lowRiskCount,
    recentRuns,
    reportDownloadsCount,
    addToCartCount,

    // Recent lists
    recentUsersRaw,
    recentReportsRaw,
    recentOrdersRaw,
    recentAgentRunsRaw,
    recentAuditLogsRaw,
    recentSafetyEventsRaw,
  ] = await Promise.all([
    // Collection Counts
    User.countDocuments(),
    Session.countDocuments(),
    AuditLog.countDocuments(),
    Conversation.countDocuments(),
    Message.countDocuments(),
    Cart.countDocuments(),
    CheckoutSession.countDocuments(),
    Order.countDocuments(),
    SkinReport.countDocuments(),
    RecommendationGrounding.countDocuments(),
    AgentActionTrace.countDocuments(),
    AgentToolCall.countDocuments(),
    Product.countDocuments(),
    Review.countDocuments(),
    Feedback.countDocuments(),
    EvaluationLog.countDocuments(),
    UserPreference.countDocuments(),

    // Metric Stats
    User.countDocuments({ accountStatus: "active" }),
    Product.countDocuments({ isSyntheticDemo: true }),
    RecommendationGrounding.countDocuments({ llmUsed: true }),
    RecommendationGrounding.countDocuments({ mode: "rule_based_fallback" }),
    RecommendationGrounding.countDocuments({ hallucinationGuard: "passed" }),
    RecommendationGrounding.countDocuments({ safetyRecommendationGuard: "passed" }),
    RecommendationGrounding.countDocuments({ safetyRecommendationGuard: "fallback_used" }),
    RecommendationGrounding.countDocuments({ safetyRecommendationGuard: "blocked" }),
    SkinReport.countDocuments({ "safetyTriage.level": "HIGH_RISK" }),
    SkinReport.countDocuments({ "safetyTriage.level": "UNCERTAIN" }),
    SkinReport.countDocuments({ "safetyTriage.level": "MODERATE_RISK" }),
    SkinReport.countDocuments({ "safetyTriage.level": "LOW_RISK" }),
    AgentActionTrace.find().sort({ createdAt: -1 }).limit(10).lean(),
    SkinReport.countDocuments({ pdfGenerated: true }),
    AgentToolCall.countDocuments({ toolName: "cart_add_item" }),

    // Recent lists
    User.find().sort({ createdAt: -1 }).limit(5).select({ name: 1, email: 1, role: 1, accountStatus: 1, createdAt: 1 }).lean(),
    SkinReport.find().sort({ createdAt: -1 }).limit(5).select({ reportId: 1, userId: 1, generatedAt: 1, "skinAnalysisSummary.skinType": 1, "safetyTriage.level": 1, "recommendationGroundingSummary.mode": 1 }).lean(),
    Order.find().sort({ createdAt: -1 }).limit(5).select({ orderNumber: 1, userId: 1, status: 1, subtotal: 1, createdAt: 1 }).lean(),
    AgentActionTrace.find().sort({ createdAt: -1 }).limit(5).select({ intent: 1, finalStatus: 1, createdAt: 1 }).lean(),
    AuditLog.find().sort({ createdAt: -1 }).limit(5).select({ eventType: 1, userId: 1, metadata: 1, createdAt: 1 }).lean(),
    RecommendationGrounding.find({ safetyRecommendationGuard: { $in: ["fallback_used", "blocked"] } }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const durations = recentRuns
    .map((run) => new Date(run.updatedAt ?? run.createdAt).getTime() - new Date(run.createdAt).getTime())
    .filter((value) => Number.isFinite(value) && value >= 0);
  const averageRunDurationMs = durations.length
    ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length)
    : 0;

  const userIds = new Set<string>();
  recentReportsRaw.forEach(r => userIds.add(r.userId));
  recentOrdersRaw.forEach(o => userIds.add(o.userId));
  recentAuditLogsRaw.forEach(l => { if (l.userId) userIds.add(String(l.userId)); });
  const objectUserIds = Array.from(userIds).filter(id => Types.ObjectId.isValid(id));
  const userEmails = await User.find({ _id: { $in: objectUserIds } }).select({ email: 1 }).lean();
  const emailMap = new Map(userEmails.map(u => [String(u._id), u.email]));

  const mapEmail = (userId: string) => emailMap.get(userId) || userId;

  return c.json({
    ok: true,
    metrics: {
      totalUsers: usersCount,
      activeUsers: activeUsersCount,
      totalReports: skinreportsCount,
      totalOrders: ordersCount,
      totalProducts: productsCount,
      syntheticProductsCount,
      totalRecommendations: recommendationgroundingsCount,
      llmUsedRate: rate(llmUsedCount, recommendationgroundingsCount),
      fallbackRate: rate(fallbackCount, recommendationgroundingsCount),
      hallucinationGuardPassRate: rate(hallucinationPassed, recommendationgroundingsCount),
      safetyGuardCounts: {
        passed: safetyPassed,
        fallbackUsed: safetyFallback,
        blocked: safetyBlocked,
      },
      highRiskCasesCount: highRiskCount,
      uncertainCasesCount: uncertainCount,
      moderateRiskCasesCount: moderateRiskCount,
      lowRiskCasesCount: lowRiskCount,
      averageRunDurationMs,
      reportDownloads: reportDownloadsCount,
      checkoutConfirmations: ordersCount,
      addToCartCount,
    },
    collectionCounts: {
      users: usersCount,
      sessions: sessionsCount,
      auditlogs: auditlogsCount,
      conversations: conversationsCount,
      messages: messagesCount,
      carts: cartsCount,
      checkoutsessions: checkoutsessionsCount,
      orders: ordersCount,
      skinreports: skinreportsCount,
      recommendationgroundings: recommendationgroundingsCount,
      agentactiontraces: agentactiontracesCount,
      agenttoolcalls: agenttoolcallsCount,
      products: productsCount,
      reviews: reviewsCount,
      feedbacks: feedbacksCount,
      evaluationlogs: evaluationlogsCount,
      userpreferences: userpreferencesCount,
    },
    recentUsers: recentUsersRaw.map(u => ({ id: String(u._id), name: u.name, email: u.email, role: u.role, accountStatus: u.accountStatus, createdAt: u.createdAt })),
    recentReports: recentReportsRaw.map(r => ({ ...r, email: mapEmail(r.userId) })),
    recentOrders: recentOrdersRaw.map(o => ({ ...o, email: mapEmail(o.userId) })),
    recentAgentRuns: recentAgentRunsRaw,
    recentAuditLogs: recentAuditLogsRaw.map(l => ({ ...l, email: l.userId ? mapEmail(String(l.userId)) : undefined })),
    recentSafetyEvents: recentSafetyEventsRaw,
  });
});

adminRoutes.get("/admin/users", async (c) => {
  const limit = readLimit(c.req.query("limit"));
  const [totalUsers, roleCounts, statusCounts, users] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: "$accountStatus", count: { $sum: 1 } } }]),
    User.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .select({
        name: 1,
        email: 1,
        role: 1,
        emailVerified: 1,
        accountStatus: 1,
        lastLoginAt: 1,
        createdAt: 1,
        updatedAt: 1,
      })
      .lean(),
  ]);

  const userIdsList = users.map(u => String(u._id));
  const [reportCounts, orderCounts, sessionCounts] = await Promise.all([
    SkinReport.aggregate([{ $match: { userId: { $in: userIdsList } } }, { $group: { _id: "$userId", count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { userId: { $in: userIdsList } } }, { $group: { _id: "$userId", count: { $sum: 1 } } }]),
    Session.aggregate([{ $match: { userId: { $in: userIdsList.map(id => new Types.ObjectId(id)) }, revokedAt: { $exists: false } } }, { $group: { _id: "$userId", count: { $sum: 1 } } }]),
  ]);

  const reportCountMap = new Map(reportCounts.map(r => [String(r._id), r.count]));
  const orderCountMap = new Map(orderCounts.map(o => [String(o._id), o.count]));
  const sessionCountMap = new Map(sessionCounts.map(s => [String(s._id), s.count]));

  return c.json({
    ok: true,
    totalUsers,
    roleCounts: countsByKey(roleCounts),
    statusCounts: countsByKey(statusCounts),
    users: users.map((user) => ({
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      accountStatus: user.accountStatus,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      reportCount: reportCountMap.get(String(user._id)) || 0,
      orderCount: orderCountMap.get(String(user._id)) || 0,
      sessionCount: sessionCountMap.get(String(user._id)) || 0,
    })),
  });
});

adminRoutes.patch("/admin/users/:userId/role", async (c) => {
  const userId = c.req.param("userId");
  const auth = c.get("auth");
  const { role } = z.object({ role: z.enum(["user", "admin", "researcher"]) }).parse(await c.req.json().catch(() => ({})));

  if (!Types.ObjectId.isValid(userId)) {
    throw new AppError("invalid_id", "Invalid User ID format.", 400);
  }

  const targetUser = await User.findById(userId);
  if (!targetUser) {
    throw new AppError("user_not_found", "User not found.", 404);
  }

  if (targetUser.role === "admin" && role !== "admin") {
    const activeAdminsCount = await User.countDocuments({ role: "admin", accountStatus: "active" });
    if (activeAdminsCount <= 1) {
      throw new AppError("last_active_admin", "Cannot demote the last active admin.", 400);
    }
  }

  targetUser.role = role;
  await targetUser.save();
  await createAuditLog({ userId: auth.userId, eventType: "USER_ROLE_UPDATED_BY_ADMIN", c, metadata: { targetUserId: userId, newRole: role } });

  return c.json({ ok: true });
});

adminRoutes.patch("/admin/users/:userId/status", async (c) => {
  const userId = c.req.param("userId");
  const auth = c.get("auth");
  const { status } = z.object({ status: z.enum(["active", "disabled", "pending_verification"]) }).parse(await c.req.json().catch(() => ({})));

  if (!Types.ObjectId.isValid(userId)) {
    throw new AppError("invalid_id", "Invalid User ID format.", 400);
  }

  const targetUser = await User.findById(userId);
  if (!targetUser) {
    throw new AppError("user_not_found", "User not found.", 404);
  }

  if (targetUser.role === "admin" && status === "disabled") {
    const activeAdminsCount = await User.countDocuments({ role: "admin", accountStatus: "active" });
    if (activeAdminsCount <= 1) {
      throw new AppError("last_active_admin", "Cannot disable the last active admin.", 400);
    }
  }

  targetUser.accountStatus = status;
  await targetUser.save();
  await createAuditLog({ userId: auth.userId, eventType: "USER_STATUS_UPDATED_BY_ADMIN", c, metadata: { targetUserId: userId, newStatus: status } });

  return c.json({ ok: true });
});

adminRoutes.post("/admin/users/:userId/logout-all", async (c) => {
  const userId = c.req.param("userId");
  const auth = c.get("auth");

  if (!Types.ObjectId.isValid(userId)) {
    throw new AppError("invalid_id", "Invalid User ID format.", 400);
  }

  const targetUser = await User.findById(userId);
  if (!targetUser) {
    throw new AppError("user_not_found", "User not found.", 404);
  }

  await revokeAllSessions(userId);
  await createAuditLog({ userId: auth.userId, eventType: "USER_SESSIONS_REVOKED_BY_ADMIN", c, metadata: { targetUserId: userId } });

  return c.json({ ok: true });
});

adminRoutes.get("/admin/products", async (c) => {
  const limit = readLimit(c.req.query("limit"));
  const page = readPage(c.req.query("page"));
  const skip = (page - 1) * limit;

  const [catalogCount, activeCount, safetyProfileCounts, products] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ status: true }),
    Product.aggregate([{ $group: { _id: "$safetyProfile", count: { $sum: 1 } } }]),
    Product.find()
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select({
        name: 1,
        slug: 1,
        productCategory: 1,
        safetyProfile: 1,
        status: 1,
        sellingPrice: 1,
        stock: 1,
        rating: 1,
        reviewCount: 1,
        isSyntheticDemo: 1,
        skinTypes: 1,
        concerns: 1,
        isActiveTreatment: 1,
        avoidWhenTriage: 1,
        updatedAt: 1,
      })
      .lean(),
  ]);

  return c.json({
    ok: true,
    catalogCount,
    activeCount,
    safetyProfileCounts: countsByKey(safetyProfileCounts),
    products: products.map((product) => ({
      id: String(product._id),
      name: product.name,
      slug: product.slug,
      productCategory: product.productCategory,
      safetyProfile: product.safetyProfile,
      active: product.status,
      sellingPrice: product.sellingPrice,
      stock: product.stock,
      rating: product.rating,
      reviewCount: product.reviewCount,
      isSyntheticDemo: product.isSyntheticDemo,
      skinTypes: product.skinTypes,
      concerns: product.concerns,
      isActiveTreatment: product.isActiveTreatment,
      avoidWhenTriage: product.avoidWhenTriage,
      updatedAt: product.updatedAt,
    })),
    pagination: {
      page,
      limit,
      total: catalogCount,
      pages: Math.ceil(catalogCount / limit),
    },
  });
});

adminRoutes.patch("/admin/products/:productId", async (c) => {
  const productId = c.req.param("productId");
  const auth = c.get("auth");

  if (!Types.ObjectId.isValid(productId)) {
    throw new AppError("invalid_id", "Invalid Product ID format.", 400);
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError("product_not_found", "Product not found.", 404);
  }

  const body = await c.req.json().catch(() => ({}));
  const updates: any = {};
  if (typeof body.stock === "number") updates.stock = body.stock;
  if (typeof body.sellingPrice === "number") updates.sellingPrice = body.sellingPrice;
  if (typeof body.status === "boolean") updates.status = body.status;
  if (body.safetyProfile) updates.safetyProfile = body.safetyProfile;

  await Product.updateOne({ _id: productId }, { $set: updates });
  await createAuditLog({ userId: auth.userId, eventType: "PRODUCT_UPDATED_BY_ADMIN", c, metadata: { productId, updates } });

  return c.json({ ok: true });
});

adminRoutes.get("/admin/orders", async (c) => {
  const limit = readLimit(c.req.query("limit"));
  const orders = await Order.find().sort({ createdAt: -1 }).limit(limit).lean();

  const userIds = orders.map(o => o.userId).filter(id => Types.ObjectId.isValid(id));
  const users = await User.find({ _id: { $in: userIds } }).select({ email: 1 }).lean();
  const emailMap = new Map(users.map(u => [String(u._id), u.email]));

  return c.json({
    ok: true,
    orders: orders.map(o => ({
      ...o,
      email: emailMap.get(o.userId) || o.userId
    }))
  });
});

adminRoutes.get("/admin/reports", async (c) => {
  const limit = readLimit(c.req.query("limit"));
  const reports = await SkinReport.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .select({
      reportId: 1,
      userId: 1,
      generatedAt: 1,
      uploadMetadata: 1,
      "skinAnalysisSummary.skinType": 1,
      "skinAnalysisSummary.estimatedCondition": 1,
      "skinAnalysisSummary.acneSeverity": 1,
      "safetyTriage.level": 1,
      "recommendationGroundingSummary.mode": 1,
      "recommendationGroundingSummary.llmUsed": 1,
      selectedProductSlugs: 1,
      reportHash: 1,
      pdfGenerated: 1,
    })
    .lean();

  const userIds = reports.map(r => r.userId).filter(id => Types.ObjectId.isValid(id));
  const users = await User.find({ _id: { $in: userIds } }).select({ email: 1 }).lean();
  const emailMap = new Map(users.map(u => [String(u._id), u.email]));

  return c.json({
    ok: true,
    reports: reports.map(r => ({
      ...r,
      email: emailMap.get(r.userId) || r.userId
    }))
  });
});

adminRoutes.get("/admin/audit-logs", async (c) => {
  const limit = readLimit(c.req.query("limit"));
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).lean();

  const userIds = logs.map(l => l.userId).filter((id): id is any => !!id && Types.ObjectId.isValid(String(id)));
  const users = await User.find({ _id: { $in: userIds } }).select({ email: 1 }).lean();
  const emailMap = new Map(users.map(u => [String(u._id), u.email]));

  return c.json({
    ok: true,
    auditLogs: logs.map(l => ({
      id: String(l._id),
      eventType: l.eventType,
      userId: l.userId ? String(l.userId) : null,
      email: l.userId ? emailMap.get(String(l.userId)) : null,
      ipHash: l.ipHash,
      userAgent: l.userAgent,
      metadata: l.metadata,
      createdAt: l.createdAt
    }))
  });
});

adminRoutes.get("/admin/agent-runs", async (c) => {
  const limit = readLimit(c.req.query("limit"));
  const traces = await AgentActionTrace.find().sort({ createdAt: -1 }).limit(limit).lean();

  return c.json({
    ok: true,
    agentRuns: traces.map(t => ({
      traceId: String(t._id),
      userId: t.userId,
      conversationId: t.conversationId ? String(t.conversationId) : null,
      messageId: t.messageId ? String(t.messageId) : null,
      reportId: t.reportId,
      intent: t.intent,
      tools: t.tools,
      visualApis: t.visualApis,
      productFiltersUsed: t.productFiltersUsed,
      safetyRulesTriggered: t.safetyRulesTriggered,
      finalStatus: t.finalStatus,
      userSafeNotes: t.userSafeNotes,
      createdAt: t.createdAt
    }))
  });
});

adminRoutes.get("/admin/safety", async (c) => {
  const [
    highRiskCount,
    uncertainCount,
    moderateRiskCount,
    lowRiskCount,
    safetyPassed,
    safetyFallback,
    safetyBlocked,
    recentHighRiskReports,
  ] = await Promise.all([
    SkinReport.countDocuments({ "safetyTriage.level": "HIGH_RISK" }),
    SkinReport.countDocuments({ "safetyTriage.level": "UNCERTAIN" }),
    SkinReport.countDocuments({ "safetyTriage.level": "MODERATE_RISK" }),
    SkinReport.countDocuments({ "safetyTriage.level": "LOW_RISK" }),
    RecommendationGrounding.countDocuments({ safetyRecommendationGuard: "passed" }),
    RecommendationGrounding.countDocuments({ safetyRecommendationGuard: "fallback_used" }),
    RecommendationGrounding.countDocuments({ safetyRecommendationGuard: "blocked" }),
    SkinReport.find({ "safetyTriage.level": { $in: ["HIGH_RISK", "UNCERTAIN"] } })
      .sort({ createdAt: -1 })
      .limit(10)
      .select({ reportId: 1, userId: 1, "safetyTriage.level": 1, "safetyTriage.reasons": 1, createdAt: 1 })
      .lean(),
  ]);

  const userIds = recentHighRiskReports.map(r => r.userId).filter(id => Types.ObjectId.isValid(id));
  const users = await User.find({ _id: { $in: userIds } }).select({ email: 1 }).lean();
  const emailMap = new Map(users.map(u => [String(u._id), u.email]));

  return c.json({
    ok: true,
    safetyMetrics: {
      highRiskCount,
      uncertainCount,
      moderateRiskCount,
      lowRiskCount,
      safetyPassed,
      safetyFallback,
      safetyBlocked,
    },
    recentHighRiskReports: recentHighRiskReports.map(r => ({
      ...r,
      email: emailMap.get(r.userId) || r.userId
    }))
  });
});

function readLimit(value?: string) {
  const parsed = Number(value ?? 50);
  return Number.isFinite(parsed) ? Math.max(1, Math.min(100, Math.floor(parsed))) : 50;
}

function readPage(value?: string) {
  const parsed = Number(value ?? 1);
  return Number.isFinite(parsed) ? Math.max(1, Math.floor(parsed)) : 1;
}

function countsByKey(rows: Array<{ _id?: string; count: number }>) {
  return rows.reduce<Record<string, number>>((acc, row) => {
    acc[String(row._id ?? "unknown")] = row.count;
    return acc;
  }, {});
}

function rate(count: number, total: number) {
  return total ? Math.round((count / total) * 1000) / 10 : 0;
}

// GET products needing QA review
adminRoutes.get("/admin/products/qa", async (c) => {
  const products = await Product.find({
    $or: [
      { ingredients: { $size: 0 } },
      { safetyProfile: { $in: ["unknown", "", null] } },
      { productCategory: { $in: ["", null] } }
    ]
  }).limit(100).lean();

  return c.json({ ok: true, products });
});

// PATCH product metadata
adminRoutes.patch("/admin/products/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => ({}));

  const updateFields: any = {};
  if (Array.isArray(body.ingredients)) {
    updateFields.ingredients = body.ingredients;
  }
  if (typeof body.safetyProfile === "string") {
    updateFields.safetyProfile = body.safetyProfile;
  }
  if (typeof body.productCategory === "string") {
    updateFields.productCategory = body.productCategory;
  }
  if (typeof body.status === "boolean") {
    updateFields.status = body.status;
  }

  const product = await Product.findByIdAndUpdate(
    id,
    { $set: updateFields },
    { new: true }
  ).lean();

  if (!product) {
    return c.json({ ok: false, error: "product_not_found" }, 404);
  }

  return c.json({ ok: true, product });
});

// GET evidence needing QA review
adminRoutes.get("/admin/evidence/qa", async (c) => {
  const evidence = await IngredientEvidence.find({
    $or: [
      { sourceUrl: { $in: ["", null] } },
      { citationText: { $in: ["", null] } },
      { evidenceStrength: "limited" }
    ]
  }).limit(100).lean();

  return c.json({ ok: true, evidence });
});

// PATCH evidence metadata
adminRoutes.patch("/admin/evidence/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json().catch(() => ({}));

  const updateFields: any = {};
  if (typeof body.sourceTitle === "string") {
    updateFields.sourceTitle = body.sourceTitle;
  }
  if (typeof body.sourceUrl === "string") {
    updateFields.sourceUrl = body.sourceUrl;
  }
  if (typeof body.citationText === "string") {
    updateFields.citationText = body.citationText;
  }
  if (typeof body.evidenceStrength === "string") {
    updateFields.evidenceStrength = body.evidenceStrength;
  }
  if (typeof body.summary === "string") {
    updateFields.summary = body.summary;
  }

  const record = await IngredientEvidence.findByIdAndUpdate(
    id,
    { $set: updateFields },
    { new: true }
  ).lean();

  if (!record) {
    return c.json({ ok: false, error: "evidence_not_found" }, 404);
  }

  return c.json({ ok: true, evidence: record });
});

// GET admin system health metrics & error logs
adminRoutes.get("/admin/system-health", async (c) => {
  const includeKeyPrefix = c.req.query("dev") === "true" || process.env.NODE_ENV !== "production";
  const aiDiagnostics = getAiRuntimeDiagnostics({ includeKeyPrefix });

  const [errorLogs, warningCount, errorCount, fallbackCount] = await Promise.all([
    SystemEvent.find().sort({ createdAt: -1 }).limit(100).lean(),
    SystemEvent.countDocuments({ eventType: "WARNING" }),
    SystemEvent.countDocuments({ eventType: "ERROR" }),
    SystemEvent.countDocuments({ eventType: "FALLBACK_USED" }),
  ]);

  const readyState = connection.readyState;
  const mongoStatus = readyState === 1 ? "connected" : "disconnected";

  return c.json({
    ok: true,
    mongoStatus,
    aiDiagnostics,
    errorLogs: errorLogs.map(log => ({
      id: String(log._id),
      eventType: log.eventType,
      message: log.message,
      stack: log.stack,
      createdAt: log.createdAt,
    })),
    stats: {
      warningCount,
      errorCount,
      fallbackCount,
    }
  });
});
