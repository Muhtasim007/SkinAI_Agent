"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/AuthProvider";

export default function CartPage() {
  return (
    <ProtectedRoute>
      <PanelRedirect panel="cart" label="Opening your cart..." />
    </ProtectedRoute>
  );
}

function PanelRedirect({ panel, label }: { panel: string; label: string }) {
  const router = useRouter();
  React.useEffect(() => {
    router.replace(`/chat?panel=${panel}`);
  }, [panel, router]);
  return (
    <main className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
      {label}
    </main>
  );
}
