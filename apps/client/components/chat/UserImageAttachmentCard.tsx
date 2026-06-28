"use client";

export type UploadedImageMetadata = {
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  uploadTimestamp?: string;
  frontendStorageStatus?: "not_stored" | "object_url_preview_only_revoked" | "unknown";
  inputQuality?: any;
};

export function UserImageAttachmentCard({
  metadata,
}: {
  metadata?: UploadedImageMetadata | null;
}) {
  if (!metadata) return null;
  const q = metadata.inputQuality;
  return (
    <div className="mt-3 rounded-xl border border-white/20 bg-white/12 p-3 text-xs text-inherit backdrop-blur space-y-2">
      <div>
        <div className="font-semibold">Attached image</div>
        <div className="mt-1 font-medium">Uploaded image: {metadata.fileName ?? "image"}</div>
        <div>Type: {metadata.mimeType ?? "unknown"}</div>
        <div>Size: {formatFileSize(metadata.fileSize)}</div>
        {metadata.uploadTimestamp ? <div>Uploaded: {new Date(metadata.uploadTimestamp).toLocaleString()}</div> : null}
      </div>

      {q?.quality ? (
        <div className="border-t border-white/10 pt-2 space-y-1 text-slate-100">
          <div className="flex items-center gap-2">
            <span className="font-semibold">Input validity:</span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
              q.quality.status === "PASS"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
            }`}>
              {q.quality.status}
            </span>
          </div>
          {q.quality.warnings?.length > 0 ? (
            <div className="text-[11px] text-amber-200/90">
              Warnings: {q.quality.warnings.join(", ")}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function formatFileSize(size?: number) {
  if (typeof size !== "number") return "unknown";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
