import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Types } from "mongoose";
import { User } from "../models/user";
import { Session } from "../models/session";
import { AppError } from "./errors";

export const SESSION_COOKIE_NAME = process.env.AUTH_SESSION_COOKIE_NAME?.trim() || "skinagent_session";
const RESET_TOKEN_TTL_MINUTES = 30;

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin" | "researcher";
  emailVerified: boolean;
  accountStatus: "active" | "disabled" | "pending_verification";
  avatarUrl?: string;
  demoMode?: boolean;
};

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isDemoModeAllowed() {
  return process.env.ALLOW_DEMO_USER === "true";
}

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

export function sessionMaxAgeSeconds(remember = false) {
  return remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;
}

export function hashText(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function makeToken() {
  return randomBytes(32).toString("base64url");
}

export function safeUser(user: {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: "user" | "admin" | "researcher";
  emailVerified: boolean;
  accountStatus: "active" | "disabled" | "pending_verification";
  avatarUrl?: string | null;
}): SafeUser {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    emailVerified: user.emailVerified,
    accountStatus: user.accountStatus,
    avatarUrl: user.avatarUrl ?? undefined,
  };
}

export function demoSafeUser(): SafeUser {
  return {
    id: "demo-user",
    name: "Demo User",
    email: "demo@local.test",
    role: "admin",
    emailVerified: true,
    accountStatus: "active",
    demoMode: true,
  };
}

export async function hashPassword(password: string) {
  validatePasswordStrength(password);
  return Bun.password.hash(password, {
    algorithm: "argon2id",
    memoryCost: 19456,
    timeCost: 2,
  });
}

export async function verifyPassword(password: string, hash: string) {
  try {
    return await Bun.password.verify(password, hash);
  } catch {
    return false;
  }
}

export function validatePasswordStrength(password: string) {
  const lowered = password.toLowerCase();
  if (password.length < 10) {
    throw new AppError("weak_password", "Password must be at least 10 characters.", 400);
  }
  if (["password", "123456", "qwerty", "letmein", "skinagent"].some((weak) => lowered.includes(weak))) {
    throw new AppError("weak_password", "Password is too easy to guess.", 400);
  }
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}) {
  const emailNormalized = normalizeEmail(input.email);
  const passwordHash = await hashPassword(input.password);
  try {
    return await User.create({
      name: input.name.trim(),
      email: input.email.trim(),
      emailNormalized,
      passwordHash,
      role: "user",
      emailVerified: false,
      accountStatus: "active",
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      throw new AppError("email_already_registered", "An account with this email already exists.", 409);
    }
    throw err;
  }
}

export async function createSession(input: {
  userId: string | Types.ObjectId;
  token?: string;
  maxAgeSeconds?: number;
  userAgent?: string;
  ipHash?: string;
}) {
  const token = input.token ?? makeToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + (input.maxAgeSeconds ?? sessionMaxAgeSeconds()) * 1000);
  await Session.create({
    userId: typeof input.userId === "string" ? new Types.ObjectId(input.userId) : input.userId,
    sessionTokenHash: hashText(token),
    createdAt: now,
    expiresAt,
    lastSeenAt: now,
    userAgent: input.userAgent,
    ipHash: input.ipHash,
  });
  return { token, expiresAt };
}

export async function resolveSession(token?: string) {
  if (!token) return null;
  const session = await Session.findOne({
    sessionTokenHash: hashText(token),
    revokedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  }).lean();
  if (!session) return null;
  const user = await User.findOne({
    _id: session.userId,
    accountStatus: "active",
  }).lean();
  if (!user) return null;
  await Session.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } });
  return { session, user };
}

export async function revokeSessionToken(token?: string) {
  if (!token) return;
  await Session.updateOne(
    { sessionTokenHash: hashText(token), revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );
}

export async function revokeAllSessions(userId: string) {
  if (!Types.ObjectId.isValid(userId)) return;
  await Session.updateMany(
    { userId: new Types.ObjectId(userId), revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );
}

export async function generatePasswordReset(input: { email: string }) {
  const emailNormalized = normalizeEmail(input.email);
  const user = await User.findOne({ emailNormalized, accountStatus: "active" });
  const token = makeToken();
  if (user) {
    user.passwordResetTokenHash = hashText(token);
    user.passwordResetExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);
    await user.save();
  }
  return { user, token };
}

export async function resetPasswordWithToken(input: {
  email: string;
  token: string;
  password: string;
}) {
  const user = await User.findOne({
    emailNormalized: normalizeEmail(input.email),
    passwordResetTokenHash: hashText(input.token),
    passwordResetExpiresAt: { $gt: new Date() },
  });
  if (!user) {
    throw new AppError("invalid_reset_token", "Reset token is invalid or expired.", 400);
  }
  user.passwordHash = await hashPassword(input.password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
  await revokeAllSessions(String(user._id));
  return user;
}

export function constantTimeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function isDuplicateKeyError(err: unknown) {
  return Boolean(err && typeof err === "object" && "code" in err && (err as { code?: unknown }).code === 11000);
}
