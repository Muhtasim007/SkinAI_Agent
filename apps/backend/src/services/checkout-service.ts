import { Types } from "mongoose";
import { Cart } from "../models/cart";
import { CheckoutSession } from "../models/checkout-session";
import { AppError } from "./errors";
import { getOrCreateActiveCart, serializeCart } from "./cart-service";
import { createOrderFromCheckout } from "./order-service";
import { createActionTrace } from "./agent-trace-service";
import { createToolCallLog } from "./agent-tool-log-service";

export async function prepareCheckout(input: {
  userId: string;
  conversationId?: string;
  messageId?: string;
}) {
  const cart = await getOrCreateActiveCart(input.userId);
  if (!cart.items.length) {
    throw new AppError("empty_cart", "Cannot prepare checkout for an empty cart", 400);
  }

  const itemsSnapshot = cart.items.map((item) => ({
    productId: item.productId,
    productSlug: item.productSlug,
    nameSnapshot: item.nameSnapshot,
    unitPriceSnapshot: item.unitPriceSnapshot,
    quantity: item.quantity,
  }));
  const subtotal = itemsSnapshot.reduce(
    (sum, item) => sum + item.unitPriceSnapshot * item.quantity,
    0,
  );

  const session = await CheckoutSession.create({
    userId: input.userId,
    cartId: cart._id,
    status: "prepared",
    itemsSnapshot,
    subtotal,
    confirmCheckout: false,
    acceptNonMedicalDisclaimer: false,
    acceptSandboxCheckout: false,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  });

  const trace = await createActionTrace({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    intent: "checkout_action",
    tools: ["checkout_prepare"],
    finalStatus: "success",
    userSafeNotes: ["Prepared sandbox checkout session."],
  });

  await createToolCallLog({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    actionTraceId: trace._id,
    toolName: "checkout_prepare",
    toolCategory: "checkout",
    status: "success",
    inputSummary: { cartId: String(cart._id) },
    outputSummary: { checkoutSessionId: String(session._id), subtotal },
  });

  return {
    checkoutSession: serializeCheckoutSession(session),
    cart: serializeCart(cart),
    actionTrace: trace,
  };
}

export async function confirmCheckout(input: {
  userId: string;
  checkoutSessionId: string;
  confirmCheckout: boolean;
  acceptNonMedicalDisclaimer: boolean;
  acceptSandboxCheckout: boolean;
  conversationId?: string;
  messageId?: string;
}) {
  if (
    !input.confirmCheckout ||
    !input.acceptNonMedicalDisclaimer ||
    !input.acceptSandboxCheckout
  ) {
    throw new AppError(
      "checkout_flags_required",
      "Confirm checkout, non-medical disclaimer, and sandbox checkout acceptance are all required.",
      400,
    );
  }
  if (!Types.ObjectId.isValid(input.checkoutSessionId)) {
    throw new AppError("invalid_checkout_session_id", "Invalid checkout session id", 400);
  }

  const session = await CheckoutSession.findOne({
    _id: new Types.ObjectId(input.checkoutSessionId),
    userId: input.userId,
  });
  if (!session) throw new AppError("checkout_session_not_found", "Checkout session not found", 404);
  if (session.expiresAt && session.expiresAt.getTime() < Date.now()) {
    session.status = "expired";
    await session.save();
    throw new AppError("checkout_session_expired", "Checkout session expired", 410);
  }

  if (session.status === "confirmed" && session.createdOrderId) {
    const order = await import("../models/order").then(({ Order }) =>
      Order.findById(session.createdOrderId).lean(),
    );
    return { checkoutSession: serializeCheckoutSession(session), order };
  }

  if (session.status !== "prepared") {
    throw new AppError("checkout_not_prepared", "Checkout session cannot be confirmed", 409);
  }

  const cart = await Cart.findOne({
    _id: session.cartId,
    userId: input.userId,
    status: "active",
  });
  if (!cart) throw new AppError("cart_not_found", "Active cart not found", 404);

  const order = await createOrderFromCheckout({
    userId: input.userId,
    checkoutSessionId: session._id,
    cartId: cart._id,
    items: session.itemsSnapshot.map((item) => ({
      productId: item.productId,
      productSlug: item.productSlug ?? undefined,
      nameSnapshot: item.nameSnapshot,
      unitPriceSnapshot: item.unitPriceSnapshot,
      quantity: item.quantity,
    })),
    subtotal: session.subtotal,
    safetyNoticeAccepted: input.acceptNonMedicalDisclaimer,
  });

  session.status = "confirmed";
  session.confirmCheckout = true;
  session.acceptNonMedicalDisclaimer = true;
  session.acceptSandboxCheckout = true;
  session.createdOrderId = order._id;
  cart.status = "checked_out";
  await Promise.all([session.save(), cart.save()]);

  const trace = await createActionTrace({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    intent: "checkout_action",
    tools: ["checkout_confirm", "order_create"],
    finalStatus: "success",
    userSafeNotes: [`Sandbox checkout completed as ${order.orderNumber}.`],
  });

  await createToolCallLog({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    actionTraceId: trace._id,
    toolName: "checkout_confirm",
    toolCategory: "checkout",
    status: "success",
    inputSummary: {
      checkoutSessionId: input.checkoutSessionId,
      sandboxOnly: true,
    },
    outputSummary: {
      orderNumber: order.orderNumber,
      trackingNumber: order.trackingNumber,
    },
  });

  return {
    checkoutSession: serializeCheckoutSession(session),
    order,
    actionTrace: trace,
  };
}

export async function getCheckoutSession(userId: string, checkoutSessionId: string) {
  if (!Types.ObjectId.isValid(checkoutSessionId)) {
    throw new AppError("invalid_checkout_session_id", "Invalid checkout session id", 400);
  }
  const session = await CheckoutSession.findOne({
    _id: new Types.ObjectId(checkoutSessionId),
    userId,
  }).lean();
  if (!session) throw new AppError("checkout_session_not_found", "Checkout session not found", 404);
  return serializeCheckoutSession(session);
}

export function serializeCheckoutSession(session: any) {
  return {
    id: String(session._id),
    cartId: String(session.cartId),
    status: session.status,
    itemsSnapshot: (session.itemsSnapshot ?? []).map((item: any) => ({
      productId: String(item.productId),
      productSlug: item.productSlug,
      nameSnapshot: item.nameSnapshot,
      unitPriceSnapshot: item.unitPriceSnapshot,
      quantity: item.quantity,
      lineTotal: item.unitPriceSnapshot * item.quantity,
    })),
    subtotal: session.subtotal,
    confirmCheckout: session.confirmCheckout,
    acceptNonMedicalDisclaimer: session.acceptNonMedicalDisclaimer,
    acceptSandboxCheckout: session.acceptSandboxCheckout,
    createdOrderId: session.createdOrderId ? String(session.createdOrderId) : undefined,
    expiresAt: session.expiresAt,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    paymentMode: "sandbox_no_payment",
    sandboxNotice: "Sandbox checkout only. No real payment is collected.",
  };
}
