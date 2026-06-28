"use client";

import * as React from "react";
import { AlertTriangle, Trash2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteUserReports, deleteUserChats, wipeUserAccount } from "@/lib/backend";
import { toast } from "sonner";

interface DeleteDataPanelProps {
  onRefreshSummary: () => void;
}

export function DeleteDataPanel({ onRefreshSummary }: DeleteDataPanelProps) {
  const [deletingReports, setDeletingReports] = React.useState(false);
  const [deletingChats, setDeletingChats] = React.useState(false);
  const [wipingAccount, setWipingAccount] = React.useState(false);

  const handleDeleteReports = async () => {
    if (!window.confirm("Are you sure you want to permanently delete all your skin reports? This cannot be undone.")) {
      return;
    }
    setDeletingReports(true);
    try {
      const res = await deleteUserReports();
      if (res.ok) {
        toast.success(`Successfully deleted ${res.deletedCount} reports.`);
        onRefreshSummary();
      } else {
        toast.error("Failed to delete reports.");
      }
    } catch (err) {
      toast.error("An error occurred while deleting reports.");
    } finally {
      setDeletingReports(false);
    }
  };

  const handleDeleteChats = async () => {
    if (!window.confirm("Are you sure you want to permanently delete all chat history? This will delete all messages and conversations.")) {
      return;
    }
    setDeletingChats(true);
    try {
      const res = await deleteUserChats();
      if (res.ok) {
        toast.success(`Deleted ${res.conversationsDeleted} chats and ${res.messagesDeleted} messages.`);
        onRefreshSummary();
      } else {
        toast.error("Failed to delete chat history.");
      }
    } catch (err) {
      toast.error("An error occurred while deleting chat history.");
    } finally {
      setDeletingChats(false);
    }
  };

  const handleWipeAccount = async () => {
    const confirmation = window.prompt(
      "WARNING: This will wipe all reports, chat history, routines, and consent records for your account.\nType 'PERMANENTLY WIPE' to confirm:"
    );
    if (confirmation !== "PERMANENTLY WIPE") {
      if (confirmation !== null) {
        toast.error("Wipe cancelled: confirmation phrase did not match.");
      }
      return;
    }

    setWipingAccount(true);
    try {
      const res = await wipeUserAccount();
      if (res.ok) {
        toast.success("All personal data has been wiped from our systems.");
        onRefreshSummary();
      } else {
        toast.error("Failed to wipe account data.");
      }
    } catch (err) {
      toast.error("An error occurred during account data wipe.");
    } finally {
      setWipingAccount(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border-b border-red-150 pb-3 dark:border-red-950/30">
        <h3 className="text-sm font-semibold text-red-700 dark:text-red-400 flex items-center gap-1.5">
          <ShieldAlert className="h-4.5 w-4.5" />
          Danger Zone
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Permanently erase your visual analysis and conversation data. Actions in this panel cannot be reversed.
        </p>
      </div>

      <div className="rounded-2xl border border-red-200/60 bg-red-50/20 p-4 dark:border-red-900/20 dark:bg-red-955/10 flex gap-3 items-start text-xs text-red-700 dark:text-red-400 mb-2">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Important Data Deletion Notice:</span>
          <p className="mt-1 leading-relaxed text-[11px] text-slate-500 dark:text-slate-400">
            Deleting reports or chats removes all database documents immediately. Raw camera image files are not stored, so there are no images on our servers to clean.
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        {/* Delete Reports Option */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-150 bg-white dark:border-slate-850 dark:bg-slate-950">
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Clear Saved Visual Analysis Reports
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">
              Permanently delete all model-estimated skin reports and PDF records.
            </p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDeleteReports}
            disabled={deletingReports}
            className="text-xs self-start sm:self-auto shrink-0 bg-red-650 hover:bg-red-700 text-white"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Delete Reports
          </Button>
        </div>

        {/* Delete Chats Option */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-150 bg-white dark:border-slate-850 dark:bg-slate-950">
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Clear Conversation History
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">
              Delete all chats, tool call logs, and AI conversation messages.
            </p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDeleteChats}
            disabled={deletingChats}
            className="text-xs self-start sm:self-auto shrink-0 bg-red-650 hover:bg-red-700 text-white"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Delete Chats
          </Button>
        </div>

        {/* Account Wipe Option */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-red-200/60 bg-red-50/5 dark:border-red-900/10 dark:bg-red-955/5">
          <div>
            <h4 className="text-xs font-bold text-red-700 dark:text-red-400">
              Complete Account Data Wipe
            </h4>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 leading-normal">
              Wipe all database records (reports, chats, routines, preferences, consent) linked to your session.
            </p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleWipeAccount}
            disabled={wipingAccount}
            className="text-xs self-start sm:self-auto shrink-0 bg-red-600 hover:bg-red-700 text-white font-bold"
          >
            <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
            Wipe Everything
          </Button>
        </div>
      </div>
    </div>
  );
}
