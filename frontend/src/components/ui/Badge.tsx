import React from "react";
import { Cpu, Sparkles } from "lucide-react";
import { cn } from "../../lib/utils";
import type { EngineMetadata } from "../../types";

interface BadgeProps {
  children: React.ReactNode;
  tone?: "neutral" | "violet" | "cyan" | "emerald" | "amber" | "rose" | "indigo";
  className?: string;
}

export function Badge({ children, tone = "neutral", className }: BadgeProps) {
  const tones: Record<NonNullable<BadgeProps["tone"]>, string> = {
    neutral: "bg-slate-800/80 text-slate-300 border-slate-700/70",
    violet: "bg-violet-500/15 text-violet-200 border-violet-400/30",
    cyan: "bg-cyan-500/15 text-cyan-200 border-cyan-400/30",
    emerald: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30",
    amber: "bg-amber-500/15 text-amber-200 border-amber-400/30",
    rose: "bg-rose-500/15 text-rose-200 border-rose-400/30",
    indigo: "bg-indigo-500/15 text-indigo-200 border-indigo-400/30",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function EngineBadge({ engine }: { engine?: EngineMetadata | null }) {
  if (!engine) return null;
  if (engine.is_external_ai) {
    return (
      <span
        title={engine.engine_note}
        className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-2.5 py-1 text-[11px] font-medium text-violet-200"
      >
        <Sparkles className="h-3 w-3 text-violet-300" />
        Gemini AI · {engine.model}
      </span>
    );
  }
  return (
    <span
      title={engine.engine_note}
      className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200"
    >
      <Cpu className="h-3 w-3 text-cyan-300" />
      Rule-Based NLP · Fallback Engine
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const tone: NonNullable<BadgeProps["tone"]> =
    s === "offer" || s === "verified" || s === "approved" || s === "active"
      ? "emerald"
      : s === "interview" || s === "shortlisted"
        ? "cyan"
        : s === "reviewing" || s === "pending"
          ? "amber"
          : s === "rejected" || s === "flagged" || s === "withdrawn"
            ? "rose"
            : "indigo";

  return <Badge tone={tone}>{status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}</Badge>;
}
