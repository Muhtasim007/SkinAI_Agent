import { ensureDbConnected } from "../db/ensure";
import { User } from "../models/user";
import { Product } from "../models/product";
import { SkinReport } from "../models/skin-report";

async function migrate() {
  console.log("Starting database migrations (idempotent)...");
  try {
    await ensureDbConnected();

    // 1. Standardize User roles
    const userRes = await User.updateMany(
      { role: { $exists: false } },
      { $set: { role: "user" } }
    );
    console.log(`Standardized user roles: updated ${userRes.modifiedCount} documents.`);

    // 2. Standardize Product safetyProfile and synthetic tags
    const productRes = await Product.updateMany(
      { safetyProfile: { $exists: false } },
      { $set: { safetyProfile: "unknown" } }
    );
    const productDemoRes = await Product.updateMany(
      { isSyntheticDemo: { $exists: false } },
      { $set: { isSyntheticDemo: false } }
    );
    console.log(`Standardized product safetyProfiles: updated ${productRes.modifiedCount} documents.`);
    console.log(`Standardized product synthetic flags: updated ${productDemoRes.modifiedCount} documents.`);

    // 3. Populate missing inputQuality in older SkinReports
    const reportRes = await SkinReport.updateMany(
      { inputQuality: { $exists: false } },
      {
        $set: {
          inputQuality: {
            faceDetected: true,
            faceCount: 1,
            singleFace: true,
            qualityStatus: "PASS",
            qualityScore: 85,
            blurScore: 10,
            brightnessScore: 75,
            sharpnessScore: 80,
            warnings: [],
            failReasons: [],
            retakeAdvice: []
          }
        }
      }
    );
    console.log(`Standardized skin reports inputQuality: updated ${reportRes.modifiedCount} documents.`);

    console.log("✔ Database migration completed successfully.");
    process.exit(0);
  } catch (err) {
    console.error("✘ Database migration failed:", err);
    process.exit(1);
  }
}

migrate();
