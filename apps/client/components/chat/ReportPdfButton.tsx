"use client";

import { FileDown } from "lucide-react";
import { AUTH_HEADERS, BACKEND_URL } from "@/lib/backend";
import { Button } from "@/components/ui/button";

export function ReportPdfButton({ reportId }: { reportId?: string }) {
  if (!reportId) return null;
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        try {
          const res = await fetch(`${BACKEND_URL}/api/reports/${reportId}/pdf`, {
            credentials: "include",
            headers: AUTH_HEADERS,
          });
          if (!res.ok) throw new Error(await res.text());
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `skin-analysis-report-${reportId}.pdf`;
          a.click();
          URL.revokeObjectURL(url);
        } catch (err) {
          window.alert(err instanceof Error ? err.message : "PDF download failed");
        }
      }}
      title="Download PDF report"
    >
      <FileDown className="h-4 w-4" />
      Download PDF Report
    </Button>
  );
}
