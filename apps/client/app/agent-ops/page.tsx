"use client";

import * as React from "react";
import { AgentOpsDashboard } from "@/components/chat/AgentOpsDashboard";
import { ProtectedRoute } from "@/components/auth/AuthProvider";
import { getAgentOpsMetrics, type ApiRecord } from "@/lib/backend";

export default function AgentOpsPage() {
  return (
    <ProtectedRoute roles={["admin", "researcher"]}>
      <AgentOpsContent />
    </ProtectedRoute>
  );
}

function AgentOpsContent() {
  const [metrics, setMetrics] = React.useState<ApiRecord | null>(null);
  const [recentAgentRuns, setRecentAgentRuns] = React.useState<ApiRecord[]>([]);
  const [recentSafetyEvents, setRecentSafetyEvents] = React.useState<ApiRecord[]>([]);
  const [recentEvaluationLogs, setRecentEvaluationLogs] = React.useState<ApiRecord[]>([]);

  React.useEffect(() => {
    getAgentOpsMetrics()
      .then((json) => {
        setMetrics(json.metrics);
        setRecentAgentRuns(json.recentAgentRuns);
        setRecentSafetyEvents(json.recentSafetyEvents);
        setRecentEvaluationLogs(json.recentEvaluationLogs);
      })
      .catch(() => {
        setMetrics(null);
      });
  }, []);

  return (
    <AgentOpsDashboard
      metrics={metrics}
      recentAgentRuns={recentAgentRuns}
      recentSafetyEvents={recentSafetyEvents}
      recentEvaluationLogs={recentEvaluationLogs}
    />
  );
}
