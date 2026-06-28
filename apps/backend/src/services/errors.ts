import { ZodError } from "zod";

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function toErrorResponse(err: unknown) {
  if (err instanceof AppError) {
    return {
      status: err.status,
      body: {
        error: err.code,
        message: err.message,
        details: err.details,
      },
    };
  }
  if (err instanceof ZodError) {
    return {
      status: 400,
      body: {
        error: "invalid_body",
        message: "Request body failed validation",
        details: err.flatten(),
      },
    };
  }
  return {
    status: 500,
    body: {
      error: "internal_error",
      message: err instanceof Error ? err.message : "unknown_error",
    },
  };
}
