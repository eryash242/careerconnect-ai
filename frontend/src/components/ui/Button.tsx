import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "cyan";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-600 text-white shadow-[0_8px_24px_-8px_rgba(139,92,246,0.65)] hover:brightness-110 border border-violet-400/25",
    cyan:
      "bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 font-semibold shadow-[0_8px_24px_-8px_rgba(34,211,238,0.5)] hover:brightness-110 border border-cyan-300/30",
    secondary:
      "bg-slate-900/80 text-slate-100 border border-slate-700/70 hover:border-violet-400/45 hover:bg-slate-800/80",
    ghost:
      "bg-transparent text-slate-300 hover:bg-white/[0.06] hover:text-white border border-transparent",
    danger:
      "bg-rose-500/15 text-rose-200 border border-rose-500/30 hover:bg-rose-500/25",
  };

  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
    md: "h-10 px-4 text-sm rounded-xl gap-2",
    lg: "h-11 px-5 text-sm rounded-xl gap-2.5",
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070D] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}
