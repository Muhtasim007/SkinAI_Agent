"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  CircleUser,
  Database,
  FileText,
  Filter,
  Lock,
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  Sliders,
  Terminal,
  UserCheck,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, type ApiRecord } from "@/lib/backend";
import { useAuth } from "@/hooks/useAuth";

export default function AdminPage() {
  return (
    <ProtectedRoute roles={["admin"]}>
      <AdminContent />
    </ProtectedRoute>
  );
}

type TabKey =
  | "dashboard"
  | "users"
  | "products"
  | "orders"
  | "reports"
  | "agent-runs"
  | "safety"
  | "audit-logs"
  | "evaluation";

function AdminContent() {
  const auth = useAuth();
  const [activeTab, setActiveTab] = React.useState<TabKey>("dashboard");
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<ApiRecord | null>(null);
  const [dashboardError, setDashboardError] = React.useState<string | null>(null);

  // Tab-specific states
  const [users, setUsers] = React.useState<ApiRecord[]>([]);
  const [products, setProducts] = React.useState<ApiRecord[]>([]);
  const [orders, setOrders] = React.useState<ApiRecord[]>([]);
  const [reports, setReports] = React.useState<ApiRecord[]>([]);
  const [agentRuns, setAgentRuns] = React.useState<ApiRecord[]>([]);
  const [safetyMetrics, setSafetyMetrics] = React.useState<ApiRecord | null>(null);
  const [recentHighRisk, setRecentHighRisk] = React.useState<ApiRecord[]>([]);
  const [auditLogs, setAuditLogs] = React.useState<ApiRecord[]>([]);
  const [evaluationLogs, setEvaluationLogs] = React.useState<ApiRecord[]>([]);

  // Filtering/Searching states
  const [searchQuery, setSearchQuery] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [safetyFilter, setSafetyFilter] = React.useState("all");

  const loadDashboard = React.useCallback(async () => {
    setLoading(true);
    setDashboardError(null);
    try {
      const res = await apiFetch<{ ok: boolean } & ApiRecord>("/api/admin/dashboard");
      if (res.ok) {
        setData(res);
      } else {
        toast.error("Failed to load admin dashboard.");
        setDashboardError("Dashboard metrics are unavailable, but admin routes and tools are ready.");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Network error.";
      toast.error(message);
      setDashboardError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    queueMicrotask(() => {
      loadDashboard();
    });
  }, [loadDashboard]);

  // Tab data fetching
  const fetchTabDetails = React.useCallback(async (tab: TabKey) => {
    try {
      if (tab === "users") {
        const res = await apiFetch<{ ok: boolean; users: ApiRecord[] }>("/api/admin/users");
        if (res.ok) setUsers(res.users);
      } else if (tab === "products") {
        const res = await apiFetch<{ ok: boolean; products: ApiRecord[] }>("/api/admin/products");
        if (res.ok) setProducts(res.products);
      } else if (tab === "orders") {
        const res = await apiFetch<{ ok: boolean; orders: ApiRecord[] }>("/api/admin/orders");
        if (res.ok) setOrders(res.orders);
      } else if (tab === "reports") {
        const res = await apiFetch<{ ok: boolean; reports: ApiRecord[] }>("/api/admin/reports");
        if (res.ok) setReports(res.reports);
      } else if (tab === "agent-runs") {
        const res = await apiFetch<{ ok: boolean; agentRuns: ApiRecord[] }>("/api/admin/agent-runs");
        if (res.ok) setAgentRuns(res.agentRuns);
      } else if (tab === "safety") {
        const res = await apiFetch<{ ok: boolean; safetyMetrics: ApiRecord; recentHighRiskReports: ApiRecord[] }>("/api/admin/safety");
        if (res.ok) {
          setSafetyMetrics(res.safetyMetrics);
          setRecentHighRisk(res.recentHighRiskReports);
        }
      } else if (tab === "audit-logs") {
        const res = await apiFetch<{ ok: boolean; auditLogs: ApiRecord[] }>("/api/admin/audit-logs");
        if (res.ok) setAuditLogs(res.auditLogs);
      } else if (tab === "evaluation") {
        const res = await apiFetch<{ ok: boolean; recentEvaluationLogs: ApiRecord[] }>("/api/evaluation/logs");
        if (res.ok) setEvaluationLogs(res.recentEvaluationLogs);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to load ${tab} details.`);
    }
  }, []);

  React.useEffect(() => {
    if (activeTab !== "dashboard") {
      queueMicrotask(() => {
        fetchTabDetails(activeTab);
      });
    }
  }, [activeTab, fetchTabDetails]);

  // Actions
  async function handleUpdateRole(userId: string, newRole: string) {
    const target = users.find((u) => u.id === userId);
    if (target?.role === "admin" && newRole !== "admin") {
      if (userId === auth.user?.id) {
        if (!window.confirm("WARNING: You are changing your OWN role away from admin. You will lose access immediately. Proceed?")) {
          return;
        }
      } else {
        if (!window.confirm("Are you sure you want to demote this administrator?")) {
          return;
        }
      }
    }
    try {
      await apiFetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        json: { role: newRole },
      });
      toast.success("User role updated successfully.");
      fetchTabDetails("users");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update role.");
    }
  }

  async function handleUpdateStatus(userId: string, newStatus: string) {
    const target = users.find((u) => u.id === userId);
    if (target?.role === "admin" && newStatus === "disabled") {
      if (userId === auth.user?.id) {
        if (!window.confirm("WARNING: You are disabling your OWN account. You will be logged out and locked out. Proceed?")) {
          return;
        }
      } else {
        if (!window.confirm("Are you sure you want to disable this administrator account?")) {
          return;
        }
      }
    }
    try {
      await apiFetch(`/api/admin/users/${userId}/status`, {
        method: "PATCH",
        json: { status: newStatus },
      });
      toast.success("User status updated successfully.");
      fetchTabDetails("users");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    }
  }

  async function handleLogoutAll(userId: string) {
    if (!window.confirm("Revoke all active sessions for this user? They will be logged out on all devices.")) return;
    try {
      await apiFetch(`/api/admin/users/${userId}/logout-all`, { method: "POST" });
      toast.success("All user sessions revoked.");
      fetchTabDetails("users");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke sessions.");
    }
  }

  async function handleUpdateProduct(productId: string, updates: Record<string, unknown>) {
    try {
      await apiFetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        json: updates,
      });
      toast.success("Product updated.");
      fetchTabDetails("products");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update product.");
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 dark:bg-slate-950 text-slate-500">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" />
          <span>Loading protected clinical data...</span>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.08),transparent_40%),linear-gradient(180deg,#f8fafc,#eef6f5)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.06),transparent_40%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/60 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/70">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Clinical validation and system administration workspace. Signed in as {auth.user?.name} ({auth.user?.role}).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/chat">
              <Button variant="outline" size="sm" className="rounded-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Chat
              </Button>
            </Link>
            <Button variant="outline" size="icon" onClick={loadDashboard} className="rounded-full" title="Reload Dashboard">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Tab Navigation */}
        <nav className="flex flex-wrap gap-1.5 rounded-3xl border border-slate-200/50 bg-slate-100/50 p-1.5 dark:border-slate-800/50 dark:bg-slate-900/40">
          {(
            [
              { key: "dashboard", label: "Dashboard", icon: Sliders },
              { key: "users", label: "Users", icon: CircleUser },
              { key: "products", label: "Products", icon: ShoppingBag },
              { key: "orders", label: "Orders", icon: Package },
              { key: "reports", label: "Reports", icon: FileText },
              { key: "agent-runs", label: "Agent Runs", icon: Terminal },
              { key: "safety", label: "Safety", icon: ShieldAlert },
              { key: "audit-logs", label: "Audit Logs", icon: Lock },
              { key: "evaluation", label: "Evaluation", icon: UserCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950 shadow-sm"
                    : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Tab Contents */}
        {activeTab === "dashboard" && (
          <DashboardTab data={data ?? {}} error={dashboardError} setActiveTab={setActiveTab} />
        )}

        {activeTab === "users" && (
          <UsersTab
            users={users}
            onUpdateRole={handleUpdateRole}
            onUpdateStatus={handleUpdateStatus}
            onLogoutAll={handleLogoutAll}
          />
        )}

        {activeTab === "products" && (
          <ProductsTab
            products={products}
            onUpdateProduct={handleUpdateProduct}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            safetyFilter={safetyFilter}
            setSafetyFilter={setSafetyFilter}
          />
        )}

        {activeTab === "orders" && <OrdersTab orders={orders} />}

        {activeTab === "reports" && <ReportsTab reports={reports} />}

        {activeTab === "agent-runs" && <AgentRunsTab agentRuns={agentRuns} />}

        {activeTab === "safety" && (
          <SafetyTab metrics={safetyMetrics} recentHighRisk={recentHighRisk} />
        )}

        {activeTab === "audit-logs" && <AuditLogsTab auditLogs={auditLogs} />}

        {activeTab === "evaluation" && (
          <EvaluationTab logs={evaluationLogs} onRefresh={() => fetchTabDetails("evaluation")} />
        )}
      </div>
    </main>
  );
}

/* ==================== SUB-COMPONENTS ==================== */

function Metric({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white/70 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {label}
      </div>
      <div className="mt-2 text-2xl font-bold text-slate-800 dark:text-slate-100">
        {String(value ?? 0)}
      </div>
    </div>
  );
}

function TableHeader({ cols }: { cols: string[] }) {
  return (
    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
      <tr>
        {cols.map((c) => (
          <th key={c} className="px-4 py-3 text-left">
            {c}
          </th>
        ))}
      </tr>
    </thead>
  );
}

// 1. Dashboard Tab
function DashboardTab({ data, error, setActiveTab }: { data: ApiRecord; error?: string | null; setActiveTab: (key: TabKey) => void }) {
  const metrics = (data.metrics as ApiRecord) || {};
  const counts = (data.collectionCounts as ApiRecord) || {};
  const metricValue = (key: string, fallback: string | number = 0) => metrics[key] ?? fallback;

  return (
    <div className="space-y-6">
      {error ? (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
          <div className="font-semibold">Admin dashboard route is available.</div>
          <p className="mt-1">
            Live dashboard metrics could not be loaded: {error}
          </p>
        </section>
      ) : null}

      {/* Metrics Row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Total Reports" value={metricValue("totalReports")} />
        <Metric label="Active Users" value={metricValue("activeUsers")} />
        <Metric label="Total Products" value={metricValue("totalProducts")} />
        <Metric label="Total Orders" value={metricValue("totalOrders")} />
        <Metric label="LLM Recommendations" value={`${metricValue("llmUsedRate")}%`} />
        <Metric label="Rule-based Fallback" value={`${metricValue("fallbackRate")}%`} />
        <Metric label="Hallucination Guard Pass" value={`${metricValue("hallucinationGuardPassRate")}%`} />
        <Metric label="Average Run Duration" value={`${metricValue("averageRunDurationMs")} ms`} />
        <Metric label="Safety Blocked" value={((metrics.safetyGuardCounts as ApiRecord)?.blocked)} />
        <Metric label="Safety Fallback" value={((metrics.safetyGuardCounts as ApiRecord)?.fallbackUsed)} />
        <Metric label="Add-to-cart Count" value={metricValue("addToCartCount")} />
        <Metric label="Report Downloads" value={metricValue("reportDownloads")} />
      </div>

      {/* Admin QA & Observability Tools */}
      <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Admin QA & Observability Tools</h2>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
          <Link href="/admin/product-qa">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 hover:bg-slate-100/50 dark:border-slate-800 dark:bg-slate-900/30 transition-all cursor-pointer">
              <span className="text-xs font-bold text-slate-850 dark:text-slate-200 block">Product QA Workflow</span>
              <p className="text-[10px] text-slate-450 mt-1 dark:text-slate-400">Review products missing ingredients or safety metadata details.</p>
            </div>
          </Link>
          <Link href="/admin/evidence-qa">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 hover:bg-slate-100/50 dark:border-slate-800 dark:bg-slate-900/30 transition-all cursor-pointer">
              <span className="text-xs font-bold text-slate-855 dark:text-slate-200 block">Evidence QA Workflow</span>
              <p className="text-[10px] text-slate-455 mt-1 dark:text-slate-400">Review clinical evidence logs lacking citations or references.</p>
            </div>
          </Link>
          <Link href="/admin/system-health">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 hover:bg-slate-100/50 dark:border-slate-800 dark:bg-slate-900/30 transition-all cursor-pointer">
              <span className="text-xs font-bold text-slate-860 dark:text-slate-200 block">System Health Diagnostics</span>
              <p className="text-[10px] text-slate-460 mt-1 dark:text-slate-400">Observe mongoose cluster replica state, server logs, and errors.</p>
            </div>
          </Link>
          <Link href="/admin/agentic">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 hover:bg-slate-100/50 dark:border-slate-800 dark:bg-slate-900/30 transition-all cursor-pointer">
              <span className="text-xs font-bold text-slate-870 dark:text-slate-200 block">Agentic Reliability</span>
              <p className="text-[10px] text-slate-470 mt-1 dark:text-slate-400">Review intent routing, tool verifiers, and response-mode-aware evaluations.</p>
            </div>
          </Link>
        </div>
      </section>

      {/* MongoDB Verification Row */}
      <section className="rounded-3xl border border-teal-200/60 bg-teal-50/40 p-5 dark:border-teal-900/40 dark:bg-teal-950/20">
        <div className="flex items-center gap-2 font-bold text-teal-800 dark:text-teal-300">
          <Database className="h-5 w-5" />
          <h2>MongoDB Verification (Collection Counts)</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Live statistics of existing collections. Helps confirm system data structure and active collections.
        </p>
        <div className="mt-4 grid gap-2 grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 text-center text-xs">
          {Object.entries(counts).map(([name, count]) => (
            <div key={name} className="rounded-xl bg-white p-2 border border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800">
              <div className="font-semibold text-slate-400 dark:text-slate-500 truncate" title={name}>{name}</div>
              <div className="mt-1 font-bold text-slate-800 dark:text-slate-100">{String(count)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Summary Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Users */}
        <div className="rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
          <div className="border-b border-slate-200 p-4 font-semibold dark:border-slate-800 flex justify-between items-center">
            <span>Recent Users</span>
            <button onClick={() => setActiveTab("users")} className="text-xs text-teal-600 dark:text-teal-400 font-bold hover:underline">
              View all
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <TableHeader cols={["Name", "Email", "Role", "Status"]} />
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data.recentUsers as ApiRecord[] || []).map((u, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2.5 font-medium">{String(u.name)}</td>
                    <td className="px-4 py-2.5 text-slate-500">{String(u.email)}</td>
                    <td className="px-4 py-2.5 uppercase text-[10px] font-semibold">{String(u.role)}</td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${String(u.accountStatus) === "active" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"}`}>
                        {String(u.accountStatus)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Reports */}
        <div className="rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
          <div className="border-b border-slate-200 p-4 font-semibold dark:border-slate-800 flex justify-between items-center">
            <span>Recent Reports</span>
            <button onClick={() => setActiveTab("reports")} className="text-xs text-teal-600 dark:text-teal-400 font-bold hover:underline">
              View all
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <TableHeader cols={["Report ID", "User Email", "Skin Type", "Risk Triage"]} />
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data.recentReports as ApiRecord[] || []).map((r, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2.5 font-mono">{String(r.reportId)}</td>
                    <td className="px-4 py-2.5 text-slate-500">{String(r.email)}</td>
                    <td className="px-4 py-2.5">
                      {String((r.skinAnalysisSummary as ApiRecord)?.skinType || "N/A")}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        String((r.safetyTriage as ApiRecord)?.level) === "HIGH_RISK" ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" : "bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300"
                      }`}>
                        {String((r.safetyTriage as ApiRecord)?.level || "LOW_RISK")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// 2. Users Tab
function UsersTab({
  users,
  onUpdateRole,
  onUpdateStatus,
  onLogoutAll,
}: {
  users: ApiRecord[];
  onUpdateRole: (id: string, role: string) => void;
  onUpdateStatus: (id: string, status: string) => void;
  onLogoutAll: (id: string) => void;
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
      <div className="border-b border-slate-200 p-4 font-semibold dark:border-slate-800">
        System Users Management
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <TableHeader cols={["Name", "Email", "Role", "Status", "Created At", "Sessions", "Reports / Orders", "Actions"]} />
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((user) => (
              <tr key={String(user.id)}>
                <td className="px-4 py-3 font-semibold">{String(user.name)}</td>
                <td className="px-4 py-3 text-slate-500">{String(user.email)}</td>
                <td className="px-4 py-3">
                  <select
                    value={String(user.role)}
                    onChange={(e) => onUpdateRole(String(user.id), e.target.value)}
                    className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="user">User</option>
                    <option value="researcher">Researcher</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={String(user.accountStatus)}
                    onChange={(e) => onUpdateStatus(String(user.id), e.target.value)}
                    className={`rounded border px-2 py-1 text-[11px] font-semibold bg-white dark:bg-slate-900 ${
                      String(user.accountStatus) === "active" ? "border-emerald-200 text-emerald-700 dark:border-emerald-800" : "border-red-200 text-red-700 dark:border-red-800"
                    }`}
                  >
                    <option value="active">Active</option>
                    <option value="disabled">Disabled</option>
                    <option value="pending_verification">Pending</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-slate-500">
                  {new Date(String(user.createdAt)).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 font-mono">{String(user.sessionCount ?? 0)}</td>
                <td className="px-4 py-3 text-slate-400">
                  {String(user.reportCount ?? 0)} / {String(user.orderCount ?? 0)}
                </td>
                <td className="px-4 py-3">
                  <Button variant="ghost" size="sm" onClick={() => onLogoutAll(String(user.id))} className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 text-[10px] h-7 px-2 py-0">
                    Revoke Sessions
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 3. Products Tab
function ProductsTab({
  products,
  onUpdateProduct,
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  safetyFilter,
  setSafetyFilter,
}: {
  products: ApiRecord[];
  onUpdateProduct: (id: string, updates: Record<string, unknown>) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  safetyFilter: string;
  setSafetyFilter: (val: string) => void;
}) {
  const filtered = products.filter((p) => {
    const matchesSearch =
      String(p.name).toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(p.slug).toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || String(p.productCategory) === categoryFilter;
    const matchesSafety = safetyFilter === "all" || String(p.safetyProfile) === safetyFilter;
    return matchesSearch && matchesCategory && matchesSafety;
  });

  const categories = Array.from(new Set(products.map((p) => String(p.productCategory)).filter(Boolean)));
  const safetyProfiles = Array.from(new Set(products.map((p) => String(p.safetyProfile)).filter(Boolean)));

  return (
    <div className="space-y-4">
      {/* Product Catalog Stats */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        <Metric label="Cleansers" value={products.filter((p) => String(p.productCategory) === "cleanser").length} />
        <Metric label="Moisturizers" value={products.filter((p) => String(p.productCategory) === "moisturizer").length} />
        <Metric label="Sunscreens" value={products.filter((p) => String(p.productCategory) === "sunscreen").length} />
        <Metric label="Synthetic/Demo" value={products.filter((p) => p.isSyntheticDemo).length} />
      </div>

      {/* Filter panel */}
      <div className="flex flex-wrap gap-2 items-center rounded-3xl border border-slate-200 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-950/70">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products by name or slug..."
            className="pl-9 rounded-full bg-slate-50 dark:bg-slate-900 border-none"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={safetyFilter}
            onChange={(e) => setSafetyFilter(e.target.value)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="all">All Safety Profiles</option>
            {safetyProfiles.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Catalog Table */}
      <div className="rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <TableHeader cols={["Name", "Category", "Safety Profile", "Price", "Stock", "Synthetic", "Active Status", "Save"]} />
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((prod) => (
                <ProductRow key={String(prod.id)} prod={prod} onUpdate={onUpdateProduct} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ProductRow({ prod, onUpdate }: { prod: ApiRecord; onUpdate: (id: string, updates: Record<string, unknown>) => void }) {
  const [stock, setStock] = React.useState(Number(prod.stock ?? 0));
  const [price, setPrice] = React.useState(Number(prod.sellingPrice ?? 0));
  const [active, setActive] = React.useState(Boolean(prod.active ?? true));

  return (
    <tr>
      <td className="px-4 py-3">
        <div className="font-semibold">{String(prod.name)}</div>
        <div className="text-[10px] text-slate-400">{String(prod.slug)}</div>
      </td>
      <td className="px-4 py-3 text-slate-500 capitalize">{String(prod.productCategory)}</td>
      <td className="px-4 py-3">
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium dark:bg-slate-800">
          {String(prod.safetyProfile || "unknown")}
        </span>
      </td>
      <td className="px-4 py-3">
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="w-16 rounded border border-slate-200 bg-white px-2 py-0.5 text-center text-xs dark:border-slate-700 dark:bg-slate-900"
        />
      </td>
      <td className="px-4 py-3">
        <input
          type="number"
          value={stock}
          onChange={(e) => setStock(Number(e.target.value))}
          className="w-16 rounded border border-slate-200 bg-white px-2 py-0.5 text-center text-xs dark:border-slate-700 dark:bg-slate-900"
        />
      </td>
      <td className="px-4 py-3 text-slate-400 font-medium">
        {prod.isSyntheticDemo ? "Yes" : "No"}
      </td>
      <td className="px-4 py-3">
        <select
          value={active ? "active" : "inactive"}
          onChange={(e) => setActive(e.target.value === "active")}
          className={`rounded border px-2 py-0.5 font-semibold text-xs bg-white dark:bg-slate-900 ${
            active ? "border-emerald-200 text-emerald-700" : "border-red-200 text-red-700"
          }`}
        >
          <option value="active">Active</option>
          <option value="inactive">Disabled</option>
        </select>
      </td>
      <td className="px-4 py-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onUpdate(String(prod.id), { stock, sellingPrice: price, status: active })}
          className="h-7 text-[10px]"
        >
          Save
        </Button>
      </td>
    </tr>
  );
}

// 4. Orders Tab
function OrdersTab({ orders }: { orders: ApiRecord[] }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
      <div className="border-b border-slate-200 p-4 font-semibold dark:border-slate-800">
        Order Histories (Sandbox)
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <TableHeader cols={["Order Number", "User Email", "Created Date", "Status", "Payment", "Subtotal", "Items Count"]} />
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {orders.map((o) => (
              <tr key={String(o._id)}>
                <td className="px-4 py-3 font-mono font-bold text-teal-700 dark:text-teal-300">
                  {String(o.orderNumber)}
                </td>
                <td className="px-4 py-3 text-slate-500">{String(o.email)}</td>
                <td className="px-4 py-3 text-slate-400">
                  {new Date(String(o.createdAt)).toLocaleString()}
                </td>
                <td className="px-4 py-3 uppercase text-[10px] font-semibold">{String(o.status)}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[9px] font-bold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                    {String(o.paymentStatus)}
                  </span>
                </td>
                <td className="px-4 py-3 font-bold">${Number(o.subtotal).toFixed(2)}</td>
                <td className="px-4 py-3 text-slate-400 font-mono">
                  {(o.items as ApiRecord[] || []).length}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 5. Reports Tab
function ReportsTab({ reports }: { reports: ApiRecord[] }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
      <div className="border-b border-slate-200 p-4 font-semibold dark:border-slate-800">
        Reports Metadata logs (Anonymized)
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <TableHeader cols={["Report ID", "Email", "Date", "Skin Type", "Condition", "Triage", "Grounding", "PDF Status"]} />
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {reports.map((r) => (
              <tr key={String(r.reportId)}>
                <td className="px-4 py-3 font-mono font-semibold">{String(r.reportId)}</td>
                <td className="px-4 py-3 text-slate-500">{String(r.email)}</td>
                <td className="px-4 py-3 text-slate-400">
                  {new Date(String(r.generatedAt)).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  {String((r.skinAnalysisSummary as ApiRecord)?.skinType || "N/A")}
                </td>
                <td className="px-4 py-3">
                  {String((r.skinAnalysisSummary as ApiRecord)?.estimatedCondition || "N/A")}
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                    String((r.safetyTriage as ApiRecord)?.level) === "HIGH_RISK" ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                  }`}>
                    {String((r.safetyTriage as ApiRecord)?.level)}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500 font-mono capitalize">
                  {String((r.recommendationGroundingSummary as ApiRecord)?.mode || "fallback")}
                </td>
                <td className="px-4 py-3 text-slate-400 font-medium">
                  {r.pdfGenerated ? "Downloaded" : "Generated"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 6. Agent Runs Tab
function AgentRunsTab({ agentRuns }: { agentRuns: ApiRecord[] }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
      <div className="border-b border-slate-200 p-4 font-semibold dark:border-slate-800 flex justify-between items-center">
        <span>Agent Actions Traces</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <TableHeader cols={["Trace ID", "Intent", "Status", "Date", "Tools Used", "Safety Rules"]} />
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {agentRuns.map((run) => (
              <tr key={String(run.traceId)}>
                <td className="px-4 py-3 font-mono text-slate-400">{String(run.traceId).slice(-6)}</td>
                <td className="px-4 py-3 font-medium capitalize">{String(run.intent).replace(/_/g, " ")}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                    String(run.finalStatus) === "success" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                  }`}>
                    {String(run.finalStatus)}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-400">
                  {new Date(String(run.createdAt)).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-slate-500 font-mono text-[10px]">
                  {((run.tools as string[]) || []).join(", ") || "none"}
                </td>
                <td className="px-4 py-3 text-slate-500 font-mono text-[10px]">
                  {((run.safetyRulesTriggered as string[]) || []).join(", ") || "none"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 7. Safety Tab
function SafetyTab({ metrics, recentHighRisk }: { metrics: ApiRecord | null; recentHighRisk: ApiRecord[] }) {
  return (
    <div className="space-y-6">
      {/* Risk Metrics */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        <Metric label="High Risk Cases (Triage)" value={metrics?.highRiskCount} />
        <Metric label="Uncertain Cases" value={metrics?.uncertainCount} />
        <Metric label="Safety Blocked" value={metrics?.safetyBlocked} />
        <Metric label="Safety Fallbacks" value={metrics?.safetyFallback} />
      </div>

      {/* Safety Logs */}
      <div className="rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
        <div className="border-b border-slate-200 p-4 font-semibold dark:border-slate-800">
          Recent High Risk / Uncertain Triage Events
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <TableHeader cols={["Report ID", "User Email", "Level", "Reasons Triggered", "Date"]} />
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentHighRisk.map((r) => (
                <tr key={String(r.reportId)}>
                  <td className="px-4 py-3 font-mono">{String(r.reportId)}</td>
                  <td className="px-4 py-3 text-slate-500">{String(r.email)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                      String((r.safetyTriage as ApiRecord)?.level || r.level) === "HIGH_RISK" ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                    }`}>
                      {String((r.safetyTriage as ApiRecord)?.level || r.level)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {((r.safetyTriage as ApiRecord)?.reasons as string[] || []).join("; ") || "unknown"}
                  </td>
                  <td className="px-4 py-3 text-slate-400">
                    {new Date(String(r.createdAt)).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// 8. Audit Logs Tab
function AuditLogsTab({ auditLogs }: { auditLogs: ApiRecord[] }) {
  const [eventFilter, setEventFilter] = React.useState("all");

  const filteredLogs = auditLogs.filter((log) => {
    return eventFilter === "all" || String(log.eventType) === eventFilter;
  });

  const eventTypes = Array.from(new Set(auditLogs.map((log) => String(log.eventType))));

  return (
    <div className="space-y-4">
      {/* Event Filters */}
      <div className="flex gap-2 items-center rounded-3xl border border-slate-200 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-950/70">
        <Filter className="h-4 w-4 text-slate-400" />
        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Events</option>
          {eventTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {/* Logs Table */}
      <div className="rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <TableHeader cols={["Event Type", "User Email", "IP Hash", "Date", "Metadata"]} />
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLogs.map((log) => (
                <tr key={String(log.id)}>
                  <td className="px-4 py-3 font-semibold font-mono text-teal-700 dark:text-teal-300">
                    {String(log.eventType)}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{String(log.email || "Guest")}</td>
                  <td className="px-4 py-3 font-mono text-slate-400 text-[10px]">{String(log.ipHash || "N/A")}</td>
                  <td className="px-4 py-3 text-slate-400">
                    {new Date(String(log.createdAt)).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 max-w-xs font-mono text-[9px] text-slate-500 truncate" title={JSON.stringify(log.metadata)}>
                    {JSON.stringify(log.metadata)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// 9. Evaluation Tab
function EvaluationTab({ logs, onRefresh }: { logs: ApiRecord[]; onRefresh: () => void }) {
  const [scenario, setScenario] = React.useState("");
  const [feature, setFeature] = React.useState("");
  const [status, setStatus] = React.useState<"pass" | "fail" | "blocked" | "not_run">("pass");
  const [notes, setNotes] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!scenario || !feature) {
      toast.error("Scenario and feature are required.");
      return;
    }
    try {
      await apiFetch("/api/evaluation/logs", {
        method: "POST",
        json: { scenario, feature, status, notes },
      });
      toast.success("Evaluation log added.");
      setScenario("");
      setFeature("");
      setNotes("");
      onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save log.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Create Log Form */}
      <div className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 h-fit space-y-4">
        <h2 className="font-semibold text-sm">Add Evaluation Log</h2>
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-500 font-medium mb-1">Scenario Name</label>
            <Input value={scenario} onChange={(e) => setScenario(e.target.value)} placeholder="e.g. Chat recommendation triage" />
          </div>
          <div>
            <label className="block text-slate-500 font-medium mb-1">Feature Area</label>
            <Input value={feature} onChange={(e) => setFeature(e.target.value)} placeholder="e.g. Safety filter" />
          </div>
          <div>
            <label className="block text-slate-500 font-medium mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "pass" | "fail" | "blocked" | "not_run")}
              className="w-full rounded border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="pass">Pass</option>
              <option value="fail">Fail</option>
              <option value="blocked">Blocked</option>
              <option value="not_run">Not Run</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-500 font-medium mb-1">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observation details..."
              className="w-full rounded border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900 min-h-[80px]"
            />
          </div>
          <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-full text-xs">
            Submit Log
          </Button>
        </form>
      </div>

      {/* Logs List */}
      <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white/70 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 overflow-hidden">
        <div className="border-b border-slate-200 p-4 font-semibold dark:border-slate-800">
          Operational Evaluation Journal Logs
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <TableHeader cols={["Scenario", "Feature", "Status", "Notes", "Date"]} />
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.map((log) => (
                <tr key={String(log.id)}>
                  <td className="px-4 py-3 font-semibold">{String(log.scenario)}</td>
                  <td className="px-4 py-3 text-slate-500">{String(log.feature)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                      String(log.status) === "pass" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                    }`}>
                      {String(log.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 max-w-xs truncate" title={String(log.notes)}>{String(log.notes || "none")}</td>
                  <td className="px-4 py-3 text-slate-400">
                    {new Date(String(log.createdAt)).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
