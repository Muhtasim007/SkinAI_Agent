import { Hono } from "hono";
import {
  findOrderByNumber,
  latestOrder,
  listOrders,
} from "../services/order-service";
import { createActionTrace } from "../services/agent-trace-service";
import { createToolCallLog } from "../services/agent-tool-log-service";
import { createAuditLog } from "../services/audit-log-service";

export const orderRoutes = new Hono();

orderRoutes.get("/orders", async (c) => {
  const { userId } = c.get("auth");
  const orders = await listOrders(userId);
  return c.json({ ok: true, orders: orders.map(serializeOrder) });
});

orderRoutes.get("/orders/latest", async (c) => {
  const { userId } = c.get("auth");
  const order = await latestOrder(userId);
  const trace = await createActionTrace({
    userId,
    intent: "order_tracking",
    tools: ["order_tracking"],
    finalStatus: order ? "success" : "blocked",
    userSafeNotes: [order ? "Loaded latest order tracking." : "No order found."],
  });
  await createToolCallLog({
    userId,
    actionTraceId: trace._id,
    toolName: "order_tracking",
    toolCategory: "order",
    status: order ? "success" : "blocked",
    outputSummary: { orderNumber: order?.orderNumber ?? null },
  });

  if (!order) {
    return c.json({
      ok: true,
      order: null,
      message: "No order found for this user.",
      actionTrace: trace,
    });
  }
  await createAuditLog({ userId, eventType: "ORDER_VIEWED", c, metadata: { orderNumber: order.orderNumber, latest: true } });
  return c.json({ ok: true, order: serializeOrder(order), actionTrace: trace });
});

orderRoutes.get("/orders/:orderNumber", async (c) => {
  const { userId } = c.get("auth");
  const order = await findOrderByNumber(userId, c.req.param("orderNumber"));
  if (!order) {
    return c.json({ ok: false, error: "order_not_found", message: "No order found for that order number." }, 404);
  }
  await createAuditLog({ userId, eventType: "ORDER_VIEWED", c, metadata: { orderNumber: order.orderNumber } });
  return c.json({ ok: true, order: serializeOrder(order) });
});

export function serializeOrder(order: any) {
  return {
    id: String(order._id),
    orderNumber: order.orderNumber,
    checkoutSessionId: String(order.checkoutSessionId),
    cartId: String(order.cartId),
    items: (order.items ?? []).map((item: any) => ({
      productId: String(item.productId),
      productSlug: item.productSlug,
      nameSnapshot: item.nameSnapshot,
      unitPriceSnapshot: item.unitPriceSnapshot,
      quantity: item.quantity,
      lineTotal: item.unitPriceSnapshot * item.quantity,
    })),
    subtotal: order.subtotal,
    status: order.status,
    trackingNumber: order.trackingNumber,
    trackingEvents: order.trackingEvents ?? [],
    paymentMode: order.paymentMode,
    paymentStatus: order.paymentStatus,
    safetyNoticeAccepted: order.safetyNoticeAccepted,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}
