"use client";

import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

type CheckoutSession = {
  id?: string;
  subtotal?: number;
  status?: string;
};

export function CheckoutPanel({
  checkoutSession,
  flags,
  setFlags,
  onConfirm,
}: {
  checkoutSession: CheckoutSession | null;
  flags: {
    confirmCheckout: boolean;
    acceptNonMedicalDisclaimer: boolean;
    acceptSandboxCheckout: boolean;
  };
  setFlags: (flags: {
    confirmCheckout: boolean;
    acceptNonMedicalDisclaimer: boolean;
    acceptSandboxCheckout: boolean;
  }) => void;
  onConfirm: () => void;
}) {
  return (
    <section className="space-y-3 border-b p-4">
      <h2 className="text-sm font-semibold">Checkout</h2>
      {checkoutSession ? (
        <div className="space-y-3 text-xs">
          <div className="rounded-md border p-3">
            <div className="font-medium">Sandbox checkout</div>
            <div>No real payment collected. Payment mode: sandbox_no_payment.</div>
            <div>Subtotal: ${checkoutSession.subtotal}</div>
            <div>Status: {checkoutSession.status}</div>
          </div>
          {[
            ["confirmCheckout", "Confirm sandbox checkout"],
            ["acceptNonMedicalDisclaimer", "Accept non-medical disclaimer"],
            ["acceptSandboxCheckout", "Accept sandbox/no-payment checkout"],
          ].map(([key, label]) => (
            <Label key={key} className="flex items-center gap-2">
              <Checkbox
                checked={flags[key as keyof typeof flags]}
                onCheckedChange={(checked) =>
                  setFlags({ ...flags, [key]: Boolean(checked) })
                }
              />
              {label}
            </Label>
          ))}
          <Button type="button" size="sm" onClick={onConfirm} disabled={!flags.confirmCheckout || !flags.acceptNonMedicalDisclaimer || !flags.acceptSandboxCheckout}>
            <ShieldCheck className="h-4 w-4" />
            Confirm sandbox checkout
          </Button>
        </div>
      ) : (
        <p className="text-xs text-zinc-500">Prepare checkout from the cart first.</p>
      )}
    </section>
  );
}
