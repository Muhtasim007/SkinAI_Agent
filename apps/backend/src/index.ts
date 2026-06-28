import { Hono } from "hono";
import { cors } from "hono/cors";
import "./env";
import { ensureDbConnected } from "./db/ensure";
import { api } from "./routes/api";
import { getAiRuntimeDiagnostics } from "./agent/agent";
import { securityHeaders } from "./middleware/security";
import { rateLimiter } from "./middleware/rate-limit";
import { csrfGuard } from "./middleware/csrf";
import { requestSizeLimiter } from "./middleware/request-size";

const aiDiagnostics = getAiRuntimeDiagnostics();
console.log(
  aiDiagnostics.openaiKeyConfigured
    ? "AI mode: LLM available"
    : "AI mode: fallback only - OPENAI_API_KEY missing",
);

const app = new Hono();

app.use(
  "*",
  cors({
    origin: (origin) => {
      const allowed = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      if (!origin) return allowed[0] ?? "http://localhost:3000";
      if (!process.env.NODE_ENV || process.env.NODE_ENV !== "production") return origin;
      return allowed.includes(origin) ? origin : allowed[0] ?? origin;
    },
    credentials: true,
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  }),
);

// Apply Security Middlewares
app.use("*", securityHeaders());
app.use("*", requestSizeLimiter(5 * 1024 * 1024)); // 5MB max
app.use("*", csrfGuard());

// Endpoint-specific Rate Limiters
app.use("/api/auth/login", rateLimiter({ windowMs: 60 * 1000, max: 20, message: "Too many login attempts." }));
app.use("/api/auth/register", rateLimiter({ windowMs: 60 * 1000, max: 10, message: "Too many registration attempts." }));
app.use("/api/skin/gatekeeper", rateLimiter({ windowMs: 60 * 1000, max: 15, message: "Too many gatekeeper checks." }));
app.use("/api/reports", rateLimiter({ windowMs: 60 * 1000, max: 15, message: "Too many report generation requests." }));
app.use("/api/*", rateLimiter({ windowMs: 60 * 1000, max: 100, message: "Too many requests to the API." }));

app.get("/healthz", async (c) => {
  try {
    await ensureDbConnected();
    return c.json({ ok: true });
  } catch (err) {
    return c.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "unknown_error",
      },
      500,
    );
  }
});

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

app.route("/api", api);

export default {
  port: 9000,
  fetch: app.fetch,
};
