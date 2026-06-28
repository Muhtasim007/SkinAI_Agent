"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthCard } from "@/components/auth/AuthCard";
import { forgotPassword } from "@/lib/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await forgotPassword(email);
      setMessage(result.message);
      toast.success("Reset request received.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not request reset.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your account email. If it exists, a reset link will be prepared. Development servers print the link to the backend console."
      footer={<Link href="/login" className="font-medium text-teal-700 dark:text-teal-300">Back to login</Link>}
    >
      <form className="space-y-3" onSubmit={onSubmit}>
        <Input type="email" placeholder="Email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <Button type="submit" disabled={submitting} className="w-full bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950">
          {submitting ? "Preparing..." : "Prepare reset link"}
        </Button>
        {message ? <p className="rounded-2xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-100">{message}</p> : null}
      </form>
    </AuthCard>
  );
}
