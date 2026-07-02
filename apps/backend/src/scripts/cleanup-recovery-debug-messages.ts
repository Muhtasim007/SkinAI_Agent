import mongoose from "mongoose";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ensureDbConnected } from "../db/ensure";
import { Message } from "../models/message";
import {
  INTERNAL_RECOVERY_DEBUG_TEXT,
  hiddenRecoveryDebugMetadata,
} from "../utils/internal-debug-messages";

const targetFields = ["content", "text", "message"] as const;

function loadBackendEnv() {
  const envPaths = [
    resolve(process.cwd(), "apps/backend/.env"),
    resolve(process.cwd(), ".env"),
  ];

  for (const envPath of envPaths) {
    if (!existsSync(envPath)) continue;

    const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;

      const equalsIndex = trimmed.indexOf("=");
      if (equalsIndex < 1) continue;

      const key = trimmed.slice(0, equalsIndex).trim();
      const rawValue = trimmed.slice(equalsIndex + 1).trim();
      if (!key || process.env[key] !== undefined) continue;

      process.env[key] = rawValue.replace(/^['"]|['"]$/g, "");
    }
  }
}

function exactDebugTextQuery() {
  return {
    $or: targetFields.map((field) => ({ [field]: INTERNAL_RECOVERY_DEBUG_TEXT })),
  };
}

async function cleanup() {
  console.log("Starting cleanup of recovery debug messages...");

  try {
    loadBackendEnv();
    await ensureDbConnected();

    const directQuery = exactDebugTextQuery();
    const directFound = await Message.collection.countDocuments(directQuery);
    const directResult = await Message.collection.updateMany(directQuery, {
      $set: Object.fromEntries(
        Object.entries(hiddenRecoveryDebugMetadata).map(([key, value]) => [
          `metadata.${key}`,
          value,
        ]),
      ),
    });

    const conversations = mongoose.connection.collection("conversations");
    const nestedFoundRows = await conversations
      .aggregate<{ count: number }>([
        { $unwind: "$messages" },
        {
          $match: {
            $or: targetFields.map((field) => ({
              [`messages.${field}`]: INTERNAL_RECOVERY_DEBUG_TEXT,
            })),
          },
        },
        { $count: "count" },
      ])
      .toArray();
    const nestedFound = nestedFoundRows[0]?.count ?? 0;

    let nestedMatched = 0;
    let nestedModified = 0;
    for (const field of targetFields) {
      const result = await conversations.updateMany(
        { [`messages.${field}`]: INTERNAL_RECOVERY_DEBUG_TEXT },
        {
          $set: Object.fromEntries(
            Object.entries(hiddenRecoveryDebugMetadata).map(([key, value]) => [
              `messages.$[debug].metadata.${key}`,
              value,
            ]),
          ),
        },
        {
          arrayFilters: [{ [`debug.${field}`]: INTERNAL_RECOVERY_DEBUG_TEXT }],
        },
      );

      nestedMatched += result.matchedCount;
      nestedModified += result.modifiedCount;
    }

    console.log("Recovery debug cleanup summary:");
    console.log(`- Standalone messages found: ${directFound}`);
    console.log(`- Standalone messages updated: ${directResult.modifiedCount}`);
    console.log(`- Nested conversation messages found: ${nestedFound}`);
    console.log(`- Nested conversation documents matched: ${nestedMatched}`);
    console.log(`- Nested conversation documents updated: ${nestedModified}`);
  } catch (err) {
    console.error("Database cleanup failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close().catch(() => undefined);
  }
}

cleanup();
