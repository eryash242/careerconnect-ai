import { Bookmark, Briefcase, CheckCircle2, MapPin, Sparkles, Users } from "lucide-react";
import type { Job } from "../../types";
import { formatRelativeDate, formatSalary, getScoreTone } from "../../lib/utils";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

interface JobCardProps {
  job: Job;
  onSelect: (job: Job) => void;
  onToggleSave?: (jobId: string) => void;
  saving?: boolean;
}

export function JobCard({ job, onSelect, onToggleSave, saving }: JobCardProps) {
  const score = job.compatibility_score;
  const tone = score !== null && score !== undefined ? getScoreTone(score) : null;

  return (
    <Card hover className="flex h-full flex-col justify-between gap-4">
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                {job.company}
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs text-slate-400">{formatRelativeDate(job.created_at)}</span>
            </div>
            <h3
              onClick={() => onSelect(job)}
              className="mt-1 cursor-pointer font-display text-lg font-semibold text-white transition hover:text-violet-300"
            >
              {job.title}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {score !== null && score !== undefined && tone && (
              <div
                className={`flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold ${tone.bg} ${tone.border} ${tone.text}`}
                title="AI Compatibility Score"
              >
                <Sparkles className="h-3 w-3" />
                {score}%
              </div>
            )}
            {onToggleSave && (
              <button
                type="button"
                disabled={saving}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(job.id);
                }}
                aria-label={job.is_saved ? "Remove saved job" : "Save job"}
                className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                  job.is_saved
                    ? "border-violet-400/50 bg-violet-500/20 text-violet-200"
                    : "border-slate-700/70 bg-slate-900/70 text-slate-400 hover:border-slate-500 hover:text-white"
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${job.is_saved ? "fill-current" : ""}`} />
              </button>
            )}
          </div>
        </div>

        <p className="line-clamp-2 text-sm leading-relaxed text-slate-300/90">{job.description}</p>

        <div className="flex flex-wrap gap-1.5">
          {job.skills.slice(0, 5).map((s) => {
            const matched = job.matched_skills?.includes(s);
            return (
              <Badge key={s} tone={matched ? "emerald" : "neutral"}>
                {s}
              </Badge>
            );
          })}
          {job.skills.length > 5 && <Badge tone="neutral">+{job.skills.length - 5}</Badge>}
        </div>
      </div>

      <div className="space-y-3 border-t border-slate-800/70 pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-500" />
              {job.location}
            </span>
            <span className="inline-flex items-center gap-1 capitalize">
              <Briefcase className="h-3.5 w-3.5 text-slate-500" />
              {job.work_mode} · {job.job_type}
            </span>
          </div>
          <span className="font-mono font-semibold text-slate-200">
            {formatSalary(job.salary_min, job.salary_max, job.currency)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Users className="h-3.5 w-3.5" />
            {job.applicants_count} applicants
          </span>
          {job.has_applied ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Applied
            </span>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => onSelect(job)}>
              View & Apply
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
