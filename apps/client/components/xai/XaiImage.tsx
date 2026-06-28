"use client";

/* eslint-disable @next/next/no-img-element -- XAI images are session-only data URLs returned by the API. Native img handles data URLs reliably without Next image optimization. */

import * as React from "react";
import { cn } from "@/lib/utils";

export function normalizeXaiImageSrc(value?: string | null): string | null {
  if (!value) return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }

  return `data:image/png;base64,${trimmed}`;
}

export function XaiImage({
  value,
  alt,
  className,
}: {
  value?: string | null;
  alt: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const src = normalizeXaiImageSrc(value);
  const failed = Boolean(src && failedSrc === src);

  if (!src || failed) {
    return (
      <div className="grid aspect-square place-items-center p-4 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
        XAI image could not be rendered. The explanation metadata is still available.
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={cn("aspect-square w-full object-contain", className)}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}
