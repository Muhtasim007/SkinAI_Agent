"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthCard } from "@/components/auth/AuthCard";
import { resetPassword } from "@/lib/auth";

export default function ResetPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [token, setToken] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    queueMicrotask(() => {
      const params = new URLSearchParams(window.location.search);
      setEmail(params.get("email") ?? "");
      setToken(params.get("token") ?? "");
    });
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await resetPassword({ email, token, password });
      setMessage(result.message);
      toast.success("Password reset complete.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Password reset failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Set a new password"
      subtitle="Use the reset token from your reset link. Existing sessions are revoked after a successful reset."
      footer={<Link href="/login" className="font-medium text-teal-700 dark:text-teal-300">Back to login</Link>}
    >
      <form className="space-y-3" onSubmit={onSubmit}>
        <Input type="email" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <Input placeholder="Reset token" value={token} onChange={(event) => setToken(event.target.value)} required />
        <Input type="password" placeholder="New password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        <Button type="submit" disabled={submitting} className="w-full bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950">
          {submitting ? "Resetting..." : "Reset password"}
        </Button>
        {message ? <p className="rounded-2xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-100">{message}</p> : null}
      </form>
    </AuthCard>
  );
}
