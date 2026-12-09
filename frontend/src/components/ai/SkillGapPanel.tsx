import { useCallback, useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Clock, Compass, Layers } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { api } from "../../lib/api";
import { getScoreTone } from "../../lib/utils";
import type { Job, SkillGapResult } from "../../types";
import { Badge, EngineBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

const ROLE_OPTIONS = [
  "Full-Stack Engineer",
  "AI / ML Engineer",
  "Backend & Distributed Systems Engineer",
  "Frontend & Design Engineer",
  "Data Scientist",
  "Cloud & DevOps Engineer",
  "Product Manager",
];

export function SkillGapPanel({ jobs = [] }: { jobs?: Job[] }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [targetRole, setTargetRole] = useState(user?.target_role || "Full-Stack Engineer");
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [result, setResult] = useState<SkillGapResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runAnalysis = useCallback(
    async (roleOverride?: string, jobOverride?: string) => {
      setLoading(true);
      try {
        const res = await api.post<SkillGapResult>("/api/ai/skill-gap", {
          target_role: jobOverride ? undefined : roleOverride ?? targetRole,
          job_id: jobOverride || undefined,
        });
        setResult(res);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Could not compute skill gap", "error");
      } finally {
        setLoading(false);
      }
    },
    [targetRole, toast]
  );

  useEffect(() => {
    void runAnalysis();
  }, [runAnalysis]);

  const tone = result ? getScoreTone(result.readiness_score) : null;

  return (
    <div className="space-y-6">
      <Card className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="gap-role" className="mb-1.5 block text-xs font-medium text-slate-300">
              Target Career Track
            </label>
            <select
              id="gap-role"
              value={targetRole}
              onChange={(e) => {
                setSelectedJobId("");
                setTargetRole(e.target.value);
                void runAnalysis(e.target.value, "");
              }}
              className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="gap-job" className="mb-1.5 block text-xs font-medium text-slate-300">
              Or Benchmark Against a Live Job Opening
            </label>
            <select
              id="gap-job"
              value={selectedJobId}
              onChange={(e) => {
                const jid = e.target.value;
                setSelectedJobId(jid);
                void runAnalysis(targetRole, jid);
              }}
              className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
            >
              <option value="">-- Use Career Track Benchmark --</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} @ {j.company}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Button
          variant="secondary"
          loading={loading}
          onClick={() => void runAnalysis(targetRole, selectedJobId)}
          icon={<Compass className="h-4 w-4" />}
        >
          Refresh Roadmap
        </Button>
      </Card>

      {result && tone && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="space-y-5 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-white">
                {result.target_role}
              </h3>
              <EngineBadge engine={result.engine} />
            </div>

            <div className="flex items-center gap-4">
              <div className={`rounded-2xl border px-4 py-3 ${tone.bg} ${tone.border}`}>
                <p className={`font-display text-3xl font-bold ${tone.text}`}>
                  {result.readiness_score}%
                </p>
                <p className="text-[11px] text-slate-300">Readiness</p>
              </div>
              <div className="space-y-1 text-xs">
                <p className="text-slate-400">Market Benchmark</p>
                <p className="font-mono text-sm font-semibold text-white">{result.salary_benchmark}</p>
                <p className="text-slate-300">{result.coach_summary}</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-800/80 pt-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Verified Strengths ({result.matched_skills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.matched_skills.length > 0 ? (
                    result.matched_skills.map((s) => (
                      <Badge key={s} tone="emerald">
                        <CheckCircle2 className="h-3 w-3" />
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">Add matching skills to your profile.</span>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Priority Skill Gaps ({result.missing_skills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.missing_skills.length > 0 ? (
                    result.missing_skills.map((s) => (
                      <Badge key={s} tone="amber">
                        {s}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-emerald-300">All core skills covered!</span>
                  )}
                </div>
              </div>
            </div>
          </Card>

          <Card className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-violet-300" />
                <h3 className="font-display text-base font-semibold text-white">
                  Personalized Upskilling Roadmap
                </h3>
              </div>
              <span className="text-xs text-slate-400">
                {result.roadmap.reduce((acc, r) => acc + r.estimated_hours, 0)} est. study hours
              </span>
            </div>

            {result.roadmap.length === 0 ? (
              <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                You already satisfy every core and differentiator skill for this benchmark. Focus on
                mock system-design interviews and shipping measurable case studies.
              </p>
            ) : (
              <div className="space-y-3">
                {result.roadmap.map((step) => (
                  <div
                    key={step.skill}
                    className="flex flex-col gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-500/20 font-mono text-xs font-bold text-violet-200">
                          {step.priority}
                        </span>
                        <span className="font-display text-sm font-semibold text-white">
                          {step.skill}
                        </span>
                        <Badge tone={step.tier === "Core Requirement" ? "violet" : "cyan"}>
                          {step.tier}
                        </Badge>
                      </div>
                      <p className="flex items-start gap-1.5 pl-8 text-xs text-slate-300">
                        <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-cyan-400" />
                        {step.action_plan}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 self-start rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-mono text-slate-300 sm:self-center">
                      <Clock className="h-3 w-3 text-cyan-400" />
                      {step.estimated_hours}h
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
