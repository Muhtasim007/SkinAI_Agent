"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Database,
  ArrowRight,
  Shield,
  Layers,
  Sparkles,
  Command,
  Heart,
  LayoutDashboard
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DemoPage() {
  const [dbStatus, setDbStatus] = useState<"checking" | "connected" | "failed">("checking");
  const [gatekeeperTest, setGatekeeperTest] = useState<{
    width: number;
    height: number;
    fileSize: number;
    result: any | null;
    loading: boolean;
  }>({
    width: 1200,
    height: 1600,
    fileSize: 2048,
    result: null,
    loading: false
  });

  // Check database and server health
  const checkHealth = async () => {
    setDbStatus("checking");
    try {
      const res = await fetch("http://localhost:9000/healthz");
      const data = await res.json();
      if (res.ok && data.ok) {
        setDbStatus("connected");
      } else {
        setDbStatus("failed");
      }
    } catch {
      setDbStatus("failed");
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const runGatekeeperTest = async (pass: boolean) => {
    setGatekeeperTest((prev) => ({ ...prev, loading: true }));
    const payload = pass
      ? { width: 1200, height: 1600, fileSize: 2048 }
      : { width: 120, height: 120, fileSize: 5 };

    try {
      const res = await fetch("http://localhost:9000/api/skin/gatekeeper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setGatekeeperTest({
        width: payload.width,
        height: payload.height,
        fileSize: payload.fileSize,
        result: data,
        loading: false
      });
    } catch (err) {
      setGatekeeperTest((prev) => ({
        ...prev,
        result: { error: "Failed to connect to Gatekeeper API." },
        loading: false
      }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              <Sparkles className="h-8 w-8 text-teal-400" />
              Thesis Presentation Control Center
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Interactive test dashboard, feature list checklist, and diagnostics for defense demonstration.
            </p>
          </div>
          <Link href="/chat">
            <Button className="bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-2xl px-6 py-2 flex items-center gap-2">
              Enter Main Chat App
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {/* Database Status Panel */}
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-3xl border border-slate-800 bg-slate-950 p-6 flex flex-col justify-between">
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Database Connection</h2>
              <div className="flex items-center gap-2 mt-2">
                <div className={`h-3 w-3 rounded-full ${
                  dbStatus === "connected" ? "bg-emerald-500 animate-pulse" :
                  dbStatus === "failed" ? "bg-rose-500" : "bg-amber-500"
                }`} />
                <span className="text-sm font-semibold capitalize">{dbStatus}</span>
              </div>
            </div>
            <Button size="sm" variant="outline" className="mt-4 border-slate-800 hover:bg-slate-900" onClick={checkHealth}>
              <RotateCcw className="h-3 w-3 mr-2" />
              Refresh Health Check
            </Button>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-950 p-6 flex flex-col justify-between">
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Gatekeeper Test (PASS)</h2>
              <p className="text-xs text-slate-500">Submit a standard resolution image metadata (1200x1600, 2MB).</p>
            </div>
            <Button size="sm" className="mt-4 bg-teal-600 hover:bg-teal-700 text-white" onClick={() => runGatekeeperTest(true)}>
              <Play className="h-3 w-3 mr-2" />
              Test Gatekeeper PASS
            </Button>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-950 p-6 flex flex-col justify-between">
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Gatekeeper Test (FAIL)</h2>
              <p className="text-xs text-slate-500">Submit low resolution metadata (120x120, 5KB) to verify block.</p>
            </div>
            <Button size="sm" className="mt-4 bg-rose-600 hover:bg-rose-700 text-white" onClick={() => runGatekeeperTest(false)}>
              <Play className="h-3 w-3 mr-2" />
              Test Gatekeeper FAIL
            </Button>
          </div>
        </div>

        {/* Gatekeeper Test Output */}
        {gatekeeperTest.result && (
          <div className="rounded-3xl border border-slate-800 bg-slate-950 p-6 space-y-2">
            <h3 className="text-sm font-semibold text-teal-400">Gatekeeper Simulation Result</h3>
            <div className="text-xs space-y-1 text-slate-400">
              <p><strong>Input Specs:</strong> {gatekeeperTest.width}x{gatekeeperTest.height}px ({gatekeeperTest.fileSize} KB)</p>
              <p><strong>Status:</strong> <span className={
                gatekeeperTest.result.qualityStatus === "PASS" ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"
              }>{gatekeeperTest.result.qualityStatus || "UNKNOWN"}</span></p>
              {gatekeeperTest.result.warnings?.length > 0 && (
                <p><strong>Warnings:</strong> {gatekeeperTest.result.warnings.join(", ")}</p>
              )}
              {gatekeeperTest.result.failReasons?.length > 0 && (
                <p className="text-rose-400"><strong>Fail Reasons:</strong> {gatekeeperTest.result.failReasons.join(", ")}</p>
              )}
            </div>
          </div>
        )}

        {/* Feature Checklists */}
        <div className="rounded-3xl border border-slate-800 bg-slate-950 p-8 space-y-6">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5 text-teal-400" />
            Core Implementation & Defense Checklist
          </h2>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-teal-400 border-b border-slate-800 pb-1 flex items-center gap-1.5">
                <Database className="h-4 w-4" />
                Backend & Verification
              </h3>
              <ul className="space-y-2 text-xs">
                <li className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Face Gatekeeper v2 quality and resolution triage check.</span>
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Privacy verify scripts auditing zero raw image storage.</span>
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Protected HttpOnly cookie session management and auth roles.</span>
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Platform Adapter decoupling MongoDB from Shopify/WooCommerce stubs.</span>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-teal-400 border-b border-slate-800 pb-1 flex items-center gap-1.5">
                <Shield className="h-4 w-4" />
                Security & Client Polish
              </h3>
              <ul className="space-y-2 text-xs">
                <li className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>CORS, HSTS, CSRF, and request size limiting middlewares.</span>
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Patient View vs. Expert View toggle inside reports/UI.</span>
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Model Card, System Card, and Fairness Limitations pages.</span>
                </li>
                <li className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Accessibility enhancements (Esc key dismissal in modals/drawers).</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Presentation Guides link */}
        <div className="rounded-3xl border border-slate-800 bg-slate-950 p-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-white">Presentation Demo Script</h4>
            <p className="text-xs text-slate-400">Read the recommended sequence of clicks, steps, and explanations for defense day.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/model-card">
              <Button size="sm" variant="outline" className="border-slate-800 hover:bg-slate-900 text-xs">View Model Card</Button>
            </Link>
            <Link href="/system-card">
              <Button size="sm" variant="outline" className="border-slate-800 hover:bg-slate-900 text-xs">View System Card</Button>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
