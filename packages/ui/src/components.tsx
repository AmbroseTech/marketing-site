import type { ReactNode } from "react";

export function GlassCard({
  children,
  className = ""
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-cyan-400/20 bg-slate-950/70 backdrop-blur-xl shadow-[0_0_30px_rgba(34,211,238,0.06)] transition hover:border-cyan-400/40 ${className}`}
    >
      {children}
    </div>
  );
}

export function StatusPill({
  label,
  tone = "neutral"
}: {
  label: string;
  tone?: "cyan" | "emerald" | "amber" | "rose" | "violet" | "neutral";
}) {
  const styles: Record<string, string> = {
    cyan: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
    emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
    amber: "bg-amber-500/15 text-amber-300 border-amber-400/30",
    rose: "bg-rose-500/15 text-rose-300 border-rose-400/30",
    violet: "bg-violet-500/15 text-violet-300 border-violet-400/30",
    neutral: "bg-slate-800/80 text-slate-300 border-slate-700"
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${styles[tone]}`}
    >
      {label}
    </span>
  );
}

export function ScoreRing({ score, size = 88 }: { score: number; size?: number }) {
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;
  const color =
    clamped >= 80 ? "#22d3ee" : clamped >= 60 ? "#a78bfa" : clamped >= 40 ? "#fbbf24" : "#fb7185";

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Overall score ${clamped} out of 100`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(148, 163, 184, 0.2)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute font-mono text-xl font-bold text-white">{clamped}</span>
    </div>
  );
}
