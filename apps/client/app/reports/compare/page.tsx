"use client";

import * as React from "react";
import { ReportCompare } from "@/components/reports/ReportCompare";
import { ProtectedRoute } from "@/components/auth/AuthProvider";

export default function ComparePage() {
  return (
    <ProtectedRoute>
      <ReportCompare />
    </ProtectedRoute>
  );
}
