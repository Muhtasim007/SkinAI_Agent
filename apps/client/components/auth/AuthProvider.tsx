"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ApiError,
  getCurrentUser,
  login as loginRequest,
  migrateDemoData,
  logout as logoutRequest,
  register as registerRequest,
  type AuthUser,
} from "@/lib/backend";
import { isAdminUser } from "@/lib/auth/isAdminUser";
import Link from "next/link";
import { ShieldAlert, Lock, RefreshCw, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  authenticated: boolean;
  demoMode: boolean;
  demoModeAllowed: boolean;
  sessionError: string | null;
  refresh: () => Promise<void>;
  login: (input: { email: string; password: string; remember?: boolean }) => Promise<AuthUser>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    agreeToPrivacyNotice: boolean;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
};

export const AuthContext = React.createContext<AuthContextValue | null>(null);

export function isPublicRoute(pathname: string) {
  return (
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/security") ||
    pathname.startsWith("/about")
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [authenticated, setAuthenticated] = React.useState(false);
  const [demoMode, setDemoMode] = React.useState(false);
  const [demoModeAllowed, setDemoModeAllowed] = React.useState(false);
  const [sessionError, setSessionError] = React.useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const refresh = React.useCallback(async () => {
    try {
      const result = await getCurrentUser();
      setSessionError(null);
      setUser(result.user);
      setAuthenticated(result.authenticated || result.demoMode);
      setDemoMode(result.demoMode);
      setDemoModeAllowed(result.demoModeAllowed);
    } catch (error) {
      setSessionError(error instanceof ApiError && error.status === 429
        ? `Session checks are temporarily limited. Try again in ${error.retryAfterSeconds ?? 60} seconds.`
        : "Unable to check your session. Check the connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    queueMicrotask(() => {
      refresh();
    });
  }, [refresh]);

  React.useEffect(() => {
    if (loading || sessionError) return;
    if (!authenticated && !isPublicRoute(pathname)) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [authenticated, loading, pathname, router, sessionError]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      authenticated,
      demoMode,
      demoModeAllowed,
      sessionError,
      refresh,
      login: async (input) => {
        const shouldOfferDemoMigration = demoMode && demoModeAllowed;
        const result = await loginRequest(input);
        setSessionError(null);
        setUser(result.user);
        setAuthenticated(true);
        setDemoMode(false);
        if (
          shouldOfferDemoMigration &&
          window.confirm("Move demo chat/cart/report data into this account?")
        ) {
          await migrateDemoData();
        }
        return result.user;
      },
      register: async (input) => {
        const shouldOfferDemoMigration = demoMode && demoModeAllowed;
        const result = await registerRequest(input);
        setSessionError(null);
        setUser(result.user);
        setAuthenticated(true);
        setDemoMode(false);
        if (
          shouldOfferDemoMigration &&
          window.confirm("Move demo chat/cart/report data into this account?")
        ) {
          await migrateDemoData();
        }
        return result.user;
      },
      logout: async () => {
        await logoutRequest();
        setUser(null);
        setAuthenticated(false);
        setDemoMode(false);
        router.replace("/login");
      },
    }),
    [authenticated, demoMode, demoModeAllowed, loading, refresh, router, user, sessionError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: Array<"user" | "admin" | "researcher">;
}) {
  const auth = React.useContext(AuthContext);
  const pathname = usePathname();

  if (!auth || auth.loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 dark:bg-slate-950 text-slate-500">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" />
          <span className="text-xs font-semibold">Checking protected session...</span>
        </div>
      </main>
    );
  }

  if (auth.sessionError) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6 dark:bg-slate-950">
        <section role="alert" className="w-full max-w-md space-y-4 rounded-3xl border bg-background p-6 text-center shadow-lg">
          <h1 className="text-xl font-bold">Session check unavailable</h1>
          <p className="text-sm text-muted-foreground">{auth.sessionError}</p>
          <Button onClick={() => void auth.refresh()}>Retry session check</Button>
          <Link className="block text-sm underline" href="/login">Go to Login</Link>
        </section>
      </main>
    );
  }

  if (!auth.authenticated || (roles?.length && auth.demoMode)) {
    return (
      <main className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.18),transparent_32%),linear-gradient(180deg,#f8fafc,#eef7f6)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.16),transparent_32%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
        <section className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-xl shadow-slate-950/10 backdrop-blur dark:border-slate-800 dark:bg-slate-950/78 text-center space-y-5">
          <div className="flex justify-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <Lock className="h-6 w-6 animate-pulse" />
            </span>
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-extrabold tracking-tight">Authentication Required</h1>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
              Please log in with an authorized account to access this page.
            </p>
          </div>
          <div className="pt-2">
            <Link href={`/login?next=${encodeURIComponent(pathname)}`}>
              <Button className="w-full rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                Go to Login
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // Check roles
  if (roles?.length && auth.user) {
    const isUserAdmin = isAdminUser(auth.user);
    const hasRequiredRole = roles.some((role) => {
      if (role === "admin") return isUserAdmin;
      return role === auth.user?.role;
    });

    if (!hasRequiredRole) {
      const isAdminRoute = roles.includes("admin");
      return (
        <main className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.18),transparent_32%),linear-gradient(180deg,#f8fafc,#eef7f6)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.16),transparent_32%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
          <section className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-xl shadow-slate-950/10 backdrop-blur dark:border-slate-800 dark:bg-slate-950/78 text-center space-y-5">
            <div className="flex justify-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                <ShieldAlert className="h-6 w-6 animate-pulse" />
              </span>
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-extrabold tracking-tight">Access Restricted</h1>
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                {isAdminRoute
                  ? "You do not have permission to access the admin dashboard."
                  : "You do not have permission to access this page."}
              </p>
            </div>
            <div className="pt-2">
              <Link href="/chat">
                <Button className="w-full rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                  Back to Chat
                </Button>
              </Link>
            </div>
          </section>
        </main>
      );
    }
  }

  return <>{children}</>;
}
