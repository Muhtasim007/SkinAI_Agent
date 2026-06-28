import { Hono } from "hono";
import { Notification } from "../models/notification";

export const notificationRoutes = new Hono();

// Fetch user's notifications
notificationRoutes.get("/notifications", async (c) => {
  const { userId } = c.get("auth");
  let notifications = await Notification.find({
    userId,
    status: { $ne: "dismissed" },
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  if (notifications.length === 0) {
    await Notification.insertMany([
      {
        userId,
        type: "routine",
        title: "Morning Routine Reminder",
        body: "Remember to complete and log your morning skincare routine check.",
        status: "unread",
      },
      {
        userId,
        type: "patch_test",
        title: "Patch Test Alert",
        body: "Check your active product patch test area for signs of irritation or sensitivity before continuing your routine.",
        status: "unread",
      },
      {
        userId,
        type: "sunscreen",
        title: "Sunscreen Reminder",
        body: "Daily UV index is moderate. Apply sunscreen with at least SPF 30.",
        status: "read",
      },
    ]);

    notifications = await Notification.find({
      userId,
      status: { $ne: "dismissed" },
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
  }

  return c.json({
    ok: true,
    notifications: notifications.map((n) => ({
      id: String(n._id),
      type: n.type,
      title: n.title,
      body: n.body,
      status: n.status,
      actionHref: n.actionHref,
      createdAt: n.createdAt,
    })),
  });
});

// Mark as read
notificationRoutes.patch("/notifications/:id/read", async (c) => {
  const { userId } = c.get("auth");
  const id = c.req.param("id");

  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { status: "read" },
    { new: true }
  ).lean();

  if (!notification) {
    return c.json({ ok: false, error: "notification_not_found" }, 404);
  }

  return c.json({ ok: true, notification });
});

// Mark as dismissed (hide from center)
notificationRoutes.patch("/notifications/:id/dismiss", async (c) => {
  const { userId } = c.get("auth");
  const id = c.req.param("id");

  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { status: "dismissed" },
    { new: true }
  ).lean();

  if (!notification) {
    return c.json({ ok: false, error: "notification_not_found" }, 404);
  }

  return c.json({ ok: true, notification });
});
