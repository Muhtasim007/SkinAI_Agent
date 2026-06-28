import { Hono } from "hono";
import { z } from "zod";
import { Reminder } from "../models/reminder";

export const reminderRoutes = new Hono();

const reminderSchema = z.object({
  type: z.enum(["morning_routine", "evening_routine", "patch_test", "weekly_photo", "sunscreen"]),
  enabled: z.boolean().optional(),
  timeOfDay: z.string().optional(),
  daysOfWeek: z.array(z.number().min(0).max(6)).optional(),
  message: z.string().trim().max(500),
});

// Create reminder
reminderRoutes.post("/reminders", async (c) => {
  const { userId } = c.get("auth");
  const body = reminderSchema.parse(await c.req.json());

  const reminder = await Reminder.create({
    userId,
    type: body.type,
    enabled: body.enabled ?? true,
    timeOfDay: body.timeOfDay,
    daysOfWeek: body.daysOfWeek,
    message: body.message,
  });

  return c.json({ ok: true, reminder });
});

// Fetch reminders
reminderRoutes.get("/reminders", async (c) => {
  const { userId } = c.get("auth");
  let reminders = await Reminder.find({ userId }).sort({ createdAt: -1 }).lean();

  if (reminders.length === 0) {
    await Reminder.insertMany([
      {
        userId,
        type: "morning_routine",
        enabled: true,
        timeOfDay: "08:00",
        daysOfWeek: [1, 2, 3, 4, 5],
        message: "Time for morning gentle cleanser and moisturizer routine.",
      },
      {
        userId,
        type: "sunscreen",
        enabled: true,
        timeOfDay: "12:00",
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        message: "Reapply SPF sunscreen for outdoor protection.",
      },
    ]);

    reminders = await Reminder.find({ userId }).sort({ createdAt: -1 }).lean();
  }

  return c.json({
    ok: true,
    reminders: reminders.map((r) => ({
      id: String(r._id),
      type: r.type,
      enabled: r.enabled,
      timeOfDay: r.timeOfDay,
      daysOfWeek: r.daysOfWeek,
      message: r.message,
      createdAt: r.createdAt,
    })),
  });
});

// Update reminder
reminderRoutes.patch("/reminders/:id", async (c) => {
  const { userId } = c.get("auth");
  const id = c.req.param("id");
  
  const updateSchema = reminderSchema.partial();
  const body = updateSchema.parse(await c.req.json());

  const reminder = await Reminder.findOneAndUpdate(
    { _id: id, userId },
    { $set: body },
    { new: true }
  ).lean();

  if (!reminder) {
    return c.json({ ok: false, error: "reminder_not_found" }, 404);
  }

  return c.json({ ok: true, reminder });
});

// Delete reminder
reminderRoutes.delete("/reminders/:id", async (c) => {
  const { userId } = c.get("auth");
  const id = c.req.param("id");

  const res = await Reminder.deleteOne({ _id: id, userId });
  if (res.deletedCount === 0) {
    return c.json({ ok: false, error: "reminder_not_found" }, 404);
  }

  return c.json({ ok: true });
});
