"use client";

import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";

type TrackingEvent = {
  status?: string;
  message?: string;
  timestamp?: string;
};

type Order = {
  orderNumber?: string;
  trackingNumber?: string;
  status?: string;
  subtotal?: number;
  paymentMode?: string;
  paymentStatus?: string;
  trackingEvents?: TrackingEvent[];
};

export function OrderTrackingCard({
  order,
  onLoadLatest,
}: {
  order: Order | null;
  onLoadLatest: () => void;
}) {
  return (
    <section className="space-y-3 border-b p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Order Tracking</h2>
        <Button type="button" variant="ghost" size="icon" onClick={onLoadLatest} title="Load latest order">
          <PackageSearch className="h-4 w-4" />
        </Button>
      </div>
      {order ? (
        <div className="space-y-2 text-xs">
          <div className="rounded-md border p-3">
            <div className="font-medium">{order.orderNumber}</div>
            <div>Tracking: {order.trackingNumber}</div>
            <div>Status: {order.status}</div>
            <div>Subtotal: ${order.subtotal}</div>
            <div>Payment mode: {order.paymentMode}</div>
            <div>Payment status: {order.paymentStatus}</div>
          </div>
          <ul className="space-y-1">
            {(order.trackingEvents ?? []).map((event, index) => (
              <li key={`${event.status}-${index}`}>{event.message ?? "Tracking event"} - {event.timestamp ? new Date(event.timestamp).toLocaleString() : "unknown time"}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-xs text-zinc-500">No order loaded.</p>
      )}
    </section>
  );
}
