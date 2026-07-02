"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, ShieldAlert, Sparkles, Database, FileText, MessageSquare, ShoppingBag, Settings, Layout, Key } from "lucide-react";
import { globalSearch } from "@/lib/backend";

type GlobalSearchResult = {
  id: string;
  type: "product" | "ingredient" | "report" | "chat" | "order" | "routine" | "admin_tool";
  title: string;
  snippet: string;
  href: string;
  badge?: string;
  source: "database" | "ingredient_notes" | "user_history" | "admin";
};

export default function GlobalSearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GlobalSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  const executeSearch = async (q: string) => {
    try {
      setLoading(true);
      setError("");
      const res = await globalSearch(q);
      if (res && res.ok) {
        setResults((res.results || []) as GlobalSearchResult[]);
      } else {
        setResults([]);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to run global search.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Perform initial empty search to load suggestions
    executeSearch("");
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "product":
        return <ShoppingBag className="h-5 w-5 text-indigo-500" />;
      case "ingredient":
        return <Sparkles className="h-5 w-5 text-teal-500" />;
      case "report":
        return <FileText className="h-5 w-5 text-cyan-500" />;
      case "chat":
        return <MessageSquare className="h-5 w-5 text-sky-500" />;
      case "order":
        return <Layout className="h-5 w-5 text-violet-500" />;
      case "routine":
        return <Settings className="h-5 w-5 text-emerald-500" />;
      case "admin_tool":
        return <Key className="h-5 w-5 text-rose-500" />;
      default:
        return <Search className="h-5 w-5 text-slate-500" />;
    }
  };

  const filteredResults = filterType === "all" 
    ? results 
    : results.filter(r => r.type === filterType);

  const categories = [
    { value: "all", label: "All Results" },
    { value: "product", label: "Products" },
    { value: "ingredient", label: "Ingredients" },
    { value: "report", label: "Reports" },
    { value: "chat", label: "Chats" },
    { value: "order", label: "Orders" },
    { value: "admin_tool", label: "Admin Only" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        {/* Navigation */}
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-teal-600 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Chat
          </Link>
          <div className="flex items-center gap-2">
            <Search className="h-5 w-5 text-teal-600" />
            <span className="text-sm font-semibold tracking-wider uppercase text-slate-400">
              Global Search
            </span>
          </div>
        </div>

        {/* Header Title */}
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-extrabold text-slate-950 dark:text-white sm:text-4xl tracking-tight">
            User-Scoped Global Search
          </h1>
          <p className="mt-2 text-sm text-slate-500 max-w-xl mx-auto">
            Search safely across products, evidence-informed ingredient notes, non-diagnostic reports, and chat history.
          </p>
        </div>

        {/* Disclaimer Warning */}
        <div className="mb-8 bg-teal-500/5 border border-teal-200 dark:border-teal-900/50 rounded-2xl p-4 flex gap-3 items-start">
          <ShieldAlert className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
          <div className="text-xs text-teal-800 dark:text-teal-300 leading-relaxed">
            <strong>Non-Diagnostic Support Notice:</strong> This global search is fully user-scoped and secure. We do not persist raw image files or private diagnostic payloads. Skincare suggestions are evidence-informed and do not replace a dermatologist or licensed clinician.
          </div>
        </div>

        {/* Search Input Bar */}
        <form onSubmit={handleSearchSubmit} className="mb-8 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search chats, products, ingredients, reports, orders..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition shadow-sm"
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-2xl text-sm transition shadow-sm"
          >
            Search
          </button>
        </form>

        {/* Category Filter Tabs */}
        {results.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
            {categories.map((cat) => {
              const count = cat.value === "all" ? results.length : results.filter(r => r.type === cat.value).length;
              if (cat.value !== "all" && count === 0) return null;

              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setFilterType(cat.value)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition border ${
                    filterType === cat.value
                      ? "bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800"
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Results Container */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mb-4"></div>
              <span className="text-sm">Searching secure records...</span>
            </div>
          ) : error ? (
            <div className="bg-red-50 text-red-700 dark:bg-red-950/20 dark:text-red-400 p-4 rounded-xl border border-red-200 text-sm text-center">
              {error}
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center text-slate-500 dark:text-slate-400 shadow-sm">
              <Search className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto mb-4" />
              <p className="text-sm font-semibold">No matching records found</p>
              <p className="text-xs text-slate-400 mt-1">Try querying general ingredients like "niacinamide" or page names like "reports".</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {filteredResults.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="block p-5 bg-white hover:bg-slate-50/50 dark:bg-slate-900 dark:hover:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800/60 rounded-2xl shadow-sm transition"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex gap-4">
                      <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl shrink-0">
                        {getIcon(item.type)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-50 text-sm">
                            {item.title}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            {item.type.replace("_", " ")}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {item.snippet}
                        </p>
                      </div>
                    </div>

                    {item.badge && (
                      <span className="px-2 py-1 text-[10px] font-bold rounded-lg bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/20 dark:border-rose-900 dark:text-rose-400 shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
