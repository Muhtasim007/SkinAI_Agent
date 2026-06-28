import mongoose from "mongoose";
import { ensureDbConnected } from "../../apps/backend/src/db/ensure";
import app from "../../apps/backend/src/index";
import { User } from "../../apps/backend/src/models/user";
import { SkinReport } from "../../apps/backend/src/models/skin-report";
import { Cart } from "../../apps/backend/src/models/cart";
import { Order } from "../../apps/backend/src/models/order";

async function runTests() {
  console.log("=========================================");
  console.log("    RUNNING INTEGRATION TEST SUITE      ");
  console.log("=========================================");

  try {
    await ensureDbConnected();
    console.log("✔ Connected to MongoDB for testing.");
  } catch (err) {
    console.error("✘ Failed to connect to MongoDB:", err);
    process.exit(1);
  }

  const mockEmail = `test_${Date.now()}@example.com`;
  const mockPassword = "HighlySecureP@ss99!";
  let sessionCookie = "";
  let userId = "";
  let reportId = "";
  let orderId = "";

  const testSteps = [
    {
      name: "User Registration",
      fn: async () => {
        const req = new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Test User",
            email: mockEmail,
            password: mockPassword,
            agreeToPrivacyNotice: true,
          }),
        });
        const res = await app.fetch(req);
        const data = await res.json();
        if (res.status === 201 && data.ok) {
          userId = data.user.id;
          return true;
        }
        console.error("Registration failed:", data);
        return false;
      },
    },
    {
      name: "User Login & Cookie Extraction",
      fn: async () => {
        const req = new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: mockEmail,
            password: mockPassword,
          }),
        });
        const res = await app.fetch(req);
        const data = await res.json();
        const cookies = res.headers.get("set-cookie");
        if (res.status === 200 && data.ok && cookies) {
          sessionCookie = cookies.split(";")[0]; // extract token cookie
          return true;
        }
        console.error("Login failed:", data);
        return false;
      },
    },
    {
      name: "Protected Route Access (Session Validation)",
      fn: async () => {
        const req = new Request("http://localhost/api/auth/session", {
          headers: { Cookie: sessionCookie },
        });
        const res = await app.fetch(req);
        const data = await res.json();
        return res.status === 200 && data.ok === true && data.user.email === mockEmail.toLowerCase();
      },
    },
    {
      name: "Role Gate Check (Non-Admin Blocked)",
      fn: async () => {
        const req = new Request("http://localhost/api/admin/dashboard", {
          headers: { Cookie: sessionCookie },
        });
        const res = await app.fetch(req);
        return res.status === 403; // forbidden
      },
    },
    {
      name: "Face Gatekeeper Low Resolution Failure Trigger",
      fn: async () => {
        const req = new Request("http://localhost/api/skin/gatekeeper", {
          method: "POST",
          headers: {
            Cookie: sessionCookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            width: 120,
            height: 120,
            fileSize: 500,
          }),
        });
        const res = await app.fetch(req);
        const data = await res.json();
        return res.status === 200 && data.qualityStatus === "FAIL";
      },
    },
    {
      name: "Report Generation Check",
      fn: async () => {
        const req = new Request("http://localhost/api/reports", {
          method: "POST",
          headers: {
            Cookie: sessionCookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            skinAnalysis: {
              skinType: "Oily",
              condition: "acne",
              severity: "moderate",
              apiSourceStatus: {
                skinType: "success",
                skinCondition: "success",
              },
            },
          }),
        });
        const res = await app.fetch(req);
        const data = await res.json();
        if (res.status === 200 && data.ok) {
          reportId = data.report.reportId;
          return true;
        }
        return false;
      },
    },
    {
      name: "Privacy Center Data Summary & Non-exposure Check",
      fn: async () => {
        const req = new Request("http://localhost/api/privacy/data-summary", {
          headers: { Cookie: sessionCookie },
        });
        const res = await app.fetch(req);
        const data = await res.json();
        if (res.status !== 200 || !data.ok) return false;
        // Verify no raw base64 or secrets are exposed
        const payloadStr = JSON.stringify(data);
        const exposesSecrets = payloadStr.includes("base64") || payloadStr.includes("passwordHash") || payloadStr.includes("sessionTokenHash");
        return !exposesSecrets && data.summary.reportsCount >= 1;
      },
    },
  ];

  let passedCount = 0;

  for (const step of testSteps) {
    console.log(`\nTest: ${step.name}`);
    try {
      const success = await step.fn();
      if (success) {
        console.log("Result: \x1b[32m[PASS]\x1b[0m");
        passedCount++;
      } else {
        console.error("Result: \x1b[31m[FAIL]\x1b[0m");
      }
    } catch (err) {
      console.error("Result: \x1b[31m[ERROR]\x1b[0m", err);
    }
  }

  // Cleanup Database
  console.log("\n=========================================");
  console.log("Cleaning up test data...");
  try {
    if (userId) {
      await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
    }
    if (reportId) {
      await SkinReport.deleteOne({ reportId });
    }
    console.log("✔ Cleanup complete.");
  } catch (err) {
    console.error("✘ Cleanup failed:", err);
  }

  console.log("\n=========================================");
  console.log(`Test Summary: ${passedCount}/${testSteps.length} passed.`);
  console.log("=========================================");

  if (passedCount === testSteps.length) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests();
