"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, AlertTriangle, Save, CheckCircle } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getAdminEvidenceQA, updateAdminEvidenceQA, type ApiRecord } from "@/lib/backend";

export default function AdminEvidenceQAPage() {
  return (
    <ProtectedRoute roles={["admin"]}>
      <EvidenceQAContent />
    </ProtectedRoute>
  );
}

function EvidenceQAContent() {
  const [evidence, setEvidence] = React.useState<ApiRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [savingId, setSavingId] = React.useState<string | null>(null);

  // Form states
  const [editTitle, setEditTitle] = React.useState<Record<string, string>>({});
  const [editUrl, setEditUrl] = React.useState<Record<string, string>>({});
  const [editCitation, setEditCitation] = React.useState<Record<string, string>>({});
  const [editStrength, setEditStrength] = React.useState<Record<string, string>>({});

  const loadQAEvidence = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminEvidenceQA();
      if (res.ok) {
        setEvidence(res.evidence || []);
        // Initialize editing maps
        const titleMap: Record<string, string> = {};
        const urlMap: Record<string, string> = {};
        const citMap: Record<string, string> = {};
        const strMap: Record<string, string> = {};
        for (const e of res.evidence || []) {
          const id = String(e._id);
          titleMap[id] = String(e.sourceTitle || "");
          urlMap[id] = String(e.sourceUrl || "");
          citMap[id] = String(e.citationText || "");
          strMap[id] = String(e.evidenceStrength || "general");
        }
        setEditTitle(titleMap);
        setEditUrl(urlMap);
        setEditCitation(citMap);
        setEditStrength(strMap);
      } else {
        toast.error("Failed to load QA evidence list.");
      }
    } catch (err) {
      toast.error("An error occurred while loading evidence details.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadQAEvidence();
  }, [loadQAEvidence]);

  const handleSave = async (id: string) => {
    setSavingId(id);
    try {
      const res = await updateAdminEvidenceQA(id, {
        sourceTitle: editTitle[id] || "",
        sourceUrl: editUrl[id] || "",
        citationText: editCitation[id] || "",
        evidenceStrength: editStrength[id] || "general",
      });
      if (res.ok) {
        toast.success("Evidence metadata updated successfully.");
        // Remove from list or update in place
        setEvidence((prev) => prev.filter((e) => String(e._id) !== id));
      } else {
        toast.error("Failed to save changes.");
      }
    } catch (err) {
      toast.error("An error occurred while saving evidence metadata.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.06),transparent_40%),linear-gradient(180deg,#f8fafc,#eef6f5)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.04),transparent_40%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/60 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-600 text-white shadow-lg dark:bg-teal-400 dark:text-slate-950">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Ingredient Evidence QA Workflow</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Identify and edit clinical evidence records missing source titles, URLs, citation tags, or marked with limited strength.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/admin">
              <Button variant="outline" size="sm" className="rounded-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Admin
              </Button>
            </Link>
            <Button
              variant="outline"
              size="icon"
              onClick={loadQAEvidence}
              className="rounded-full"
              title="Refresh list"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {loading ? (
          <div className="flex h-64 items-center justify-center rounded-3xl border border-slate-200 bg-white/50 dark:border-slate-800 dark:bg-slate-950/30">
            <div className="flex flex-col items-center gap-2">
              <RefreshCw className="h-6 w-6 animate-spin text-teal-600" />
              <span className="text-xs text-slate-500">Loading evidence entries needing review...</span>
            </div>
          </div>
        ) : evidence.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white/50 p-16 text-center dark:border-slate-800 dark:bg-slate-950/30">
            <CheckCircle className="mx-auto h-12 w-12 text-emerald-500 mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Evidence QA Clean
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              All active ingredient evidence entries have complete sources, citation texts, and appropriate evidence strength configurations.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50">
                    <th className="p-4 font-semibold text-slate-700 dark:text-slate-300 w-1/4">Ingredient / Display Name</th>
                    <th className="p-4 font-semibold text-slate-700 dark:text-slate-300 w-1/3 border-l border-slate-200 dark:border-slate-800">Source Title & URL</th>
                    <th className="p-4 font-semibold text-slate-700 dark:text-slate-300 w-1/4 border-l border-slate-200 dark:border-slate-800">Citation Text</th>
                    <th className="p-4 font-semibold text-slate-700 dark:text-slate-300 w-1/12 border-l border-slate-200 dark:border-slate-800">Strength</th>
                    <th className="p-4 font-semibold text-slate-700 dark:text-slate-300 w-1/12 border-l border-slate-200 dark:border-slate-800 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {evidence.map((e) => {
                    const id = String(e._id);
                    return (
                      <tr key={id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                        <td className="p-4">
                          <div className="font-bold text-slate-800 dark:text-slate-200">{String(e.displayName)}</div>
                          <div className="text-[10px] text-slate-450 dark:text-slate-500 mt-0.5 uppercase tracking-wide">
                            Key: {String(e.ingredientKey)}
                          </div>
                        </td>
                        <td className="p-4 border-l border-slate-200 dark:border-slate-800 space-y-2">
                          <input
                            type="text"
                            value={editTitle[id] ?? ""}
                            onChange={(ev) =>
                              setEditTitle((prev) => ({ ...prev, [id]: ev.target.value }))
                            }
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-800 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                            placeholder="Source Title (e.g. Journal of Clinical Dermatology)"
                          />
                          <input
                            type="text"
                            value={editUrl[id] ?? ""}
                            onChange={(ev) =>
                              setEditUrl((prev) => ({ ...prev, [id]: ev.target.value }))
                            }
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-800 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                            placeholder="Source URL (e.g. https://pubmed.ncbi.nlm.nih.gov/...)"
                          />
                        </td>
                        <td className="p-4 border-l border-slate-200 dark:border-slate-800">
                          <textarea
                            value={editCitation[id] ?? ""}
                            onChange={(ev) =>
                              setEditCitation((prev) => ({ ...prev, [id]: ev.target.value }))
                            }
                            rows={2}
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-800 dark:bg-slate-950 text-slate-800 dark:text-slate-200 resize-y"
                            placeholder="e.g. Smith et al., 2024, JCD 12(4)"
                          />
                        </td>
                        <td className="p-4 border-l border-slate-200 dark:border-slate-800">
                          <select
                            value={editStrength[id] ?? "general"}
                            onChange={(ev) =>
                              setEditStrength((prev) => ({ ...prev, [id]: ev.target.value }))
                            }
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-800 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                          >
                            <option value="general">General</option>
                            <option value="moderate">Moderate</option>
                            <option value="limited">Limited</option>
                          </select>
                        </td>
                        <td className="p-4 border-l border-slate-200 dark:border-slate-800 text-center">
                          <Button
                            size="sm"
                            disabled={savingId === id}
                            onClick={() => handleSave(id)}
                            className="h-8 rounded-full px-3.5 bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300"
                          >
                            <Save className="h-3.5 w-3.5 mr-1" />
                            {savingId === id ? "Saving..." : "Save"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
