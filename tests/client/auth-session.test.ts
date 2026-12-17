import { afterEach, expect, test, mock } from "bun:test";
import { ApiError, getCurrentUser } from "../../apps/client/lib/backend";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

test("concurrent session checks share one request and later checks are fresh", async () => {
  let respond!: (r: Response) => void;
  const fetcher = mock(() => new Promise<Response>(resolve => { respond = resolve; }));
  globalThis.fetch = fetcher as unknown as typeof fetch;
  const first = getCurrentUser();
  const second = getCurrentUser();
  expect(first).toBe(second);
  expect(fetcher).toHaveBeenCalledTimes(1);
  respond(Response.json({ ok: true, user: null, authenticated: false, demoMode: false, demoModeAllowed: false }));
  expect((await first).authenticated).toBe(false);
  await second;
  const fresh = getCurrentUser();
  expect(fetcher).toHaveBeenCalledTimes(2);
  respond(Response.json({ ok: true, authenticated: true, user: { id: "new" } }));
  expect((await fresh).authenticated).toBe(true);
});

test("rate limiting remains an error with retry timing and can recover", async () => {
  globalThis.fetch = mock(async () => Response.json(
    { error: "too_many_requests", message: "Try later" },
    { status: 429, headers: { "Retry-After": "17" } },
  )) as unknown as typeof fetch;
  const result = await getCurrentUser().catch(error => error);
  expect(result).toBeInstanceOf(ApiError);
  expect(result.status).toBe(429);
  expect(result.retryAfterSeconds).toBe(17);
  globalThis.fetch = mock(async () => Response.json({ ok: true, authenticated: true })) as unknown as typeof fetch;
  expect((await getCurrentUser()).authenticated).toBe(true);
});

test("network failure does not cache a rejected session request", async () => {
  globalThis.fetch = mock(async () => { throw new Error("offline"); }) as unknown as typeof fetch;
  await expect(getCurrentUser()).rejects.toThrow("Connection issue");
  globalThis.fetch = mock(async () => Response.json({ ok: true, authenticated: false })) as unknown as typeof fetch;
  expect((await getCurrentUser()).authenticated).toBe(false);
});
