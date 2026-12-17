import { expect, test } from "bun:test";
import { Hono } from "../../apps/backend/node_modules/hono";
import { rateLimiter } from "../../apps/backend/src/middleware/rate-limit";

test("rate-limit response advertises a bounded retry delay", async () => {
  const app = new Hono();
  app.use("*", rateLimiter({ windowMs: 60_000, max: 1 }));
  app.get("/", c => c.json({ ok: true }));
  expect((await app.request("/")).status).toBe(200);
  const blocked = await app.request("/");
  expect(blocked.status).toBe(429);
  const seconds = Number(blocked.headers.get("Retry-After"));
  expect(seconds).toBeGreaterThan(0);
  expect(seconds).toBeLessThanOrEqual(60);
});
