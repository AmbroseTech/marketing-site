"use client";

import { useEffect, useState } from "react";
import { StatusPill } from "@proofbase/ui";
import type { ScanFinding } from "@proofbase/scanner";

export function ReportChecklistClient({
  slug,
  findings
}: {
  slug: string;
  findings: ScanFinding[];
}) {
  const storageKey = `proofbase:fixes:${slug}`;
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setCheckedIds(JSON.parse(saved) as string[]);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  function toggle(id: string) {
    setCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  const completedCount = findings.filter((f) => checkedIds.includes(f.id)).length;
  const pct = findings.length > 0 ? Math.round((completedCount / findings.length) * 100) : 100;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-slate-950">Top Things to Work On</h2>
        <span className="font-mono text-xs font-extrabold text-slate-700">
          {completedCount}/{findings.length} Fixed ({pct}%)
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-emerald-600 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="space-y-3">
        {findings.slice(0, 20).map((f, idx) => {
          const done = checkedIds.includes(f.id);
          return (
            <label
              key={f.id}
              className={`block cursor-pointer rounded-lg border p-3.5 text-xs transition ${
                done
                  ? "border-emerald-200 bg-emerald-50/60"
                  : "border-slate-200 bg-slate-50 hover:border-slate-300"
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => toggle(f.id)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-slate-950"
                />
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`font-extrabold ${
                        done ? "text-slate-500 line-through" : "text-slate-950"
                      }`}
                    >
                      #{idx + 1} {f.title}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold text-emerald-700">
                        +{f.expectedScoreGain} pts
                      </span>
                      <StatusPill
                        label={f.severity.toUpperCase()}
                        tone={f.severity === "critical" || f.severity === "high" ? "rose" : "amber"}
                      />
                    </div>
                  </div>
                  <p className="font-medium text-slate-600">{f.explanation}</p>
                  <p className="font-bold text-slate-900">Fix: {f.fix}</p>
                </div>
              </div>
            </label>
          );
        })}
        {findings.length === 0 && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-900">
            No critical issues detected on this passive scan.
          </p>
        )}
      </div>
    </div>
  );
}
