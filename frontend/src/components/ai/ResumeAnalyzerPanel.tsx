import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Sparkles,
  Upload,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { api } from "../../lib/api";
import { getScoreTone } from "../../lib/utils";
import type { ResumeAnalysis } from "../../types";
import { Badge, EngineBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export function ResumeAnalyzerPanel({ onUpdated }: { onUpdated?: () => void }) {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [resumeText, setResumeText] = useState(user?.resume_text || "");
  const [targetRole, setTargetRole] = useState(user?.target_role || "Full-Stack Engineer");
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(user?.resume_analysis || null);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (user?.resume_text && !resumeText) setResumeText(user.resume_text);
    if (user?.resume_analysis && !analysis) setAnalysis(user.resume_analysis);
  }, [user, resumeText, analysis]);

  const handleFileUpload = async (file: File) => {
    setLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      if (targetRole.trim()) form.append("target_role", targetRole.trim());
      const res = await api.post<{
        filename: string;
        extracted_text: string;
        analysis: ResumeAnalysis;
      }>("/api/ai/resume/upload", form);
      setResumeText(res.extracted_text);
      setAnalysis(res.analysis);
      await refreshUser();
      onUpdated?.();
      toast(`Parsed ${res.filename}`, "success", `Resume scored ${res.analysis.overall_score}/100 and skills synced.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to parse resume file", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resumeText.trim().length < 40) {
      toast("Please enter at least 40 characters of resume content.", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ analysis: ResumeAnalysis }>("/api/ai/resume/analyze-text", {
        resume_text: resumeText,
        target_role: targetRole,
      });
      setAnalysis(res.analysis);
      await refreshUser();
      onUpdated?.();
      toast("Resume intelligence updated", "success", `Overall readiness score: ${res.analysis.overall_score}/100`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to analyze resume", "error");
    } finally {
      setLoading(false);
    }
  };

  const score = analysis?.overall_score ?? user?.resume_score ?? 0;
  const tone = getScoreTone(score);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left Input / Upload */}
      <Card className="space-y-5 xl:col-span-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Resume Parser & Audit</h2>
            <p className="text-xs text-slate-400">
              Upload PDF, DOCX, or TXT, or paste text to extract skills and audit ATS readiness.
            </p>
          </div>
          {user?.resume_filename && (
            <Badge tone="cyan" className="shrink-0">
              <FileText className="h-3 w-3" />
              {user.resume_filename}
            </Badge>
          )}
        </div>

        {/* Drag & Drop File Upload */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void handleFileUpload(f);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center transition ${
            dragActive
              ? "border-cyan-400 bg-cyan-500/10"
              : "border-slate-700/80 bg-slate-950/50 hover:border-violet-400/60 hover:bg-violet-500/[0.04]"
          }`}
        >
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFileUpload(f);
            }}
          />
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
            <Upload className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-white">Drop your resume here or click to browse</p>
          <p className="mt-1 text-xs text-slate-400">Supports PDF, DOCX, TXT up to 5 MB</p>
        </label>

        <form onSubmit={handleAnalyzeText} className="space-y-3.5">
          <div>
            <label htmlFor="target-role-input" className="mb-1.5 block text-xs font-medium text-slate-300">
              Target Role Benchmark
            </label>
            <input
              id="target-role-input"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Full-Stack Engineer, AI / ML Engineer"
              className="h-10 w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="resume-text-area" className="mb-1.5 block text-xs font-medium text-slate-300">
              Parsed / Editable Resume Text
            </label>
            <textarea
              id="resume-text-area"
              rows={9}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume sections (Summary, Experience, Projects, Skills, Education)..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 p-3 font-mono text-xs leading-relaxed text-slate-200 placeholder-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            loading={loading}
            className="w-full"
            icon={<Sparkles className="h-4 w-4" />}
          >
            Run Deep Resume Analysis
          </Button>
        </form>
      </Card>

      {/* Right Analysis Report */}
      <Card className="space-y-6 xl:col-span-7">
        {!analysis ? (
          <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
            <Sparkles className="mb-3 h-8 w-8 text-violet-400" />
            <h3 className="font-display text-base font-semibold text-white">
              Ready to evaluate your resume
            </h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400">
              {user?.resume_score
                ? `Your last saved score is ${user.resume_score}/100. Run a fresh analysis to inspect section scores, extracted skills, and tailored improvements.`
                : "Upload a PDF/DOCX or click 'Run Deep Resume Analysis' to inspect your ATS score, skill taxonomy, and impact audit."}
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
              <div className="flex items-center gap-4">
                <div
                  className={`flex h-20 w-20 flex-col items-center justify-center rounded-2xl border ${tone.bg} ${tone.border}`}
                >
                  <span className={`font-display text-2xl font-bold ${tone.text}`}>
                    {analysis.overall_score}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-300">/ 100</span>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-semibold text-white">
                      Resume Intelligence Report
                    </h3>
                    <EngineBadge engine={analysis.engine} />
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{analysis.summary}</p>
                </div>
              </div>
            </div>

            {/* Sub-scores */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Impact & Metrics", val: analysis.sub_scores.impact_metrics },
                { label: "Skill Depth", val: analysis.sub_scores.skill_depth },
                { label: "Structure & ATS", val: analysis.sub_scores.structure_ats },
                { label: "Action Clarity", val: analysis.sub_scores.clarity_action },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-[11px] text-slate-400">{m.label}</p>
                  <p className="mt-1 font-display text-xl font-bold text-white">{m.val}%</p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                      style={{ width: `${m.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Extracted Skills */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white">
                  Extracted Skills ({analysis.extracted_skills.length})
                </h4>
                <span className="text-xs text-slate-400">
                  {analysis.quantified_metrics_count} quantified metrics · {analysis.word_count} words
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {Object.entries(analysis.skills_by_category).map(([cat, list]) => (
                  <div key={cat} className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-3">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                      {cat}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {list.map((s) => (
                        <Badge key={s} tone="violet">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Improvements */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4">
                <h4 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Detected Strengths
                </h4>
                <ul className="space-y-2 text-xs leading-relaxed text-slate-200">
                  {analysis.strengths.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-4">
                <h4 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  High-Leverage Upgrades
                </h4>
                <ul className="space-y-2 text-xs leading-relaxed text-slate-200">
                  {analysis.improvements.map((imp, i) => (
                    <li key={i}>• {imp}</li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
