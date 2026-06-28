"use client";

type JsonRecord = Record<string, unknown>;

export function ActionTracePanel({ trace }: { trace: JsonRecord | null }) {
  return (
    <section className="space-y-2 border-b p-4">
      <h2 className="text-sm font-semibold">Action Trace</h2>
      {trace ? (
        <details className="text-xs">
          <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">
            {String(trace.intent ?? "trace")} / {String(trace.finalStatus ?? "status")}
          </summary>
          <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-md bg-zinc-50 p-2 text-[11px] dark:bg-zinc-950">
            {JSON.stringify(trace, null, 2)}
          </pre>
        </details>
      ) : (
        <p className="text-xs text-zinc-500">No trace loaded yet.</p>
      )}
    </section>
  );
}
