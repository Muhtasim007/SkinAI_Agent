"use client";

import * as React from "react";
import { Package, Calendar, DollarSign, Eye, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface OrderItem {
  productId: string;
  productSlug?: string;
  nameSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  trackingNumber?: string;
  createdAt?: string;
  items?: OrderItem[];
}

export function OrderHistoryMessage({
  orders,
  onOpenOrdersPanel,
}: {
  orders: OrderSummary[];
  onOpenOrdersPanel?: () => void;
}) {
  if (!orders || orders.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 text-center dark:border-slate-800 dark:bg-slate-900/30">
        <ShoppingBag className="mx-auto h-8 w-8 text-slate-400 dark:text-slate-600" />
        <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-400">
          You do not have any orders yet.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-500">
          Add recommended products to your cart and complete sandbox checkout to place an order.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-3">
      {orders.map((order) => {
        const dateStr = order.createdAt
          ? new Date(order.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "unknown";

        const itemsCount = (order.items ?? []).reduce(
          (sum, item) => sum + (item.quantity ?? 0),
          0
        );

        return (
          <div
            key={order.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400">
                  <Package className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-[10px] font-semibold tracking-wider text-slate-500 dark:text-slate-400">
                    ORDER NUMBER
                  </h4>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {order.orderNumber}
                  </p>
                </div>
              </div>
              <div>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    order.status === "delivered"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                      : order.status === "processing"
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
                        : "bg-teal-50 text-teal-700 dark:bg-teal-950/30 dark:text-teal-400"
                  }`}
                >
                  {order.status}
                </span>
              </div>
            </div>

            <div className="my-3 grid grid-cols-2 gap-4 text-xs">
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>Date: {dateStr}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <DollarSign className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-slate-900 dark:text-white">
                  Total: ${Number(order.subtotal || 0).toFixed(2)}
                </span>
              </div>
            </div>

            {order.items && order.items.length > 0 && (
              <div className="mt-3 rounded-xl bg-slate-50/50 p-3 dark:bg-slate-950/30">
                <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Products ({itemsCount})
                </h5>
                <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {order.items.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between py-1.5 first:pt-0 last:pb-0"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {item.nameSnapshot}
                      </span>
                      <span className="text-slate-500">× {item.quantity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {order.trackingNumber && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Tracking:{" "}
                  <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[10px] dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                    {order.trackingNumber}
                  </code>
                </span>
              </div>
            )}
          </div>
        );
      })}

      {orders.length > 5 && onOpenOrdersPanel && (
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenOrdersPanel}
          className="w-full rounded-xl border-dashed py-2 text-xs flex items-center justify-center gap-1.5"
        >
          <Eye className="h-3.5 w-3.5" />
          View all {orders.length} orders
        </Button>
      )}
    </div>
  );
}
