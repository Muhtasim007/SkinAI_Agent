"use client";

import { CheckCircle2, Clock, RotateCcw, ShieldAlert, XCircle } from "lucide-react";

type TraceRecord = Record<string, unknown>;

export function AgentActivityTimeline({
  trace,
  onToggleDeveloperTrace,
}: {
  trace: TraceRecord | null;
  onToggleDeveloperTrace?: () => void;
}) {
  const timeline = Array.isArray(trace?.timeline) ? trace.timeline : [];
  return (
    <section className="space-y-3 rounded-2xl border border-slate-200/70 bg-white/82 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/72">
      <div>
        <h2 className="text-sm font-semibold">Agent Activity Timeline</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Transparent replay of the non-diagnostic analysis and recommendation run.</p>
      </div>
      {trace ? (
        <div className="space-y-2">
          {timeline.map((step, index) => {
            const row = record(step);
            return (
              <div key={`${String(row.label ?? index)}`} className="flex gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <StatusIcon status={String(row.status ?? "pending")} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-950 dark:text-slate-100">{String(row.label ?? "Agent step")}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-950 dark:text-slate-300">{String(row.status ?? "pending")}</span>
                  </div>
                  <p className="mt-1 leading-5 text-slate-600 dark:text-slate-400">{String(row.explanation ?? "")}</p>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-500">
                    {formatDate(row.timestamp)} · {String(row.durationMs ?? 0)} ms
                  </div>
                </div>
              </div>
            );
          })}
          <details
            onToggle={onToggleDeveloperTrace}
            className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50"
          >
            <summary className="cursor-pointer font-medium">Developer trace details</summary>
            <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl bg-white p-3 text-[11px] dark:bg-slate-950">
              {JSON.stringify(trace.developerDetails ?? {}, null, 2)}
            </pre>
          </details>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No agent trace loaded yet.
        </p>
      )}
    </section>
  );
}

function StatusIcon({ status }: { status: string }) {
  const className = "mt-0.5 h-4 w-4 shrink-0";
  if (status === "success") return <CheckCircle2 className={`${className} text-emerald-600 dark:text-emerald-300`} />;
  if (status === "fallback") return <RotateCcw className={`${className} text-amber-600 dark:text-amber-300`} />;
  if (status === "failed") return <XCircle className={`${className} text-red-600 dark:text-red-300`} />;
  if (status === "blocked") return <ShieldAlert className={`${className} text-red-600 dark:text-red-300`} />;
  if (status === "warning") return <RotateCcw className={`${className} text-amber-500 dark:text-amber-400`} />;
  return <Clock className={`${className} text-slate-400`} />;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function formatDate(value: unknown) {
  if (!value) return "unknown time";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleTimeString();
}
