export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatSalary(min: number, max: number, currency = "USD"): string {
  const sym = currency === "USD" ? "$" : `${currency} `;
  const fmt = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`);
  return `${sym}${fmt(min)} – ${sym}${fmt(max)}`;
}

export function formatRelativeDate(iso?: string): string {
  if (!iso) return "Just now";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

export function formatDateTime(iso?: string): string {
  if (!iso) return "TBD";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getScoreTone(score: number): {
  text: string;
  bg: string;
  border: string;
  stroke: string;
} {
  if (score >= 82) {
    return {
      text: "text-emerald-300",
      bg: "bg-emerald-500/15",
      border: "border-emerald-400/30",
      stroke: "#34d399",
    };
  }
  if (score >= 65) {
    return {
      text: "text-cyan-300",
      bg: "bg-cyan-500/15",
      border: "border-cyan-400/30",
      stroke: "#22d3ee",
    };
  }
  if (score >= 48) {
    return {
      text: "text-amber-300",
      bg: "bg-amber-500/15",
      border: "border-amber-400/30",
      stroke: "#fbbf24",
    };
  }
  return {
    text: "text-rose-300",
    bg: "bg-rose-500/15",
    border: "border-rose-400/30",
    stroke: "#fb7185",
  };
}
