"use client";

import { Minus, Plus, RefreshCcw, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type CartItem = {
  productId: string;
  productSlug?: string;
  nameSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
};

type Cart = {
  items?: CartItem[];
  subtotal?: number;
};

export function CartPanel({
  cart,
  onRefresh,
  onUpdate,
  onRemove,
  onClear,
  onPrepareCheckout,
}: {
  cart: Cart | null;
  onRefresh: () => void;
  onUpdate: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onPrepareCheckout: () => void;
}) {
  const items = cart?.items ?? [];
  return (
    <section className="space-y-3 border-b border-slate-200/70 p-4 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Cart</h2>
        <Button type="button" variant="ghost" size="icon" onClick={onRefresh} title="Refresh cart">
          <RefreshCcw className="h-4 w-4" />
        </Button>
      </div>
      {items.length ? (
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.productId} className="rounded-2xl border border-slate-200/70 bg-white/75 p-3 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/50">
              <div className="font-medium">{item.nameSnapshot}</div>
              <div className="break-all text-slate-500 dark:text-slate-400">{item.productSlug ?? item.productId}</div>
              <div className="mt-1">Unit: ${item.unitPriceSnapshot} / Line: ${item.lineTotal}</div>
              <div className="mt-2 flex items-center gap-1">
                <Button type="button" variant="outline" size="icon" onClick={() => onUpdate(item.productId, item.quantity - 1)} disabled={item.quantity <= 1} title="Decrease quantity">
                  <Minus className="h-3 w-3" />
                </Button>
                <span className="w-8 text-center">{item.quantity}</span>
                <Button type="button" variant="outline" size="icon" onClick={() => onUpdate(item.productId, item.quantity + 1)} disabled={item.quantity >= 20} title="Increase quantity">
                  <Plus className="h-3 w-3" />
                </Button>
                <Button type="button" variant="ghost" size="icon" onClick={() => onRemove(item.productId)} title="Remove item">
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
          <div className="rounded-xl bg-teal-50 p-3 text-sm font-semibold text-teal-900 dark:bg-teal-950/40 dark:text-teal-100">Subtotal: ${cart?.subtotal ?? 0}</div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClear}>
              <Trash2 className="h-4 w-4" />
              Clear
            </Button>
            <Button type="button" size="sm" onClick={onPrepareCheckout}>
              <ShoppingCart className="h-4 w-4" />
              Prepare Checkout
            </Button>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">Cart is empty.</p>
      )}
    </section>
  );
}
