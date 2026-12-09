import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  FileWarning,
  LayoutDashboard,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { formatRelativeDate } from "../lib/utils";
import type { ActivityLog, Job, User } from "../types";
import { DistributionPieChart, PipelineBarChart } from "../components/charts/AnalyticsCharts";
import { DashboardShell, type NavTabItem } from "../components/layout/DashboardShell";
import { Badge, StatusBadge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { DashboardSkeleton } from "../components/ui/Skeleton";

interface AdminDashData {
  metrics: {
    total_users: number;
    students_count: number;
    recruiters_count: number;
    total_jobs: number;
    total_applications: number;
    total_interviews: number;
    pending_verifications: number;
    pending_job_moderation: number;
  };
  charts: {
    role_distribution: { name: string; value: number }[];
    department_jobs: { department: string; jobs: number }[];
    application_outcomes: { status: string; count: number }[];
  };
  recent_activity: ActivityLog[];
}

export function AdminDashboard() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const [dash, setDash] = useState<AdminDashData | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [recruiters, setRecruiters] = useState<User[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [userFilter, setUserFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, uRes, vRes, jRes] = await Promise.all([
        api.get<AdminDashData>("/api/dashboard/admin"),
        api.get<{ users: User[] }>("/api/admin/users"),
        api.get<{ recruiters: User[] }>("/api/admin/verifications"),
        api.get<{ jobs: Job[] }>("/api/admin/jobs"),
      ]);
      setDash(dRes);
      setUsers(uRes.users);
      setRecruiters(vRes.recruiters);
      setJobs(jRes.jobs);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load admin console", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const setTab = (id: string) => setSearchParams({ tab: id });

  const handleToggleUserActive = async (u: User) => {
    try {
      await api.patch(`/api/admin/users/${u.id}`, { is_active: !u.is_active });
      toast(`${u.name} ${!u.is_active ? "reactivated" : "suspended"}`, "success");
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to update user", "error");
    }
  };

  const handleVerifyRecruiter = async (recId: string, status: "verified" | "rejected") => {
    try {
      await api.patch(`/api/admin/verifications/${recId}`, {
        verification_status: status,
        note:
          status === "verified"
            ? "Employer domain verified by Trust Operations."
            : "Employer verification declined pending documentation.",
      });
      toast(`Recruiter marked ${status}`, "success");
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to update verification", "error");
    }
  };

  const handleModerateJob = async (
    jobId: string,
    moderation_status: "approved" | "flagged" | "archived"
  ) => {
    try {
      await api.patch(`/api/admin/jobs/${jobId}/moderate`, { moderation_status });
      toast(`Job marked ${moderation_status}`, "success");
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Moderation update failed", "error");
    }
  };

  const filteredUsers = users.filter((u) => {
    if (userFilter !== "all" && u.role !== userFilter) return false;
    if (
      userSearch.trim() &&
      !`${u.name} ${u.email} ${u.company_name || ""}`
        .toLowerCase()
        .includes(userSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const tabs: NavTabItem[] = [
    { id: "overview", label: "Platform Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: "verifications",
      label: "Recruiter Verification",
      icon: <ShieldCheck className="h-4 w-4" />,
      badge: dash?.metrics.pending_verifications,
    },
    {
      id: "moderation",
      label: "Job Moderation",
      icon: <FileWarning className="h-4 w-4" />,
      badge: dash?.metrics.pending_job_moderation,
    },
    { id: "users", label: "User Management", icon: <Users className="h-4 w-4" />, badge: users.length },
    { id: "reports", label: "Reports & Analytics", icon: <BarChart3 className="h-4 w-4" /> },
    { id: "activity", label: "System Activity", icon: <Activity className="h-4 w-4" /> },
  ];

  return (
    <DashboardShell
      title="Platform Governance & Trust Console"
      subtitle="Monitor platform health, verify employers, moderate listings, and audit activity"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setTab}
    >
      {loading || !dash ? (
        <DashboardSkeleton />
      ) : (
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-6"
        >
          {activeTab === "overview" && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Total Registered Users", val: dash.metrics.total_users, sub: `${dash.metrics.students_count} students · ${dash.metrics.recruiters_count} recruiters` },
                  { label: "Active & Pending Jobs", val: dash.metrics.total_jobs, sub: `${dash.metrics.pending_job_moderation} awaiting moderation` },
                  { label: "Applications & Interviews", val: dash.metrics.total_applications, sub: `${dash.metrics.total_interviews} interviews scheduled` },
                  { label: "Pending Employer Checks", val: dash.metrics.pending_verifications, sub: "Verification SLA < 24h" },
                ].map((k) => (
                  <Card key={k.label} hover className="space-y-1.5">
                    <p className="text-xs text-slate-400">{k.label}</p>
                    <p className="font-display text-2xl font-bold text-white">{k.val}</p>
                    <p className="text-xs text-slate-400">{k.sub}</p>
                  </Card>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                  <h2 className="mb-4 font-display text-base font-semibold text-white">
                    Application Outcomes Across Platform
                  </h2>
                  <PipelineBarChart
                    data={dash.charts.application_outcomes}
                    dataKey="count"
                    xKey="status"
                  />
                </Card>

                <Card className="lg:col-span-5">
                  <h2 className="mb-2 font-display text-base font-semibold text-white">
                    User Role Distribution
                  </h2>
                  <DistributionPieChart data={dash.charts.role_distribution} />
                  <div className="flex justify-center gap-4 text-xs text-slate-300">
                    {dash.charts.role_distribution.map((r) => (
                      <span key={r.name}>
                        {r.name}: <strong className="text-white">{r.value}</strong>
                      </span>
                    ))}
                  </div>
                </Card>
              </div>
            </>
          )}

          {activeTab === "verifications" && (
            <div className="space-y-4">
              {recruiters.map((rec) => (
                <Card key={rec.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-semibold text-white">
                        {rec.company_name || rec.name}
                      </h3>
                      <StatusBadge status={rec.verification_status} />
                    </div>
                    <p className="text-xs text-slate-400">
                      {rec.name} ({rec.email}) · {rec.location} · {rec.company_website || "No website"}
                    </p>
                    {rec.bio && <p className="text-xs text-slate-300">{rec.bio}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="cyan"
                      size="sm"
                      icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      disabled={rec.verification_status === "verified"}
                      onClick={() => void handleVerifyRecruiter(rec.id, "verified")}
                    >
                      Verify
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      icon={<XCircle className="h-3.5 w-3.5" />}
                      disabled={rec.verification_status === "rejected"}
                      onClick={() => void handleVerifyRecruiter(rec.id, "rejected")}
                    >
                      Reject
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {activeTab === "moderation" && (
            <div className="space-y-4">
              {jobs.map((job) => (
                <Card key={job.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-semibold text-white">{job.title}</h3>
                      <StatusBadge status={job.moderation_status} />
                      <StatusBadge status={job.status} />
                    </div>
                    <p className="text-xs text-slate-400">
                      {job.company} · Posted by {job.recruiter_name} · {formatRelativeDate(job.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleModerateJob(job.id, "approved")}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void handleModerateJob(job.id, "flagged")}
                    >
                      Flag
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleModerateJob(job.id, "archived")}
                    >
                      Archive
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {activeTab === "users" && (
            <div className="space-y-4">
              <Card className="flex flex-wrap items-center gap-3">
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, or company..."
                  className="h-10 flex-1 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 text-sm text-white"
                />
                <select
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                  className="h-10 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white"
                >
                  <option value="all">All Roles</option>
                  <option value="student">Students</option>
                  <option value="recruiter">Recruiters</option>
                  <option value="admin">Admins</option>
                </select>
              </Card>

              <div className="space-y-3">
                {filteredUsers.map((u) => (
                  <Card key={u.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-white">{u.name}</p>
                        <Badge tone="violet" className="capitalize">
                          {u.role}
                        </Badge>
                        <Badge tone={u.is_active ? "emerald" : "rose"}>
                          {u.is_active ? "Active" : "Suspended"}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400">
                        {u.email} {u.company_name ? `· ${u.company_name}` : ""}
                      </p>
                    </div>
                    {u.role !== "admin" && (
                      <Button
                        variant={u.is_active ? "danger" : "secondary"}
                        size="sm"
                        onClick={() => void handleToggleUserActive(u)}
                      >
                        {u.is_active ? "Suspend" : "Restore"}
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === "reports" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <h2 className="mb-4 font-display text-base font-semibold text-white">
                  Job Listings by Department
                </h2>
                <PipelineBarChart
                  data={dash.charts.department_jobs}
                  dataKey="jobs"
                  xKey="department"
                  color="#22d3ee"
                />
              </Card>
              <Card>
                <h2 className="mb-4 font-display text-base font-semibold text-white">
                  Application Conversion Outcomes
                </h2>
                <PipelineBarChart
                  data={dash.charts.application_outcomes}
                  dataKey="count"
                  xKey="status"
                />
              </Card>
            </div>
          )}

          {activeTab === "activity" && (
            <Card className="space-y-3">
              <h2 className="font-display text-base font-semibold text-white">
                System Audit & Activity Log
              </h2>
              <div className="divide-y divide-slate-800/70">
                {dash.recent_activity.map((log) => (
                  <div key={log.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-xs">
                    <div>
                      <span className="font-mono text-cyan-300">{log.action}</span>{" "}
                      <span className="font-semibold text-white">· {log.target}</span>
                      <p className="mt-0.5 text-slate-400">
                        {log.detail} (by {log.actor_email})
                      </p>
                    </div>
                    <span className="text-slate-500">{formatRelativeDate(log.created_at)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </motion.div>
      )}
    </DashboardShell>
  );
}
