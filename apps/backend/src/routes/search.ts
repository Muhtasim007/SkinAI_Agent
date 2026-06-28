import { Hono } from "hono";
import { Conversation } from "../models/conversation";
import { SkinReport } from "../models/skin-report";
import { Product } from "../models/product";
import { Order } from "../models/order";
import { IngredientEvidence } from "../models/ingredient-evidence";

export const searchRoutes = new Hono();

searchRoutes.get("/search", async (c) => {
  const { userId, role } = c.get("auth");
  const q = String(c.req.query("q") ?? "").trim();
  const regex = q ? new RegExp(escapeRegex(q), "i") : /.*/;
  const [chats, reports, products, orders, evidence] = await Promise.all([
    Conversation.find({ userId, title: regex }).sort({ updatedAt: -1 }).limit(5).lean(),
    SkinReport.find({
      userId,
      $or: [
        { reportId: regex },
        { "skinAnalysisSummary.estimatedCondition": regex },
        { "skinAnalysisSummary.acneSeverity": regex },
      ],
    }).sort({ generatedAt: -1 }).limit(5).lean(),
    Product.find({ status: true, $or: [{ name: regex }, { slug: regex }, { productCategory: regex }, { ingredients: regex }] }).limit(8).lean(),
    Order.find({ userId, $or: [{ orderNumber: regex }, { trackingNumber: regex }, { status: regex }] }).sort({ createdAt: -1 }).limit(5).lean(),
    IngredientEvidence.find({ $or: [{ ingredientKey: regex }, { displayName: regex }, { concerns: regex }] }).limit(8).lean(),
  ]);

  const routeResults = [
    route("route", "New chat", "Start a fresh conversation", "/chat"),
    route("route", "Skin Journey", "Model-estimated progress dashboard", "/skin-journey"),
    route("route", "Routine Tracker", "Track supportive routine steps", "/routine"),
    route("route", "Reports", "Open report history", "/reports"),
    route("route", "Cart", "Open cart", "/cart"),
    route("route", "Preferences", "Personalization settings", "/preferences"),
  ].filter((item) => !q || item.title.toLowerCase().includes(q.toLowerCase()));
  if (role === "admin" || role === "researcher") {
    routeResults.push(route("route", "AgentOps", "Evaluation dashboard", "/agent-ops"));
    routeResults.push(route("route", "Research Export", "Anonymized exports", "/research-export"));
  }

  return c.json({
    ok: true,
    results: [
      ...routeResults,
      ...chats.map((item) => route("chat", item.title || "Untitled chat", "Conversation", `/chat?conversationId=${item._id}`)),
      ...reports.map((item) => route("report", item.reportId, item.skinAnalysisSummary?.estimatedCondition || "Report", `/reports/${item.reportId}`)),
      ...products.map((item) => route("product", item.name, item.slug, `/chat?product=${item.slug}`)),
      ...orders.map((item) => route("order", item.orderNumber, item.status, `/orders`)),
      ...evidence.map((item) => route("evidence", item.displayName, item.sourceTitle, `/chat?evidence=${item.ingredientKey}`)),
    ],
  });
});

function route(type: string, title: string, subtitle: string, href: string) {
  return { type, title, subtitle, href, metadata: {} };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
