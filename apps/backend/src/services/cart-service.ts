import { Types } from "mongoose";
import { Cart } from "../models/cart";
import { Product } from "../models/product";
import { AppError } from "./errors";
import { createActionTrace } from "./agent-trace-service";
import { createToolCallLog } from "./agent-tool-log-service";

export async function getOrCreateActiveCart(userId: string) {
  const existing = await Cart.findOne({ userId, status: "active" });
  if (existing) return existing;
  try {
    return await Cart.create({ userId, items: [], status: "active" });
  } catch (err) {
    const raced = await Cart.findOne({ userId, status: "active" });
    if (raced) return raced;
    throw err;
  }
}

export async function getCart(userId: string) {
  const cart = await getOrCreateActiveCart(userId);
  return serializeCart(cart);
}

export async function addCartItem(input: {
  userId: string;
  productIdOrSlug: string;
  quantity?: number;
  conversationId?: string;
  messageId?: string;
  expectedProduct?: {
    name: string;
    price: number;
  };
}) {
  const quantity = clampQuantity(input.quantity ?? 1);
  const product = await findCartProduct(input.productIdOrSlug);
  if (
    input.expectedProduct &&
    (product.name !== input.expectedProduct.name ||
      Number(product.sellingPrice ?? 0) !== input.expectedProduct.price)
  ) {
    throw new AppError(
      "stale_action",
      "Product details changed after this action was prepared. Review a new cart confirmation.",
      409,
    );
  }

  const trace = await createActionTrace({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    intent: "cart_action",
    tools: ["cart_add_item"],
    finalStatus: "success",
    userSafeNotes: [`Added ${product.name} to cart.`],
  });

  const cart = await getOrCreateActiveCart(input.userId);
  const now = new Date();
  const existing = cart.items.find((item) =>
    item.productId.equals(product._id),
  );

  if (existing) {
    existing.quantity = clampQuantity(existing.quantity + quantity);
    existing.updatedAt = now;
  } else {
    cart.items.push({
      productId: product._id,
      productSlug: product.slug,
      nameSnapshot: product.name,
      unitPriceSnapshot: Number(product.sellingPrice ?? 0),
      quantity,
      addedAt: now,
      updatedAt: now,
    });
  }
  cart.lastActionTraceId = trace._id;
  await cart.save();

  await createToolCallLog({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    actionTraceId: trace._id,
    toolName: "cart_add_item",
    toolCategory: "cart",
    status: "success",
    inputSummary: { productIdOrSlug: input.productIdOrSlug, quantity },
    outputSummary: { cartId: String(cart._id), itemCount: cart.items.length },
  });

  return { cart: serializeCart(cart), actionTrace: trace };
}

export async function updateCartItem(input: {
  userId: string;
  productIdOrSlug: string;
  quantity: number;
}) {
  const quantity = clampQuantity(input.quantity);
  const cart = await getOrCreateActiveCart(input.userId);
  const item = findCartItem(cart, input.productIdOrSlug);
  if (!item) throw new AppError("cart_item_not_found", "Cart item not found", 404);
  item.quantity = quantity;
  item.updatedAt = new Date();
  await cart.save();

  await createToolCallLog({
    userId: input.userId,
    toolName: "cart_update_item",
    toolCategory: "cart",
    status: "success",
    inputSummary: { productIdOrSlug: input.productIdOrSlug, quantity },
    outputSummary: { cartId: String(cart._id) },
  });

  return serializeCart(cart);
}

export async function removeCartItem(input: {
  userId: string;
  productIdOrSlug: string;
}) {
  const cart = await getOrCreateActiveCart(input.userId);
  const before = cart.items.length;
  const nextItems = cart.items.filter((item) => !matchesItem(item, input.productIdOrSlug));
  if (nextItems.length === before) {
    throw new AppError("cart_item_not_found", "Cart item not found", 404);
  }
  cart.set("items", nextItems);
  await cart.save();

  await createToolCallLog({
    userId: input.userId,
    toolName: "cart_remove_item",
    toolCategory: "cart",
    status: "success",
    inputSummary: { productIdOrSlug: input.productIdOrSlug },
    outputSummary: { cartId: String(cart._id), itemCount: cart.items.length },
  });

  return serializeCart(cart);
}

export async function clearCart(userId: string) {
  const cart = await getOrCreateActiveCart(userId);
  cart.set("items", []);
  await cart.save();

  await createToolCallLog({
    userId,
    toolName: "cart_clear",
    toolCategory: "cart",
    status: "success",
    outputSummary: { cartId: String(cart._id) },
  });

  return serializeCart(cart);
}

export function serializeCart(cart: any) {
  const items = (cart.items ?? []).map((item: any) => ({
    productId: String(item.productId),
    productSlug: item.productSlug,
    nameSnapshot: item.nameSnapshot,
    unitPriceSnapshot: Number(item.unitPriceSnapshot ?? 0),
    quantity: Number(item.quantity ?? 0),
    lineTotal: Number(item.unitPriceSnapshot ?? 0) * Number(item.quantity ?? 0),
    addedAt: item.addedAt,
    updatedAt: item.updatedAt,
  }));
  const subtotal = items.reduce((sum: number, item: any) => sum + item.lineTotal, 0);
  return {
    id: String(cart._id),
    status: cart.status,
    items,
    subtotal,
    itemCount: items.reduce((sum: number, item: any) => sum + item.quantity, 0),
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
}

export async function findCartProduct(productIdOrSlug: string) {
  const key = productIdOrSlug.trim();
  if (!key) throw new AppError("missing_product", "Product is required", 400);
  const filter = Types.ObjectId.isValid(key)
    ? { _id: new Types.ObjectId(key) }
    : { slug: key };
  const product = await Product.findOne({ ...filter, status: true })
    .select({ _id: 1, name: 1, slug: 1, sellingPrice: 1, stock: 1, status: 1, updatedAt: 1 })
    .lean();
  if (!product) {
    throw new AppError("product_not_found", "Product was not found or is unavailable", 404);
  }
  if (typeof product.stock === "number" && product.stock <= 0) {
    throw new AppError("product_unavailable", "Product is currently unavailable", 409);
  }
  return product;
}

function findCartItem(cart: any, productIdOrSlug: string) {
  return cart.items.find((item: any) => matchesItem(item, productIdOrSlug));
}

function matchesItem(item: any, productIdOrSlug: string) {
  return (
    String(item.productId) === productIdOrSlug ||
    item.productSlug === productIdOrSlug
  );
}

function clampQuantity(quantity: number) {
  if (!Number.isFinite(quantity)) {
    throw new AppError("invalid_quantity", "Quantity must be a number", 400);
  }
  const rounded = Math.floor(quantity);
  if (rounded < 1 || rounded > 20) {
    throw new AppError("invalid_quantity", "Quantity must be between 1 and 20", 400);
  }
  return rounded;
}
