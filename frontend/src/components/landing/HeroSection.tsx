import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, MapPin, Search, Sparkles, TrendingUp } from "lucide-react";
import { api } from "../../lib/api";
import type { Job } from "../../types";
import { CareerNetwork3D } from "../three/CareerNetwork3D";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";

interface PublicStats {
  active_jobs: number;
  verified_employers: number;
  candidates: number;
  applications_processed: number;
}

export function HeroSection({ stats }: { stats: PublicStats | null }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [previewJobs, setPreviewJobs] = useState<Job[]>([]);

  useEffect(() => {
    if (!query.trim()) {
      setPreviewJobs([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.get<{ jobs: Job[] }>(
          `/api/jobs?q=${encodeURIComponent(query.trim())}`
        );
        setPreviewJobs(res.jobs.slice(0, 3));
      } catch {
        setPreviewJobs([]);
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [query]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (location.trim()) params.set("location", location.trim());
    navigate(`/jobs${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-20">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Copy + Interactive Search */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-7 lg:col-span-7"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-medium text-violet-200">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            AI-Powered Recruitment & Career Intelligence Platform
          </div>

          <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
            <span className="text-gradient-brand">Discover Talent.</span>
            <br />
            <span className="text-white">Unlock Opportunities.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            CareerConnect AI replaces keyword guesswork with deep resume parsing, transparent skill-graph
            compatibility scoring, and streamlined recruiter pipelines — built for ambitious builders
            and high-velocity engineering teams.
          </p>

          {/* Interactive Job Search Bar */}
          <div className="relative">
            <form
              onSubmit={handleSearch}
              className="glass-panel flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Try 'React', 'FastAPI', 'PyTorch', or 'Axiom Labs'..."
                  aria-label="Search jobs by skill, role, or company"
                  className="h-11 w-full rounded-xl bg-transparent pl-10 pr-3 text-sm text-white placeholder-slate-400 focus:outline-none"
                />
              </div>
              <div className="hidden h-6 w-px bg-slate-800 sm:block" />
              <div className="relative sm:w-44">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Remote or City"
                  aria-label="Filter location"
                  className="h-11 w-full rounded-xl bg-transparent pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                icon={<ArrowRight className="h-4 w-4" />}
              >
                Explore Roles
              </Button>
            </form>

            {/* Instant Live Dropdown Matches */}
            {previewJobs.length > 0 && (
              <div className="glass-panel absolute left-0 right-0 z-20 mt-2 divide-y divide-slate-800/80 rounded-2xl border border-violet-500/30 bg-[#090D18]/95 p-2 shadow-2xl">
                {previewJobs.map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => navigate(`/jobs?q=${encodeURIComponent(job.title)}`)}
                    className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:bg-white/[0.06]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{job.title}</p>
                      <p className="text-xs text-slate-400">
                        {job.company} · {job.location} ({job.work_mode})
                      </p>
                    </div>
                    <Badge tone="cyan">{job.skills.slice(0, 2).join(" · ")}</Badge>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="text-xs text-slate-400">Popular tracks:</span>
            {["React", "Python", "LLMs", "FastAPI", "Kubernetes"].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => navigate(`/jobs?q=${encodeURIComponent(tag)}`)}
                className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-violet-400/50 hover:text-white"
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Live Platform Telemetry Strip */}
          <div className="grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-6 sm:grid-cols-4">
            {[
              { label: "Live Openings", value: stats?.active_jobs ?? 9 },
              { label: "Verified Teams", value: stats?.verified_employers ?? 2 },
              { label: "Active Candidates", value: stats?.candidates ?? 3 },
              { label: "Applications Match-Scored", value: stats?.applications_processed ?? 5 },
            ].map((item) => (
              <div key={item.label}>
                <p className="font-display text-2xl font-bold text-white">{item.value}+</p>
                <p className="text-xs text-slate-400">{item.label}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right 3D Constellation Visual */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.12 }}
          className="relative h-[360px] sm:h-[440px] lg:col-span-5 lg:h-[500px]"
        >
          <div className="glass-panel relative h-full w-full overflow-hidden rounded-3xl border border-violet-500/20">
            <CareerNetwork3D />

            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/60 bg-[#05070D]/80 px-4 py-3 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                <div>
                  <p className="text-xs font-semibold text-white">Semantic Talent Graph</p>
                  <p className="text-[11px] text-slate-400">60+ Skills · TF-IDF + LLM Scoring</p>
                </div>
              </div>
              <Badge tone="emerald">94% Top Match Precision</Badge>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
