import { Hono } from "hono";
import { z } from "zod";
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from "../services/cart-service";
import { toErrorResponse } from "../services/errors";

export const cartRoutes = new Hono();

const addItemSchema = z.object({
  productId: z.string().optional(),
  productSlug: z.string().optional(),
  quantity: z.number().int().min(1).max(20).optional(),
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(1).max(20),
});

cartRoutes.get("/cart", async (c) => {
  try {
    const { userId } = c.get("auth");
    return c.json({ ok: true, cart: await getCart(userId) });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

cartRoutes.post("/cart/items", async (c) => {
  try {
    const { userId } = c.get("auth");
    const body = addItemSchema.parse(await c.req.json());
    const productIdOrSlug = body.productId ?? body.productSlug;
    if (!productIdOrSlug) {
      return c.json({ error: "missing_product", message: "productId or productSlug is required" }, 400);
    }
    const result = await addCartItem({
      userId,
      productIdOrSlug,
      quantity: body.quantity,
    });
    return c.json({ ok: true, ...result });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

cartRoutes.patch("/cart/items/:productId", async (c) => {
  try {
    const { userId } = c.get("auth");
    const body = updateItemSchema.parse(await c.req.json());
    const cart = await updateCartItem({
      userId,
      productIdOrSlug: c.req.param("productId"),
      quantity: body.quantity,
    });
    return c.json({ ok: true, cart });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

cartRoutes.delete("/cart/items/:productId", async (c) => {
  try {
    const { userId } = c.get("auth");
    const cart = await removeCartItem({
      userId,
      productIdOrSlug: c.req.param("productId"),
    });
    return c.json({ ok: true, cart });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

cartRoutes.delete("/cart", async (c) => {
  try {
    const { userId } = c.get("auth");
    return c.json({ ok: true, cart: await clearCart(userId) });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});
