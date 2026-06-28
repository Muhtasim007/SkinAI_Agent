import { Hono } from "hono";
import { Types } from "mongoose";
import { z } from "zod";
import { analyzeSkinFromImage } from "../services/skin-apis";
import { Conversation } from "../models/conversation";
import { Message } from "../models/message";

export const skinRoutes = new Hono();

skinRoutes.post("/skin/analyze", async (c) => {
  const { userId } = c.get("auth");

  const body = await c.req.parseBody();
  const rawFile = body["file"] || body["image"];
  const conversationIdRaw = body["conversationId"];
  const isFileLike =
    rawFile &&
    typeof rawFile === "object" &&
    "arrayBuffer" in rawFile &&
    "name" in rawFile &&
    "type" in rawFile;
  const file = isFileLike ? (rawFile as File) : undefined;

  if (!file) {
    return c.json({ error: "missing_file", hint: "multipart form-data: file=<image> or image=<image>" }, 400);
  }

  const conversationIdParsed = z.string().optional().safeParse(
    typeof conversationIdRaw === "string" ? conversationIdRaw : undefined,
  );
  if (!conversationIdParsed.success) return c.json({ error: "invalid_conversation_id" }, 400);

  let conversationId: Types.ObjectId | undefined;
  if (conversationIdParsed.data) {
    if (!Types.ObjectId.isValid(conversationIdParsed.data)) {
      return c.json({ error: "invalid_conversation_id" }, 400);
    }
    conversationId = new Types.ObjectId(conversationIdParsed.data);
  }

  let conversation = conversationId
    ? await Conversation.findOne({ _id: conversationId, userId }).lean()
    : null;

  if (!conversation) {
    conversation = await Conversation.create({
      userId,
      title: "Skin analysis",
    });
    conversationId = conversation._id as unknown as Types.ObjectId;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const analysis = await analyzeSkinFromImage({
    filename: file.name || "face.jpg",
    bytes,
    contentType: file.type || "image/jpeg",
  });

  await Message.create({
    conversationId,
    userId,
    role: "tool",
    toolName: "skin_analysis",
    content: JSON.stringify({ toolName: "skin_analysis", toolResult: analysis }),
    toolResult: analysis,
  });

  await Conversation.updateOne({ _id: conversationId, userId }, { $set: { updatedAt: new Date() } });

  return c.json({
    ok: true,
    conversationId: String(conversationId),
    analysis,
    summary: summarize(analysis),
  });
});

skinRoutes.post("/skin/gatekeeper", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const width = Number(body.width || 0);
  const height = Number(body.height || 0);
  const fileSize = Number(body.fileSize || 0);

  const warnings: string[] = [];
  const failReasons: string[] = [];
  const retakeAdvice: string[] = [];
  let status = "PASS";
  let score = 95;

  if (width < 480 || height < 640) {
    status = "FAIL";
    score = 12;
    warnings.push("Resolution is extremely low");
    failReasons.push("Image dimensions must be at least 480x640");
    retakeAdvice.push(
      "Ensure you capture under bright, indirect natural lighting.",
      "Hold your camera steady or lean against a support to avoid handshake blur."
    );
  } else if (fileSize < 50) {
    status = "WARNING";
    score = 60;
    warnings.push("File size is small, possible low detail");
    retakeAdvice.push("Clean your front camera lens before capture.");
  }

  return c.json({
    qualityStatus: status,
    qualityScore: score,
    warnings,
    failReasons,
    retakeAdvice,
  });
});

function summarize(a: any) {
  return {
    condition: a?.condition,
    conditionConfidence: a?.confidence?.condition,
    skinType: a?.type,
    skinTypeConfidence: a?.confidence?.type,
    acneSeverity: a?.severity,
    acneSeverityConfidence: a?.confidence?.severity,
    yoloCount: a?.yolo_count,
    apiSourceStatus: a?.apiSourceStatus,
    visualFailureReasons: a?.visualFailureReasons,
    rawResponseShape: a?.rawResponseShape,
  };
}
