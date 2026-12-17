import { MiddlewareHandler } from "hono";

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

export const rateLimiter = (options: {
  windowMs: number;
  max: number;
  message?: string;
}): MiddlewareHandler => {
  const { windowMs, max, message = "Too many requests, please try again later." } = options;

  // Local store per middleware instance prevents leakage across different routes
  const store: RateLimitStore = {};

  // Clean up store periodically
  const interval = setInterval(() => {
    const now = Date.now();
    for (const key in store) {
      if (store[key].resetTime <= now) {
        delete store[key];
      }
    }
  }, windowMs * 2);

  // Prevent interval from keeping the process alive in tests/scripts
  if (interval.unref) {
    interval.unref();
  }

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
      c.header("Retry-After", Math.max(1, Math.ceil((store[ip].resetTime - now) / 1000)).toString());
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
