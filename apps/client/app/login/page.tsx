"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Activity, Sliders } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthCard } from "@/components/auth/AuthCard";
import { useAuth } from "@/hooks/useAuth";
import type { AuthUser } from "@/lib/backend";
import { isAdminUser } from "@/lib/auth/isAdminUser";

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [loggedInUser, setLoggedInUser] = React.useState<AuthUser | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const user = await auth.login({ email, password, remember });
      const nextParam = new URLSearchParams(window.location.search).get("next");
      const safeNext = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("/login") && !nextParam.startsWith("/register") ? nextParam : null;
      
      if (isAdminUser(user) || user.role === "researcher") {
        setLoggedInUser(user);
      } else {
        router.replace(safeNext || "/chat");
        toast.success("Logged in.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const rawNext = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("next") : null;
  const nextPath = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("/login") && !rawNext.startsWith("/register") ? rawNext : "/chat";

  if (loggedInUser) {
    return (
      <AuthCard
        title="Choose workspace"
        subtitle={`Welcome back, ${loggedInUser.name}. Choose where you want to start your session.`}
      >
        <div className="space-y-3">
          <Button
            onClick={() => {
              router.replace(nextPath);
              toast.success("Logged in.");
            }}
            className="w-full bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950 flex items-center justify-center gap-2"
          >
            Open Chat Workspace
          </Button>

          {isAdminUser(loggedInUser) && (
            <Button
              variant="outline"
              onClick={() => {
                router.replace("/admin");
                toast.success("Logged in to Admin Dashboard.");
              }}
              className="w-full flex items-center justify-center gap-2"
            >
              <Sliders className="h-4 w-4" />
              Open Admin Dashboard
            </Button>
          )}

          {loggedInUser.role === "researcher" && (
            <Button
              variant="outline"
              onClick={() => {
                router.replace("/agent-ops");
                toast.success("Logged in to AgentOps Workspace.");
              }}
              className="w-full flex items-center justify-center gap-2"
            >
              <Activity className="h-4 w-4" />
              Open AgentOps
            </Button>
          )}
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to your database-backed account for private chats, carts, orders, preferences, and non-diagnostic reports."
      footer={
        <>
          No account? <Link href="/register" className="font-medium text-teal-700 dark:text-teal-300">Create one</Link>
        </>
      }
    >
      <form className="space-y-3" onSubmit={onSubmit}>
        <Input type="email" placeholder="Email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <Input type="password" placeholder="Password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        <div className="flex items-center justify-between gap-3 text-sm">
          <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
            Remember me
          </label>
          <Link href="/forgot-password" className="font-medium text-teal-700 dark:text-teal-300">Forgot password?</Link>
        </div>
        <Button type="submit" disabled={submitting} className="w-full bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950">
          {submitting ? "Logging in..." : "Log in"}
        </Button>
        {auth.demoModeAllowed ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
            <div className="mb-2 font-semibold">Demo Mode enabled</div>
            <p>Unauthenticated local requests can use isolated demo data.</p>
            <Button
              type="button"
              variant="outline"
              className="mt-3 w-full border-amber-300 bg-white/70 hover:bg-white dark:border-amber-900/70 dark:bg-slate-950/50"
              onClick={() => {
                router.replace(nextPath);
              }}
            >
              Continue in Demo Mode
            </Button>
          </div>
        ) : null}
      </form>
    </AuthCard>
  );
}
