"use client";

import * as React from "react";
import { CheckCircle2, XCircle, Clock, ShoppingCart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { approveAgentAction, declineAgentAction } from "@/lib/agent-actions";
import { toast } from "sonner";

type PendingActionStatus =
  | "pending"
  | "approved"
  | "executing"
  | "declined"
  | "expired"
  | "executed"
  | "failed";

type PendingActionCardProps = {
  actionId: string;
  actionType: "cart_add_item" | "cart_update_item" | "checkout_confirm";
  status: PendingActionStatus;
  preview?: {
    title: string;
    description?: string;
    productName?: string;
    price?: number;
    quantity?: number;
    safetyProfile?: string;
    imageUrl?: string;
  };
  onApproved?: (result: Awaited<ReturnType<typeof approveAgentAction>>) => void;
  onDeclined?: () => void;
};

export function PendingActionCard({
  actionId,
  status: initialStatus,
  preview = { title: "Confirm cart action" },
  onApproved,
  onDeclined,
}: PendingActionCardProps) {
  const [cardState, setCardState] = React.useState<{
    actionId: string;
    initialStatus: PendingActionStatus;
    status: PendingActionStatus;
    feedback: string | null;
  }>(() => ({
    actionId,
    initialStatus,
    status: initialStatus,
    feedback: null,
  }));
  const [loading, setLoading] = React.useState(false);

  if (cardState.actionId !== actionId || cardState.initialStatus !== initialStatus) {
    setCardState({
      actionId,
      initialStatus,
      status: initialStatus,
      feedback: null,
    });
  }

  const { status, feedback } = cardState;

  async function handleApprove() {
    if (loading || status !== "pending") return;
    setLoading(true);
    setCardState((current) => ({ ...current, feedback: null }));
    try {
      const res = await approveAgentAction(actionId);
      setCardState((current) => ({ ...current, status: "executed" }));
      toast.success("Cart approved and updated.");
      if (onApproved) onApproved(res);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Approval outcome could not be confirmed.";
      setCardState((current) => ({ ...current, status: "failed", feedback: message }));
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDecline() {
    if (loading || status !== "pending") return;
    setLoading(true);
    setCardState((current) => ({ ...current, feedback: null }));
    try {
      await declineAgentAction(actionId);
      setCardState((current) => ({ ...current, status: "declined" }));
      toast.info("Cart action declined.");
      if (onDeclined) onDeclined();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Action outcome could not be confirmed.";
      setCardState((current) => ({ ...current, feedback: message }));
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  const isResolved = status !== "pending";

  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/70 w-full max-w-md my-2">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <ShoppingCart className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          Confirm cart action
        </h2>
        <StatusBadge status={status} />
      </div>

      <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3 mb-3 text-xs dark:border-slate-800 dark:bg-slate-900/40 space-y-2">
        {preview.productName && (
          <div>
            <span className="text-slate-500 dark:text-slate-400">Product:</span>{" "}
            <span className="font-semibold text-slate-950 dark:text-slate-100">{preview.productName}</span>
          </div>
        )}
        <div className="flex gap-4">
          {preview.price !== undefined && (
            <div>
              <span className="text-slate-500 dark:text-slate-400">Price:</span>{" "}
              <span className="font-semibold text-slate-950 dark:text-slate-100">${preview.price.toFixed(2)}</span>
            </div>
          )}
          {preview.quantity !== undefined && (
            <div>
              <span className="text-slate-500 dark:text-slate-400">Quantity:</span>{" "}
              <span className="font-semibold text-slate-950 dark:text-slate-100">{preview.quantity}</span>
            </div>
          )}
        </div>
        {preview.safetyProfile && (
          <div>
            <span className="text-slate-500 dark:text-slate-400">Safety profile:</span>{" "}
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              {preview.safetyProfile}
            </span>
          </div>
        )}
      </div>

      {status === "pending" && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4 leading-4">
          Approval adds this item to your cart only. It does not place an order or charge you. Price and availability are checked again before the cart update.
        </p>
      )}

      {status === "executing" && (
        <p
          role="status"
          aria-live="polite"
          className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs leading-5 text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200"
        >
          Approval is processing. Don’t submit it again. If this status remains, check your cart before retrying; this action does not place an order or payment.
        </p>
      )}

      {status === "executed" && (
        <p
          role="status"
          aria-live="polite"
          className="mb-4 text-xs leading-5 text-emerald-700 dark:text-emerald-300"
        >
          Added to your cart. No order or payment has been placed.
        </p>
      )}

      {(status === "failed" || feedback) && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <p>{feedback ?? "The action outcome could not be confirmed."}</p>
          <p className="mt-1">Check your cart before retrying. This action does not place an order or payment.</p>
        </div>
      )}

      {!isResolved && (
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            onClick={handleApprove}
            disabled={loading}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-500 dark:hover:bg-teal-400"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Approve add to cart
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleDecline}
            disabled={loading}
            className="flex-1 border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            Decline
          </Button>
        </div>
      )}
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  const base = "rounded-full px-2 py-0.5 text-[10px] font-semibold flex items-center gap-1";
  if (status === "pending") {
    return (
      <span className={`${base} bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400`}>
        <Clock className="h-3 w-3" /> Pending
      </span>
    );
  }
  if (status === "executing") {
    return (
      <span className={`${base} bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400`}>
        <Clock className="h-3 w-3" /> Processing
      </span>
    );
  }
  if (status === "executed" || status === "approved") {
    return (
      <span className={`${base} bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400`}>
        <CheckCircle2 className="h-3 w-3" /> Added
      </span>
    );
  }
  if (status === "declined") {
    return (
      <span className={`${base} bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400`}>
        <XCircle className="h-3 w-3" /> Declined
      </span>
    );
  }
  if (status === "expired") {
    return (
      <span className={`${base} bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400`}>
        <XCircle className="h-3 w-3" /> Expired
      </span>
    );
  }
  return (
    <span className={`${base} bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400`}>
      <XCircle className="h-3 w-3" /> Failed
    </span>
  );
}
