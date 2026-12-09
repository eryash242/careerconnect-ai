import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bookmark,
  Bot,
  Briefcase,
  Calendar,
  Compass,
  FileText,
  Gauge,
  LayoutDashboard,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { formatDateTime, formatRelativeDate, getScoreTone } from "../lib/utils";
import type { Application, Interview, Job, SkillGapResult } from "../types";
import { CareerAssistant } from "../components/ai/CareerAssistant";
import { ResumeAnalyzerPanel } from "../components/ai/ResumeAnalyzerPanel";
import { SkillGapPanel } from "../components/ai/SkillGapPanel";
import { PipelineBarChart, SkillRadarChart } from "../components/charts/AnalyticsCharts";
import { JobCard } from "../components/jobs/JobCard";
import { JobDetailModal } from "../components/jobs/JobDetailModal";
import { DashboardShell, type NavTabItem } from "../components/layout/DashboardShell";
import { Badge, StatusBadge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { DashboardSkeleton } from "../components/ui/Skeleton";

interface StudentDashData {
  metrics: {
    profile_completion: number;
    resume_score: number;
    applications_total: number;
    interviews_scheduled: number;
    saved_jobs_count: number;
    avg_compatibility: number;
    unread_notifications: number;
    target_readiness: number;
  };
  charts: {
    pipeline: { stage: string; count: number }[];
    skill_radar: { skill: string; market_demand: number; your_level: number }[];
    top_role_matches: { role: string; score: number; company: string }[];
  };
  skill_gap_preview: SkillGapResult;
}

export function StudentDashboard() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const [dash, setDash] = useState<StudentDashData | null>(null);
  const [recs, setRecs] = useState<Job[]>([]);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, rRes, aRes, sRes] = await Promise.all([
        api.get<StudentDashData>("/api/dashboard/student"),
        api.get<{ recommendations: Job[] }>("/api/ai/recommendations"),
        api.get<{ applications: Application[]; interviews: Interview[] }>("/api/applications/mine"),
        api.get<{ jobs: Job[] }>("/api/jobs/saved"),
      ]);
      setDash(dRes);
      setRecs(rRes.recommendations);
      setApplications(aRes.applications);
      setInterviews(aRes.interviews);
      setSavedJobs(sRes.jobs);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load student workspace", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const setTab = (id: string) => setSearchParams({ tab: id });

  const handleToggleSave = async (jobId: string) => {
    try {
      const res = await api.post<{ is_saved: boolean }>(`/api/jobs/${jobId}/save`);
      setRecs((prev) => prev.map((j) => (j.id === jobId ? { ...j, is_saved: res.is_saved } : j)));
      await refreshUser();
      const sRes = await api.get<{ jobs: Job[] }>("/api/jobs/saved");
      setSavedJobs(sRes.jobs);
      toast(res.is_saved ? "Saved job" : "Removed saved job", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update saved jobs", "error");
    }
  };

  const handleWithdraw = async (appId: string) => {
    try {
      await api.patch(`/api/applications/${appId}/status`, { status: "withdrawn" });
      toast("Application withdrawn", "info");
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not withdraw application", "error");
    }
  };

  const tabs: NavTabItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "recommended", label: "Recommended Jobs", icon: <Sparkles className="h-4 w-4" />, badge: recs.length },
    { id: "applications", label: "Applications", icon: <Briefcase className="h-4 w-4" />, badge: applications.filter((a) => a.status !== "withdrawn").length },
    { id: "ai-lab", label: "Resume & AI Lab", icon: <FileText className="h-4 w-4" /> },
    { id: "skill-gap", label: "Skill Gap & Growth", icon: <Compass className="h-4 w-4" /> },
    { id: "copilot", label: "Career Copilot", icon: <Bot className="h-4 w-4" /> },
    { id: "saved", label: "Saved Jobs", icon: <Bookmark className="h-4 w-4" />, badge: savedJobs.length },
  ];

  return (
    <DashboardShell
      title={`Welcome back, ${user?.name?.split(" ")[0] || "Builder"}`}
      subtitle={user?.headline || "Manage your career intelligence, resume score, and live applications"}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setTab}
      actions={
        <Link to="/jobs">
          <Button variant="secondary" size="sm">
            Browse All Jobs
          </Button>
        </Link>
      }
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
              {/* Profile Completion Banner */}
              <Card className="flex flex-col justify-between gap-4 border-violet-500/25 bg-gradient-to-r from-violet-950/35 via-[#0B1122] to-cyan-950/25 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Badge tone="violet">Profile Readiness</Badge>
                    <span className="font-mono text-xs font-semibold text-cyan-300">
                      {dash.metrics.profile_completion}% Complete
                    </span>
                  </div>
                  <p className="text-sm font-medium text-white">
                    Target Track: {user?.target_role || "Full-Stack Engineer"} ({dash.metrics.target_readiness}% skill readiness)
                  </p>
                  <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-400 to-cyan-400 transition-all"
                      style={{ width: `${dash.metrics.profile_completion}%` }}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setTab("ai-lab")}>
                    Improve Resume
                  </Button>
                  <Link to="/profile">
                    <Button variant="primary" size="sm">
                      Edit Profile
                    </Button>
                  </Link>
                </div>
              </Card>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Resume Score",
                    val: `${dash.metrics.resume_score}/100`,
                    sub: user?.resume_filename || "Upload PDF/DOCX to audit",
                    icon: Gauge,
                    accent: "text-emerald-300",
                  },
                  {
                    label: "Active Applications",
                    val: dash.metrics.applications_total,
                    sub: `Avg match ${dash.metrics.avg_compatibility}%`,
                    icon: Briefcase,
                    accent: "text-violet-300",
                  },
                  {
                    label: "Scheduled Interviews",
                    val: dash.metrics.interviews_scheduled,
                    sub: interviews[0] ? formatDateTime(interviews[0].scheduled_at) : "None upcoming",
                    icon: Calendar,
                    accent: "text-cyan-300",
                  },
                  {
                    label: "Target Skill Readiness",
                    val: `${dash.metrics.target_readiness}%`,
                    sub: `${dash.skill_gap_preview.missing_skills.length} priority skills left`,
                    icon: TrendingUp,
                    accent: "text-fuchsia-300",
                  },
                ].map((k) => {
                  const Icon = k.icon;
                  return (
                    <Card key={k.label} hover className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-400">{k.label}</span>
                        <Icon className={`h-4 w-4 ${k.accent}`} />
                      </div>
                      <p className="font-display text-2xl font-bold text-white">{k.val}</p>
                      <p className="truncate text-xs text-slate-400">{k.sub}</p>
                    </Card>
                  );
                })}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-semibold text-white">
                        Application Funnel
                      </h2>
                      <p className="text-xs text-slate-400">Live stage counts from MongoDB</p>
                    </div>
                    <Badge tone="cyan">Real Data</Badge>
                  </div>
                  <PipelineBarChart data={dash.charts.pipeline} dataKey="count" xKey="stage" />
                </Card>

                <Card className="lg:col-span-5">
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-semibold text-white">
                        Skills vs Market Demand
                      </h2>
                      <p className="text-xs text-slate-400">Violet: You · Cyan: Market demand</p>
                    </div>
                  </div>
                  <SkillRadarChart data={dash.charts.skill_radar} />
                </Card>
              </div>

              {/* Top Recommendations + Upcoming Interviews */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="space-y-4 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-white">
                      Top AI-Matched Opportunities
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("recommended")}
                      className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="space-y-3">
                    {recs.slice(0, 3).map((job) => {
                      const tone = getScoreTone(job.compatibility_score || 0);
                      return (
                        <div
                          key={job.id}
                          onClick={() => setSelectedJob(job)}
                          className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5 transition hover:border-violet-400/40"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">{job.title}</p>
                            <p className="text-xs text-slate-400">
                              {job.company} · {job.location} ({job.work_mode})
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${tone.bg} ${tone.border} ${tone.text}`}
                          >
                            {job.compatibility_score}% Match
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <Card className="space-y-4 lg:col-span-5">
                  <h2 className="font-display text-base font-semibold text-white">
                    Upcoming Interviews
                  </h2>
                  {interviews.length === 0 ? (
                    <p className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-xs text-slate-400">
                      No interviews scheduled yet. Apply to top-matched roles to enter recruiter pipelines.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {interviews.map((iv) => (
                        <div
                          key={iv.id}
                          className="space-y-2 rounded-xl border border-cyan-500/25 bg-cyan-500/[0.06] p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-white">{iv.job_title}</p>
                            <Badge tone="cyan" className="capitalize">
                              {iv.interview_type.replace("_", " ")}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-300">
                            {iv.company} · With {iv.recruiter_name}
                          </p>
                          <div className="flex items-center justify-between pt-1 text-xs">
                            <span className="font-mono text-cyan-300">
                              {formatDateTime(iv.scheduled_at)} ({iv.duration_minutes}m)
                            </span>
                            <a
                              href={iv.meeting_link}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-violet-300 hover:underline"
                            >
                              Join Room →
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            </>
          )}

          {activeTab === "recommended" && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {recs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onSelect={setSelectedJob}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}

          {activeTab === "applications" && (
            <div className="space-y-4">
              {applications.length === 0 ? (
                <EmptyState
                  icon={<Briefcase className="h-5 w-5" />}
                  title="No applications submitted yet"
                  description="Explore personalized recommendations and apply with one click."
                  action={
                    <Button variant="primary" onClick={() => setTab("recommended")}>
                      Explore Recommended Jobs
                    </Button>
                  }
                />
              ) : (
                applications.map((app) => {
                  const tone = getScoreTone(app.compatibility_score);
                  return (
                    <Card key={app.id} className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-semibold text-white">
                              {app.job_title}
                            </h3>
                            <StatusBadge status={app.status} />
                          </div>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {app.company} · Applied {formatRelativeDate(app.created_at)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${tone.bg} ${tone.border} ${tone.text}`}
                          >
                            {app.compatibility_score}% Match
                          </span>
                          {app.status !== "withdrawn" && app.status !== "offer" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void handleWithdraw(app.id)}
                            >
                              Withdraw
                            </Button>
                          )}
                        </div>
                      </div>

                      {app.recruiter_note && (
                        <p className="rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2 text-xs text-slate-300">
                          <strong className="text-cyan-300">Recruiter note:</strong> {app.recruiter_note}
                        </p>
                      )}

                      {app.interview && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2.5 text-xs">
                          <span className="text-cyan-100">
                            Interview scheduled: <strong>{formatDateTime(app.interview.scheduled_at)}</strong> ({app.interview.interview_type.replace("_", " ")})
                          </span>
                          <a
                            href={app.interview.meeting_link}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-cyan-300 hover:underline"
                          >
                            Open Meeting Link →
                          </a>
                        </div>
                      )}
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "ai-lab" && <ResumeAnalyzerPanel onUpdated={() => void loadAll()} />}

          {activeTab === "skill-gap" && <SkillGapPanel jobs={recs} />}

          {activeTab === "copilot" && <CareerAssistant />}

          {activeTab === "saved" &&
            (savedJobs.length === 0 ? (
              <EmptyState
                icon={<Bookmark className="h-5 w-5" />}
                title="No saved jobs yet"
                description="Bookmark roles from the Job Explorer or Recommendations tab to compare them here."
                action={
                  <Button variant="primary" onClick={() => setTab("recommended")}>
                    Browse Recommendations
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {savedJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    onSelect={setSelectedJob}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>
            ))}
        </motion.div>
      )}

      <JobDetailModal
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onApplied={() => void loadAll()}
      />
    </DashboardShell>
  );
}
