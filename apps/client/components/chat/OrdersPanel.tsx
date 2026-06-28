"use client";

import { PackageSearch, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

type OrderItem = {
  productId?: string;
  productSlug?: string;
  nameSnapshot?: string;
  unitPriceSnapshot?: number;
  quantity?: number;
  lineTotal?: number;
};

type TrackingEvent = {
  status?: string;
  message?: string;
  timestamp?: string;
};

export type OrderHistoryItem = {
  orderNumber?: string;
  createdAt?: string;
  status?: string;
  trackingNumber?: string;
  paymentMode?: string;
  paymentStatus?: string;
  subtotal?: number;
  checkoutSessionId?: string;
  cartId?: string;
  safetyNoticeAccepted?: boolean;
  items?: OrderItem[];
  trackingEvents?: TrackingEvent[];
};

export function OrdersPanel({
  orders,
  latestOrderNumber,
  onRefresh,
  onTrackLatest,
}: {
  orders: OrderHistoryItem[];
  latestOrderNumber?: string;
  onRefresh: () => void;
  onTrackLatest: () => void;
}) {
  return (
    <section className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Order History</h2>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="icon" onClick={onTrackLatest} title="Track latest order">
            <PackageSearch className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon" onClick={onRefresh} title="Refresh orders">
            <RefreshCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {orders.length ? (
        <div className="space-y-3">
          {orders.map((order) => (
            <details
              key={order.orderNumber}
              className="rounded-2xl border border-slate-200/70 bg-white/80 p-3 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-950/60"
              open={order.orderNumber === latestOrderNumber}
            >
              <summary className="cursor-pointer list-none">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{order.orderNumber ?? "Order"}</div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {order.createdAt ? new Date(order.createdAt).toLocaleString() : "unknown date"}
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium dark:bg-slate-900">
                    {order.status ?? "unknown"}
                  </span>
                </div>
                <div className="mt-2 grid gap-1 text-slate-600 dark:text-slate-400">
                  <div>Tracking number: {order.trackingNumber ?? "not available"}</div>
                  <div>Payment mode: {order.paymentMode ?? "sandbox_no_payment"}</div>
                  <div>Payment status: {order.paymentStatus ?? "unknown"}</div>
                  <div>Subtotal: ${order.subtotal ?? 0}</div>
                  <div>Item count: {(order.items ?? []).reduce((sum, item) => sum + (item.quantity ?? 0), 0)}</div>
                </div>
              </summary>
              <div className="mt-3 space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                <div>
                  <div className="mb-1 font-medium">Items</div>
                  <div className="space-y-1">
                    {(order.items ?? []).map((item, index) => (
                      <div key={`${item.productId}-${index}`} className="rounded-xl bg-slate-50 p-2 dark:bg-slate-900">
                        <div>{item.nameSnapshot ?? "Product"}</div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {item.productSlug ?? item.productId} x{item.quantity ?? 0} - ${item.lineTotal ?? 0}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1 font-medium">Tracking events</div>
                  <ul className="space-y-1">
                    {(order.trackingEvents ?? []).map((event, index) => (
                      <li key={`${event.status}-${index}`}>
                        {event.message ?? "Tracking event"} -{" "}
                        {event.timestamp ? new Date(event.timestamp).toLocaleString() : "unknown time"}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="grid gap-1 text-slate-500 dark:text-slate-400">
                  <div>Checkout session ID: {order.checkoutSessionId ?? "not linked"}</div>
                  <div>Cart ID: {order.cartId ?? "not linked"}</div>
                  <div>Safety notice accepted: {order.safetyNoticeAccepted ? "Yes" : "No"}</div>
                </div>
              </div>
            </details>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No orders yet. Completed sandbox checkout orders will appear here.
        </p>
      )}
    </section>
  );
}
