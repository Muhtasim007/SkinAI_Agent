"use client";

import * as React from "react";
import { ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ProductCompareButton({
  productId,
  comparedProductIds,
  onToggle,
}: {
  productId: string;
  comparedProductIds: string[];
  onToggle: (id: string) => void;
}) {
  const isSelected = comparedProductIds.includes(productId);

  return (
    <Button
      type="button"
      variant={isSelected ? "secondary" : "outline"}
      size="sm"
      onClick={() => onToggle(productId)}
      className={`rounded-xl text-[10px] h-8 px-2.5 font-bold transition-all duration-200 ${
        isSelected
          ? "bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950"
          : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
      }`}
    >
      <ArrowRightLeft className="mr-1.5 h-3.5 w-3.5 shrink-0" />
      {isSelected ? "Selected" : "Compare"}
    </Button>
  );
}
