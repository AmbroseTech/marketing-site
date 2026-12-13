"use client";

import { useEffect, useState } from "react";
import type { EffectsMode } from "./wave-field.js";

export function EffectsToggle() {
  const [mode, setMode] = useState<EffectsMode | "auto">("auto");

  useEffect(() => {
    const saved = window.localStorage.getItem("proofbase-effects-mode");
    if (saved === "high" || saved === "low" || saved === "off") setMode(saved);
  }, []);

  const update = (value: EffectsMode | "auto") => {
    setMode(value);
    if (value === "auto") window.localStorage.removeItem("proofbase-effects-mode");
    else window.localStorage.setItem("proofbase-effects-mode", value);
    window.dispatchEvent(new CustomEvent("proofbase:effects-mode", { detail: value }));
  };

  return (
    <label className="inline-flex items-center gap-2 text-slate-400">
      <span>Effects</span>
      <select
        aria-label="Background effects"
        className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
        value={mode}
        onChange={(event) => update(event.target.value as EffectsMode | "auto")}
      >
        <option value="auto">Auto</option>
        <option value="high">High</option>
        <option value="low">Low</option>
        <option value="off">Off</option>
      </select>
    </label>
  );
}
