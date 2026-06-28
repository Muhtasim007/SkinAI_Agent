"use client";

import * as React from "react";
import { Plus, Send, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploadCard } from "./ImageUploadCard";
import { QuickActionMenu } from "./QuickActionMenu";
import type { ChatPanelKey } from "./TopGlassNav";
import { FaceGatekeeperV2Result } from "./ImageQualityBadge";
import { CaptureGuidanceCard } from "./CaptureGuidanceCard";
import { VoiceInputButton } from "../voice/VoiceInputButton";
import { VoiceTranscriptPreview } from "../voice/VoiceTranscriptPreview";

export function ChatComposer({
  input,
  imageFile,
  imagePreviewUrl,
  uploadTimestamp,
  analysisStatus,
  qualityResult,
  isStreaming,
  listening,
  onInputChange,
  onSend,
  onStop,
  onToggleMic,
  onUpload,
  onStartCamera,
  onGenerateReport,
  onOpenPanel,
  onRemoveImage,
  canOpenAgentOps = false,
}: {
  input: string;
  imageFile: File | null;
  imagePreviewUrl: string | null;
  uploadTimestamp: string | null;
  analysisStatus: string;
  qualityResult?: FaceGatekeeperV2Result | null;
  isStreaming: boolean;
  listening: boolean;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  onToggleMic: () => void;
  onUpload: () => void;
  onStartCamera: () => void;
  onGenerateReport: () => void;
  onOpenPanel: (panel: ChatPanelKey) => void;
  onRemoveImage: () => void;
  canOpenAgentOps?: boolean;
}) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [showGuidance, setShowGuidance] = React.useState(true);
  const [voiceText, setVoiceText] = React.useState("");
  const [showVoicePreview, setShowVoicePreview] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }, [input]);

  return (
    <div className="shrink-0 border-t border-white/60 bg-white/76 p-3 backdrop-blur-2xl dark:border-slate-800/70 dark:bg-slate-950/76">
      <div className="mx-auto w-full max-w-5xl space-y-2">
        {!imageFile && showGuidance ? (
          <CaptureGuidanceCard onDismiss={() => setShowGuidance(false)} />
        ) : !imageFile ? null : (
          <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white/82 shadow-sm dark:border-slate-800 dark:bg-slate-900/82">
            <ImageUploadCard
              file={imageFile}
              previewUrl={imagePreviewUrl}
              uploadTimestamp={uploadTimestamp}
              analysisStatus={analysisStatus}
              qualityResult={qualityResult}
              onRemove={onRemoveImage}
            />
          </div>
        )}
        {showVoicePreview && (
          <VoiceTranscriptPreview
            transcript={voiceText}
            onConfirm={(text) => {
              onInputChange(text);
              setShowVoicePreview(false);
              setVoiceText("");
            }}
            onCancel={() => {
              setShowVoicePreview(false);
              setVoiceText("");
            }}
          />
        )}
        <div className="relative flex items-end gap-2 rounded-3xl border border-slate-200/80 bg-white/92 p-2 shadow-xl shadow-slate-200/50 transition dark:border-slate-800 dark:bg-slate-900/92 dark:shadow-none">
          <button
            type="button"
            onClick={() => setMenuOpen((x) => !x)}
            disabled={isStreaming}
            aria-label="Open quick actions"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            title="Quick actions"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-2xl text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 disabled:pointer-events-none disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
          </button>
          {menuOpen ? (
            <QuickActionMenu
              onClose={() => setMenuOpen(false)}
              onPrompt={(prompt) => {
                onInputChange(prompt);
                setMenuOpen(false);
              }}
              onUpload={() => {
                onUpload();
                setMenuOpen(false);
              }}
              onStartCamera={() => {
                onStartCamera();
                setMenuOpen(false);
              }}
              onGenerateReport={() => {
                onGenerateReport();
                setMenuOpen(false);
              }}
              onOpenPanel={(panel) => {
                onOpenPanel(panel);
                setMenuOpen(false);
              }}
              canOpenAgentOps={canOpenAgentOps}
            />
          ) : null}
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            placeholder={listening ? "Listening... speak now" : "Ask about analysis, products, cart, orders, or reports..."}
            className="max-h-40 min-h-11 resize-none border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                onSend();
              }
            }}
            disabled={isStreaming}
          />
          <VoiceInputButton
            onTranscriptUpdate={(text) => {
              setVoiceText(text);
              setShowVoicePreview(true);
            }}
          />
          {isStreaming ? (
            <Button type="button" variant="secondary" size="icon" onClick={onStop} aria-label="Stop streaming" title="Stop streaming" className="rounded-2xl">
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              size="icon"
              onClick={onSend}
              disabled={!input.trim() && !imageFile}
              aria-label="Send message"
              title="Send"
              className="rounded-2xl bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300"
            >
              <Send className="h-4 w-4" />
            </Button>
          )}
        </div>
        <div className="px-2 text-[11px] text-slate-500 dark:text-slate-400">
          Image is used for this session only. Raw image data, base64, object URLs, face crops, and local paths are not stored.
        </div>
      </div>
    </div>
  );
}
