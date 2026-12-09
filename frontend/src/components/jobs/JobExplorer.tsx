import { useCallback, useEffect, useState } from "react";
import { Filter, RotateCcw, Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { api } from "../../lib/api";
import type { Job } from "../../types";
import { Button } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { Skeleton } from "../ui/Skeleton";
import { JobCard } from "./JobCard";
import { JobDetailModal } from "./JobDetailModal";

interface JobExplorerProps {
  initialQuery?: string;
}

export function JobExplorer({ initialQuery = "" }: JobExplorerProps) {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(initialQuery);
  const [workMode, setWorkMode] = useState("all");
  const [jobType, setJobType] = useState("all");
  const [expLevel, setExpLevel] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (workMode !== "all") params.set("work_mode", workMode);
      if (jobType !== "all") params.set("job_type", jobType);
      if (expLevel !== "all") params.set("experience_level", expLevel);
      params.set("sort_by", sortBy);
      const res = await api.get<{ jobs: Job[] }>(`/api/jobs?${params.toString()}`);
      setJobs(res.jobs);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load jobs", "error");
    } finally {
      setLoading(false);
    }
  }, [q, workMode, jobType, expLevel, sortBy, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchJobs();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchJobs]);

  const handleToggleSave = async (jobId: string) => {
    if (!user) {
      toast("Sign in to save jobs to your shortlist.", "info");
      return;
    }
    setSavingId(jobId);
    try {
      const res = await api.post<{ is_saved: boolean }>(`/api/jobs/${jobId}/save`);
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, is_saved: res.is_saved } : j)));
      await refreshUser();
      toast(res.is_saved ? "Job saved to shortlist" : "Removed from saved jobs", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update saved state", "error");
    } finally {
      setSavingId(null);
    }
  };

  const resetFilters = () => {
    setQ("");
    setWorkMode("all");
    setJobType("all");
    setExpLevel("all");
    setSortBy("newest");
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title, skill (React, PyTorch), or company..."
              aria-label="Search jobs"
              className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <select
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
            aria-label="Filter by work mode"
            className="h-10 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-slate-200 focus:border-violet-400 focus:outline-none md:col-span-2"
          >
            <option value="all">All Work Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">Onsite</option>
          </select>

          <select
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            aria-label="Filter by job type"
            className="h-10 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-slate-200 focus:border-violet-400 focus:outline-none md:col-span-2"
          >
            <option value="all">All Types</option>
            <option value="full-time">Full-time</option>
            <option value="internship">Internship</option>
            <option value="contract">Contract</option>
          </select>

          <select
            value={expLevel}
            onChange={(e) => setExpLevel(e.target.value)}
            aria-label="Filter by experience level"
            className="h-10 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-slate-200 focus:border-violet-400 focus:outline-none md:col-span-2"
          >
            <option value="all">All Levels</option>
            <option value="entry">Entry / Intern</option>
            <option value="mid">Mid-level</option>
            <option value="senior">Senior</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort jobs"
            className="h-10 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-slate-200 focus:border-violet-400 focus:outline-none md:col-span-2"
          >
            <option value="newest">Newest First</option>
            <option value="salary_high">Highest Salary</option>
            {user?.role === "student" && <option value="match_score">AI Match Score</option>}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-violet-400" />
            Showing <strong className="text-white">{jobs.length}</strong> verified opportunities
          </span>
          {(q || workMode !== "all" || jobType !== "all" || expLevel !== "all") && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200"
            >
              <RotateCcw className="h-3 w-3" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 w-full rounded-2xl" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching roles found"
          description="Try clearing a filter or searching broader skills like Python, TypeScript, or AI."
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Clear All Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onSelect={setSelectedJob}
              onToggleSave={handleToggleSave}
              saving={savingId === job.id}
            />
          ))}
        </div>
      )}

      <JobDetailModal
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onApplied={(jobId) => {
          setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, has_applied: true, applicants_count: j.applicants_count + 1 } : j)));
        }}
      />
    </div>
  );
}
