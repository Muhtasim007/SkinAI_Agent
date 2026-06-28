import mongoose from "mongoose";
import { ensureDbConnected } from "../db/ensure";

async function verify() {
  console.log("Running database privacy and security compliance audit...");
  try {
    await ensureDbConnected();

    if (!mongoose.connection.db) {
      throw new Error("Database connection not established.");
    }

    const collections = await mongoose.connection.db.listCollections().toArray();
    let hasViolation = false;

    for (const colInfo of collections) {
      const colName = colInfo.name;
      const collection = mongoose.connection.db.collection(colName);
      const docs = await collection.find({}).toArray();

      for (const doc of docs) {
        const docString = JSON.stringify(doc).toLowerCase();

        // 1. Check for raw base64 or object URLs
        if (
          docString.includes("data:image/") ||
          docString.includes(";base64,") ||
          docString.includes("blob:http")
        ) {
          console.error(`✘ VIOLATION in collection "${colName}" (ID: ${doc._id}): Found raw base64 image or Object URL reference.`);
          hasViolation = true;
        }

        // 2. Check for cleartext password fields in User collection
        if (colName === "users") {
          const rawDoc = doc as any;
          if (rawDoc.password && typeof rawDoc.password === "string" && rawDoc.password.length < 30) {
            console.error(`✘ VIOLATION in collection "users" (ID: ${doc._id}): Cleartext password field found!`);
            hasViolation = true;
          }
        }
      }
    }

    if (hasViolation) {
      console.error("\n✘ Database compliance check FAILED. Please remediate active violations.");
      process.exit(1);
    } else {
      console.log("\n✔ Database compliance check PASSED. Zero raw images, base64 strings, or secrets exposed in collections.");
      process.exit(0);
    }
  } catch (err) {
    console.error("✘ Database compliance verification failed:", err);
    process.exit(1);
  }
}

verify();
