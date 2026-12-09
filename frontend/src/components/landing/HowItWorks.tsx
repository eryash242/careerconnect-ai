import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Card } from "../ui/Card";

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    num: "01",
    title: "Parse & Index Talent",
    desc: "Students upload PDF/DOCX resumes or sync profiles. Our parser normalizes skills, impact metrics, and structure.",
  },
  {
    num: "02",
    title: "Compute Semantic Fit",
    desc: "Each opening is scored against candidate profiles using skill-graph overlap and TF-IDF contextual similarity.",
  },
  {
    num: "03",
    title: "Bridge Skill Gaps",
    desc: "Candidates receive prioritized study roadmaps and Copilot guidance while recruiters review ranked shortlists.",
  },
  {
    num: "04",
    title: "Schedule & Hire",
    desc: "Verified employers advance applicants, schedule technical interviews, and extend offers with real-time alerts.",
  },
];

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".workflow-step-card", {
        y: 26,
        opacity: 0,
        duration: 0.55,
        stagger: 0.12,
        ease: "power2.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 78%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-violet-300">
            End-to-End Workflow
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            From resume upload to signed offer
          </h2>
        </div>
        <p className="max-w-md text-sm text-slate-400">
          Designed to remove friction for both candidates preparing for technical roles and lean
          recruiting teams evaluating hundreds of applicants.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s) => (
          <Card key={s.num} className="workflow-step-card relative overflow-hidden">
            <span className="font-mono text-3xl font-bold text-violet-400/40">{s.num}</span>
            <h3 className="mt-3 font-display text-lg font-semibold text-white">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.desc}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
