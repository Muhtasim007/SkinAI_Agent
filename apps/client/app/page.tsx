"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingHero } from "@/components/landing/LandingHero";
import { FeatureShowcase } from "@/components/landing/FeatureShowcase";
import { WorkflowTimeline } from "@/components/landing/WorkflowTimeline";
import { XaiPreviewSection } from "@/components/landing/XaiPreviewSection";
import { ProductIntelligenceSection } from "@/components/landing/ProductIntelligenceSection";
import { ReportPreviewShowcase } from "@/components/landing/ReportPreviewShowcase";
import { PrivacyTrustSection } from "@/components/landing/PrivacyTrustSection";
import { RoleDashboardPreview } from "@/components/landing/RoleDashboardPreview";
import { LandingCTA } from "@/components/landing/LandingCTA";
import { LandingFooter } from "@/components/landing/LandingFooter";

export default function LandingPage() {
  const auth = useAuth();
  const [theme, setTheme] = React.useState<"light" | "dark">("light");

  React.useEffect(() => {
    queueMicrotask(() => {
      const isDark = window.document.documentElement.classList.contains("dark");
      setTheme(isDark ? "dark" : "light");
    });
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    const root = window.document.documentElement;
    if (next === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }

  if (auth.loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 dark:bg-slate-950 text-slate-500">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" />
          <span className="text-xs font-semibold">Loading SkinAgent AI...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[radial-gradient(circle_at_15%_4%,rgba(45,212,191,0.18),transparent_28%),radial-gradient(circle_at_85%_8%,rgba(59,130,246,0.12),transparent_30%),linear-gradient(180deg,#f8fafc,#eef7f6_42%,#f8fafc)] text-slate-950 dark:bg-[radial-gradient(circle_at_15%_4%,rgba(45,212,191,0.14),transparent_30%),radial-gradient(circle_at_85%_8%,rgba(59,130,246,0.10),transparent_30%),linear-gradient(180deg,#020617,#0f172a_48%,#020617)] dark:text-slate-100">
      <LandingNav
        user={auth.user}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogout={auth.logout}
      />
      <div className="flex-1">
        <LandingHero user={auth.user} />
        <FeatureShowcase />
        <WorkflowTimeline />
        <XaiPreviewSection />
        <ProductIntelligenceSection />
        <ReportPreviewShowcase />
        <RoleDashboardPreview />
        <PrivacyTrustSection />
        <LandingCTA user={auth.user} />
      </div>
      <LandingFooter />
    </div>
  );
}
