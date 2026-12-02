// DEVELOPMENT_OFFLINE. Exact type-only excerpt from apps/backend/src/services/product-tools.ts:7-15.
export type ProductSearchInput = {
  query?: string;
  categoryName?: string;
  subcategoryName?: string;
  minPrice?: number;
  maxPrice?: number;
  latest?: boolean;
  limit?: number;
};
