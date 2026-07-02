import mongoose from "mongoose";
import { ensureDbConnected } from "../db/ensure";
import app from "../index";
import { User } from "../models/user";
import { Message } from "../models/message";

// Tiny 1x1 JPEG base64
const tinyJpegB64 = "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

async function runImageUploadTest() {
  console.log("Starting Image Upload Route Diagnostic Test...");
  try {
    await ensureDbConnected();
    console.log("✔ Database connected.");
  } catch (err) {
    console.error("Database connection failed:", err);
    process.exit(1);
  }

  const mockEmail = `test_img_${Date.now()}@example.com`;
  const mockPassword = "HighlySecureP@ss99!";
  let sessionCookie = "";
  let userId = "";

  // Register
  const regReq = new Request("http://localhost/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test Image User",
      email: mockEmail,
      password: mockPassword,
      agreeToPrivacyNotice: true,
    }),
  });
  const regRes = await app.fetch(regReq);
  const regData = await regRes.json();
  if (regRes.status !== 201 || !regData.ok) {
    console.error("Registration failed:", regData);
    process.exit(1);
  }
  userId = regData.user.id;
  console.log("✔ Registered user:", userId);

  // Login
  const loginReq = new Request("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: mockEmail,
      password: mockPassword,
    }),
  });
  const loginRes = await app.fetch(loginReq);
  const loginData = await loginRes.json();
  const cookies = loginRes.headers.get("set-cookie");
  if (loginRes.status !== 200 || !loginData.ok || !cookies) {
    console.error("Login failed:", loginData);
    process.exit(1);
  }
  sessionCookie = cookies.split(";")[0];
  console.log("✔ Session Cookie extracted:", sessionCookie);

  // POST /chat with image
  console.log("Constructing FormData for image upload...");
  const formData = new FormData();
  formData.append("message", "Please analyze this image.");

  const buffer = Buffer.from(tinyJpegB64, "base64");
  const file = new File([buffer], "test_face.jpg", { type: "image/jpeg" });
  formData.append("image", file);

  const chatReq = new Request("http://localhost/api/chat", {
    method: "POST",
    headers: {
      Cookie: sessionCookie,
    },
    body: formData,
  });

  try {
    const chatRes = await app.fetch(chatReq);
    console.log("Chat Response status:", chatRes.status);
    if (chatRes.status !== 200) {
      console.error("FAIL: Chat endpoint did not return status 200:", chatRes.status);
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }
    const bodyText = await chatRes.text();
    if (!bodyText) {
      console.error("FAIL: Chat endpoint returned empty response");
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    // Regression: new_chat_first_image_false_generic_failure
    // Parse SSE lines
    let hasConversation = false;
    let conversationId = "";
    let hasFinal = false;
    let finalAssistantText = "";
    let finalAssistantMessageId = "";
    let hasMetadata = false;
    let hasDone = false;
    let fallbackUsed = false;
    let analysisOk = false;
    
    const lines = bodyText.split("\n");
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const jsonStr = line.slice(6).trim();
        try {
          const parsed = JSON.parse(jsonStr);
          if (parsed && typeof parsed === "object") {
            if ("skinAnalysis" in parsed || "analysis" in parsed) {
              hasMetadata = true;
              const analysis = parsed.skinAnalysis || parsed.analysis;
              if (analysis && (analysis.condition === "UNCERTAIN" || analysis.skinType || analysis.condition)) {
                analysisOk = true;
              }
            }
            if (typeof parsed.conversationId === "string") {
              hasConversation = true;
              conversationId = parsed.conversationId;
            }
            if (parsed.type === "final" && parsed.message?.role === "assistant") {
              hasFinal = true;
              finalAssistantText = parsed.message.content || "";
              finalAssistantMessageId = parsed.message.id || "";
              if (typeof parsed.conversationId === "string") {
                conversationId = parsed.conversationId;
              }
            }
            if (parsed.warnings?.includes("IMAGE_ANALYSIS_FALLBACK_USED")) {
              fallbackUsed = true;
            }
          }
        } catch (_) {}
      }
      if (line.startsWith("event: done") || line.includes("done")) {
        hasDone = true;
      }
    }

    if (!hasConversation || !conversationId) {
      console.error("FAIL: New chat image upload did not emit conversation SSE event. Body was:", bodyText);
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    if (!hasFinal || !finalAssistantMessageId || !finalAssistantText.trim()) {
      console.error("FAIL: New chat image upload did not emit final assistant message. Body was:", bodyText);
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    if (finalAssistantText.includes("connection or analysis service failed")) {
      console.error("FAIL: New chat first image final response contained generic connection failure!");
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    if (finalAssistantText.includes("Recovered saved assistant response after stream interruption.")) {
      console.error("FAIL: New chat first image final response contained recovery debug text!");
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    const savedAssistant = await Message.findOne({
      _id: new mongoose.Types.ObjectId(finalAssistantMessageId),
      conversationId: new mongoose.Types.ObjectId(conversationId),
      userId,
      role: "assistant",
    }).lean();

    if (!savedAssistant?.content) {
      console.error("FAIL: Final assistant message was not saved for recovery refetch.");
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    if (!hasMetadata && !bodyText.includes("metadata")) {
      console.error("FAIL: Response did not include metadata or skin analysis. Body was:", bodyText);
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    console.log("✔ SSE response parsed. hasConversation:", hasConversation, "hasFinal:", hasFinal, "hasMetadata:", hasMetadata || bodyText.includes("metadata"), "analysisOk:", analysisOk, "hasDone:", hasDone);
    console.log("✔ Recovery refetch candidate saved assistant:", String(savedAssistant._id));
    console.log("PASS image upload response returned JSON");

    // Test case 2: WARNING quality image upload
    console.log("Constructing FormData for WARNING quality image upload...");
    const warnFormData = new FormData();
    warnFormData.append("message", "Please analyze this image.");
    warnFormData.append("image", file);
    warnFormData.append(
      "inputQuality",
      JSON.stringify({
        accepted: true,
        quality: {
          status: "WARNING",
          score: 65,
          warnings: [
            "Image resolution is slightly low.",
            "Suboptimal lighting detected."
          ],
          failReasons: []
        }
      })
    );

    const warnChatReq = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: {
        Cookie: sessionCookie,
      },
      body: warnFormData,
    });

    console.log("Sending WARNING quality chat request...");
    const warnChatRes = await app.fetch(warnChatReq);
    console.log("WARNING Chat Response status:", warnChatRes.status);
    if (warnChatRes.status !== 200) {
      console.error("FAIL: WARNING Chat endpoint did not return status 200:", warnChatRes.status);
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }
    const warnBodyText = await warnChatRes.text();
    if (!warnBodyText) {
      console.error("FAIL: WARNING Chat endpoint returned empty response");
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    // Parse SSE lines for warning case
    let warnHasConv = false;
    let warnHasMetadata = false;
    let warnHasDone = false;
    let warnDoneCode = "";
    let warnAssistantText = "";
    const warnLines = warnBodyText.split("\n");
    for (const line of warnLines) {
      if (line.includes("event: conversation")) {
        warnHasConv = true;
      }
      if (line.startsWith("data: ")) {
        const jsonStr = line.slice(6).trim();
        try {
          const parsed = JSON.parse(jsonStr);
          if (parsed && typeof parsed === "object") {
            if ("skinAnalysis" in parsed || "analysis" in parsed) {
              warnHasMetadata = true;
            }
            if (parsed.delta) {
              warnAssistantText += parsed.delta;
            }
            if (parsed.code) {
              warnDoneCode = parsed.code;
            }
          }
        } catch (_) {}
      }
      if (line.includes("event: done") || line.includes("done")) {
        warnHasDone = true;
      }
    }

    if (!warnHasConv) {
      console.error("FAIL: WARNING response did not emit conversation SSE event. Body was:", warnBodyText);
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    // Regression checks
    console.log("✔ WARNING Assistant Text length:", warnAssistantText.length);
    console.log("✔ WARNING Done Code:", warnDoneCode);

    if (warnAssistantText.includes("connection or analysis service failed")) {
      console.error("FAIL: WARNING assistant response contained generic failure message!");
      if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
      process.exit(1);
    }

    console.log("✔ WARNING SSE response parsed. hasConversation:", warnHasConv, "hasMetadata:", warnHasMetadata, "hasDone:", warnHasDone);
    console.log("PASS warning image upload response returned JSON and conversation event");
  } catch (err) {
    console.error("FAIL: Chat fetch threw error:", err);
    if (userId) await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
    process.exit(1);
  }

  // Cleanup
  if (userId) {
    await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
    console.log("✔ Test user deleted.");
  }
  process.exit(0);
}

runImageUploadTest();
