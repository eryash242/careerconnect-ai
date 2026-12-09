import { motion } from "framer-motion";
import {
  Bot,
  Compass,
  FileSearch,
  Gauge,
  ShieldCheck,
  Users2,
} from "lucide-react";
import { Card } from "../ui/Card";

const FEATURES = [
  {
    icon: FileSearch,
    title: "Real Resume Parsing & Audit",
    desc: "Upload PDF, DOCX, or raw text. Extracts 60+ canonical skills, detects missing ATS sections, and measures quantified impact density.",
    accent: "text-violet-300 bg-violet-500/15 border-violet-400/25",
  },
  {
    icon: Gauge,
    title: "Compatibility Scoring Engine",
    desc: "Combines weighted skill-graph matching with TF-IDF cosine similarity and experience alignment to score every candidate-job pair.",
    accent: "text-cyan-300 bg-cyan-500/15 border-cyan-400/25",
  },
  {
    icon: Compass,
    title: "Skill Gap & Learning Roadmap",
    desc: "Benchmark yourself against target engineering tracks or specific live openings and receive an hour-estimated project roadmap.",
    accent: "text-emerald-300 bg-emerald-500/15 border-emerald-400/25",
  },
  {
    icon: Bot,
    title: "Context-Aware Career Copilot",
    desc: "Persistent AI career advisor grounded in your actual skills, resume score, and real database roles — powered by Gemini or NLP fallback.",
    accent: "text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-400/25",
  },
  {
    icon: Users2,
    title: "Recruiter Pipeline & Scheduling",
    desc: "Post roles, search talent by AI fit score, advance candidates across hiring stages, and schedule interviews with automated notifications.",
    accent: "text-indigo-300 bg-indigo-500/15 border-indigo-400/25",
  },
  {
    icon: ShieldCheck,
    title: "Admin Trust & Governance",
    desc: "Verify employer domains, moderate pending job listings, audit system-wide activity logs, and monitor platform health analytics.",
    accent: "text-amber-300 bg-amber-500/15 border-amber-400/25",
  },
];

export function FeaturesBento() {
  return (
    <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
          Platform Capabilities
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          Built like an enterprise talent operating system
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
          Every workflow runs on live MongoDB data, JWT role isolation, and explainable AI scoring.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
            >
              <Card hover className="h-full space-y-4">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border ${feat.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-white">{feat.title}</h3>
                <p className="text-sm leading-relaxed text-slate-400">{feat.desc}</p>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
