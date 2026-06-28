"use client";

export function RoutingExplanationCard({
  routing,
  apiStatus,
}: {
  routing?: Record<string, unknown>;
  apiStatus?: Record<string, unknown>;
}) {
  if ((!routing || !Object.keys(routing).length) && (!apiStatus || !Object.keys(apiStatus).length)) {
    return null;
  }
  return (
    <details className="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
      <summary className="cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
        Routing and API status
      </summary>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {Object.entries(apiStatus ?? {}).map(([key, value]) => (
          <Fact key={key} label={key} value={String(value)} />
        ))}
        {Object.entries(routing ?? {}).map(([key, value]) => (
          <Fact key={key} label={key} value={String(value)} />
        ))}
      </div>
    </details>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-2 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="text-[10px] text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-0.5 break-words font-medium text-slate-900 dark:text-slate-100">{value}</div>
    </div>
  );
}
