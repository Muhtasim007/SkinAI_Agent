import fs from "fs";
import path from "path";
import { ensureDbConnected } from "../db/ensure";
import { User } from "../models/user";
import { Product } from "../models/product";
import { Category } from "../models/category";
import { SkinReport } from "../models/skin-report";
import { Routine } from "../models/routine";
import { Order } from "../models/order";
import { IngredientEvidence } from "../models/ingredient-evidence";
import { hashPassword } from "../services/auth-service";

async function restore() {
  console.log("Starting database restore...");
  const backupPath = path.join(__dirname, "../../thesis_db_backup.json");
  
  if (!fs.existsSync(backupPath)) {
    console.error(`✘ Backup file not found at: ${backupPath}`);
    process.exit(1);
  }

  try {
    await ensureDbConnected();
    const rawData = fs.readFileSync(backupPath, "utf8");
    const backupData = JSON.parse(rawData);

    if (backupData.version !== "2.0.0") {
      console.warn(`⚠ Warning: Backup version ${backupData.version} differs from current version 2.0.0.`);
    }

    const { users, products, categories, reports, routines, orders, evidence } = backupData.data;

    // Clear existing collections
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Category.deleteMany({}),
      SkinReport.deleteMany({}),
      Routine.deleteMany({}),
      Order.deleteMany({}),
      IngredientEvidence.deleteMany({})
    ]);
    console.log("Cleared existing collections.");

    // Restore users and re-initialize password hashes
    const defaultHash = await hashPassword("DefaultPassword123!");
    const restoredUsers = users.map((user: any) => {
      if (user.passwordHash === "[REDACTED_PRIVACY_COMPLIANCE]") {
        user.passwordHash = defaultHash;
      }
      return user;
    });

    if (restoredUsers.length) await User.insertMany(restoredUsers);
    if (products.length) await Product.insertMany(products);
    if (categories.length) await Category.insertMany(categories);
    if (reports.length) await SkinReport.insertMany(reports);
    if (routines.length) await Routine.insertMany(routines);
    if (orders.length) await Order.insertMany(orders);
    if (evidence.length) await IngredientEvidence.insertMany(evidence);

    console.log(`✔ Database restore completed successfully.`);
    console.log(`Restored: ${restoredUsers.length} users, ${products.length} products, ${reports.length} reports.`);
    process.exit(0);
  } catch (err) {
    console.error("✘ Database restore failed:", err);
    process.exit(1);
  }
}

restore();
