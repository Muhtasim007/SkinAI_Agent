"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, X, Command } from "lucide-react";
import { globalSearch, type ApiRecord } from "@/lib/backend";
import { SearchResultItem } from "./SearchResultItem";

export function CommandBar({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<ApiRecord[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [selectedIndex, setSelectedIndex] = React.useState(0);

  // Fetch search results on query change
  React.useEffect(() => {
    if (!isOpen) return;
    setSelectedIndex(0);

    const delay = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await globalSearch(query);
        if (res.ok) {
          setResults(res.results || []);
        }
      } catch (err) {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(delay);
  }, [query, isOpen]);

  // Keyboard navigation listener inside input
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (results.length || 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % (results.length || 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleNavigate(String(results[selectedIndex].href));
      }
    }
  };

  const handleNavigate = (href: string) => {
    onClose();
    setQuery("");
    router.push(href);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/60 p-4 pt-[10vh] backdrop-blur-sm dark:bg-slate-950/80"
      onClick={onClose}
    >
      <div
        className="flex flex-col rounded-3xl border border-slate-200 bg-white/95 shadow-2xl dark:border-slate-800 dark:bg-slate-900/95 max-w-lg w-full max-h-[60vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input area */}
        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 p-4">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search chats, products, reports, orders..."
            className="flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-100 outline-none placeholder:text-slate-400"
            autoFocus
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] text-slate-400 dark:border-slate-800 dark:bg-slate-950 select-none">
            <Command className="h-3 w-3" />K
          </kbd>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading ? (
            <div className="text-center text-xs text-slate-500 py-6">Searching...</div>
          ) : results.length === 0 ? (
            <div className="text-center text-xs text-slate-500 py-6">No matching results.</div>
          ) : (
            results.map((item, index) => {
              const active = index === selectedIndex;
              return (
                <div
                  key={index}
                  className={`rounded-xl transition duration-150 ${
                    active ? "ring-2 ring-teal-500/40" : ""
                  }`}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <SearchResultItem item={item} onClick={handleNavigate} />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
