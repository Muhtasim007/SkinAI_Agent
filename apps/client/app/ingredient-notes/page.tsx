"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Search, ShieldAlert, Sparkles } from "lucide-react";
import { getIngredientNotes, type IngredientNote } from "@/lib/backend";

export default function IngredientNotesPage() {
  const [query, setQuery] = useState("");
  const [ingredients, setIngredients] = useState<IngredientNote[]>([]);
  const [selectedIngredient, setSelectedIngredient] = useState<IngredientNote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadIngredients = async (searchVal?: string) => {
    try {
      setLoading(true);
      setError("");
      const res = await getIngredientNotes(searchVal);
      if (Array.isArray(res)) {
        setIngredients(res);
        setSelectedIngredient(null);
      } else if (res && typeof res === "object") {
        setIngredients([res]);
        setSelectedIngredient(res);
      } else {
        setIngredients([]);
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to retrieve ingredient notes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIngredients();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadIngredients(query);
  };

  const getSuitabilityColor = (val?: string) => {
    if (val === "generally_suitable") return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200";
    if (val === "use_with_caution") return "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border-amber-200";
    if (val === "avoid_if_irritated") return "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 border-rose-200";
    return "bg-slate-50 text-slate-500 dark:bg-slate-900 dark:text-slate-400 border-slate-200";
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        {/* Header Navigation */}
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-teal-600 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Chat
          </Link>
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-teal-600" />
            <span className="text-sm font-semibold tracking-wider uppercase text-slate-400">
              Ingredient Intelligence
            </span>
          </div>
        </div>

        {/* Title */}
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-extrabold text-slate-950 dark:text-white sm:text-4xl tracking-tight">
            Curated Ingredient Notes
          </h1>
          <p className="mt-2 text-sm text-slate-500 max-w-xl mx-auto">
            Evidence-informed cosmetic active profiles. The information provided is non-diagnostic and does not replace professional dermatological advice.
          </p>
        </div>

        {/* Disclaimer Banner */}
        <div className="mb-8 bg-amber-500/5 border border-amber-200 dark:border-amber-900/50 rounded-2xl p-4 flex gap-3 items-start">
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            <strong>Important Safety Notice:</strong> These notes summarize database attributes and offline guideline segments. We do not provide prescription or treatment planning instructions. If you experience severe pain, nodules, swelling, or persistent irritation, consult a licensed clinician.
          </div>
        </div>

        {/* Search Box */}
        <form onSubmit={handleSearchSubmit} className="mb-10 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search ingredient (e.g. niacinamide, salicylic acid, retinol...)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition shadow-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm rounded-2xl shadow-sm transition"
          >
            Query
          </button>
        </form>

        {/* Content Body */}
        {loading ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            Searching cosmetic databases...
          </div>
        ) : error ? (
          <div className="py-12 text-center text-rose-500 text-sm">
            {error}
          </div>
        ) : ingredients.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            No notes found for "{query}". Try Niacinamide, Retinol, or Salicylic Acid.
          </div>
        ) : (
          <div className="grid gap-6">
            {ingredients.map((ing) => (
              <div
                key={ing.ingredient}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm group hover:border-teal-500/30 transition"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {ing.ingredient}
                    </h3>
                    <span className="inline-block mt-1 text-xs font-semibold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-500">
                      {ing.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                      Evidence status
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded border border-teal-200 bg-teal-500/5 text-teal-600 dark:text-teal-400">
                      {ing.evidenceLevel === "guideline_supported" ? "Guideline Supported" : "Database Note"}
                    </span>
                  </div>
                </div>

                {/* Summary */}
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
                  {ing.summary}
                </p>

                {/* Suitability Matrix */}
                <div className="grid grid-cols-2 gap-4 mb-5 p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-900">
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Acne-Prone Skin
                    </span>
                    <span className={`inline-block text-xs px-2.5 py-1 rounded-full border ${getSuitabilityColor(ing.suitability.acneProne)}`}>
                      {ing.suitability.acneProne ? ing.suitability.acneProne.replace(/_/g, " ") : "unknown"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Sensitive Skin
                    </span>
                    <span className={`inline-block text-xs px-2.5 py-1 rounded-full border ${getSuitabilityColor(ing.suitability.sensitiveSkin)}`}>
                      {ing.suitability.sensitiveSkin ? ing.suitability.sensitiveSkin.replace(/_/g, " ") : "unknown"}
                    </span>
                  </div>
                </div>

                {/* Cautions */}
                {ing.cautions && ing.cautions.length > 0 && (
                  <div className="mb-4">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Cosmetic Cautions
                    </span>
                    <ul className="list-disc pl-4 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
                      {ing.cautions.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Guideline citations */}
                {ing.citations && ing.citations.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-900 flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                    <span className="text-[11px] text-slate-400">
                      Guideline citation matching reference: {ing.citations.map(c => `[${c}]`).join(", ")}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
