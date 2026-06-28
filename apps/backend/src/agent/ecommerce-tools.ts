import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from "../services/cart-service";
import {
  confirmCheckout,
  prepareCheckout,
} from "../services/checkout-service";
import {
  findOrderByNumber,
  latestOrder,
  listOrders,
} from "../services/order-service";
import { serializeOrder } from "../routes/orders";

export type ToolContext = {
  userId: string;
  conversationId?: string;
  messageId?: string;
};

export function createEcommerceTools(ctx: ToolContext) {
  const cartView = new DynamicStructuredTool({
    name: "cart_view",
    description: "View the user's database-backed active cart.",
    schema: z.object({}),
    func: async () => JSON.stringify({ cart: await getCart(ctx.userId) }),
  });

  const cartAddItem = new DynamicStructuredTool({
    name: "cart_add_item",
    description:
      "Request to add a product to the user's cart. This creates a pending approval request. Product must be a database product id or slug.",
    schema: z.object({
      productIdOrSlug: z.string().min(1),
      quantity: z.number().int().min(1).max(20).optional(),
    }),
    func: async (input) => {
      try {
        const { createPendingCartAdd } = await import("../services/pending-agent-action-service");
        const pendingAction = await createPendingCartAdd({
          userId: ctx.userId,
          conversationId: ctx.conversationId,
          messageId: ctx.messageId,
          productIdOrSlug: input.productIdOrSlug,
          quantity: input.quantity,
          source: "agent_tool",
        });
        return JSON.stringify({
          pendingAction: {
            id: String(pendingAction._id),
            actionType: pendingAction.actionType,
            status: pendingAction.status,
            preview: pendingAction.preview,
          },
          message: "Approval required to add item to cart.",
        });
      } catch (err: any) {
        return JSON.stringify({ error: err.message || "failed_to_create_pending_action" });
      }
    },
  });

  const cartUpdateItem = new DynamicStructuredTool({
    name: "cart_update_item",
    description: "Update quantity for an item already in the user's cart.",
    schema: z.object({
      productIdOrSlug: z.string().min(1),
      quantity: z.number().int().min(1).max(20),
    }),
    func: async (input) =>
      JSON.stringify({
        cart: await updateCartItem({
          userId: ctx.userId,
          productIdOrSlug: input.productIdOrSlug,
          quantity: input.quantity,
        }),
      }),
  });

  const cartRemoveItem = new DynamicStructuredTool({
    name: "cart_remove_item",
    description: "Remove a product from the user's cart.",
    schema: z.object({ productIdOrSlug: z.string().min(1) }),
    func: async (input) =>
      JSON.stringify({
        cart: await removeCartItem({
          userId: ctx.userId,
          productIdOrSlug: input.productIdOrSlug,
        }),
      }),
  });

  const cartClear = new DynamicStructuredTool({
    name: "cart_clear",
    description: "Clear the user's active cart.",
    schema: z.object({}),
    func: async () => JSON.stringify({ cart: await clearCart(ctx.userId) }),
  });

  const checkoutPrepare = new DynamicStructuredTool({
    name: "checkout_prepare",
    description:
      "Prepare a sandbox checkout session. This does not collect payment and does not create an order.",
    schema: z.object({}),
    func: async () =>
      JSON.stringify(
        await prepareCheckout({
          userId: ctx.userId,
          conversationId: ctx.conversationId,
          messageId: ctx.messageId,
        }),
      ),
  });

  const checkoutConfirm = new DynamicStructuredTool({
    name: "checkout_confirm",
    description:
      "Confirm a sandbox checkout only when the user explicitly accepts checkout, non-medical disclaimer, and sandbox/no-payment terms.",
    schema: z.object({
      checkoutSessionId: z.string().min(1),
      confirmCheckout: z.boolean(),
      acceptNonMedicalDisclaimer: z.boolean(),
      acceptSandboxCheckout: z.boolean(),
    }),
    func: async (input) =>
      JSON.stringify(
        await confirmCheckout({
          userId: ctx.userId,
          conversationId: ctx.conversationId,
          messageId: ctx.messageId,
          ...input,
        }),
      ),
  });

  const orderTracking = new DynamicStructuredTool({
    name: "order_tracking",
    description:
      "Track an order by order number, or get the latest order if no order number is provided.",
    schema: z.object({ orderNumber: z.string().optional() }),
    func: async (input) => {
      const order = input.orderNumber
        ? await findOrderByNumber(ctx.userId, input.orderNumber)
        : await latestOrder(ctx.userId);
      return JSON.stringify({
        order: order ? serializeOrder(order) : null,
        message: order ? undefined : "No order found.",
      });
    },
  });

  const orderHistory = new DynamicStructuredTool({
    name: "order_history",
    description:
      "Fetches the authenticated user's MongoDB order history across all conversations. Use this whenever the user asks for order history, previous orders, my orders, latest order, tracking, purchase history, or the quick action 'Show order history.'.",
    schema: z.object({}),
    func: async () =>
      JSON.stringify({
        orders: (await listOrders(ctx.userId)).map(serializeOrder),
      }),
  });

  return [
    cartView,
    cartAddItem,
    cartUpdateItem,
    cartRemoveItem,
    cartClear,
    checkoutPrepare,
    checkoutConfirm,
    orderTracking,
    orderHistory,
  ] as const;
}
