import { MiddlewareHandler } from "hono";

export const requestSizeLimiter = (maxSizeBytes: number = 5 * 1024 * 1024): MiddlewareHandler => {
  return async (c, next) => {
    const contentLengthStr = c.req.header("content-length");
    
    if (contentLengthStr) {
      const contentLength = parseInt(contentLengthStr, 10);
      if (!isNaN(contentLength) && contentLength > maxSizeBytes) {
        return c.json(
          {
            ok: false,
            error: "payload_too_large",
            message: `Request payload too large. Maximum size allowed is ${maxSizeBytes / (1024 * 1024)}MB.`,
          },
          413
        );
      }
    }
    
    await next();
  };
};
