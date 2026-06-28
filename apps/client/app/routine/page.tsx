"use client";

import * as React from "react";
import { RoutineTracker } from "@/components/routine/RoutineTracker";
import { ProtectedRoute } from "@/components/auth/AuthProvider";

export default function RoutinePage() {
  return (
    <ProtectedRoute>
      <RoutineTracker />
    </ProtectedRoute>
  );
}
