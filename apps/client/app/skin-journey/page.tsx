"use client";

import * as React from "react";
import { SkinJourneyDashboard } from "@/components/skin-journey/SkinJourneyDashboard";
import { ProtectedRoute } from "@/components/auth/AuthProvider";

export default function SkinJourneyPage() {
  return (
    <ProtectedRoute>
      <SkinJourneyDashboard />
    </ProtectedRoute>
  );
}
