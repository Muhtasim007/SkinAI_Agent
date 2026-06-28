import mongoose from "mongoose";
import { ensureDbConnected } from "../db/ensure";
import app from "../index";
import { User } from "../models/user";

async function runChatTest() {
  console.log("Starting Chat Endpoint Diagnostic Test...");
  try {
    await ensureDbConnected();
    console.log("✔ Database connected.");
  } catch (err) {
    console.error("Database connection failed:", err);
    process.exit(1);
  }

  const mockEmail = `test_chat_${Date.now()}@example.com`;
  const mockPassword = "HighlySecureP@ss99!";
  let sessionCookie = "";
  let userId = "";

  // Register
  const regReq = new Request("http://localhost/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test Chat User",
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

  // POST /chat (Simple text)
  console.log("Sending chat message: 'Recommend a cleanser'...");
  const chatReq = new Request("http://localhost/api/chat", {
    method: "POST",
    headers: {
      Cookie: sessionCookie,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: "Recommend a cleanser",
    }),
  });

  try {
    const chatRes = await app.fetch(chatReq);
    console.log("Chat Response status:", chatRes.status);
    console.log("Chat Response headers:", Object.fromEntries(chatRes.headers.entries()));
    const bodyText = await chatRes.text();
    console.log("Chat Response Body:\n", bodyText);
  } catch (err) {
    console.error("Chat fetch threw error:", err);
  }

  // Cleanup
  if (userId) {
    await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
    console.log("✔ Test user deleted.");
  }
  process.exit(0);
}

runChatTest();
