import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Check, Quote } from "lucide-react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export function StatsSection() {
  const items = [
    { metric: "3.4x", label: "Faster shortlist turnaround for engineering recruiters" },
    { metric: "92%", label: "Candidate skill extraction precision across PDF & DOCX" },
    { metric: "< 180ms", label: "Average API response for compatibility ranking" },
    { metric: "100%", label: "Transparent AI vs Rule-Based NLP attribution" },
  ];

  return (
    <section className="border-y border-slate-800/70 bg-[#070B14]/70 py-14">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {items.map((item, idx) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: idx * 0.07 }}
            className="space-y-1.5"
          >
            <p className="font-display text-3xl font-bold text-gradient-brand sm:text-4xl">
              {item.metric}
            </p>
            <p className="text-sm text-slate-400">{item.label}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function Testimonials() {
  const quotes = [
    {
      quote:
        "Seeing the exact missing skills before applying saved me weeks of blind applications. Closing those two FastAPI and Docker gaps got me two technical interviews.",
      name: "Aarav Mehta",
      role: "CS Senior & Applied AI Candidate",
    },
    {
      quote:
        "Sorting 150+ applicants used to take our hiring managers two evenings. Compatibility scoring surfaces the top 10% immediately with clear reasoning.",
      name: "Elena Vance",
      role: "Head of Engineering Talent, Axiom Labs",
    },
    {
      quote:
        "Employer domain verification and job moderation keep spam off the board so candidates trust every opening they see.",
      name: "Nadia Kapoor",
      role: "Platform Trust Operations",
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-10 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
          Built for Real Teams
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          Trusted across every seat at the table
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {quotes.map((q) => (
          <Card key={q.name} hover className="flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <Quote className="h-5 w-5 text-violet-400" />
              <p className="text-sm leading-relaxed text-slate-200">"{q.quote}"</p>
            </div>
            <div className="border-t border-slate-800/80 pt-4">
              <p className="text-sm font-semibold text-white">{q.name}</p>
              <p className="text-xs text-slate-400">{q.role}</p>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

export function PlatformAccess() {
  const navigate = useNavigate();

  const tiers = [
    {
      name: "Candidate Suite",
      price: "Free",
      desc: "Everything students and engineers need to benchmark and land top roles.",
      features: [
        "PDF / DOCX resume parser & ATS audit",
        "Live compatibility score on every job",
        "Skill gap roadmaps & AI Career Copilot",
        "Application pipeline & interview tracker",
      ],
      cta: "Launch Student Workspace",
      role: "student",
      featured: false,
    },
    {
      name: "Recruiter Pro",
      price: "Team Access",
      desc: "High-signal hiring workspace for startups and engineering recruiters.",
      features: [
        "Unlimited active listings & applicant ranking",
        "AI candidate search with compatibility scores",
        "Stage management & interview scheduling",
        "Hiring funnel & job performance analytics",
      ],
      cta: "Start Hiring Now",
      role: "recruiter",
      featured: true,
    },
    {
      name: "Enterprise & Campus",
      price: "Admin Control",
      desc: "Full governance, employer verification, and compliance visibility.",
      features: [
        "Employer verification & trust badge workflow",
        "Job moderation queue & policy controls",
        "User access management & role assignment",
        "Real-time system audit & activity logs",
      ],
      cta: "Explore Demo Accounts",
      role: "demo",
      featured: false,
    },
  ];

  return (
    <section id="access" className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">
          Platform Access
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          Choose your CareerConnect workspace
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {tiers.map((tier) => (
          <Card
            key={tier.name}
            className={`flex flex-col justify-between gap-6 ${
              tier.featured ? "border-violet-400/45 shadow-glow" : ""
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-white">{tier.name}</h3>
                {tier.featured && (
                  <span className="rounded-full bg-violet-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-violet-200">
                    Most Popular
                  </span>
                )}
              </div>
              <p className="font-display text-3xl font-bold text-white">{tier.price}</p>
              <p className="text-sm text-slate-400">{tier.desc}</p>
              <ul className="space-y-2.5 pt-2 text-sm text-slate-200">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              variant={tier.featured ? "primary" : "secondary"}
              onClick={() =>
                navigate(
                  tier.role === "demo"
                    ? "/auth"
                    : `/auth?mode=register&role=${tier.role}`
                )
              }
              icon={<ArrowRight className="h-4 w-4" />}
              className="w-full"
            >
              {tier.cta}
            </Button>
          </Card>
        ))}
      </div>
    </section>
  );
}
