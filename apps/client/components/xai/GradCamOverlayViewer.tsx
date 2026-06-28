"use client";

import type { XaiGradCamResponse } from "@/lib/backend";
import { XaiImage } from "./XaiImage";

export function GradCamOverlayViewer({ result }: { result: XaiGradCamResponse }) {
  const hasAny =
    result.heatmapPngBase64 ||
    result.overlayPngBase64 ||
    result.originalPngBase64 ||
    result.modelInputPreviewPngBase64;
  if (!hasAny) return null;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-2">
        <ImageCard
          title="Heatmap"
          description="Model-gradient visualization"
          base64={result.heatmapPngBase64}
        />
        <ImageCard
          title="Overlay"
          description="Model-gradient visualization blended over the current session image"
          base64={result.overlayPngBase64}
        />
      </div>

      {result.originalPngBase64 || result.modelInputPreviewPngBase64 ? (
        <details className="rounded-2xl border border-slate-200/70 bg-white/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/40">
          <summary className="cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
            Advanced image references
          </summary>
          <p className="mt-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
            Session-only references used to inspect preprocessing. They are not saved to the database.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {result.originalPngBase64 ? (
              <ImageCard
                title="Original session preview"
                description="Current uploaded image preview"
                base64={result.originalPngBase64}
                compact
              />
            ) : null}
            {result.modelInputPreviewPngBase64 ? (
              <ImageCard
                title="Model input preview"
                description="Preprocessed model input"
                base64={result.modelInputPreviewPngBase64}
                compact
              />
            ) : null}
          </div>
        </details>
      ) : null}
    </div>
  );
}

function ImageCard({
  title,
  description,
  base64,
  compact = false,
}: {
  title: string;
  description: string;
  base64?: string;
  compact?: boolean;
}) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="border-b border-slate-200 px-3 py-2 dark:border-slate-800">
        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{title}</div>
        <div className="mt-0.5 text-[11px] leading-4 text-slate-500 dark:text-slate-400">
          {description}
        </div>
      </div>
      {base64 ? (
        <XaiImage
          value={base64}
          alt={`${title} model-gradient visualization`}
          className={compact ? "max-h-72 bg-white/40 dark:bg-slate-950/30" : "bg-white/40 dark:bg-slate-950/30"}
        />
      ) : (
        <div className="grid aspect-square place-items-center p-4 text-center text-xs text-slate-500 dark:text-slate-400">
          XAI image could not be rendered. The explanation metadata is still available.
        </div>
      )}
    </figure>
  );
}
