"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthCard } from "@/components/auth/AuthCard";
import { useAuth } from "@/hooks/useAuth";

export default function RegisterPage() {
  const auth = useAuth();
  const router = useRouter();
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreeToPrivacyNotice: false,
  });
  const [submitting, setSubmitting] = React.useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await auth.register(form);
      const nextParam = new URLSearchParams(window.location.search).get("next");
      const safeNext = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("/login") && !nextParam.startsWith("/register") ? nextParam : null;
      router.replace(safeNext || "/chat");
      toast.success("Account created.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Store chats, carts, orders, preferences, and clinical-style non-diagnostic reports under your own database-backed user account."
      footer={
        <>
          Already have an account? <Link href="/login" className="font-medium text-teal-700 dark:text-teal-300">Log in</Link>
        </>
      }
    >
      <form className="space-y-3" onSubmit={onSubmit}>
        <Input placeholder="Name" autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
        <Input type="email" placeholder="Email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
        <Input type="password" placeholder="Password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
        <Input type="password" placeholder="Confirm password" autoComplete="new-password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} required />
        <label className="flex gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <input
            type="checkbox"
            checked={form.agreeToPrivacyNotice}
            onChange={(event) => setForm({ ...form, agreeToPrivacyNotice: event.target.checked })}
            required
          />
          <span>I understand this is an AI skincare assistant for non-diagnostic skin analysis and privacy-safe reports. It does not replace a dermatologist.</span>
        </label>
        <Button type="submit" disabled={submitting} className="w-full bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950">
          {submitting ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthCard>
  );
}
