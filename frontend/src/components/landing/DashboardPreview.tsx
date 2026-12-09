import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, FileCheck2, Sparkles, Users } from "lucide-react";
import { VelocityAreaChart } from "../charts/AnalyticsCharts";
import { Badge } from "../ui/Badge";

const PREVIEW_SERIES = [
  { week: "W1", match: 64 },
  { week: "W2", match: 72 },
  { week: "W3", match: 79 },
  { week: "W4", match: 86 },
  { week: "W5", match: 93 },
];

export function DashboardPreview() {
  const [tab, setTab] = useState<"student" | "recruiter" | "ai">("student");

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
        className="glass-panel overflow-hidden rounded-3xl border border-violet-500/25 p-2 sm:p-3"
      >
        {/* Browser Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#070B14] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
            <span className="ml-2 font-mono text-xs text-slate-400">
              app.careerconnect.ai/workspace
            </span>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
            {[
              { id: "student", label: "Candidate Copilot" },
              { id: "recruiter", label: "Recruiter Pipeline" },
              { id: "ai", label: "Compatibility Engine" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as "student" | "recruiter" | "ai")}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                  tab === item.id
                    ? "bg-violet-600 text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Preview Canvas */}
        <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            {tab === "student" && (
              <>
                <Badge tone="violet">
                  <Sparkles className="h-3 w-3" /> Student Intelligence
                </Badge>
                <h3 className="font-display text-2xl font-bold text-white">
                  Track readiness & match velocity in real time
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  Upload any PDF or DOCX resume to unlock section-level scoring, automated skill
                  extraction, and personalized role compatibility rankings.
                </p>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                    <p className="text-xs text-slate-400">Resume Score</p>
                    <p className="mt-1 font-display text-2xl font-bold text-emerald-300">84 / 100</p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                    <p className="text-xs text-slate-400">Top Role Fit</p>
                    <p className="mt-1 font-display text-2xl font-bold text-cyan-300">93%</p>
                  </div>
                </div>
              </>
            )}

            {tab === "recruiter" && (
              <>
                <Badge tone="cyan">
                  <Users className="h-3 w-3" /> Recruiter Command
                </Badge>
                <h3 className="font-display text-2xl font-bold text-white">
                  Shortlist high-signal engineers in seconds
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  Every applicant is automatically ranked by verified skill overlap and semantic
                  experience fit — schedule interviews directly from the pipeline.
                </p>
                <div className="space-y-2 pt-2">
                  {[
                    { name: "Liam O'Connor", role: "Frontend Design Engineer", score: "96% Offer" },
                    { name: "Aarav Mehta", role: "Applied AI / Full-Stack", score: "93% Interview" },
                    { name: "Maya Lin", role: "ML Engineer — RAG", score: "91% Shortlisted" },
                  ].map((c) => (
                    <div
                      key={c.name}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-white">{c.name}</p>
                        <p className="text-slate-400">{c.role}</p>
                      </div>
                      <Badge tone="emerald">{c.score}</Badge>
                    </div>
                  ))}
                </div>
              </>
            )}

            {tab === "ai" && (
              <>
                <Badge tone="emerald">
                  <FileCheck2 className="h-3 w-3" /> Transparent AI Scoring
                </Badge>
                <h3 className="font-display text-2xl font-bold text-white">
                  Zero black-box guesses. Full factor breakdown.
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  See exact core skill coverage, TF-IDF semantic similarity, experience alignment,
                  and a prioritized learning roadmap for every missing skill.
                </p>
                <ul className="space-y-2 pt-2 text-xs text-slate-200">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Real PDF / DOCX parsing via pypdf & python-docx
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                    Optional Gemini 3.8 Flash + deterministic NLP fallback
                  </li>
                </ul>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800/80 bg-[#050811] p-4 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Candidate Readiness Progression
              </p>
              <Badge tone="violet">Live Telemetry Model</Badge>
            </div>
            <VelocityAreaChart data={PREVIEW_SERIES} dataKey="match" xKey="week" />
          </div>
        </div>
      </motion.div>
    </section>
  );
}
