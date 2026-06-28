# Platform Adapters Architecture

This document describes the abstract E-Commerce adapter layer configured to decouple database queries from business logic.

```mermaid
graph TD
    Client[Next.js Client] -->|HTTP Request| API[Hono backend]
    API -->|Interact| AdapterInterface[ECommerceAdapter Boundary]
    AdapterInterface -->|Default| DemoAdapter[Demo Mongoose Adapter]
    AdapterInterface -.->|Interchangeable| Shopify[Shopify Stub Adapter]
    AdapterInterface -.->|Interchangeable| WooCommerce[WooCommerce Stub Adapter]
    DemoAdapter -->|Reads/Writes| MongoDB[(MongoDB Collections)]
```

## Interface definition
The abstract interface contract is defined in [types.ts](file:///Users/muhammadmuhtasimshahriar/Desktop/thesis-minimal/apps/backend/src/adapters/ecommerce/types.ts):

```typescript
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
```

## Implementation Options

1. **Demo Mongoose Adapter**: Implemented in [demo-adapter.ts](file:///Users/muhammadmuhtasimshahriar/Desktop/thesis-minimal/apps/backend/src/adapters/ecommerce/demo-adapter.ts) directly mapping database collections to the output structures. Used during local development and presentation checks.
2. **Shopify Storefront Adapter**: Stubbed in [shopify-adapter.stub.ts](file:///Users/muhammadmuhtasimshahriar/Desktop/thesis-minimal/apps/backend/src/adapters/ecommerce/shopify-adapter.stub.ts) illustrating integration with Shopify Storefront GraphQL endpoints.
3. **WooCommerce REST Adapter**: Stubbed in [woocommerce-adapter.stub.ts](file:///Users/muhammadmuhtasimshahriar/Desktop/thesis-minimal/apps/backend/src/adapters/ecommerce/woocommerce-adapter.stub.ts) illustrating connection with WordPress WooCommerce endpoints.
