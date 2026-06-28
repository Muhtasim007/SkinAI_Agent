"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  getCurrentUser,
  login as loginRequest,
  migrateDemoData,
  logout as logoutRequest,
  register as registerRequest,
  type AuthUser,
} from "@/lib/backend";

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  authenticated: boolean;
  demoMode: boolean;
  demoModeAllowed: boolean;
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
  const router = useRouter();
  const pathname = usePathname();

  const refresh = React.useCallback(async () => {
    try {
      const result = await getCurrentUser();
      setUser(result.user);
      setAuthenticated(result.authenticated || result.demoMode);
      setDemoMode(result.demoMode);
      setDemoModeAllowed(result.demoModeAllowed);
    } catch {
      setUser(null);
      setAuthenticated(false);
      setDemoMode(false);
      setDemoModeAllowed(false);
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
    if (loading) return;
    if (!authenticated && !isPublicRoute(pathname)) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [authenticated, loading, pathname, router]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      authenticated,
      demoMode,
      demoModeAllowed,
      refresh,
      login: async (input) => {
        const shouldOfferDemoMigration = demoMode && demoModeAllowed;
        const result = await loginRequest(input);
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
    [authenticated, demoMode, demoModeAllowed, loading, refresh, router, user],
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
  if (!auth || auth.loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
        Checking protected session...
      </div>
    );
  }
  if (!auth.authenticated) return null;
  if (roles?.length && auth.user && !roles.includes(auth.user.role)) {
    return (
      <div className="grid min-h-screen place-items-center bg-background p-4 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
          <h1 className="text-lg font-semibold">Access restricted</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            This workspace is available only to authorized admin or researcher accounts.
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
