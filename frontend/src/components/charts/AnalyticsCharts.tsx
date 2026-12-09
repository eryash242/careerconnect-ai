import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const TOOLTIP_STYLE = {
  backgroundColor: "#090D18",
  border: "1px solid rgba(148,163,184,0.2)",
  borderRadius: "12px",
  color: "#f8fafc",
  fontSize: "12px",
};

export function PipelineBarChart({
  data,
  dataKey,
  xKey,
  color = "#8b5cf6",
}: {
  data: Record<string, unknown>[];
  dataKey: string;
  xKey: string;
  color?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.95} />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.45} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
        <XAxis dataKey={xKey} stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(139,92,246,0.08)" }} />
        <Bar dataKey={dataKey} fill="url(#barGrad)" radius={[8, 8, 0, 0]} maxBarSize={42} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SkillRadarChart({
  data,
}: {
  data: { skill: string; market_demand: number; your_level: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={255}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="rgba(148,163,184,0.15)" />
        <PolarAngleAxis dataKey="skill" tick={{ fill: "#cbd5e1", fontSize: 11 }} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Radar
          name="Market Demand"
          dataKey="market_demand"
          stroke="#22d3ee"
          fill="#22d3ee"
          fillOpacity={0.18}
        />
        <Radar
          name="Your Coverage"
          dataKey="your_level"
          stroke="#8b5cf6"
          fill="#8b5cf6"
          fillOpacity={0.34}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function VelocityAreaChart({
  data,
  dataKey,
  xKey,
}: {
  data: Record<string, unknown>[];
  dataKey: string;
  xKey: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={235}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="areaViolet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
        <XAxis dataKey={xKey} stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Area
          type="monotone"
          dataKey={dataKey}
          stroke="#a78bfa"
          strokeWidth={2.2}
          fill="url(#areaViolet)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

const PIE_COLORS = ["#8b5cf6", "#22d3ee", "#f472b6", "#6366f1"];

export function DistributionPieChart({
  data,
}: {
  data: { name: string; value: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={56}
          outerRadius={84}
          paddingAngle={4}
        >
          {data.map((_, idx) => (
            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
      </PieChart>
    </ResponsiveContainer>
  );
}
