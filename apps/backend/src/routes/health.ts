import { Hono } from "hono";
import { getAiRuntimeDiagnostics } from "../agent/agent";
import mongoose from "mongoose";
const { connection } = mongoose;

export const healthRoutes = new Hono();

healthRoutes.get("/health/ai", async (c) => {
  const includeKeyPrefix =
    c.req.query("dev") === "true" || process.env.NODE_ENV !== "production";
  return c.json(getAiRuntimeDiagnostics({ includeKeyPrefix }));
});

healthRoutes.get("/health", async (c) => {
  try {
    const readyState = connection.readyState;
    const mongoStatus = readyState === 1 ? "connected" : "disconnected";

    return c.json({
      ok: true,
      status: "healthy",
      timestamp: new Date(),
      database: {
        status: mongoStatus,
        name: connection.name,
      },
    });
  } catch (err) {
    return c.json({
      ok: false,
      status: "unhealthy",
      error: err instanceof Error ? err.message : String(err),
    }, 500);
  }
});
