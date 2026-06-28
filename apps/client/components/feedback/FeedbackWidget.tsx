"use client";

import * as React from "react";
import { Star, Check, AlertTriangle, ThumbsUp, ThumbsDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitFeedback } from "@/lib/backend";
import { toast } from "sonner";

export function FeedbackWidget({
  targetType,
  targetId,
  reportId,
  productId,
}: {
  targetType: "report" | "recommendation" | "product" | "evidence" | "routine";
  targetId?: string;
  reportId?: string;
  productId?: string;
}) {
  const [rating, setRating] = React.useState<number | null>(null);
  const [helpful, setHelpful] = React.useState<boolean | null>(null);
  const [comment, setComment] = React.useState("");
  const [irritation, setIrritation] = React.useState<boolean>(false);
  const [safetyConcern, setSafetyConcern] = React.useState<boolean>(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await submitFeedback({
        targetType,
        targetId,
        reportId,
        productId,
        rating: rating || undefined,
        helpful: helpful !== null ? helpful : undefined,
        irritationReported: irritation || undefined,
        safetyConcern: safetyConcern || undefined,
        comment: comment.trim() || undefined,
      });

      if (res.ok) {
        setSubmitted(true);
        toast.success("Feedback submitted. Thank you!");
      }
    } catch (err) {
      toast.error("Failed to submit feedback.");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-teal-200/60 bg-teal-50/20 p-4 text-center text-xs text-teal-800 dark:border-teal-900/40 dark:bg-teal-950/25 dark:text-teal-200 flex items-center justify-center gap-2">
        <Check className="h-4 w-4" />
        <span>Feedback received. Thank you for helping improve the AI assistant!</span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white/60 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/40 space-y-3 text-xs">
      <div className="font-semibold text-slate-800 dark:text-slate-200">
        Help improve this recommendations:
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Rating stars & helpful toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Rating:</span>
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-0.5 outline-none"
                >
                  <Star
                    className={`h-4 w-4 transition-colors ${
                      rating && rating >= star
                        ? "fill-teal-500 text-teal-500"
                        : "text-slate-300 hover:text-teal-400 dark:text-slate-700"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Helpful?</span>
            <button
              type="button"
              onClick={() => setHelpful(true)}
              className={`p-1.5 rounded-full border transition ${
                helpful === true
                  ? "border-teal-500 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-300"
                  : "border-slate-200 text-slate-400 dark:border-slate-800"
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setHelpful(false)}
              className={`p-1.5 rounded-full border transition ${
                helpful === false
                  ? "border-red-500 bg-red-50 text-red-700 dark:border-red-400 dark:bg-red-950/40 dark:text-red-300"
                  : "border-slate-200 text-slate-400 dark:border-slate-800"
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Checkboxes */}
        <div className="flex flex-wrap gap-4 text-[10px] font-medium">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={irritation}
              onChange={(e) => setIrritation(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500/20"
            />
            <span className="text-slate-600 dark:text-slate-400">Irritation reported</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={safetyConcern}
              onChange={(e) => setSafetyConcern(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500/20"
            />
            <span className="text-slate-600 dark:text-slate-400">Safety concern flag</span>
          </label>
        </div>

        {/* Written comment input */}
        <div className="flex gap-2">
          <Input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add optional notes or suggestions..."
            className="flex-1 rounded-xl text-xs"
          />
          <Button
            type="submit"
            disabled={loading}
            className="bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-xl text-xs px-3"
          >
            {loading ? "..." : "Send"}
          </Button>
        </div>
      </form>
    </div>
  );
}
