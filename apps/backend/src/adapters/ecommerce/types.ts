export interface ECommerceAdapterProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  sellingPrice: number;
  stock: number;
  productCategory: string;
  safetyProfile: string;
  skinTypes: string[];
  concerns: string[];
  isActiveTreatment: boolean;
  avoidWhenTriage: string[];
}

export interface ECommerceAdapterCartItem {
  productId: string;
  quantity: number;
  priceAtAdded: number;
}

export interface ECommerceAdapterCart {
  userId: string;
  items: ECommerceAdapterCartItem[];
  totalPrice: number;
}

export interface ECommerceAdapterOrder {
  id: string;
  userId: string;
  items: ECommerceAdapterCartItem[];
  totalAmount: number;
  status: string;
  shippingAddress: {
    name: string;
    addressLine1: string;
    city: string;
    postalCode: string;
    country: string;
  };
  createdAt: string;
}

export interface ECommerceAdapter {
  searchProducts(query: string, options?: { limit?: number; page?: number; skinType?: string; concern?: string }): Promise<{
    products: ECommerceAdapterProduct[];
    total: number;
  }>;
  getProduct(idOrSlug: string): Promise<ECommerceAdapterProduct | null>;
  getCart(userId: string): Promise<ECommerceAdapterCart | null>;
  addToCart(userId: string, productId: string, quantity: number): Promise<ECommerceAdapterCart>;
  checkout(userId: string, shippingAddress: ECommerceAdapterOrder["shippingAddress"]): Promise<ECommerceAdapterOrder>;
}
