import "../env";
process.env.SKIN_API_CONDITION_URL = "http://127.0.0.1:54321/skin-condition";
process.env.SKIN_API_SKIN_TYPE_URL = "http://127.0.0.1:54321/predict/skin-type";
process.env.SKIN_API_ACNE_SEVERITY_URL = "http://127.0.0.1:54321/predict/acne-severity";
import * as fs from "fs";
import * as path from "path";
import mongoose from "mongoose";
import { ensureDbConnected } from "../db/ensure";
import app from "../index";
import { User } from "../models/user";
import { Product } from "../models/product";

const OUTPUT_DIR = path.join(__dirname, "../../../../journal_results_final_v2/10_latency");
const RUNS_PER_TYPE = 20;

const tinyJpegB64 = "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

type LatencyMeasurement = {
  measurement_id: string;
  operation_type: string;
  run_index: number;
  latency_ms: number;
  status_code: number;
  success: boolean;
};

async function main() {
  console.log("=== Running Live Latency Profiling (>=20 Runs per Operation) ===");
  await ensureDbConnected();

  const testEmail = `latency_tester_${Date.now()}@journal-test.example.com`;
  const pass = "LatencySecurePass123!";

  // Register & Login
  const regRes = await app.fetch(new Request("http://localhost/api/auth/register", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Latency Tester", email: testEmail, password: pass, agreeToPrivacyNotice: true })
  }));
  const userId = (await regRes.json()).user.id;

  const loginRes = await app.fetch(new Request("http://localhost/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: testEmail, password: pass })
  }));
  const cookie = (loginRes.headers.get("set-cookie") || "").split(";")[0];

  // Warmup run
  console.log("Warming up backend services...");
  await app.fetch(new Request("http://localhost/api/chat", {
    method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Hello warmup" })
  }));

  const operations = [
    { type: "text_support", body: { message: "What does SkinAgent do?" }, isMultipart: false },
    { type: "product_search", body: { message: "Find a gentle cleanser for dry skin" }, isMultipart: false },
    { type: "product_comparison", body: { message: "Compare salicylic acid and niacinamide" }, isMultipart: false },
    { type: "image_analysis", body: { message: "Analyze this image for wrinkles" }, isMultipart: true, filename: "wrinkles.jpg" },
    { type: "image_analysis_plus_acne_severity", body: { message: "Analyze this image for acne blemishes" }, isMultipart: true, filename: "acne.jpg" },
    { type: "report_generation", body: { message: "Generate my skincare assessment report" }, isMultipart: false },
    { type: "cart_action", body: { message: "Show my cart contents" }, isMultipart: false },
  ];

  const measurements: LatencyMeasurement[] = [];
  let measIdx = 1;

  for (const op of operations) {
    console.log(`Profiling operation: ${op.type} (${RUNS_PER_TYPE} iterations)...`);
    for (let i = 0; i < RUNS_PER_TYPE; i++) {
      const t0 = Date.now();
      let res: Response;

        const clientIp = `10.42.${operations.indexOf(op)}.${i + 1}`;
        if (op.isMultipart) {
          const form = new FormData();
          form.append("message", op.body.message);
          const buf = Buffer.from(tinyJpegB64, "base64");
          form.append("image", new File([buf], op.filename || "face.jpg", { type: "image/jpeg" }));
          res = await app.fetch(new Request("http://localhost/api/chat", {
            method: "POST",
            headers: { Cookie: cookie, "x-forwarded-for": clientIp },
            body: form,
          }));
        } else {
          res = await app.fetch(new Request("http://localhost/api/chat", {
            method: "POST",
            headers: { Cookie: cookie, "Content-Type": "application/json", "x-forwarded-for": clientIp },
            body: JSON.stringify(op.body),
          }));
        }

      await res.text();
      const latency = Date.now() - t0;
      const success = res.status === 200;

      measurements.push({
        measurement_id: `LAT_${measIdx.toString().padStart(4, "0")}`,
        operation_type: op.type,
        run_index: i + 1,
        latency_ms: latency,
        status_code: res.status,
        success,
      });
      measIdx++;
    }
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // Write raw.csv
  const headers = ["measurement_id", "operation_type", "run_index", "latency_ms", "status_code", "success"];
  const csvRows = [
    headers.join(","),
    ...measurements.map(m => [
      `"${m.measurement_id}"`, `"${m.operation_type}"`, m.run_index, m.latency_ms, m.status_code, m.success
    ].join(","))
  ];
  fs.writeFileSync(path.join(OUTPUT_DIR, "raw.csv"), csvRows.join("\n") + "\n");
  console.log("Wrote raw.csv");

  // Statistical summary per operation type
  const summaryPerOp: Record<string, any> = {};
  const opTypes = Array.from(new Set(measurements.map(m => m.operation_type)));

  for (const t of opTypes) {
    const opMeas = measurements.filter(m => m.operation_type === t);
    const n = opMeas.length;
    const succCount = opMeas.filter(m => m.success).length;
    const lats = opMeas.map(m => m.latency_ms).sort((a,b)=>a-b);
    const mean = lats.reduce((a,b)=>a+b, 0) / n;
    const variance = lats.reduce((a,b)=>a+Math.pow(b - mean, 2), 0) / (n > 1 ? n - 1 : 1);
    const sd = Math.sqrt(variance);

    summaryPerOp[t] = {
      N: n,
      success_rate: succCount / n,
      p50_median_ms: lats[Math.floor(n * 0.5)],
      p90_ms: lats[Math.floor(n * 0.9)],
      p95_ms: lats[Math.floor(n * 0.95)],
      mean_ms: Math.round(mean * 10) / 10,
      sd_ms: Math.round(sd * 10) / 10,
    };
  }

  const allLats = measurements.map(m => m.latency_ms).sort((a,b)=>a-b);
  const totalN = measurements.length;
  const overallMean = allLats.reduce((a,b)=>a+b,0)/totalN;
  const overallSd = Math.sqrt(allLats.reduce((a,b)=>a+Math.pow(b-overallMean, 2), 0) / (totalN - 1));

  const summary = {
    benchmark_name: "SkinAgent System Latency Profiling",
    timestamp: new Date().toISOString(),
    total_runs: totalN,
    overall_latency: {
      N: totalN,
      success_rate: measurements.filter(m => m.success).length / totalN,
      p50_median_ms: allLats[Math.floor(totalN * 0.5)],
      p90_ms: allLats[Math.floor(totalN * 0.9)],
      p95_ms: allLats[Math.floor(totalN * 0.95)],
      mean_ms: Math.round(overallMean * 10) / 10,
      sd_ms: Math.round(overallSd * 10) / 10,
    },
    operations: summaryPerOp,
  };

  fs.writeFileSync(path.join(OUTPUT_DIR, "summary.json"), JSON.stringify(summary, null, 2));
  console.log("Wrote summary.json");

  // Cleanup
  await User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
  console.log("✔ Cleaned up latency test user.");

  console.log("=== Latency Benchmark Complete ===");
  process.exit(0);
}

main().catch(err => {
  console.error("Latency runner error:", err);
  process.exit(1);
});
