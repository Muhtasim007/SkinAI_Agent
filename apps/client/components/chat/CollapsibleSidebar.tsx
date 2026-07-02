"use client";

import Link from "next/link";
import { MessageSquareText, Pencil, Plus, Search, X, Calendar, Scale, Sparkles, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export type ConversationListItem = {
  id: string;
  title: string;
  updatedAt: string;
};

export function CollapsibleSidebar({
  open,
  conversations,
  activeConversationId,
  showAdminLinks = false,
  search,
  renamingId,
  renameValue,
  onSearchChange,
  onNewChat,
  onOpenConversation,
  onRenameStart,
  onRenameValueChange,
  onRenameSave,
  onRenameCancel,
}: {
  open: boolean;
  conversations: ConversationListItem[];
  activeConversationId: string | null;
  showAdminLinks?: boolean;
  search: string;
  renamingId: string | null;
  renameValue: string;
  onSearchChange: (value: string) => void;
  onNewChat: () => void;
  onOpenConversation: (id: string) => void;
  onRenameStart: (conversation: ConversationListItem) => void;
  onRenameValueChange: (value: string) => void;
  onRenameSave: (id: string) => void;
  onRenameCancel: () => void;
}) {
  const filtered = conversations.filter((conversation) =>
    conversation.title.toLowerCase().includes(search.toLowerCase()),
  );
  const grouped = groupConversations(filtered);

  return (
    <aside
      className={cn(
        "fixed inset-y-16 left-0 z-30 flex w-80 flex-col border-r border-slate-200/60 bg-white/78 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl transition-transform duration-300 dark:border-slate-800/70 dark:bg-slate-950/78 lg:relative lg:inset-y-0 lg:shadow-none",
        open ? "translate-x-0" : "-translate-x-full lg:w-16 lg:translate-x-0",
      )}
      aria-label="Conversation sidebar"
    >
      <div className={cn("flex h-full flex-col", !open && "lg:items-center")}>
        <div className="space-y-3 p-3">
          <div className={cn("flex items-center justify-between gap-2", !open && "lg:justify-center")}>
            {open ? <div className="text-sm font-semibold">Conversations</div> : null}
            <Button type="button" variant="secondary" size={open ? "sm" : "icon"} onClick={onNewChat} title="New chat">
              <Plus className="h-4 w-4" />
              {open ? "New" : null}
            </Button>
          </div>
          {open ? (
            <label className="flex items-center gap-2 rounded-xl border border-slate-200/70 bg-white/80 px-3 py-2 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Search chats"
                className="min-w-0 flex-1 bg-transparent text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100"
              />
            </label>
          ) : null}
        </div>
        <Separator />
        
        {open ? (
          <div className="px-3 py-3 space-y-1 border-b border-slate-200/60 dark:border-slate-800/70">
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Dashboards & Tools
            </div>
            <Link
              href="/skin-journey"
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900 transition-all duration-200"
            >
              <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Skin Journey
            </Link>
            <Link
              href="/routine"
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900 transition-all duration-200"
            >
              <Calendar className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Routine Tracker
            </Link>
            <Link
              href="/reports/compare"
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900 transition-all duration-200"
            >
              <Scale className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Report Compare
            </Link>
            <Link
              href="/privacy-center"
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900 transition-all duration-200"
            >
              <Lock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Privacy Center
            </Link>
            {showAdminLinks ? (
              <Link
                href="/admin"
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/40 transition-all duration-200"
              >
                <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                Admin Dashboard
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="hidden lg:flex flex-col items-center gap-4 py-3 border-b border-slate-200/60 dark:border-slate-800/70">
            <Link href="/skin-journey" title="Skin Journey">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 hover:scale-105 transition-all">
                <Sparkles className="h-4 w-4" />
              </div>
            </Link>
            <Link href="/routine" title="Routine Tracker">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 hover:scale-105 transition-all">
                <Calendar className="h-4 w-4" />
              </div>
            </Link>
            <Link href="/reports/compare" title="Report Compare">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 hover:scale-105 transition-all">
                <Scale className="h-4 w-4" />
              </div>
            </Link>
            <Link href="/privacy-center" title="Privacy Center">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-teal-50 dark:bg-teal-955/40 text-teal-600 dark:text-teal-400 hover:scale-105 transition-all">
                <Lock className="h-4 w-4" />
              </div>
            </Link>
            {showAdminLinks ? (
              <Link href="/admin" title="Admin Dashboard">
                <div className="grid h-8 w-8 place-items-center rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 hover:scale-105 transition-all">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </Link>
            ) : null}
          </div>
        )}

        {open ? (
          <ScrollArea className="min-h-0 flex-1">
            <div className="space-y-4 p-2">
              {grouped.length ? (
                grouped.map((group) => (
                  <div key={group.label} className="space-y-1">
                    <div className="px-2 text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {group.label}
                    </div>
                    {group.items.map((conversation) => (
                      <ConversationItem
                        key={conversation.id}
                        conversation={conversation}
                        active={activeConversationId === conversation.id}
                        renaming={renamingId === conversation.id}
                        renameValue={renameValue}
                        onOpen={() => onOpenConversation(conversation.id)}
                        onRenameStart={() => onRenameStart(conversation)}
                        onRenameValueChange={onRenameValueChange}
                        onRenameSave={() => onRenameSave(conversation.id)}
                        onRenameCancel={onRenameCancel}
                      />
                    ))}
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800">
                  No conversations match that search.
                </div>
              )}
            </div>
          </ScrollArea>
        ) : (
          <div className="hidden flex-1 flex-col items-center gap-2 py-4 lg:flex">
            <MessageSquareText className="h-5 w-5 text-slate-400" />
          </div>
        )}
      </div>
    </aside>
  );
}

function ConversationItem({
  conversation,
  active,
  renaming,
  renameValue,
  onOpen,
  onRenameStart,
  onRenameValueChange,
  onRenameSave,
  onRenameCancel,
}: {
  conversation: ConversationListItem;
  active: boolean;
  renaming: boolean;
  renameValue: string;
  onOpen: () => void;
  onRenameStart: () => void;
  onRenameValueChange: (value: string) => void;
  onRenameSave: () => void;
  onRenameCancel: () => void;
}) {
  return (
    <div
      className={cn(
        "group rounded-xl px-2.5 py-2.5 transition hover:bg-white/80 hover:shadow-sm dark:hover:bg-slate-900/80",
        active && "bg-white shadow-sm ring-1 ring-teal-200 dark:bg-slate-900 dark:ring-teal-900/60",
      )}
    >
      {renaming ? (
        <div className="flex gap-1">
          <input
            value={renameValue}
            onChange={(event) => onRenameValueChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onRenameSave();
              if (event.key === "Escape") onRenameCancel();
            }}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-teal-500/30 dark:border-slate-800 dark:bg-slate-950"
            autoFocus
          />
          <Button size="sm" variant="secondary" onClick={onRenameSave}>
            Save
          </Button>
          <Button size="icon" variant="ghost" onClick={onRenameCancel} aria-label="Cancel rename">
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : (
        <div className="flex items-start gap-2">
          <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
            <div className="line-clamp-1 text-sm font-medium">{conversation.title}</div>
            <div className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
              {new Date(conversation.updatedAt).toLocaleString()}
            </div>
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 opacity-0 transition group-hover:opacity-100"
            onClick={onRenameStart}
            aria-label="Rename chat"
            title="Rename chat"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}

function groupConversations(conversations: ConversationListItem[]) {
  const now = new Date();
  const today = now.toDateString();
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(now.getDate() - 1);
  const yesterday = yesterdayDate.toDateString();
  const groups = new Map<string, ConversationListItem[]>();
  for (const conversation of conversations) {
    const date = new Date(conversation.updatedAt).toDateString();
    const label = date === today ? "Today" : date === yesterday ? "Yesterday" : "Earlier";
    groups.set(label, [...(groups.get(label) ?? []), conversation]);
  }
  return ["Today", "Yesterday", "Earlier"]
    .map((label) => ({ label, items: groups.get(label) ?? [] }))
    .filter((group) => group.items.length);
}
