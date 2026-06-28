import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import { User } from "../models/user";
import { AgentActionTrace } from "../models/agent-action-trace";
import { AgentToolCall } from "../models/agent-tool-call";
import { Cart } from "../models/cart";
import { CheckoutSession } from "../models/checkout-session";
import { Conversation } from "../models/conversation";
import { EvaluationLog } from "../models/evaluation-log";
import { Feedback } from "../models/feedback";
import { Message } from "../models/message";
import { Order } from "../models/order";
import { RecommendationGrounding } from "../models/recommendation-grounding";
import { SkinReport } from "../models/skin-report";
import { UserPreference } from "../models/user-preference";
import {
  createSession,
  generatePasswordReset,
  hashText,
  hashPassword,
  isDemoModeAllowed,
  isProduction,
  normalizeEmail,
  registerUser,
  resetPasswordWithToken,
  revokeAllSessions,
  revokeSessionToken,
  safeUser,
  sessionMaxAgeSeconds,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "../services/auth-service";
import { createAuditLog } from "../services/audit-log-service";
import { AppError, toErrorResponse } from "../services/errors";
import { getAuthUser, requireAuth } from "../middleware/auth";

export const authRoutes = new Hono();

const registerSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(320),
  password: z.string().min(10).max(200),
  confirmPassword: z.string().min(10).max(200).optional(),
  agreeToPrivacyNotice: z.boolean().optional(),
});

const loginSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(200),
  remember: z.boolean().optional(),
});

const forgotSchema = z.object({
  email: z.string().email().max(320),
});

const resetSchema = z.object({
  email: z.string().email().max(320),
  token: z.string().min(20).max(300),
  password: z.string().min(10).max(200),
});

const profileSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  avatarUrl: z.string().url().max(1000).optional().or(z.literal("")),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(10).max(200),
});

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

authRoutes.get("/auth/me", async (c) => {
  const auth = await getAuthUser(c);
  return c.json({
    ok: true,
    user: auth?.user ?? null,
    authenticated: Boolean(auth && !auth.demoMode),
    demoMode: Boolean(auth?.demoMode),
    demoModeAllowed: isDemoModeAllowed(),
  });
});

authRoutes.get("/auth/session", async (c) => {
  const auth = await getAuthUser(c);
  return c.json({
    ok: true,
    user: auth?.user ?? null,
    authenticated: Boolean(auth && !auth.demoMode),
    demoMode: Boolean(auth?.demoMode),
    demoModeAllowed: isDemoModeAllowed(),
  });
});

authRoutes.post("/auth/register", async (c) => {
  try {
    const body = registerSchema.parse(await c.req.json().catch(() => ({})));
    if (body.confirmPassword !== undefined && body.password !== body.confirmPassword) {
      throw new AppError("password_mismatch", "Passwords do not match.", 400);
    }
    if (body.agreeToPrivacyNotice !== true) {
      throw new AppError("privacy_notice_required", "Please agree to the non-diagnostic privacy notice.", 400);
    }

    const user = await registerUser(body);
    const maxAge = sessionMaxAgeSeconds(true);
    const session = await createSession({
      userId: user._id,
      maxAgeSeconds: maxAge,
      userAgent: c.req.header("user-agent"),
      ipHash: requestIpHash(c),
    });
    setSessionCookie(c, session.token, maxAge);
    await createAuditLog({ userId: String(user._id), eventType: "LOGIN_SUCCESS", c, metadata: { source: "register" } });
    return c.json({ ok: true, user: safeUser(user) }, 201);
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

authRoutes.post("/auth/login", async (c) => {
  let emailForAudit: string | undefined;
  try {
    const body = loginSchema.parse(await c.req.json().catch(() => ({})));
    emailForAudit = normalizeEmail(body.email);
    enforceLoginRateLimit(c, emailForAudit);

    const user = await User.findOne({ emailNormalized: emailForAudit, accountStatus: "active" });
    const valid = user ? await verifyPassword(body.password, user.passwordHash) : false;
    if (!user || !valid) {
      recordFailedLogin(c, emailForAudit);
      await createAuditLog({ eventType: "LOGIN_FAILED", c, metadata: { emailHash: hashForAudit(emailForAudit) } });
      return c.json({ ok: false, error: "invalid_credentials", message: "Invalid email or password." }, 401);
    }

    const maxAge = sessionMaxAgeSeconds(Boolean(body.remember));
    const session = await createSession({
      userId: user._id,
      maxAgeSeconds: maxAge,
      userAgent: c.req.header("user-agent"),
      ipHash: requestIpHash(c),
    });
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
    setSessionCookie(c, session.token, maxAge);
    clearLoginAttempts(c, emailForAudit);
    await createAuditLog({ userId: String(user._id), eventType: "LOGIN_SUCCESS", c });
    return c.json({ ok: true, user: safeUser(user) });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

authRoutes.post("/auth/logout", async (c) => {
  const auth = await getAuthUser(c);
  const token = getCookie(c, SESSION_COOKIE_NAME);
  await revokeSessionToken(token);
  clearSessionCookie(c);
  if (auth && !auth.demoMode) {
    await createAuditLog({ userId: auth.userId, eventType: "LOGOUT", c });
  }
  return c.json({ ok: true });
});

authRoutes.post("/auth/logout-all", requireAuth(), async (c) => {
  const auth = c.get("auth");
  if (!auth.demoMode) await revokeAllSessions(auth.userId);
  clearSessionCookie(c);
  await createAuditLog({ userId: auth.demoMode ? undefined : auth.userId, eventType: "LOGOUT", c, metadata: { allSessions: true } });
  return c.json({ ok: true });
});

authRoutes.post("/auth/forgot-password", async (c) => {
  try {
    const body = forgotSchema.parse(await c.req.json().catch(() => ({})));
    const result = await generatePasswordReset({ email: body.email });
    if (result.user && !isProduction()) {
      const base = process.env.CLIENT_ORIGIN?.replace(/\/$/, "") || "http://localhost:3000";
      console.log(`Password reset link for ${normalizeEmail(body.email)}: ${base}/reset-password?email=${encodeURIComponent(normalizeEmail(body.email))}&token=${encodeURIComponent(result.token)}`);
    }
    await createAuditLog({
      userId: result.user ? String(result.user._id) : undefined,
      eventType: "PASSWORD_RESET_REQUESTED",
      c,
      metadata: { emailHash: hashForAudit(normalizeEmail(body.email)) },
    });
    return c.json({
      ok: true,
      message: "If an account exists for that email, a reset link has been prepared.",
    });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

authRoutes.post("/auth/reset-password", async (c) => {
  try {
    const body = resetSchema.parse(await c.req.json().catch(() => ({})));
    const user = await resetPasswordWithToken(body);
    await createAuditLog({ userId: String(user._id), eventType: "PASSWORD_RESET_COMPLETED", c });
    return c.json({ ok: true, message: "Password reset complete. Please log in again." });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

authRoutes.patch("/auth/profile", requireAuth(), async (c) => {
  try {
    const auth = c.get("auth");
    if (auth.demoMode) return c.json({ ok: false, error: "demo_profile_readonly" }, 403);
    const body = profileSchema.parse(await c.req.json().catch(() => ({})));
    const user = await User.findByIdAndUpdate(
      auth.userId,
      { $set: { ...body, avatarUrl: body.avatarUrl || undefined } },
      { new: true },
    );
    if (!user) return c.json({ ok: false, error: "user_not_found" }, 404);
    await createAuditLog({ userId: auth.userId, eventType: "PROFILE_UPDATED", c });
    return c.json({ ok: true, user: safeUser(user) });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

authRoutes.patch("/auth/password", requireAuth(), async (c) => {
  try {
    const auth = c.get("auth");
    if (auth.demoMode) return c.json({ ok: false, error: "demo_password_readonly" }, 403);
    const body = passwordSchema.parse(await c.req.json().catch(() => ({})));
    const user = await User.findById(auth.userId);
    if (!user) return c.json({ ok: false, error: "user_not_found" }, 404);
    const valid = await verifyPassword(body.currentPassword, user.passwordHash);
    if (!valid) return c.json({ ok: false, error: "invalid_credentials", message: "Invalid email or password." }, 401);
    user.passwordHash = await hashPassword(body.newPassword);
    await user.save();
    await revokeAllSessions(auth.userId);
    clearSessionCookie(c);
    await createAuditLog({ userId: auth.userId, eventType: "PROFILE_UPDATED", c, metadata: { passwordChanged: true } });
    return c.json({ ok: true, message: "Password changed. Please log in again." });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

authRoutes.post("/auth/migrate-demo-data", requireAuth(), async (c) => {
  const auth = c.get("auth");
  if (auth.demoMode) return c.json({ ok: false, error: "login_required" }, 401);
  const toUserId = auth.userId;
  const fromUserId = "demo-user";
  const hasActiveCart = await Cart.exists({ userId: toUserId, status: "active" });
  const updates = await Promise.all([
    Conversation.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    Message.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    CheckoutSession.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    Order.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    SkinReport.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    RecommendationGrounding.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    AgentActionTrace.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    AgentToolCall.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    Feedback.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    EvaluationLog.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    UserPreference.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
    hasActiveCart
      ? Cart.updateMany({ userId: fromUserId }, { $set: { userId: toUserId, status: "abandoned" } })
      : Cart.updateMany({ userId: fromUserId }, { $set: { userId: toUserId } }),
  ]);
  const modifiedCount = updates.reduce((sum, result: any) => sum + Number(result.modifiedCount ?? 0), 0);
  await createAuditLog({ userId: toUserId, eventType: "PROFILE_UPDATED", c, metadata: { migratedDemoData: true, modifiedCount } });
  return c.json({ ok: true, modifiedCount });
});

function setSessionCookie(c: any, token: string, maxAge: number) {
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "Lax",
    path: "/",
    maxAge,
  });
}

function clearSessionCookie(c: any) {
  deleteCookie(c, SESSION_COOKIE_NAME, { path: "/" });
}

function rateLimitKey(c: any, email: string) {
  return `${email}:${c.req.header("x-forwarded-for") ?? c.req.header("x-real-ip") ?? "unknown"}`;
}

function enforceLoginRateLimit(c: any, email: string) {
  const key = rateLimitKey(c, email);
  const entry = loginAttempts.get(key);
  if (entry && entry.count >= 8 && entry.resetAt > Date.now()) {
    throw new AppError("too_many_login_attempts", "Too many login attempts. Please try again later.", 429);
  }
}

function recordFailedLogin(c: any, email: string) {
  const key = rateLimitKey(c, email);
  const existing = loginAttempts.get(key);
  if (!existing || existing.resetAt < Date.now()) {
    loginAttempts.set(key, { count: 1, resetAt: Date.now() + 15 * 60 * 1000 });
  } else {
    loginAttempts.set(key, { ...existing, count: existing.count + 1 });
  }
}

function clearLoginAttempts(c: any, email: string) {
  loginAttempts.delete(rateLimitKey(c, email));
}

function hashForAudit(value: string) {
  return hashText(value);
}

function requestIpHash(c: any) {
  const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? c.req.header("x-real-ip") ?? c.req.header("cf-connecting-ip");
  return ip ? hashForAudit(ip) : undefined;
}
