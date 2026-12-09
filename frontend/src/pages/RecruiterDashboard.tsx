import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  LayoutDashboard,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { formatDateTime, formatSalary, getScoreTone } from "../lib/utils";
import type {
  Application,
  ApplicationStatus,
  ExperienceLevel,
  Interview,
  Job,
  JobType,
  User,
  WorkMode,
} from "../types";
import { PipelineBarChart } from "../components/charts/AnalyticsCharts";
import { DashboardShell, type NavTabItem } from "../components/layout/DashboardShell";
import { Badge, StatusBadge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Modal } from "../components/ui/Modal";
import { DashboardSkeleton } from "../components/ui/Skeleton";

interface RecruiterDashData {
  metrics: {
    active_jobs: number;
    total_jobs: number;
    total_applicants: number;
    shortlisted_count: number;
    interviews_scheduled: number;
    offers_extended: number;
    avg_candidate_match: number;
    verification_status: string;
    unread_notifications: number;
  };
  charts: {
    hiring_funnel: { stage: string; candidates: number }[];
    job_performance: { job: string; applicants: number; views: number }[];
  };
}

export function RecruiterDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const [dash, setDash] = useState<RecruiterDashData | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [candidates, setCandidates] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [appStatusFilter, setAppStatusFilter] = useState("all");
  const [appJobFilter, setAppJobFilter] = useState("all");
  const [candQuery, setCandQuery] = useState("");
  const [candBenchmarkJobId, setCandBenchmarkJobId] = useState("");

  // Create Job Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobLocation, setJobLocation] = useState("Remote");
  const [workMode, setWorkMode] = useState<WorkMode>("remote");
  const [jobType, setJobType] = useState<JobType>("full-time");
  const [expLevel, setExpLevel] = useState<ExperienceLevel>("mid");
  const [salaryMin, setSalaryMin] = useState("120000");
  const [salaryMax, setSalaryMax] = useState("165000");
  const [department, setDepartment] = useState("Engineering");
  const [skillsCsv, setSkillsCsv] = useState("React, TypeScript, Python, FastAPI, MongoDB");
  const [reqsText, setReqsText] = useState("3+ years building full-stack products\nStrong API and database design");
  const [jobDesc, setJobDesc] = useState("");
  const [creatingJob, setCreatingJob] = useState(false);

  // Schedule Interview Modal
  const [scheduleApp, setScheduleApp] = useState<Application | null>(null);
  const [ivDate, setIvDate] = useState("");
  const [ivDuration, setIvDuration] = useState("45");
  const [ivType, setIvType] = useState<"technical" | "behavioral" | "system_design" | "hr_screen">("technical");
  const [ivLink, setIvLink] = useState("https://meet.careerconnect.ai/session-room");
  const [ivNotes, setIvNotes] = useState("");
  const [scheduling, setScheduling] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, jRes, aRes] = await Promise.all([
        api.get<RecruiterDashData>("/api/dashboard/recruiter"),
        api.get<{ jobs: Job[] }>("/api/jobs/recruiter/mine"),
        api.get<{ applications: Application[]; interviews: Interview[] }>("/api/applications/recruiter"),
      ]);
      setDash(dRes);
      setJobs(jRes.jobs);
      setApplications(aRes.applications);
      setInterviews(aRes.interviews);
      if (jRes.jobs.length > 0 && !candBenchmarkJobId) {
        setCandBenchmarkJobId(jRes.jobs[0].id);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load recruiter workspace", "error");
    } finally {
      setLoading(false);
    }
  }, [toast, candBenchmarkJobId]);

  const searchCandidates = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (candQuery.trim()) params.set("q", candQuery.trim());
      if (candBenchmarkJobId) params.set("job_id", candBenchmarkJobId);
      const res = await api.get<{ candidates: User[] }>(
        `/api/applications/candidates/search?${params.toString()}`
      );
      setCandidates(res.candidates);
    } catch {
      // ignore
    }
  }, [candQuery, candBenchmarkJobId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (activeTab === "candidates") {
      const t = window.setTimeout(() => void searchCandidates(), 180);
      return () => window.clearTimeout(t);
    }
  }, [activeTab, searchCandidates]);

  const setTab = (id: string) => setSearchParams({ tab: id });

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingJob(true);
    try {
      await api.post("/api/jobs", {
        title: jobTitle,
        company: user?.company_name || "Your Company",
        location: jobLocation,
        work_mode: workMode,
        job_type: jobType,
        experience_level: expLevel,
        salary_min: Number(salaryMin),
        salary_max: Number(salaryMax),
        department,
        description: jobDesc,
        skills: skillsCsv.split(",").map((s) => s.trim()).filter(Boolean),
        requirements: reqsText.split("\n").map((s) => s.trim()).filter(Boolean),
      });
      toast("Job listing published", "success");
      setCreateModalOpen(false);
      setJobTitle("");
      setJobDesc("");
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not create job", "error");
    } finally {
      setCreatingJob(false);
    }
  };

  const handleToggleJobStatus = async (job: Job) => {
    const nextStatus = job.status === "active" ? "paused" : "active";
    try {
      await api.put(`/api/jobs/${job.id}`, { status: nextStatus });
      toast(`Listing marked ${nextStatus}`, "success");
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to update job", "error");
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      await api.delete(`/api/jobs/${jobId}`);
      toast("Job listing deleted", "info");
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to delete job", "error");
    }
  };

  const handleStageChange = async (appId: string, status: ApplicationStatus) => {
    try {
      await api.patch(`/api/applications/${appId}/status`, { status });
      toast(`Candidate moved to ${status}`, "success");
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update candidate stage", "error");
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleApp) return;
    setScheduling(true);
    try {
      await api.post("/api/applications/interviews", {
        application_id: scheduleApp.id,
        scheduled_at: ivDate || new Date(Date.now() + 86400000 * 2).toISOString(),
        duration_minutes: Number(ivDuration) || 45,
        interview_type: ivType,
        meeting_link: ivLink,
        notes: ivNotes,
      });
      toast("Interview scheduled & candidate notified", "success");
      setScheduleApp(null);
      setIvNotes("");
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to schedule interview", "error");
    } finally {
      setScheduling(false);
    }
  };

  const filteredApps = applications.filter((a) => {
    if (appStatusFilter !== "all" && a.status !== appStatusFilter) return false;
    if (appJobFilter !== "all" && a.job_id !== appJobFilter) return false;
    return true;
  });

  const tabs: NavTabItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "jobs", label: "Job Listings", icon: <Briefcase className="h-4 w-4" />, badge: jobs.length },
    { id: "applicants", label: "Applicant Pipeline", icon: <Users className="h-4 w-4" />, badge: applications.length },
    { id: "candidates", label: "Candidate Search", icon: <Search className="h-4 w-4" /> },
    { id: "interviews", label: "Interviews", icon: <Calendar className="h-4 w-4" />, badge: interviews.length },
  ];

  return (
    <DashboardShell
      title={`${user?.company_name || "Recruiter"} Hiring Hub`}
      subtitle={`Signed in as ${user?.name} · Verification: ${user?.verification_status || "pending"}`}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setTab}
      actions={
        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setCreateModalOpen(true)}
        >
          Post Job
        </Button>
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
          {user?.verification_status !== "verified" && (
            <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              Employer verification is currently <strong>{user?.verification_status}</strong>. New
              job postings enter the Admin moderation queue until verified.
            </div>
          )}

          {activeTab === "overview" && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Active Job Listings", val: dash.metrics.active_jobs, sub: `${dash.metrics.total_jobs} total roles` },
                  { label: "Total Applicants", val: dash.metrics.total_applicants, sub: `Avg AI match ${dash.metrics.avg_candidate_match}%` },
                  { label: "Shortlisted & Interviewing", val: dash.metrics.shortlisted_count, sub: `${dash.metrics.interviews_scheduled} interviews booked` },
                  { label: "Offers Extended", val: dash.metrics.offers_extended, sub: `Status: ${dash.metrics.verification_status}` },
                ].map((k) => (
                  <Card key={k.label} hover className="space-y-1.5">
                    <p className="text-xs text-slate-400">{k.label}</p>
                    <p className="font-display text-2xl font-bold text-white">{k.val}</p>
                    <p className="text-xs text-slate-400">{k.sub}</p>
                  </Card>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-white">
                      Hiring Pipeline Funnel
                    </h2>
                    <Badge tone="violet">Live Counts</Badge>
                  </div>
                  <PipelineBarChart data={dash.charts.hiring_funnel} dataKey="candidates" xKey="stage" />
                </Card>

                <Card>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-white">
                      Applicants per Role
                    </h2>
                    <Badge tone="cyan">Portfolio Demand</Badge>
                  </div>
                  <PipelineBarChart
                    data={dash.charts.job_performance}
                    dataKey="applicants"
                    xKey="job"
                    color="#22d3ee"
                  />
                </Card>
              </div>
            </>
          )}

          {activeTab === "jobs" && (
            <div className="space-y-4">
              {jobs.length === 0 ? (
                <EmptyState
                  icon={<Briefcase className="h-5 w-5" />}
                  title="No job listings yet"
                  description="Publish your first opening to start receiving AI-ranked candidates."
                  action={
                    <Button variant="primary" onClick={() => setCreateModalOpen(true)}>
                      Create Job Listing
                    </Button>
                  }
                />
              ) : (
                jobs.map((job) => (
                  <Card key={job.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-semibold text-white">{job.title}</h3>
                        <StatusBadge status={job.status} />
                        <StatusBadge status={job.moderation_status} />
                      </div>
                      <p className="text-xs text-slate-400">
                        {job.location} · {job.work_mode} · {formatSalary(job.salary_min, job.salary_max, job.currency)} ·{" "}
                        <strong className="text-slate-200">{job.applicants_count}</strong> applicants
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {job.skills.map((s) => (
                          <Badge key={s} tone="neutral">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleToggleJobStatus(job)}
                      >
                        {job.status === "active" ? "Pause" : "Activate"}
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => void handleDeleteJob(job.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {activeTab === "applicants" && (
            <div className="space-y-5">
              <Card className="flex flex-wrap items-center gap-3">
                <select
                  value={appJobFilter}
                  onChange={(e) => setAppJobFilter(e.target.value)}
                  className="h-10 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white"
                >
                  <option value="all">All Roles</option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </select>
                <select
                  value={appStatusFilter}
                  onChange={(e) => setAppStatusFilter(e.target.value)}
                  className="h-10 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white"
                >
                  <option value="all">All Stages</option>
                  <option value="applied">Applied</option>
                  <option value="reviewing">Reviewing</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="interview">Interview</option>
                  <option value="offer">Offer</option>
                  <option value="rejected">Rejected</option>
                </select>
                <span className="text-xs text-slate-400">
                  Sorted by AI compatibility ({filteredApps.length} candidates)
                </span>
              </Card>

              {filteredApps.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="No applicants match these filters"
                  description="Adjust the role or stage filter to inspect other candidates."
                />
              ) : (
                filteredApps.map((app) => {
                  const tone = getScoreTone(app.compatibility_score);
                  return (
                    <Card key={app.id} className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-semibold text-white">
                              {app.student_name}
                            </h3>
                            <StatusBadge status={app.status} />
                            <span
                              className={`rounded-lg border px-2 py-0.5 font-mono text-xs font-semibold ${tone.bg} ${tone.border} ${tone.text}`}
                            >
                              {app.compatibility_score}% Match
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {app.student_headline || app.student_email} · Applied for{" "}
                            <strong className="text-cyan-300">{app.job_title}</strong>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={app.status}
                            onChange={(e) =>
                              void handleStageChange(app.id, e.target.value as ApplicationStatus)
                            }
                            aria-label={`Change stage for ${app.student_name}`}
                            className="h-9 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs text-white"
                          >
                            <option value="applied">Applied</option>
                            <option value="reviewing">Reviewing</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="interview">Interview</option>
                            <option value="offer">Offer</option>
                            <option value="rejected">Rejected</option>
                          </select>

                          <Button
                            variant="cyan"
                            size="sm"
                            icon={<Calendar className="h-3.5 w-3.5" />}
                            onClick={() => setScheduleApp(app)}
                          >
                            Schedule Interview
                          </Button>
                        </div>
                      </div>

                      {app.cover_note && (
                        <p className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 text-xs text-slate-300">
                          "{app.cover_note}"
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="text-slate-400">Matched skills:</span>
                        {app.matched_skills.map((s) => (
                          <Badge key={s} tone="emerald">
                            {s}
                          </Badge>
                        ))}
                        {app.missing_skills.slice(0, 3).map((s) => (
                          <Badge key={s} tone="amber">
                            Missing: {s}
                          </Badge>
                        ))}
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "candidates" && (
            <div className="space-y-5">
              <Card className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="relative md:col-span-7">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={candQuery}
                    onChange={(e) => setCandQuery(e.target.value)}
                    placeholder="Search candidates by skill (PyTorch, React, FastAPI), name, or target role..."
                    className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
                  />
                </div>
                <select
                  value={candBenchmarkJobId}
                  onChange={(e) => setCandBenchmarkJobId(e.target.value)}
                  className="h-10 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white md:col-span-5"
                >
                  <option value="">Rank by Resume Score</option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      Rank AI Fit for: {j.title}
                    </option>
                  ))}
                </select>
              </Card>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {candidates.map((cand) => {
                  const score = cand.job_match_score ?? cand.resume_score ?? 0;
                  const tone = getScoreTone(score);
                  return (
                    <Card key={cand.id} hover className="flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-semibold text-white">
                              {cand.name}
                            </h3>
                            <p className="text-xs text-slate-400">{cand.headline}</p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-xs font-semibold ${tone.bg} ${tone.border} ${tone.text}`}
                          >
                            <Sparkles className="h-3 w-3" />
                            {score}%
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs text-slate-300">{cand.bio}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(cand.skills || []).slice(0, 6).map((s) => (
                            <Badge
                              key={s}
                              tone={cand.matched_skills?.includes(s) ? "emerald" : "neutral"}
                            >
                              {s}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                        <span>{cand.location}</span>
                        <span>Resume: {cand.resume_score || 0}/100</span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "interviews" &&
            (interviews.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-5 w-5" />}
                title="No interviews scheduled yet"
                description="Use the Applicant Pipeline tab to book technical or behavioral interviews."
                action={
                  <Button variant="primary" onClick={() => setTab("applicants")}>
                    Open Applicant Pipeline
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {interviews.map((iv) => (
                  <Card key={iv.id} className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-semibold text-white">
                        {iv.student_name}
                      </h3>
                      <Badge tone="cyan" className="capitalize">
                        {iv.interview_type.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400">{iv.job_title}</p>
                    <p className="font-mono text-xs text-cyan-300">
                      {formatDateTime(iv.scheduled_at)} · {iv.duration_minutes} mins
                    </p>
                    {iv.notes && <p className="text-xs text-slate-300">{iv.notes}</p>}
                    <a
                      href={iv.meeting_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:underline"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Launch Interview Room →
                    </a>
                  </Card>
                ))}
              </div>
            ))}
        </motion.div>
      )}

      {/* Post New Job Modal */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Publish New Role"
        subtitle={`Posting under ${user?.company_name || "Your Organization"}`}
      >
        <form onSubmit={handleCreateJob} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Job Title</label>
              <input
                type="text"
                required
                minLength={3}
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Senior AI Platform Engineer"
                className="cc-input h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Department</label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Location</label>
              <input
                type="text"
                required
                value={jobLocation}
                onChange={(e) => setJobLocation(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-sm text-white"
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Type</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value as JobType)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-sm text-white"
              >
                <option value="full-time">Full-time</option>
                <option value="internship">Internship</option>
                <option value="contract">Contract</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Level</label>
              <select
                value={expLevel}
                onChange={(e) => setExpLevel(e.target.value as ExperienceLevel)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-sm text-white"
              >
                <option value="entry">Entry</option>
                <option value="mid">Mid</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Min Salary (USD)</label>
              <input
                type="number"
                required
                min="0"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Max Salary (USD)</label>
              <input
                type="number"
                required
                min="0"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Required Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsCsv}
              onChange={(e) => setSkillsCsv(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Role Description (min 30 chars)
            </label>
            <textarea
              rows={3}
              required
              minLength={30}
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              placeholder="Describe team mission, architecture ownership, and impact..."
              className="cc-input w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Key Requirements (one per line)
            </label>
            <textarea
              rows={2}
              value={reqsText}
              onChange={(e) => setReqsText(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={creatingJob}>
              Publish Listing
            </Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Interview Modal */}
      <Modal
        open={Boolean(scheduleApp)}
        onClose={() => setScheduleApp(null)}
        title={`Schedule Interview — ${scheduleApp?.student_name || ""}`}
        subtitle={scheduleApp?.job_title}
      >
        <form onSubmit={handleScheduleInterview} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Date & Time</label>
              <input
                type="datetime-local"
                required
                value={ivDate}
                onChange={(e) => setIvDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Interview Type</label>
              <select
                value={ivType}
                onChange={(e) =>
                  setIvType(
                    e.target.value as "technical" | "behavioral" | "system_design" | "hr_screen"
                  )
                }
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
              >
                <option value="technical">Technical Screen</option>
                <option value="system_design">System Design</option>
                <option value="behavioral">Behavioral</option>
                <option value="hr_screen">Recruiter / HR Screen</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Duration (mins)</label>
              <input
                type="number"
                min="15"
                max="180"
                value={ivDuration}
                onChange={(e) => setIvDuration(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-300">Meeting Link</label>
              <input
                type="url"
                required
                value={ivLink}
                onChange={(e) => setIvLink(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Agenda / Candidate Notes
            </label>
            <textarea
              rows={3}
              value={ivNotes}
              onChange={(e) => setIvNotes(e.target.value)}
              placeholder="Topics to cover, system architecture walkthrough..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setScheduleApp(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="cyan" loading={scheduling}>
              Confirm Interview
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
