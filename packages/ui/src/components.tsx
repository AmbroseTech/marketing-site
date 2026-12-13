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
      className={`rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-slate-300 ${className}`}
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
  tone?: "cyan" | "sky" | "emerald" | "amber" | "rose" | "violet" | "indigo" | "neutral" | "slate";
}) {
  const styles: Record<string, string> = {
    cyan: "bg-sky-50 text-sky-800 border-sky-200",
    sky: "bg-sky-50 text-sky-800 border-sky-200",
    emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    rose: "bg-rose-50 text-rose-800 border-rose-200",
    violet: "bg-indigo-50 text-indigo-800 border-indigo-200",
    indigo: "bg-indigo-50 text-indigo-800 border-indigo-200",
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    slate: "bg-slate-100 text-slate-700 border-slate-200"
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wide ${styles[tone]}`}
    >
      {label}
    </span>
  );
}

export function ScoreRing({ score, size = 84 }: { score: number; size?: number }) {
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;
  const color =
    clamped >= 80 ? "#059669" : clamped >= 60 ? "#2563eb" : clamped >= 40 ? "#d97706" : "#e11d48";

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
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
          stroke="#e2e8f0"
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
      <span className="absolute font-mono text-xl font-extrabold text-slate-950">{clamped}</span>
    </div>
  );
}
