import { Hono } from "hono";
import { z } from "zod";
import {
  confirmCheckout,
  getCheckoutSession,
  prepareCheckout,
} from "../services/checkout-service";
import { toErrorResponse } from "../services/errors";
import { createAuditLog } from "../services/audit-log-service";

export const checkoutRoutes = new Hono();

const confirmSchema = z.object({
  checkoutSessionId: z.string().min(1),
  confirmCheckout: z.boolean(),
  acceptNonMedicalDisclaimer: z.boolean(),
  acceptSandboxCheckout: z.boolean(),
});

checkoutRoutes.post("/checkout/prepare", async (c) => {
  try {
    const { userId } = c.get("auth");
    const result = await prepareCheckout({ userId });
    return c.json({
      ok: true,
      sandboxOnly: true,
      message: "Checkout prepared. This is a sandbox checkout. No real payment will be collected.",
      ...result,
    });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

checkoutRoutes.post("/checkout/confirm", async (c) => {
  try {
    const { userId } = c.get("auth");
    const body = confirmSchema.parse(await c.req.json());
    const result = await confirmCheckout({ userId, ...body });
    await createAuditLog({
      userId,
      eventType: "CHECKOUT_CONFIRMED",
      c,
      metadata: {
        checkoutSessionId: body.checkoutSessionId,
        orderNumber: result.order?.orderNumber,
      },
    });
    return c.json({
      ok: true,
      sandboxOnly: true,
      message: "Sandbox checkout completed. No real payment was collected.",
      ...result,
    });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

checkoutRoutes.get("/checkout/:checkoutSessionId", async (c) => {
  try {
    const { userId } = c.get("auth");
    const checkoutSession = await getCheckoutSession(
      userId,
      c.req.param("checkoutSessionId"),
    );
    return c.json({ ok: true, checkoutSession });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});
