"use client";

import Image from "next/image";
import { ImageUp, X, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FaceGatekeeperV2Result, ImageQualityBadge } from "./ImageQualityBadge";
import { ImageQualityChecklist } from "./ImageQualityChecklist";

export function ImageUploadCard({
  file,
  previewUrl,
  uploadTimestamp,
  analysisStatus,
  qualityResult,
  onRemove,
}: {
  file: File | null;
  previewUrl: string | null;
  uploadTimestamp?: string | null;
  analysisStatus: string;
  qualityResult?: FaceGatekeeperV2Result | null;
  onRemove: () => void;
}) {
  return (
    <section className="border-t bg-white px-4 py-3 text-sm dark:bg-black">
      <div className="mx-auto grid w-full max-w-5xl gap-3 md:grid-cols-[112px_1fr_auto]">
        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-md border bg-zinc-50 dark:bg-zinc-950">
          {previewUrl ? (
            <Image
              src={previewUrl}
              alt="Selected face preview"
              width={112}
              height={112}
              className="h-full w-full object-cover"
              unoptimized
            />
          ) : (
            <ImageUp className="h-6 w-6 text-zinc-400" />
          )}
        </div>
        <div className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
          <div className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
            {file?.name ?? "No image selected"}
          </div>
          <div>MIME type: {file?.type || "not selected"}</div>
          <div>File size: {file ? `${Math.round(file.size / 1024)} KB` : "not selected"}</div>
          <div>Upload timestamp: {uploadTimestamp ? new Date(uploadTimestamp).toLocaleString() : "not uploaded"}</div>
          
          <div className="flex items-center gap-2 mt-1">
            <span>Analysis status: <span className="font-semibold text-zinc-950 dark:text-zinc-100">{analysisStatus}</span></span>
            {qualityResult?.quality?.status ? (
              <ImageQualityBadge status={qualityResult.quality.status} />
            ) : null}
          </div>

          {qualityResult ? (
            <div className="mt-2 space-y-2 border-t pt-2 border-zinc-100 dark:border-zinc-900">
              <ImageQualityChecklist result={qualityResult} />
              
              {qualityResult.quality.warnings.length > 0 ? (
                <div className="rounded-lg bg-amber-50/50 p-2 text-amber-800 border border-amber-100 dark:bg-amber-950/20 dark:text-amber-300 dark:border-amber-900/40">
                  <div className="flex items-center gap-1 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Quality warnings:</span>
                  </div>
                  <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                    {qualityResult.quality.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {qualityResult.quality.failReasons.length > 0 ? (
                <div className="rounded-lg bg-rose-50/50 p-2 text-rose-800 border border-rose-100 dark:bg-rose-950/20 dark:text-rose-300 dark:border-rose-900/40 font-medium">
                  <div className="flex items-center gap-1 font-semibold">
                    <X className="h-3.5 w-3.5" />
                    <span>Failed criteria:</span>
                  </div>
                  <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                    {qualityResult.quality.failReasons.map((f, idx) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {qualityResult.quality.retakeAdvice.length > 0 ? (
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">Retake advice: </span>
                  {qualityResult.quality.retakeAdvice.join(" ")}
                </div>
              ) : null}
            </div>
          ) : null}

          <p className="max-w-3xl pt-2 border-t border-dashed border-zinc-100 dark:border-zinc-900 mt-2 text-[10px] text-zinc-400 dark:text-zinc-500">
            The uploaded image is used only for this analysis session. The system stores only privacy-safe metadata and report summaries in the database. It does not store raw image binary, base64 image data, object URLs, face crops, or local file paths.
          </p>
        </div>
        <Button type="button" variant="ghost" size="icon" onClick={onRemove} disabled={!file} title="Remove image">
          <X className="h-4 w-4" />
        </Button>
      </div>
    </section>
  );
}
