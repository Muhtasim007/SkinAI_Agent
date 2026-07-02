import { Types } from "mongoose";
import { PendingAgentAction } from "../models/pending-agent-action";
import { findCartProduct } from "./cart-service";
import { createActionTrace } from "./agent-trace-service";
import { createAuditLog } from "./audit-log-service";

export async function createPendingCartAdd(input: {
  userId: string;
  conversationId?: string;
  messageId?: string;
  productIdOrSlug: string;
  quantity?: number;
  source: "chat" | "product_card" | "quick_action" | "agent_tool";
}) {
  const quantity = input.quantity ?? 1;
  const product = await findCartProduct(input.productIdOrSlug);
  const conversationId =
    input.conversationId && Types.ObjectId.isValid(input.conversationId)
      ? new Types.ObjectId(input.conversationId)
      : undefined;
  const messageId =
    input.messageId && Types.ObjectId.isValid(input.messageId)
      ? new Types.ObjectId(input.messageId)
      : undefined;

  const existingQuery: Record<string, unknown> = {
    userId: input.userId,
    actionType: "cart_add_item",
    status: "pending",
    "payload.productId": String(product._id),
  };
  if (conversationId) {
    existingQuery.conversationId = conversationId;
  }

  const existingPendingAction = await PendingAgentAction.findOne(existingQuery)
    .sort({ createdAt: -1 });
  if (existingPendingAction && existingPendingAction.expiresAt > new Date()) {
    return existingPendingAction;
  }

  // Expiration: 15 minutes from now
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  const pendingAction = await PendingAgentAction.create({
    userId: input.userId,
    conversationId,
    messageId,
    actionType: "cart_add_item",
    status: "pending",
    payload: {
      productId: String(product._id),
      productSlug: product.slug,
      productName: product.name,
      quantity,
      priceSnapshot: Number(product.sellingPrice ?? 0),
      source: input.source,
    },
    preview: {
      title: "Approve add to cart",
      productName: product.name,
      price: Number(product.sellingPrice ?? 0),
      quantity,
      safetyProfile: (product as any).safetyProfile || "gentle_support",
    },
    expiresAt,
  });

  // Create action trace step
  await createActionTrace({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    intent: "cart_action",
    tools: ["cart_add_item"],
    finalStatus: "success",
    userSafeNotes: [
      "Cart add requested",
      "Human approval required",
      `Pending action created for ${product.name}`,
    ],
  });

  // Create audit log event
  await createAuditLog({
    userId: input.userId,
    eventType: "CART_ADD_APPROVAL_REQUESTED",
    metadata: {
      productId: String(product._id),
      productSlug: product.slug || "",
      quantity,
      pendingActionId: String(pendingAction._id),
    },
  });

  return pendingAction;
}
