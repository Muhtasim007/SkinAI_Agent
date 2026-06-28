import { existsSync, readFileSync } from "node:fs";
import mongoose from "mongoose";
import connectDB from "../db/mongo";
import { User } from "../models/user";
import { hashPassword, normalizeEmail, validatePasswordStrength } from "../services/auth-service";

async function loadDotEnv() {
  const path = new URL("../../.env", import.meta.url);
  if (!existsSync(path)) return;

  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

async function main() {
  await loadDotEnv();
  await connectDB();

  try {
    // 1. Seed Admin
    const adminEmail = process.env.ADMIN_EMAIL || "admin@skinagent.local";
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME || "SkinAgent Admin";

    if (!adminPassword) {
      console.error("Error: ADMIN_PASSWORD environment variable is required.");
      process.exit(1);
    }

    const normAdminEmail = normalizeEmail(adminEmail);
    validatePasswordStrength(adminPassword);

    let adminUser = await User.findOne({ emailNormalized: normAdminEmail });
    if (!adminUser) {
      const passwordHash = await hashPassword(adminPassword);
      adminUser = await User.create({
        name: adminName,
        email: adminEmail,
        emailNormalized: normAdminEmail,
        passwordHash,
        role: "admin",
        emailVerified: true,
        accountStatus: "active",
      });
      console.log(`Admin user created: ${adminUser.email}`);
    } else {
      console.log(`Admin user ready: ${adminUser.email}`);
    }
    console.log(`Role: ${adminUser.role}\n`);

    // 2. Seed Researcher (Optional)
    const researcherEmail = process.env.RESEARCHER_EMAIL || "researcher@skinagent.local";
    const researcherPassword = process.env.RESEARCHER_PASSWORD;
    const researcherName = process.env.RESEARCHER_NAME || "Researcher";

    if (researcherPassword) {
      const normResEmail = normalizeEmail(researcherEmail);
      validatePasswordStrength(researcherPassword);

      let researcherUser = await User.findOne({ emailNormalized: normResEmail });
      if (!researcherUser) {
        const passwordHash = await hashPassword(researcherPassword);
        researcherUser = await User.create({
          name: researcherName,
          email: researcherEmail,
          emailNormalized: normResEmail,
          passwordHash,
          role: "researcher",
          emailVerified: true,
          accountStatus: "active",
        });
        console.log(`Researcher user created: ${researcherUser.email}`);
      } else {
        console.log(`Researcher user ready: ${researcherUser.email}`);
      }
      console.log(`Role: ${researcherUser.role}\n`);
    } else {
      console.log("No RESEARCHER_PASSWORD supplied. Skipping optional researcher seeding.");
    }
  } catch (error) {
    console.error("Seeding failed:", error instanceof Error ? error.message : error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
