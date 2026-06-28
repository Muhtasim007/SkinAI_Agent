"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/AuthProvider";

export default function PreferencesPage() {
  return (
    <ProtectedRoute>
      <PanelRedirect panel="preferences" label="Opening your preferences..." />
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
