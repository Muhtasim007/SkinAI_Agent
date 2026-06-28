import { Order } from "../models/order";

export async function createOrderFromCheckout(input: {
  userId: string;
  checkoutSessionId: any;
  cartId: any;
  items: Array<{
    productId: any;
    productSlug?: string;
    nameSnapshot: string;
    unitPriceSnapshot: number;
    quantity: number;
  }>;
  subtotal: number;
  safetyNoticeAccepted: boolean;
}) {
  const now = new Date();
  const order = await Order.create({
    userId: input.userId,
    orderNumber: await generateUniqueOrderNumber(now),
    checkoutSessionId: input.checkoutSessionId,
    cartId: input.cartId,
    items: input.items,
    subtotal: input.subtotal,
    status: "processing",
    trackingNumber: await generateUniqueTrackingNumber(),
    trackingEvents: [
      {
        status: "created",
        message: "Sandbox order created. No payment was collected.",
        timestamp: now,
      },
      {
        status: "processing",
        message: "Processing started.",
        timestamp: now,
      },
    ],
    paymentMode: "sandbox_no_payment",
    paymentStatus: "sandbox_confirmed",
    safetyNoticeAccepted: input.safetyNoticeAccepted,
  });
  return order;
}

export async function listOrders(userId: string) {
  return Order.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
}

export async function latestOrder(userId: string) {
  return Order.findOne({ userId }).sort({ createdAt: -1 }).lean();
}

export async function findOrderByNumber(userId: string, orderNumber: string) {
  return Order.findOne({
    userId,
    orderNumber: orderNumber.trim().toUpperCase(),
  }).lean();
}

async function generateUniqueOrderNumber(date: Date) {
  const prefix = `ORD-${date.toISOString().slice(0, 10).replace(/-/g, "")}`;
  for (let i = 0; i < 20; i++) {
    const candidate = `${prefix}-${randomDigits(4)}`;
    if (!(await Order.exists({ orderNumber: candidate }))) return candidate;
  }
  return `${prefix}-${Date.now().toString().slice(-6)}`;
}

async function generateUniqueTrackingNumber() {
  for (let i = 0; i < 20; i++) {
    const candidate = `TRK-${randomAlphaNum(6)}`;
    if (!(await Order.exists({ trackingNumber: candidate }))) return candidate;
  }
  return `TRK-${Date.now().toString(36).toUpperCase().slice(-8)}`;
}

function randomDigits(count: number) {
  return Array.from({ length: count }, () => Math.floor(Math.random() * 10)).join("");
}

function randomAlphaNum(count: number) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: count }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}
