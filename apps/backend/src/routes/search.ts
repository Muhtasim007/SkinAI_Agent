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

  const results: any[] = [];

  // 1. General routes
  const routesList = [
    { id: "route-new-chat", type: "chat", title: "New Chat", snippet: "Start a fresh skincare support conversation", href: "/chat", source: "user_history" },
    { id: "route-skin-journey", type: "routine", title: "Skin Journey", snippet: "View your model-estimated progress dashboard", href: "/skin-journey", source: "user_history" },
    { id: "route-routine", type: "routine", title: "Routine Tracker", snippet: "Track daily supportive routine steps", href: "/routine", source: "user_history" },
    { id: "route-reports", type: "report", title: "Report History", snippet: "Open historical non-diagnostic reports list", href: "/reports", source: "user_history" },
    { id: "route-cart", type: "product", title: "Shopping Cart", snippet: "Open cart and checkout", href: "/cart", source: "database" },
    { id: "route-preferences", type: "routine", title: "Preferences", snippet: "Personalization and sensitivity settings", href: "/preferences", source: "user_history" },
    { id: "route-ingredient-notes", type: "ingredient", title: "Ingredient Notes", snippet: "Browse evidence-informed ingredient notes", href: "/ingredient-notes", source: "ingredient_notes" },
  ];

  for (const item of routesList) {
    if (!q || item.title.toLowerCase().includes(q.toLowerCase()) || item.snippet.toLowerCase().includes(q.toLowerCase())) {
      results.push({
        id: item.id,
        type: item.type,
        title: item.title,
        snippet: item.snippet,
        href: item.href,
        source: item.source,
      });
    }
  }

  // 2. Admin Tools (Admin Only)
  if (role === "admin") {
    const matchQuery = (title: string, snippet: string) => {
      if (!q) return true;
      const lower = q.toLowerCase();
      return title.toLowerCase().includes(lower) || snippet.toLowerCase().includes(lower);
    };

    if (matchQuery("Admin Dashboard", "Manage users and system statistics")) {
      results.push({
        id: "admin-home",
        type: "admin_tool",
        title: "Admin Dashboard Overview",
        snippet: "Primary admin control panel and user analytics.",
        href: "/admin",
        badge: "Admin Only",
        source: "admin",
      });
    }
    if (matchQuery("Agentic Reliability", "Evaluation dashboard and traces")) {
      results.push({
        id: "admin-agentic",
        type: "admin_tool",
        title: "Agentic Reliability Dashboard",
        snippet: "Trace explorer, evaluation benchmark panel, and critic status reports.",
        href: "/admin/agentic",
        badge: "Admin Only",
        source: "admin",
      });
    }
  }

  // 3. User Chats
  for (const chat of chats) {
    results.push({
      id: String(chat._id),
      type: "chat",
      title: chat.title || "Untitled Chat",
      snippet: "Saved conversation history snippet",
      href: `/chat?conversationId=${chat._id}`,
      source: "user_history",
    });
  }

  // 4. Reports
  for (const report of reports) {
    results.push({
      id: report.reportId,
      type: "report",
      title: `Report ${report.reportId}`,
      snippet: report.skinAnalysisSummary?.estimatedCondition || "Non-diagnostic visual support report",
      href: `/reports/${report.reportId}`,
      source: "user_history",
    });
  }

  // 5. Products
  for (const p of products) {
    results.push({
      id: String(p._id),
      type: "product",
      title: p.name,
      snippet: `Category: ${p.productCategory || "Skincare"}. Key Ingredients: ${(p.ingredients || []).slice(0, 3).join(", ")}`,
      href: `/chat?product=${p.slug}`,
      source: "database",
    });
  }

  // 6. Orders
  for (const order of orders) {
    results.push({
      id: String(order._id),
      type: "order",
      title: `Order ${order.orderNumber}`,
      snippet: `Status: ${order.status}. Tracking: ${order.trackingNumber || "N/A"}`,
      href: `/orders`,
      source: "user_history",
    });
  }

  // 7. Ingredient Evidence
  for (const item of evidence) {
    results.push({
      id: item.ingredientKey,
      type: "ingredient",
      title: item.displayName,
      snippet: `Ingredient Key: ${item.ingredientKey}. Concerns: ${(item.concerns || []).slice(0, 3).join(", ")}`,
      href: `/ingredient-notes?q=${item.ingredientKey}`,
      source: "ingredient_notes",
    });
  }

  return c.json({
    ok: true,
    results,
  });
});

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
