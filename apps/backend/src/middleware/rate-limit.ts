import { MiddlewareHandler } from "hono";

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const stores: { [windowMs: number]: RateLimitStore } = {};

export const rateLimiter = (options: {
  windowMs: number;
  max: number;
  message?: string;
}): MiddlewareHandler => {
  const { windowMs, max, message = "Too many requests, please try again later." } = options;

  if (!stores[windowMs]) {
    stores[windowMs] = {};
  }
  const store = stores[windowMs];

  // Clean up store periodically
  setInterval(() => {
    const now = Date.now();
    for (const ip in store) {
      if (store[ip].resetTime <= now) {
        delete store[ip];
      }
    }
  }, windowMs * 2);

  return async (c, next) => {
    // Get IP address from headers
    const ip = c.req.header("x-forwarded-for") || "127.0.0.1";
    const now = Date.now();

    if (!store[ip] || store[ip].resetTime <= now) {
      store[ip] = {
        count: 1,
        resetTime: now + windowMs,
      };
    } else {
      store[ip].count += 1;
    }

    c.header("X-RateLimit-Limit", max.toString());
    const remaining = Math.max(0, max - store[ip].count);
    c.header("X-RateLimit-Remaining", remaining.toString());
    c.header("X-RateLimit-Reset", Math.ceil(store[ip].resetTime / 1000).toString());

    if (store[ip].count > max) {
      return c.json(
        {
          ok: false,
          error: "too_many_requests",
          message,
        },
        429
      );
    }

    await next();
  };
};
