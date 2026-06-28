import { MiddlewareHandler } from "hono";

export const csrfGuard = (): MiddlewareHandler => {
  return async (c, next) => {
    const method = c.req.method.toUpperCase();
    
    // Read-only methods don't need CSRF check
    if (["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
      return await next();
    }

    const origin = c.req.header("origin");
    const referer = c.req.header("referer");
    
    const clientOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
      .split(",")
      .map(o => o.trim())
      .filter(Boolean);

    // In non-production, allow requests with no origin/referer (e.g. native API tools/curl tests)
    const isProd = process.env.NODE_ENV === "production";
    
    if (!origin && !referer) {
      if (isProd) {
        return c.json(
          {
            ok: false,
            error: "csrf_failed",
            message: "Missing Origin or Referer header.",
          },
          403
        );
      }
      return await next();
    }

    const targetUrl = origin || referer || "";
    
    // Check if the origin matches any allowed client origins
    const isAllowed = clientOrigins.some(allowedOrigin => {
      return targetUrl.startsWith(allowedOrigin);
    });

    // Also allow same-origin requests in development (localhost)
    const isLocalhost = targetUrl.includes("localhost:") || targetUrl.includes("127.0.0.1:");
    
    if (!isAllowed && !(isLocalhost && !isProd)) {
      return c.json(
        {
          ok: false,
          error: "csrf_failed",
          message: "CSRF check failed: Origin not allowed.",
        },
        403
      );
    }

    await next();
  };
};
