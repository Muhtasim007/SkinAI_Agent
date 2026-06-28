"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, LogOut, Save, ShieldCheck } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { logoutAll, updatePassword, updateProfile } from "@/lib/auth";

export default function AccountPage() {
  return (
    <ProtectedRoute>
      <AccountContent />
    </ProtectedRoute>
  );
}

function AccountContent() {
  const auth = useAuth();
  const [name, setName] = React.useState(auth.user?.name ?? "");
  const [avatarUrl, setAvatarUrl] = React.useState(auth.user?.avatarUrl ?? "");
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");

  React.useEffect(() => {
    queueMicrotask(() => {
      setName(auth.user?.name ?? "");
      setAvatarUrl(auth.user?.avatarUrl ?? "");
    });
  }, [auth.user?.avatarUrl, auth.user?.name]);

  async function saveProfile() {
    try {
      await updateProfile({ name, avatarUrl });
      await auth.refresh();
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Profile update failed.");
    }
  }

  async function changePassword() {
    try {
      await updatePassword({ currentPassword, newPassword });
      toast.success("Password changed. Please log in again.");
      await auth.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Password change failed.");
    }
  }

  async function logoutEverywhere() {
    try {
      await logoutAll();
      toast.success("All sessions logged out.");
      await auth.logout();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Logout all failed.");
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.16),transparent_34%),linear-gradient(180deg,#f8fafc,#eef6f5)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.14),transparent_34%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
      <div className="mx-auto max-w-4xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/70 bg-white/82 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
          <div>
            <h1 className="text-2xl font-semibold">Account</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Manage your profile, protected sessions, and non-diagnostic data privacy settings.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => auth.logout()}>
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </header>
        <Link href="/chat" className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 dark:text-teal-300">
          <ArrowLeft className="h-4 w-4" />
          Back to chat
        </Link>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-slate-200/70 bg-white/82 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/72">
            <h2 className="font-semibold">Profile</h2>
            <div className="mt-3 space-y-3">
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" disabled={auth.demoMode} />
              <Input value={auth.user?.email ?? ""} disabled placeholder="Email" />
              <Input value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="Avatar URL (optional)" disabled={auth.demoMode} />
              <div className="text-xs text-slate-500 dark:text-slate-400">Role: {auth.user?.role ?? "user"} {auth.demoMode ? "· Demo Mode" : ""}</div>
              <Button type="button" onClick={saveProfile} disabled={auth.demoMode} className="bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950">
                <Save className="h-4 w-4" />
                Save profile
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/70 bg-white/82 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/72">
            <h2 className="font-semibold">Change password</h2>
            <div className="mt-3 space-y-3">
              <Input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Current password" disabled={auth.demoMode} />
              <Input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password" disabled={auth.demoMode} />
              <Button type="button" variant="outline" onClick={changePassword} disabled={auth.demoMode}>
                Change password
              </Button>
              <Button type="button" variant="outline" onClick={logoutEverywhere} disabled={auth.demoMode}>
                Logout all sessions
              </Button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-teal-200 bg-teal-50 p-4 text-sm leading-6 text-teal-950 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-100">
          <h2 className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-4 w-4" />
            Privacy statement
          </h2>
          <p className="mt-2">
            The system stores user-owned chats, carts, orders, reports, preferences, recommendation grounding, and trace summaries. It does not store raw images, base64 image data, object URLs, face crops, local file paths, hidden prompts, API keys, or passwords.
          </p>
          <p className="mt-2 text-xs">Account deletion/export is a research-prototype placeholder for now.</p>
        </section>
      </div>
    </main>
  );
}
