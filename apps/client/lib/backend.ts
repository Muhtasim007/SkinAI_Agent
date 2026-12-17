export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") || "http://localhost:9000";

export const AUTH_HEADERS = {};

export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly retryAfterSeconds?: number) {
    super(message);
    this.name = "ApiError";
  }
}

export async function parseJsonSafely(response: Response) {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      success: false,
      error: {
        code: "INVALID_JSON_RESPONSE",
        message: text.slice(0, 300)
      }
    };
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { json?: unknown },
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.json !== undefined) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}${path}`, {
      ...init,
      credentials: "include",
      headers,
      body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    });
  } catch (fetchErr) {
    console.error(`[apiFetch] Network failure at ${path}:`, fetchErr);
    throw new Error("Connection issue detected. Please make sure the backend is running and try again.");
  }

  if (!res.ok) {
    const errorBody = await parseJsonSafely(res);
    const errorMessage = errorBody?.message || errorBody?.error?.message || `HTTP error ${res.status}`;
    console.warn(`[apiFetch] Failed endpoint: ${path}, Status: ${res.status}, Error:`, errorBody);

    if (res.status === 401 || (errorBody && errorBody.error === "unauthorized") || (typeof errorBody?.message === "string" && errorBody.message.includes("Login required"))) {
      if (typeof window !== "undefined" && path !== "/api/auth/me" &&
          !["/login", "/register"].includes(window.location.pathname)) {
        window.location.href = "/login?expired=true";
      }
    }

    const retryHeader = res.headers.get("Retry-After");
    const resetHeader = res.headers.get("X-RateLimit-Reset");
    const retryAfter = retryHeader ? Number(retryHeader) : resetHeader
      ? Math.max(1, Math.ceil(Number(resetHeader) - Date.now() / 1000)) : undefined;
    throw new ApiError(errorMessage, res.status,
      retryAfter !== undefined && Number.isFinite(retryAfter) ? retryAfter : undefined);
  }

  const data = await parseJsonSafely(res);
  if (data === null) {
    throw new Error("Empty response received from the server.");
  }

  if (data && typeof data === "object" && "success" in data && data.success === false && data.error && typeof data.error === "object" && data.error.code === "INVALID_JSON_RESPONSE") {
    console.error(`[apiFetch] Invalid JSON at ${path}:`, data.error.message);
    throw new Error("Invalid response format received from the server.");
  }

  return data as T;
}

export type ApiRecord = Record<string, unknown>;

export async function getReport(reportId: string) {
  return apiFetch<{ ok: boolean; report: ApiRecord }>(
    `/api/reports/${encodeURIComponent(reportId)}`,
  );
}

export async function getReports() {
  return apiFetch<{ ok: boolean; reports: ApiRecord[] }>("/api/reports");
}


export async function getReportTrends() {
  return apiFetch<{ ok: boolean; trends: ApiRecord }>("/api/reports/trends");
}

export async function compareReports(leftReportId: string, rightReportId: string) {
  return apiFetch<{ ok: boolean; comparison: ApiRecord }>(
    `/api/reports/compare?leftReportId=${encodeURIComponent(leftReportId)}&rightReportId=${encodeURIComponent(rightReportId)}`,
  );
}

export async function getPreferences() {
  return apiFetch<{ ok: boolean; preferences: ApiRecord | null }>("/api/preferences");
}

export async function savePreferences(preferences: ApiRecord) {
  return apiFetch<{ ok: boolean; preferences: ApiRecord | null }>("/api/preferences", {
    method: "PATCH",
    json: preferences,
  });
}

export async function deletePreferences() {
  return apiFetch<{ ok: boolean; preferences: null }>("/api/preferences", {
    method: "DELETE",
  });
}

export async function getLatestAgentTrace() {
  return apiFetch<{ ok: boolean; trace: ApiRecord | null }>("/api/agent-traces/latest");
}

export async function getAgentTrace(traceId: string) {
  return apiFetch<{ ok: boolean; trace: ApiRecord }>(
    `/api/agent-traces/${encodeURIComponent(traceId)}`,
  );
}

export async function getReportTraces(reportId: string) {
  return apiFetch<{ ok: boolean; traces: ApiRecord[] }>(
    `/api/agent-traces?reportId=${encodeURIComponent(reportId)}`,
  );
}


export async function getAgentOpsMetrics() {
  return apiFetch<{
    ok: boolean;
    metrics: ApiRecord;
  recentAgentRuns: ApiRecord[];
  recentSafetyEvents: ApiRecord[];
  recentEvaluationLogs: ApiRecord[];
  }>("/api/agent-ops");
}

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin" | "researcher";
  roles?: string[];
  permissions?: string[];
  isAdmin?: boolean;
  emailVerified?: boolean;
  accountStatus?: string;
  avatarUrl?: string;
  demoMode?: boolean;
};

async function fetchCurrentUser() {
  return apiFetch<{
    ok: boolean;
    user: AuthUser | null;
    authenticated: boolean;
    demoMode: boolean;
    demoModeAllowed: boolean;
  }>("/api/auth/me");
}

let sessionRequest: ReturnType<typeof fetchCurrentUser> | undefined;

export function getCurrentUser() {
  // Share only an active request. Later checks always read the current session.
  return sessionRequest ??= fetchCurrentUser().finally(() => {
    sessionRequest = undefined;
  });
}

export async function login(input: { email: string; password: string; remember?: boolean }) {
  return apiFetch<{ ok: boolean; user: AuthUser }>("/api/auth/login", {
    method: "POST",
    json: input,
  });
}

export async function register(input: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  agreeToPrivacyNotice: boolean;
}) {
  return apiFetch<{ ok: boolean; user: AuthUser }>("/api/auth/register", {
    method: "POST",
    json: input,
  });
}

export async function logout() {
  return apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

export async function logoutAll() {
  return apiFetch<{ ok: boolean }>("/api/auth/logout-all", { method: "POST" });
}

export async function forgotPassword(email: string) {
  return apiFetch<{ ok: boolean; message: string }>("/api/auth/forgot-password", {
    method: "POST",
    json: { email },
  });
}

export async function resetPassword(input: { email: string; token: string; password: string }) {
  return apiFetch<{ ok: boolean; message: string }>("/api/auth/reset-password", {
    method: "POST",
    json: input,
  });
}

export async function updateProfile(input: { name?: string; avatarUrl?: string }) {
  return apiFetch<{ ok: boolean; user: AuthUser }>("/api/auth/profile", {
    method: "PATCH",
    json: input,
  });
}

export async function updatePassword(input: { currentPassword: string; newPassword: string }) {
  return apiFetch<{ ok: boolean; message: string }>("/api/auth/password", {
    method: "PATCH",
    json: input,
  });
}

export async function migrateDemoData() {
  return apiFetch<{ ok: boolean; modifiedCount: number }>("/api/auth/migrate-demo-data", {
    method: "POST",
  });
}

// ─── Ingredient Evidence ──────────────────────────────────────────────────────

export type IngredientEvidenceRecord = {
  ingredientKey: string;
  displayName: string;
  summary: string;
  safetyNote?: string;
  concerns: string[];
  evidenceType: string;
  triageCompatible: boolean;
  triageCompatibility: string[];
  evidenceStrength: string;
  sourceTitle: string;
  sourceType: string;
  sourceUrl?: string;
  citationText?: string;
  nonDiagnosticDisclaimer: string;
};

export type ProductEvidenceResult = {
  product: {
    id: string;
    name: string;
    slug: string;
    category: string;
    productCategory: string;
    routineRole: string;
    ingredients: string[];
    safetyProfile: string;
    concerns: string[];
    whySelected: string;
  };
  matchedEvidence: IngredientEvidenceRecord[];
  missingEvidenceIngredients: string[];
  safetySummary: string;
  disclaimer: string;
};

export async function getProductEvidence(
  productId: string,
  opts?: { safetyTriage?: string; skinType?: string; concerns?: string[] },
) {
  const params = new URLSearchParams();
  if (opts?.safetyTriage) params.set("safetyTriage", opts.safetyTriage);
  if (opts?.skinType) params.set("skinType", opts.skinType);
  if (opts?.concerns?.length) params.set("concerns", opts.concerns.join(","));
  const qs = params.toString() ? `?${params.toString()}` : "";
  return apiFetch<{ ok: boolean; evidence: ProductEvidenceResult }>(
    `/api/evidence/product/${encodeURIComponent(productId)}${qs}`,
  );
}

export async function getProductEvidenceBySlug(
  slug: string,
  opts?: { safetyTriage?: string; skinType?: string; concerns?: string[] },
) {
  const params = new URLSearchParams();
  if (opts?.safetyTriage) params.set("safetyTriage", opts.safetyTriage);
  if (opts?.skinType) params.set("skinType", opts.skinType);
  if (opts?.concerns?.length) params.set("concerns", opts.concerns.join(","));
  const qs = params.toString() ? `?${params.toString()}` : "";
  return apiFetch<{ ok: boolean; evidence: ProductEvidenceResult }>(
    `/api/evidence/product/slug/${encodeURIComponent(slug)}${qs}`,
  );
}

// ─── Skin Journey Dashboard ───────────────────────────────────────────────────

export async function getSkinJourney() {
  return apiFetch<{ ok: boolean; reports: ApiRecord[]; summary: ApiRecord }>(
    "/api/skin-journey",
  );
}

// ─── Routine Tracker ──────────────────────────────────────────────────────────

export async function getRoutines() {
  return apiFetch<{ ok: boolean; routines: ApiRecord[] }>("/api/routines");
}

export async function getActiveRoutine() {
  return apiFetch<{ ok: boolean; routine: ApiRecord | null }>("/api/routines/active");
}

export async function createRoutine(routine: ApiRecord) {
  return apiFetch<{ ok: boolean; routine: ApiRecord }>("/api/routines", {
    method: "POST",
    json: routine,
  });
}

export async function updateRoutine(routineId: string, routine: ApiRecord) {
  return apiFetch<{ ok: boolean; routine: ApiRecord }>(
    `/api/routines/${encodeURIComponent(routineId)}`,
    {
      method: "PATCH",
      json: routine,
    },
  );
}

export async function logRoutineStep(routineId: string, log: ApiRecord) {
  return apiFetch<{ ok: boolean; log: ApiRecord }>(
    `/api/routines/${encodeURIComponent(routineId)}/log`,
    {
      method: "POST",
      json: log,
    },
  );
}

export async function getRoutineLogs(routineId: string) {
  return apiFetch<{ ok: boolean; logs: ApiRecord[] }>(
    `/api/routines/${encodeURIComponent(routineId)}/logs`,
  );
}

// ─── Product Compare ──────────────────────────────────────────────────────────

export async function compareProducts(productIds: string[], context?: ApiRecord) {
  return apiFetch<{ ok: boolean; products: ApiRecord[]; comparison: ApiRecord }>(
    "/api/products/compare",
    {
      method: "POST",
      json: { productIds, context },
    },
  );
}

// ─── Global Search ────────────────────────────────────────────────────────────

export async function globalSearch(q: string) {
  return apiFetch<{ ok: boolean; results: ApiRecord[] }>(
    `/api/search?q=${encodeURIComponent(q)}`,
  );
}

// ─── User Feedback Loop ───────────────────────────────────────────────────────

export async function submitFeedback(feedback: ApiRecord) {
  return apiFetch<{ ok: boolean; feedback: ApiRecord }>("/api/feedback", {
    method: "POST",
    json: feedback,
  });
}

// ─── Notifications & Reminders ──────────────────────────────────────────────────

export async function getNotifications() {
  return apiFetch<{ ok: boolean; notifications: ApiRecord[] }>("/api/notifications");
}

export async function markNotificationRead(id: string) {
  return apiFetch<{ ok: boolean; notification: ApiRecord }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });
}

export async function dismissNotification(id: string) {
  return apiFetch<{ ok: boolean; notification: ApiRecord }>(`/api/notifications/${encodeURIComponent(id)}/dismiss`, {
    method: "PATCH",
  });
}

export async function getReminders() {
  return apiFetch<{ ok: boolean; reminders: ApiRecord[] }>("/api/reminders");
}

export async function createReminder(reminder: ApiRecord) {
  return apiFetch<{ ok: boolean; reminder: ApiRecord }>("/api/reminders", {
    method: "POST",
    json: reminder,
  });
}

export async function updateReminder(id: string, reminder: ApiRecord) {
  return apiFetch<{ ok: boolean; reminder: ApiRecord }>(`/api/reminders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: reminder,
  });
}

export async function deleteReminder(id: string) {
  return apiFetch<{ ok: boolean }>(`/api/reminders/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export interface UserConsentData {
  researchConsent: boolean;
  visualComparisonConsent: boolean;
  anonymizedResearchShare: boolean;
}

export interface PrivacySummaryData {
  reportsCount: number;
  conversationsCount: number;
  routinesCount: number;
  feedbackCount: number;
  ordersCount: number;
}

export async function getPrivacySummary() {
  return apiFetch<{ ok: boolean; summary: PrivacySummaryData; consent: UserConsentData }>("/api/privacy/data-summary");
}

export async function updatePrivacyConsent(consent: UserConsentData) {
  return apiFetch<{ ok: boolean; consent: UserConsentData }>("/api/privacy/consent", {
    method: "POST",
    json: consent,
  });
}

export async function deleteUserReports() {
  return apiFetch<{ ok: boolean; deletedCount: number }>("/api/privacy/reports", {
    method: "DELETE",
  });
}

export async function deleteUserChats() {
  return apiFetch<{ ok: boolean; messagesDeleted: number; conversationsDeleted: number }>("/api/privacy/chats", {
    method: "DELETE",
  });
}

export async function wipeUserAccount() {
  return apiFetch<{ ok: boolean; summary: any }>("/api/privacy/account", {
    method: "DELETE",
  });
}

export async function getAdminProductsQA() {
  return apiFetch<{ ok: boolean; products: ApiRecord[] }>("/api/admin/products/qa");
}

export async function updateAdminProductQA(id: string, payload: any) {
  return apiFetch<{ ok: boolean; product: ApiRecord }>(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: payload,
  });
}

export async function getAdminEvidenceQA() {
  return apiFetch<{ ok: boolean; evidence: ApiRecord[] }>("/api/admin/evidence/qa");
}

export async function updateAdminEvidenceQA(id: string, payload: any) {
  return apiFetch<{ ok: boolean; evidence: ApiRecord }>(`/api/admin/evidence/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: payload,
  });
}

export async function getAdminSystemHealth() {
  return apiFetch<{
    ok: boolean;
    mongoStatus: string;
    aiDiagnostics: any;
    errorLogs: ApiRecord[];
    stats: {
      warningCount: number;
      errorCount: number;
      fallbackCount: number;
    };
  }>("/api/admin/system-health");
}

// ─── Real Grad-CAM / XAI ─────────────────────────────────────────────────────

export type XaiMethod = "gradcam" | "gradcamplusplus" | "eigencam";
export type XaiLayer = "last_stage" | "second_last_stage";
export type XaiTargetClass =
  | "predicted"
  | "Mild"
  | "Moderate"
  | "Severe"
  | "Very Severe";

export type XaiGradCamResponse = {
  success: boolean;
  model?: string;
  method?: string;
  methodKey?: string;
  layer?: string;
  imageSize?: number;
  targetClass?: string;
  targetClassIndex?: number;
  predictedClass?: string;
  predictedClassIndex?: number;
  confidence?: number;
  classProbabilities?: Record<string, number>;
  countHead?: {
    topCountBin?: number;
    expectedCountBin?: number;
    countToSeverityDistribution?: Record<string, number>;
  };
  saliencyAvailable?: boolean;
  heatmapPngBase64?: string;
  overlayPngBase64?: string;
  originalPngBase64?: string;
  modelInputPreviewPngBase64?: string;
  limitations?: string[];
  privacy?: {
    rawImageStored?: boolean;
    base64StoredInDatabase?: boolean;
    faceCropStored?: boolean;
    localPathStored?: boolean;
  };
  error?: {
    code: string;
    message: string;
  };
};

export async function generateGradCamXai(input: {
  imageFile: File;
  method: XaiMethod;
  layer: XaiLayer;
  targetClass: XaiTargetClass;
}) {
  const formData = new FormData();
  formData.append("image", input.imageFile);
  formData.append("method", input.method);
  formData.append("layer", input.layer);
  formData.append("targetClass", input.targetClass);

  const response = await fetch(`${BACKEND_URL}/api/xai/gradcam`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  return (await response.json()) as XaiGradCamResponse;
}

export interface IngredientNote {
  ingredient: string;
  category: string;
  summary: string;
  suitability: {
    acneProne?: string;
    sensitiveSkin?: string;
  };
  cautions: string[];
  evidenceLevel: string;
  citations: string[];
}

export function getIngredientNotes(q?: string): Promise<IngredientNote[] | IngredientNote> {
  const url = q ? `/api/ingredient-notes?q=${encodeURIComponent(q)}` : "/api/ingredient-notes";
  return apiFetch<IngredientNote[] | IngredientNote>(url);
}

export function getProductIngredientNotes(productId: string): Promise<IngredientNote[]> {
  return apiFetch<IngredientNote[]>(`/api/ingredient-notes/product/${encodeURIComponent(productId)}`);
}
