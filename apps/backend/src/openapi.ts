import { Hono } from "hono";
import { z } from "zod";

export const openapiRoutes = new Hono();

// Zod schemas for API contract validation
export const RegisterSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(320),
  password: z.string().min(10).max(200),
  confirmPassword: z.string().min(10).max(200).optional(),
  agreeToPrivacyNotice: z.boolean().optional(),
});

export const LoginSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(200),
});

export const FaceGatekeeperSchema = z.object({
  width: z.number().int().positive().describe("Image width in pixels"),
  height: z.number().int().positive().describe("Image height in pixels"),
  fileSize: z.number().int().positive().describe("Image file size in KB"),
});

export const ReportCreateSchema = z.object({
  skinAnalysis: z.object({
    skinType: z.string().describe("Detected skin type"),
    condition: z.string().describe("Primary skin condition"),
    severity: z.string().describe("Severity of condition"),
    apiSourceStatus: z.object({
      skinType: z.string(),
      skinCondition: z.string(),
    }),
  }),
});

export const CartAddSchema = z.object({
  productId: z.string().describe("ID of product to add to cart"),
  quantity: z.number().int().positive().default(1),
});

export const CheckoutSchema = z.object({
  shippingAddress: z.object({
    name: z.string().min(1),
    addressLine1: z.string().min(1),
    city: z.string().min(1),
    postalCode: z.string().min(1),
    country: z.string().min(1),
  }),
  paymentMethod: z.string().default("dummy_card"),
});

export const RoutineLogSchema = z.object({
  productId: z.string(),
  routineType: z.enum(["morning", "evening"]),
  completed: z.boolean(),
  notes: z.string().optional(),
});

export const FeedbackCreateSchema = z.object({
  reportId: z.string(),
  rating: z.number().min(1).max(5),
  comments: z.string().optional(),
  expertReviewRequested: z.boolean().default(false),
});

// OpenAPI Spec definition
const openApiSpec = {
  openapi: "3.0.0",
  info: {
    title: "Skincare Decision Support System API",
    version: "2.0.0",
    description: "Secure, privacy-first REST API for SkinAgent AI decision support, Face Gatekeeper v2 quality triage, personalized recommendations, and routines.",
  },
  servers: [
    {
      url: "http://localhost:9000/api",
      description: "Development Server",
    },
  ],
  paths: {
    "/auth/register": {
      post: {
        summary: "Register a new user",
        tags: ["Authentication"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: { type: "string", example: "Jane Doe" },
                  email: { type: "string", format: "email", example: "jane@example.com" },
                  password: { type: "string", format: "password", example: "SecurePassword123!" },
                },
                required: ["name", "email", "password"],
              },
            },
          },
        },
        responses: {
          201: {
            description: "User registered successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    user: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        name: { type: "string" },
                        email: { type: "string" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/auth/login": {
      post: {
        summary: "Login & acquire session cookie",
        tags: ["Authentication"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  email: { type: "string", format: "email", example: "jane@example.com" },
                  password: { type: "string", format: "password", example: "SecurePassword123!" },
                },
                required: ["email", "password"],
              },
            },
          },
        },
        responses: {
          200: {
            description: "Logged in successfully",
            headers: {
              "Set-Cookie": {
                schema: { type: "string", example: "skinagent_session=...; HttpOnly; Secure; SameSite=Lax" },
              },
            },
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    user: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        name: { type: "string" },
                        email: { type: "string" },
                        role: { type: "string" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/skin/gatekeeper": {
      post: {
        summary: "Assess skin image metadata for quality threshold (Face Gatekeeper v2)",
        tags: ["Decision Support"],
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  width: { type: "integer", example: 1200 },
                  height: { type: "integer", example: 1600 },
                  fileSize: { type: "integer", example: 2500 },
                },
                required: ["width", "height", "fileSize"],
              },
            },
          },
        },
        responses: {
          200: {
            description: "Quality evaluation results",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    qualityStatus: { type: "string", enum: ["PASS", "WARNING", "FAIL"] },
                    qualityScore: { type: "number" },
                    warnings: { type: "array", items: { type: "string" } },
                    failReasons: { type: "array", items: { type: "string" } },
                    retakeAdvice: { type: "array", items: { type: "string" } },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/reports": {
      post: {
        summary: "Create a new skin report evaluation",
        tags: ["Decision Support"],
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  skinAnalysis: {
                    type: "object",
                    properties: {
                      skinType: { type: "string", example: "Oily" },
                      condition: { type: "string", example: "acne" },
                      severity: { type: "string", example: "moderate" },
                    },
                    required: ["skinType", "condition", "severity"],
                  },
                },
                required: ["skinAnalysis"],
              },
            },
          },
        },
        responses: {
          200: {
            description: "Skin report details",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    report: {
                      type: "object",
                      properties: {
                        reportId: { type: "string" },
                        skinAnalysis: { type: "object" },
                        recommendations: { type: "array", items: { type: "object" } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      get: {
        summary: "List current user's skin reports",
        tags: ["Decision Support"],
        security: [{ cookieAuth: [] }],
        responses: {
          200: {
            description: "List of reports",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { type: "object" },
                },
              },
            },
          },
        },
      },
    },
    "/privacy/data-summary": {
      get: {
        summary: "Retrieve user's summary of collected data and confirm zero raw image storage",
        tags: ["Privacy"],
        security: [{ cookieAuth: [] }],
        responses: {
          200: {
            description: "Privacy summary data",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    summary: {
                      type: "object",
                      properties: {
                        reportsCount: { type: "integer" },
                        routinesCount: { type: "integer" },
                        hasStoredRawImages: { type: "boolean", example: false },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/products": {
      get: {
        summary: "List products matching skincare concerns or skin types",
        tags: ["Products"],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          { name: "skinType", in: "query", schema: { type: "string" } },
          { name: "concern", in: "query", schema: { type: "string" } },
        ],
        responses: {
          200: {
            description: "Paginated list of products",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    products: { type: "array", items: { type: "object" } },
                    total: { type: "integer" },
                    page: { type: "integer" },
                    pages: { type: "integer" },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "skinagent_session",
        description: "HttpOnly secure session identifier token cookie.",
      },
    },
  },
};

openapiRoutes.get("/openapi.json", (c) => {
  return c.json(openApiSpec);
});
