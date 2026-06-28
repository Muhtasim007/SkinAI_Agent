import { Types } from "mongoose";
import { ECommerceAdapter, ECommerceAdapterProduct, ECommerceAdapterCart, ECommerceAdapterOrder } from "./types";
import { Product } from "../../models/product";
import { Cart } from "../../models/cart";
import { Order } from "../../models/order";

export class DemoAdapter implements ECommerceAdapter {
  private mapProduct(doc: any): ECommerceAdapterProduct {
    return {
      id: String(doc._id),
      name: doc.name,
      slug: doc.slug,
      description: doc.description || "",
      sellingPrice: doc.sellingPrice || 0,
      stock: doc.stock || 0,
      productCategory: doc.productCategory || "other",
      safetyProfile: doc.safetyProfile || "unknown",
      skinTypes: doc.skinTypes || [],
      concerns: doc.concerns || [],
      isActiveTreatment: !!doc.isActiveTreatment,
      avoidWhenTriage: doc.avoidWhenTriage || [],
    };
  }

  async searchProducts(
    query: string,
    options?: { limit?: number; page?: number; skinType?: string; concern?: string }
  ): Promise<{ products: ECommerceAdapterProduct[]; total: number }> {
    const limit = options?.limit ?? 20;
    const page = options?.page ?? 1;
    const skip = (page - 1) * limit;

    const filter: any = { status: true };
    if (query) {
      const regex = new RegExp(query, "i");
      filter.$or = [
        { name: regex },
        { slug: regex },
        { productCategory: regex },
        { ingredients: regex },
      ];
    }
    if (options?.skinType) {
      filter.skinTypes = options.skinType;
    }
    if (options?.concern) {
      filter.concerns = options.concern;
    }

    const [docs, total] = await Promise.all([
      Product.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);

    return {
      products: docs.map((doc) => this.mapProduct(doc)),
      total,
    };
  }

  async getProduct(idOrSlug: string): Promise<ECommerceAdapterProduct | null> {
    const filter = Types.ObjectId.isValid(idOrSlug)
      ? { _id: new Types.ObjectId(idOrSlug) }
      : { slug: idOrSlug };

    const doc = await Product.findOne(filter).lean();
    return doc ? this.mapProduct(doc) : null;
  }

  async getCart(userId: string): Promise<ECommerceAdapterCart | null> {
    const doc = await Cart.findOne({ userId }).lean();
    if (!doc) return null;
    const items = (doc.items || []).map((item: any) => ({
      productId: String(item.productId),
      quantity: item.quantity,
      priceAtAdded: item.unitPriceSnapshot || 0,
    }));
    const totalPrice = items.reduce((sum, item) => sum + item.quantity * item.priceAtAdded, 0);

    return {
      userId: String(doc.userId),
      items,
      totalPrice,
    };
  }

  async addToCart(userId: string, productId: string, quantity: number): Promise<ECommerceAdapterCart> {
    const product = await Product.findById(productId).lean();
    if (!product) throw new Error("Product not found");

    let cart = await Cart.findOne({ userId });
    if (!cart) {
      cart = new Cart({ userId, items: [] });
    }

    const itemIndex = cart.items.findIndex((item) => String(item.productId) === productId);
    const price = product.sellingPrice ?? 0;

    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = Math.min(20, cart.items[itemIndex].quantity + quantity);
    } else {
      cart.items.push({
        productId: new Types.ObjectId(productId) as any,
        productSlug: product.slug,
        nameSnapshot: product.name,
        unitPriceSnapshot: price,
        quantity: Math.min(20, quantity),
        addedAt: new Date(),
        updatedAt: new Date(),
      } as any);
    }

    await cart.save();

    const items = cart.items.map((item: any) => ({
      productId: String(item.productId),
      quantity: item.quantity,
      priceAtAdded: item.unitPriceSnapshot,
    }));
    const totalPrice = items.reduce((sum, item) => sum + item.quantity * item.priceAtAdded, 0);

    return {
      userId,
      items,
      totalPrice,
    };
  }

  async checkout(userId: string, shippingAddress: ECommerceAdapterOrder["shippingAddress"]): Promise<ECommerceAdapterOrder> {
    const cart = await Cart.findOne({ userId });
    if (!cart || !cart.items.length) {
      throw new Error("Cart is empty");
    }

    const subtotal = cart.items.reduce((sum, item) => sum + item.quantity * item.unitPriceSnapshot, 0);

    const order = new Order({
      userId,
      orderNumber: "ORD-" + Math.floor(Math.random() * 1000000),
      checkoutSessionId: new Types.ObjectId(),
      cartId: cart._id,
      items: cart.items.map((item) => ({
        productId: item.productId,
        productSlug: item.productSlug,
        nameSnapshot: item.nameSnapshot,
        unitPriceSnapshot: item.unitPriceSnapshot,
        quantity: item.quantity,
      })),
      subtotal,
      status: "created",
      trackingNumber: "TRK-" + Math.floor(Math.random() * 1000000),
      paymentMode: "sandbox_no_payment",
      paymentStatus: "sandbox_confirmed",
      safetyNoticeAccepted: true,
    });

    await order.save();
    await Cart.deleteOne({ userId }); // clear cart

    return {
      id: String(order._id),
      userId,
      items: order.items.map((item: any) => ({
        productId: String(item.productId),
        quantity: item.quantity,
        priceAtAdded: item.unitPriceSnapshot,
      })),
      totalAmount: subtotal,
      status: order.status,
      shippingAddress,
      createdAt: order.createdAt ? order.createdAt.toISOString() : new Date().toISOString(),
    };
  }
}
export const ecommerceAdapter = new DemoAdapter();
