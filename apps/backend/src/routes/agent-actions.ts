import { Hono } from "hono";
import { z } from "zod";
import { createPendingCartAdd } from "../services/pending-agent-action-service";
import { PendingAgentAction } from "../models/pending-agent-action";
import { Message } from "../models/message";
import { approveCart } from "../services/cart-release";
import { createAuditLog } from "../services/audit-log-service";
import { createActionTrace } from "../services/agent-trace-service";
import { toErrorResponse } from "../services/errors";
import { Types, type ClientSession } from "mongoose";

export const agentActionRoutes = new Hono();

const createPendingSchema = z.object({
  actionType: z.literal("cart_add_item"),
  productId: z.string().optional(),
  productSlug: z.string().optional(),
  quantity: z.number().int().min(1).max(20).optional(),
  source: z.enum(["chat", "product_card", "quick_action", "agent_tool"]).optional(),
});

async function updateCartConfirmationMessageStatus(
  userId: string,
  actionId: string,
  status: "executed" | "declined" | "expired" | "failed",
  session?: ClientSession,
) {
  await Message.updateMany(
    { userId, "attachments.actionId": actionId },
    {
      $set: {
        "attachments.$[attachment].status": status,
      },
    },
    {
      session,
      arrayFilters: [{ "attachment.actionId": actionId }],
    },
  );

  await Message.updateMany(
    {
      userId,
      $or: [
        { "metadata.pendingAction.id": actionId },
        { "metadata.pendingAction._id": actionId },
      ],
    },
    {
      $set: {
        "metadata.pendingAction.status": status,
      },
    },
    { session },
  );
}

agentActionRoutes.post("/agent-actions/pending", async (c) => {
  try {
    const { userId } = c.get("auth");
    const body = createPendingSchema.parse(await c.req.json());
    const productIdOrSlug = body.productId ?? body.productSlug;
    if (!productIdOrSlug) {
      return c.json({ error: "missing_product", message: "productId or productSlug is required" }, 400);
    }
    const pendingAction = await createPendingCartAdd({
      userId,
      productIdOrSlug,
      quantity: body.quantity,
      source: body.source ?? "product_card",
    });
    return c.json({
      success: true,
      pendingAction: {
        id: String(pendingAction._id),
        actionType: pendingAction.actionType,
        status: pendingAction.status,
        preview: pendingAction.preview,
        expiresAt: pendingAction.expiresAt,
      },
    });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

agentActionRoutes.post("/agent-actions/:actionId/approve", async (c) => {
  try {
    const { userId } = c.get("auth");
    const actionId = c.req.param("actionId");
    if (!Types.ObjectId.isValid(actionId)) {
      return c.json({ error: "invalid_action_id", message: "Invalid action ID" }, 400);
    }

    const id = new Types.ObjectId(actionId);
    const result = await approveCart(userId, id, session =>
      updateCartConfirmationMessageStatus(userId, String(id), "executed", session));
    return c.json(result);
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

agentActionRoutes.post("/agent-actions/:actionId/decline", async (c) => {
  try {
    const { userId } = c.get("auth");
    const actionId = c.req.param("actionId");
    if (!Types.ObjectId.isValid(actionId)) {
      return c.json({ error: "invalid_action_id", message: "Invalid action ID" }, 400);
    }

    const actionObjectId = new Types.ObjectId(actionId);
    const now = new Date();
    const pendingAction = await PendingAgentAction.findOneAndUpdate(
      {
        _id: actionObjectId,
        userId,
        status: "pending",
        expiresAt: { $gt: now },
      },
      { $set: { status: "declined", declinedAt: now } },
      { returnDocument: "after" },
    );

    if (!pendingAction) {
      const currentAction = await PendingAgentAction.findOne({
        _id: actionObjectId,
        userId,
      });
      if (!currentAction) {
        return c.json({ error: "not_found", message: "Pending action not found" }, 404);
      }
      if (currentAction.status === "pending" && currentAction.expiresAt <= now) {
        await PendingAgentAction.updateOne(
          { _id: actionObjectId, userId, status: "pending" },
          { $set: { status: "expired" } },
        );
        await updateCartConfirmationMessageStatus(userId, actionId, "expired");
        return c.json({ error: "expired", message: "Pending action has expired" }, 410);
      }
      return c.json(
        {
          error: "invalid_status",
          message: `Action has already been resolved with status: ${currentAction.status}`,
        },
        409,
      );
    }

    await updateCartConfirmationMessageStatus(userId, actionId, "declined");

    // Create action trace step
    await createActionTrace({
      userId,
      conversationId: pendingAction.conversationId ? String(pendingAction.conversationId) : undefined,
      messageId: pendingAction.messageId ? String(pendingAction.messageId) : undefined,
      intent: "cart_action",
      tools: ["cart_add_item"],
      finalStatus: "success",
      userSafeNotes: [
        "User declined cart add",
      ],
    });

    // Create audit log event
    await createAuditLog({
      userId,
      eventType: "CART_ADD_DECLINED",
      metadata: {
        productId: pendingAction.payload?.productId || "",
        quantity: pendingAction.payload?.quantity || 1,
        pendingActionId: String(pendingAction._id),
      },
    });

    return c.json({
      success: true,
      status: "declined",
      message: "No changes were made to your cart.",
    });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

agentActionRoutes.get("/agent-actions/:actionId", async (c) => {
  try {
    const { userId } = c.get("auth");
    const actionId = c.req.param("actionId");
    if (!Types.ObjectId.isValid(actionId)) {
      return c.json({ error: "invalid_action_id", message: "Invalid action ID" }, 400);
    }

    const pendingAction = await PendingAgentAction.findOne({
      _id: new Types.ObjectId(actionId),
      userId,
    });

    if (!pendingAction) {
      return c.json({ error: "not_found", message: "Pending action not found" }, 404);
    }

    return c.json({
      success: true,
      pendingAction: {
        id: String(pendingAction._id),
        actionType: pendingAction.actionType,
        status: pendingAction.status,
        preview: pendingAction.preview,
        expiresAt: pendingAction.expiresAt,
      },
    });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});
