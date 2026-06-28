import { Hono } from "hono";
import { SkinReport } from "../models/skin-report";
import { Conversation } from "../models/conversation";
import { Message } from "../models/message";
import { Routine } from "../models/routine";
import { Feedback } from "../models/feedback";
import { Order } from "../models/order";
import { UserConsent } from "../models/user-consent";
import { createAuditLog } from "../services/audit-log-service";

export const privacyRoutes = new Hono();

// Get counts of user data and consent settings
privacyRoutes.get("/privacy/data-summary", async (c) => {
  const { userId } = c.get("auth");

  const [reportsCount, conversationsCount, routinesCount, feedbackCount, ordersCount] = await Promise.all([
    SkinReport.countDocuments({ userId }),
    Conversation.countDocuments({ userId }),
    Routine.countDocuments({ userId }),
    Feedback.countDocuments({ userId }),
    Order.countDocuments({ userId }),
  ]);

  let consent = await UserConsent.findOne({ userId }).lean();
  if (!consent) {
    consent = await UserConsent.create({
      userId,
      researchConsent: false,
      visualComparisonConsent: false,
      anonymizedResearchShare: false,
    });
  }

  return c.json({
    ok: true,
    summary: {
      reportsCount,
      conversationsCount,
      routinesCount,
      feedbackCount,
      ordersCount,
    },
    consent: {
      researchConsent: consent.researchConsent,
      visualComparisonConsent: consent.visualComparisonConsent,
      anonymizedResearchShare: consent.anonymizedResearchShare,
    },
  });
});

// Update consent settings
privacyRoutes.post("/privacy/consent", async (c) => {
  const { userId } = c.get("auth");
  const body = await c.req.json().catch(() => ({}));

  const consent = await UserConsent.findOneAndUpdate(
    { userId },
    {
      $set: {
        researchConsent: !!body.researchConsent,
        visualComparisonConsent: !!body.visualComparisonConsent,
        anonymizedResearchShare: !!body.anonymizedResearchShare,
      },
    },
    { new: true, upsert: true }
  ).lean();

  await createAuditLog({
    userId,
    eventType: "PRIVACY_CONSENT_UPDATED",
    c,
    metadata: {
      researchConsent: String(consent.researchConsent),
      visualComparisonConsent: String(consent.visualComparisonConsent),
      anonymizedResearchShare: String(consent.anonymizedResearchShare),
    },
  });

  return c.json({
    ok: true,
    consent: {
      researchConsent: consent.researchConsent,
      visualComparisonConsent: consent.visualComparisonConsent,
      anonymizedResearchShare: consent.anonymizedResearchShare,
    },
  });
});

// Delete reports
privacyRoutes.delete("/privacy/reports", async (c) => {
  const { userId } = c.get("auth");

  const result = await SkinReport.deleteMany({ userId });

  await createAuditLog({
    userId,
    eventType: "PRIVACY_REPORTS_DELETED",
    c,
    metadata: { count: result.deletedCount },
  });

  return c.json({ ok: true, deletedCount: result.deletedCount });
});

// Delete chats
privacyRoutes.delete("/privacy/chats", async (c) => {
  const { userId } = c.get("auth");

  const [msgResult, convResult] = await Promise.all([
    Message.deleteMany({ userId }),
    Conversation.deleteMany({ userId }),
  ]);

  await createAuditLog({
    userId,
    eventType: "PRIVACY_CHATS_DELETED",
    c,
    metadata: {
      messagesDeleted: msgResult.deletedCount,
      conversationsDeleted: convResult.deletedCount,
    },
  });

  return c.json({
    ok: true,
    messagesDeleted: msgResult.deletedCount,
    conversationsDeleted: convResult.deletedCount,
  });
});

// Full data wipe
privacyRoutes.delete("/privacy/account", async (c) => {
  const { userId } = c.get("auth");

  const [
    reportsResult,
    msgResult,
    convResult,
    routinesResult,
    feedbackResult,
    consentResult,
  ] = await Promise.all([
    SkinReport.deleteMany({ userId }),
    Message.deleteMany({ userId }),
    Conversation.deleteMany({ userId }),
    Routine.deleteMany({ userId }),
    Feedback.deleteMany({ userId }),
    UserConsent.deleteMany({ userId }),
  ]);

  await createAuditLog({
    userId,
    eventType: "PRIVACY_ACCOUNT_WIPED",
    c,
    metadata: {
      reportsDeleted: reportsResult.deletedCount,
      messagesDeleted: msgResult.deletedCount,
      conversationsDeleted: convResult.deletedCount,
      routinesDeleted: routinesResult.deletedCount,
      feedbackDeleted: feedbackResult.deletedCount,
    },
  });

  return c.json({
    ok: true,
    summary: {
      reportsDeleted: reportsResult.deletedCount,
      messagesDeleted: msgResult.deletedCount,
      conversationsDeleted: convResult.deletedCount,
      routinesDeleted: routinesResult.deletedCount,
      feedbackDeleted: feedbackResult.deletedCount,
    },
  });
});
