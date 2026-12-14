import type { Context, Next } from "hono";
import { getCookie } from "hono/cookie";
import { AsyncLocalStorage } from "node:async_hooks";
import {
  demoSafeUser,
  isDemoModeAllowed,
  resolveSession,
  safeUser,
  SESSION_COOKIE_NAME,
  type SafeUser,
} from "../services/auth-service";

export type AuthContext = {
  userId: string;
  sessionId?: string;
  email?: string;
  role: "user" | "admin" | "researcher";
  demoMode: boolean;
  user?: SafeUser;
};

// Propagate the verified server session through nested chat and tool handlers.
const requestAuth = new AsyncLocalStorage<AuthContext>();
export function currentSessionId(userId: string) {
  const auth = requestAuth.getStore();
  return auth?.userId === userId && !auth.demoMode ? auth.sessionId : undefined;
}

declare module "hono" {
  interface ContextVariableMap {
    auth: AuthContext;
  }
}

export async function getAuthUser(c: Context): Promise<AuthContext | null> {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  const resolved = await resolveSession(token);
  if (resolved) {
    const user = safeUser(resolved.user);
    return {
      userId: user.id,
      sessionId: String(resolved.session._id),
      email: user.email,
      role: user.role,
      demoMode: false,
      user,
    };
  }

  if (isDemoModeAllowed()) {
    const user = demoSafeUser();
    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      demoMode: true,
      user,
    };
  }

  return null;
}

export function optionalAuth() {
  return async (c: Context, next: Next) => {
    const auth = await getAuthUser(c);
    if (auth) c.set("auth", auth);
    await next();
  };
}

export function requireAuth() {
  return async (c: Context, next: Next) => {
    const auth = await getAuthUser(c);
    if (!auth) {
      return c.json({ ok: false, error: "unauthorized", message: "Login required." }, 401);
    }
    c.set("auth", auth);
    await requestAuth.run(auth, next);
  };
}

export function requireRole(roleOrRoles: AuthContext["role"] | AuthContext["role"][]) {
  const roles = Array.isArray(roleOrRoles) ? roleOrRoles : [roleOrRoles];
  return async (c: Context, next: Next) => {
    const auth = await getAuthUser(c);
    if (!auth) {
      return c.json({ ok: false, error: "unauthorized", message: "Login required." }, 401);
    }
    if (auth.demoMode && roles.some((role) => role === "admin" || role === "researcher")) {
      return c.json({ ok: false, error: "unauthorized", message: "Login required." }, 401);
    }
    if (!roles.includes(auth.role)) {
      return c.json({ ok: false, error: "forbidden", message: "Insufficient role." }, 403);
    }
    c.set("auth", auth);
    await requestAuth.run(auth, next);
  };
}
