import * as React from "react";
import { AlertTriangle } from "lucide-react";

interface SelectiveDeferralBannerProps {
  shouldAbstain: boolean;
  reasonCodes?: string[];
  recommendationPolicy?: string;
}

/**
 * Renders warning disclaimers when analysis is deferred or flagged.
 */
export function SelectiveDeferralBanner({
  shouldAbstain,
  reasonCodes,
  recommendationPolicy
}: SelectiveDeferralBannerProps) {
  if (!shouldAbstain) return null;

  const isHighRisk = recommendationPolicy === "consultation_first_no_product_push";
  
  const bgClass = isHighRisk 
    ? "bg-red-50/50 border-red-200 dark:bg-red-950/20 dark:border-red-900/30" 
    : "bg-amber-50/50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/30";
    
  const textClass = isHighRisk 
    ? "text-red-800 dark:text-red-400" 
    : "text-amber-800 dark:text-amber-400";
    
  const title = isHighRisk 
    ? "Dermatological Consultation Recommended" 
    : "Assessment Uncertainty Caveat";
    
  const message = isHighRisk 
    ? "The image analysis suggests a higher-risk or severe condition pattern. Product recommendation pushes are blocked. Please consult a licensed dermatologist or medical professional."
    : "The image-based result is uncertain, so guidance is kept conservative. Retaking the photo in brighter, even lighting may help improve visual assessment.";

  return (
    <div className={`rounded-2xl border p-4 flex gap-3 items-start ${bgClass} ${textClass}`}>
      <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
      <div>
        <h4 className="text-sm font-bold">{title}</h4>
        <p className="text-xs mt-1 leading-relaxed opacity-90">{message}</p>
        {reasonCodes && reasonCodes.length > 0 && (
          <div className="flex gap-1.5 mt-2.5 flex-wrap">
            {reasonCodes.map((code) => (
              <span key={code} className="text-[9px] uppercase font-mono bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-md font-bold">
                {code}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
