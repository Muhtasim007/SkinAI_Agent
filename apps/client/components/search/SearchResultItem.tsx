"use client";

import * as React from "react";
import {
  MessageSquare,
  FileText,
  ShoppingBag,
  Package,
  FlaskConical,
  Compass,
  ArrowRight,
} from "lucide-react";
import type { ApiRecord } from "@/lib/backend";

export function SearchResultItem({
  item,
  onClick,
}: {
  item: ApiRecord;
  onClick: (href: string) => void;
}) {
  const type = String(item.type);
  const href = String(item.href);

  const getIcon = () => {
    switch (type) {
      case "chat":
        return <MessageSquare className="h-4 w-4 text-teal-600 dark:text-teal-400" />;
      case "report":
        return <FileText className="h-4 w-4 text-blue-500" />;
      case "product":
        return <ShoppingBag className="h-4 w-4 text-emerald-500" />;
      case "order":
        return <Package className="h-4 w-4 text-indigo-500" />;
      case "evidence":
        return <FlaskConical className="h-4 w-4 text-purple-500" />;
      default:
        return <Compass className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <button
      type="button"
      onClick={() => onClick(href)}
      className="flex items-center justify-between w-full text-left rounded-xl border border-slate-100 bg-white p-3 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:bg-slate-900/80 transition duration-150 group"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 dark:bg-slate-800">
          {getIcon()}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
            {String(item.title)}
          </div>
          <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate capitalize">
            {type} • {String(item.subtitle)}
          </div>
        </div>
      </div>
      <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-teal-600 dark:text-slate-700 dark:group-hover:text-teal-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
    </button>
  );
}
