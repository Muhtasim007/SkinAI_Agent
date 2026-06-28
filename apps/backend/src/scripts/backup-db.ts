import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { ensureDbConnected } from "../db/ensure";
import { User } from "../models/user";
import { Product } from "../models/product";
import { Category } from "../models/category";
import { SkinReport } from "../models/skin-report";
import { Routine } from "../models/routine";
import { Order } from "../models/order";
import { IngredientEvidence } from "../models/ingredient-evidence";

async function backup() {
  console.log("Starting database backup...");
  try {
    await ensureDbConnected();
    
    // Fetch all documents
    const users = await User.find({}).lean();
    const products = await Product.find({}).lean();
    const categories = await Category.find({}).lean();
    const reports = await SkinReport.find({}).lean();
    const routines = await Routine.find({}).lean();
    const orders = await Order.find({}).lean();
    const evidence = await IngredientEvidence.find({}).lean();

    // Redact sensitive data for privacy compliance
    const sanitizedUsers = users.map(user => {
      const { passwordHash, ...rest } = user as any;
      return {
        ...rest,
        passwordHash: "[REDACTED_PRIVACY_COMPLIANCE]"
      };
    });

    const backupData = {
      timestamp: new Date().toISOString(),
      version: "2.0.0",
      data: {
        users: sanitizedUsers,
        products,
        categories,
        reports,
        routines,
        orders,
        evidence
      }
    };

    const backupPath = path.join(__dirname, "../../thesis_db_backup.json");
    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2), "utf8");
    
    console.log(`✔ Database backup completed successfully.`);
    console.log(`Backup file saved to: ${backupPath}`);
    process.exit(0);
  } catch (err) {
    console.error("✘ Database backup failed:", err);
    process.exit(1);
  }
}

backup();
