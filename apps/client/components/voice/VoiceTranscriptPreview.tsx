"use client";

import * as React from "react";
import { Check, X, ClipboardSignature } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VoiceTranscriptPreviewProps {
  transcript: string;
  onConfirm: (text: string) => void;
  onCancel: () => void;
}

export function VoiceTranscriptPreview({ transcript, onConfirm, onCancel }: VoiceTranscriptPreviewProps) {
  const [editedText, setEditedText] = React.useState(transcript);

  React.useEffect(() => {
    setEditedText(transcript);
  }, [transcript]);

  return (
    <div className="rounded-2xl border border-teal-200 bg-teal-50/15 p-4 dark:border-teal-900/30 dark:bg-teal-955/5 shadow-sm space-y-3">
      <div className="flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400">
        <ClipboardSignature className="h-4 w-4" />
        <span>Voice Dictation Preview</span>
      </div>

      <textarea
        value={editedText}
        onChange={(e) => setEditedText(e.target.value)}
        rows={2}
        className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-850 dark:bg-slate-950 dark:text-slate-200 resize-y"
        placeholder="Say something to transcribe..."
      />

      <div className="flex items-center justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onCancel}
          className="h-7 rounded-full text-[10px] px-3 font-semibold text-slate-500 hover:text-slate-800"
        >
          <X className="mr-1 h-3 w-3" />
          Cancel
        </Button>
        <Button
          variant="default"
          size="sm"
          onClick={() => onConfirm(editedText)}
          className="h-7 rounded-full text-[10px] px-3 font-semibold bg-teal-600 hover:bg-teal-700 text-white"
        >
          <Check className="mr-1 h-3 w-3" />
          Add to Chat
        </Button>
      </div>
    </div>
  );
}
