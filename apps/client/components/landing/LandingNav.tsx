"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X, Sun, Moon, Sparkles, LogIn, CircleUser } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuthUser } from "@/lib/backend";

export function LandingNav({
  user,
  theme,
  onToggleTheme,
  onLogout,
}: {
  user: AuthUser | null;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onLogout: () => void;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const links = [
    { href: "#features", label: "Features" },
    { href: "#workflow", label: "Workflow" },
    { href: "#xai", label: "Expert View" },
    { href: "#reports", label: "Reports" },
    { href: "#safety", label: "Safety & Privacy" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/60 bg-white/75 shadow-sm shadow-slate-200/20 backdrop-blur-md dark:border-slate-800/40 dark:bg-slate-950/70 dark:shadow-none">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-600 text-white shadow-md shadow-teal-600/25 dark:bg-teal-400 dark:text-slate-950">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">SkinAgent AI</span>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden md:flex items-center gap-6">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-xs font-semibold text-slate-600 transition hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Action buttons */}
          <div className="hidden md:flex items-center gap-2">
            {/* Theme Toggle */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleTheme}
              className="rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              title="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {/* Auth CTAs */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link href="/chat">
                  <Button size="sm" className="rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-500">
                    Open App
                  </Button>
                </Link>
                {user.role === "admin" && (
                  <Link href="/admin">
                    <Button size="sm" variant="outline" className="rounded-full">
                      Admin
                    </Button>
                  </Link>
                )}
                {user.role === "researcher" && (
                  <Link href="/agent-ops">
                    <Button size="sm" variant="outline" className="rounded-full">
                      AgentOps
                    </Button>
                  </Link>
                )}
                <Button size="sm" variant="ghost" onClick={onLogout} className="rounded-full text-xs text-red-600 dark:text-red-400">
                  Logout
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button size="sm" variant="ghost" className="rounded-full">
                    <LogIn className="mr-1 h-3.5 w-3.5" />
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-500">
                    Start scan
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile buttons */}
          <div className="flex md:hidden items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleTheme}
              className="rounded-full text-slate-500"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-full text-slate-500"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200/50 bg-white/95 p-4 dark:border-slate-800/40 dark:bg-slate-950/95 space-y-4">
          <nav className="flex flex-col gap-3">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-semibold text-slate-600 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="border-t border-slate-200/50 pt-4 dark:border-slate-800/50 flex flex-col gap-2">
            {user ? (
              <>
                <div className="flex items-center gap-2 px-1 py-1.5 text-xs text-slate-500">
                  <CircleUser className="h-4 w-4" />
                  <span>Logged in as {user.name} ({user.role})</span>
                </div>
                <Link href="/chat" onClick={() => setMobileMenuOpen(false)} className="w-full">
                  <Button className="w-full rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                    Open App
                  </Button>
                </Link>
                {user.role === "admin" && (
                  <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="w-full">
                    <Button variant="outline" className="w-full rounded-full">
                      Admin Dashboard
                    </Button>
                  </Link>
                )}
                {user.role === "researcher" && (
                  <Link href="/agent-ops" onClick={() => setMobileMenuOpen(false)} className="w-full">
                    <Button variant="outline" className="w-full rounded-full">
                      AgentOps Workspace
                    </Button>
                  </Link>
                )}
                <Button variant="ghost" onClick={() => { onLogout(); setMobileMenuOpen(false); }} className="w-full rounded-full text-red-600">
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="w-full">
                  <Button variant="outline" className="w-full rounded-full">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="w-full">
                  <Button className="w-full rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                    Start scan
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
