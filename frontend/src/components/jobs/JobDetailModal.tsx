import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  DollarSign,
  MapPin,
  Send,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { api } from "../../lib/api";
import { formatSalary, getScoreTone } from "../../lib/utils";
import type { CompatibilityResult, Job } from "../../types";
import { Badge, EngineBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";

interface JobDetailModalProps {
  job: Job | null;
  onClose: () => void;
  onApplied?: (jobId: string) => void;
}

export function JobDetailModal({ job, onClose, onApplied }: JobDetailModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [coverNote, setCoverNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [compatibility, setCompatibility] = useState<CompatibilityResult | null>(null);
  const [loadingComp, setLoadingComp] = useState(false);

  useEffect(() => {
    setCoverNote("");
    setCompatibility(null);
    if (!job || !user || user.role !== "student") return;

    const loadComp = async () => {
      setLoadingComp(true);
      try {
        const res = await api.post<{ compatibility: CompatibilityResult }>("/api/ai/compatibility", {
          job_id: job.id,
        });
        setCompatibility(res.compatibility);
      } catch {
        // fallback if unauthenticated or transient error
      } finally {
        setLoadingComp(false);
      }
    };
    void loadComp();
  }, [job, user]);

  if (!job) return null;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onClose();
      navigate("/auth");
      return;
    }
    if (user.role !== "student") {
      toast("Switch to a student account to submit job applications.", "info");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/api/applications", {
        job_id: job.id,
        cover_note: coverNote,
      });
      toast(`Applied to ${job.title}`, "success", `${job.company} has received your profile & AI match breakdown.`);
      onApplied?.(job.id);
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not submit application", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const tone = compatibility ? getScoreTone(compatibility.score) : null;

  return (
    <Modal
      open={Boolean(job)}
      onClose={onClose}
      title={job.title}
      subtitle={`${job.company} · ${job.department} · ${job.location}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2.5 py-1">
            <Building2 className="h-3.5 w-3.5 text-cyan-300" />
            {job.company}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2.5 py-1 capitalize">
            <Briefcase className="h-3.5 w-3.5 text-violet-300" />
            {job.work_mode} · {job.job_type} · {job.experience_level}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2.5 py-1 font-mono">
            <DollarSign className="h-3.5 w-3.5 text-emerald-300" />
            {formatSalary(job.salary_min, job.salary_max, job.currency)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2.5 py-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {job.location}
          </span>
        </div>

        {/* Live AI Compatibility Panel for Students */}
        {user?.role === "student" && (
          <div className="rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-950/35 via-slate-900/70 to-cyan-950/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-300" />
                <h2 className="font-display text-sm font-semibold text-white">
                  Live AI Compatibility Analysis
                </h2>
              </div>
              {compatibility && <EngineBadge engine={compatibility.engine} />}
            </div>

            {loadingComp ? (
              <p className="mt-3 text-xs text-slate-400">Computing skill graph & TF-IDF match...</p>
            ) : compatibility && tone ? (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap items-center gap-4">
                  <div className={`rounded-xl border px-3 py-2 ${tone.bg} ${tone.border}`}>
                    <span className={`font-display text-2xl font-bold ${tone.text}`}>
                      {compatibility.score}%
                    </span>
                    <span className="ml-2 text-xs font-medium text-slate-200">
                      {compatibility.verdict}
                    </span>
                  </div>
                  <p className="flex-1 text-xs leading-relaxed text-slate-300">
                    {compatibility.explanation}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-slate-900/70 p-2">
                    <span className="text-slate-400">Core Skills</span>
                    <p className="font-mono font-semibold text-white">
                      {compatibility.breakdown.core_skills_pct}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-900/70 p-2">
                    <span className="text-slate-400">Semantic Fit</span>
                    <p className="font-mono font-semibold text-white">
                      {compatibility.breakdown.semantic_alignment_pct}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-900/70 p-2">
                    <span className="text-slate-400">Experience</span>
                    <p className="font-mono font-semibold text-white">
                      {compatibility.breakdown.experience_fit_pct}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-900/70 p-2">
                    <span className="text-slate-400">Work Mode</span>
                    <p className="font-mono font-semibold text-white">
                      {compatibility.breakdown.work_mode_fit_pct}%
                    </p>
                  </div>
                </div>
                {compatibility.missing_skills.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-400">Gaps to bridge:</span>
                    {compatibility.missing_skills.map((m) => (
                      <Badge key={m} tone="amber">
                        {m}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white">Role Overview</h3>
          <p className="text-sm leading-relaxed text-slate-300">{job.description}</p>
        </div>

        {job.requirements.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-white">Key Requirements</h3>
            <ul className="space-y-1.5 text-sm text-slate-300">
              {job.requirements.map((req, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white">Required & Preferred Stack</h3>
          <div className="flex flex-wrap gap-1.5">
            {job.skills.map((s) => (
              <Badge key={s} tone="violet">
                {s}
              </Badge>
            ))}
            {job.nice_to_have_skills.map((s) => (
              <Badge key={s} tone="neutral">
                {s} (Nice to have)
              </Badge>
            ))}
          </div>
        </div>

        {job.has_applied ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm font-medium text-emerald-200">
            <CheckCircle2 className="h-4 w-4" />
            You have already applied to this role. Track updates in your Student Dashboard.
          </div>
        ) : (
          <form onSubmit={handleApply} className="space-y-3 border-t border-slate-800/80 pt-4">
            <label htmlFor="cover-note" className="block text-sm font-medium text-slate-200">
              Tailored Note to Hiring Team (Optional)
            </label>
            <textarea
              id="cover-note"
              rows={3}
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Highlight a relevant system you shipped or measurable impact..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={submitting}
                icon={<Send className="h-4 w-4" />}
              >
                {user ? "Submit Application" : "Sign In to Apply"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
