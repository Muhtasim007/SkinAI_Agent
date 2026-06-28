import { Types } from "mongoose";
import type { Context } from "hono";
import { AuditLog } from "../models/audit-log";
import { hashText } from "./auth-service";
import { sanitizeForPersistence } from "./privacy";

export type AuditEventType =
  | "LOGIN_SUCCESS"
  | "LOGIN_FAILED"
  | "LOGOUT"
  | "PASSWORD_RESET_REQUESTED"
  | "PASSWORD_RESET_COMPLETED"
  | "PROFILE_UPDATED"
  | "PREFERENCES_UPDATED"
  | "REPORT_VIEWED"
  | "REPORT_DOWNLOADED"
  | "CHECKOUT_CONFIRMED"
  | "ORDER_VIEWED";

export async function createAuditLog(input: {
  userId?: string;
  eventType: AuditEventType | string;
  c?: Context;
  metadata?: Record<string, string | number | boolean | undefined>;
}) {
  const userId = input.userId && Types.ObjectId.isValid(input.userId)
    ? new Types.ObjectId(input.userId)
    : undefined;
  await AuditLog.create({
    userId,
    eventType: input.eventType,
    userAgent: input.c?.req.header("user-agent"),
    ipHash: hashIp(input.c),
    metadata: sanitizeForPersistence(input.metadata ?? {}),
  });
}

function hashIp(c?: Context) {
  const ip =
    c?.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
    c?.req.header("cf-connecting-ip") ??
    c?.req.header("x-real-ip");
  return ip ? hashText(ip) : undefined;
}
