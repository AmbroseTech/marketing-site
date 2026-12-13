"use client";

import { useEffect, useMemo, useState } from "react";

export interface ReportTask {
  id: string;
  title: string;
  day: number;
  scoreGain: number;
  valueLow: number;
  valueHigh: number;
  impactScore: number;
  effort: "low" | "medium" | "high";
  proofUrl: string;
}

export function ReportPlan({ slug, title, tasks }: { slug: string; title: string; tasks: ReportTask[] }) {
  const [tone, setTone] = useState<"straight" | "gentle" | "roast">("straight");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [previousTitles, setPreviousTitles] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);
  const storageKey = `proofbase-report-${slug}`;
  const completed = useMemo(() => tasks.filter((task) => checked.has(task.id)), [tasks, checked]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}") as { tone?: string; checked?: string[]; titles?: Record<string, string> };
      if (saved.tone === "straight" || saved.tone === "gentle" || saved.tone === "roast") setTone(saved.tone);
      setChecked(new Set(saved.checked ?? []));
      setPreviousTitles(saved.titles ?? {});
    } catch {
      setChecked(new Set());
    }
    setHydrated(true);
  }, [storageKey]);

  function save(nextTone: typeof tone, nextChecked: Set<string>) {
    const titles = { ...previousTitles, ...Object.fromEntries(tasks.map((task) => [task.id, task.title])) };
    setPreviousTitles(titles);
    try { localStorage.setItem(storageKey, JSON.stringify({ tone: nextTone, checked: [...nextChecked], titles })); } catch { /* storage can be disabled */ }
  }

  function selectTone(nextTone: typeof tone) {
    setTone(nextTone);
    save(nextTone, checked);
  }

  function toggle(id: string) {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id); else next.add(id);
    setChecked(next);
    save(tone, next);
  }

  const shareBase = `/api/share/${encodeURIComponent(slug)}?tone=${tone}`;
  const reportUrl = typeof window === "undefined" ? `/report/${slug}` : `${window.location.origin}/report/${slug}`;
  const postText = tone === "roast" ? `My site got scanned on Proofbase. Turns out the browser had notes.` : `I scanned ${title} with Proofbase. Here is the site report.`;
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(postText)}&url=${encodeURIComponent(reportUrl)}`;

  function taskCard(task: ReportTask) {
    return <label key={task.id} className="flex cursor-pointer gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
      <input type="checkbox" checked={hydrated && checked.has(task.id)} onChange={() => toggle(task.id)} aria-label={`Mark ${task.title} complete`} className="mt-1 h-4 w-4 accent-cyan-400" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-white">{task.title}</span>
        <span className="mt-1 block text-xs leading-5 text-slate-400">Estimated change: +{task.scoreGain} score points; about ${task.valueLow.toLocaleString()}–${task.valueHigh.toLocaleString()} in estimated worth. No outcome is guaranteed.</span>
        <a href={task.proofUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-cyan-300 hover:underline">View scan evidence</a>
      </span>
    </label>;
  }

  const quickWins = [...tasks].sort((a, b) => b.impactScore / ({ low: 30, medium: 90, high: 240 }[b.effort]) - a.impactScore / ({ low: 30, medium: 90, high: 240 }[a.effort])).slice(0, 5);
  const currentTaskIds = new Set(tasks.map((task) => task.id));
  const noLongerActive = [...checked].filter((id) => !currentTaskIds.has(id)).map((id) => previousTitles[id]).filter((value): value is string => Boolean(value));
  const toneDescription = tone === "gentle" ? `A steady next step for ${title} is to work on ${tasks[0]?.title?.toLowerCase() ?? "the clearest measured opportunity"}.` : tone === "roast" ? `${title} has one browser-sized plot twist: ${tasks[0]?.title?.toLowerCase() ?? "the scan found no urgent fix"} needs a little attention.` : `${title}: prioritize ${tasks[0]?.title?.toLowerCase() ?? "the strongest measured opportunity"} based on this scan.`;

  return <div className="space-y-6">
    <section className="rounded-2xl border border-slate-800 bg-slate-950/50 p-5" aria-labelledby="report-tone-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 id="report-tone-title" className="text-sm font-semibold text-white">Report tone</h3><p className="mt-1 text-xs text-slate-400">Rule-based wording from the measured findings. No person is the target.</p></div>
        <div className="flex gap-1 rounded-xl border border-slate-800 p-1" role="group" aria-label="Choose report tone">
          {(["straight", "gentle", "roast"] as const).map((value) => <button key={value} type="button" aria-pressed={tone === value} onClick={() => selectTone(value)} className={`rounded-lg px-3 py-1.5 text-xs capitalize ${tone === value ? "bg-cyan-400 text-slate-950" : "text-slate-300 hover:bg-slate-800"}`}>{value}</button>)}
        </div>
      </div>
      <p className="mt-3 rounded-xl bg-slate-900 px-3.5 py-3 text-sm text-slate-200">{toneDescription}</p>
    </section>

    <section className="space-y-3" aria-labelledby="week-plan-title">
      <div className="flex flex-wrap items-end justify-between gap-2"><div><h3 id="week-plan-title" className="text-lg font-semibold text-white">Your 7-day plan</h3><p className="mt-1 text-xs text-slate-400">Estimated gains are directional; check items off on this device as you complete them.</p></div><span className="text-xs text-cyan-200">{completed.length} of {tasks.length} checked</span></div>
      {tasks.length ? <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 7 }, (_, index) => {
        const day = index + 1;
        const dayTasks = tasks.filter((task) => task.day === day);
        if (!dayTasks.length) return null;
        return <div key={day} className="space-y-2 rounded-2xl border border-slate-800/80 bg-slate-950/30 p-3"><h4 className="px-1 text-xs font-semibold uppercase tracking-wider text-cyan-200">Day {day}</h4>{dayTasks.map(taskCard)}</div>;
      })}</div> : <p className="rounded-xl border border-slate-800 p-4 text-sm text-slate-400">No ranked fixes were returned by this scan.</p>}
      {noLongerActive.length > 0 && <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3"><p className="text-xs font-semibold text-emerald-200">Previously checked items absent from this scan</p><p className="mt-1 text-[11px] text-slate-400">Review the new evidence to confirm whether each fix is resolved.</p><ul className="mt-2 list-disc pl-4 text-xs text-slate-300">{noLongerActive.map((value) => <li key={value}>{value}</li>)}</ul></div>}
    </section>

    <section className="space-y-3" aria-labelledby="quick-wins-title">
      <div><h3 id="quick-wins-title" className="text-lg font-semibold text-white">30-minute quick wins</h3><p className="mt-1 text-xs text-slate-400">Best estimated impact per effort unit among the available fixes. Actual time depends on your stack.</p></div>
      {quickWins.length ? <div className="grid gap-3 md:grid-cols-2">{quickWins.map(taskCard)}</div> : <p className="text-sm text-slate-400">Not enough findings to rank quick wins.</p>}
    </section>

    <section className="rounded-2xl border border-violet-400/20 bg-violet-500/5 p-5" aria-labelledby="share-report-title">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 id="share-report-title" className="text-lg font-semibold text-white">Share your report</h3><p className="mt-1 text-xs text-slate-400">Generated SVG cards use this report's scores, category, and selected tone.</p></div><a href={xUrl} target="_blank" rel="noreferrer" className="rounded-lg bg-cyan-400 px-3 py-2 text-xs font-semibold text-slate-950">Post to X</a></div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{(["verdict", "dna", "worth", "glowup"] as const).map((variant) => <div key={variant} className="rounded-lg border border-slate-800 bg-slate-950/70 p-2 text-center"><span className="block text-xs capitalize text-slate-300">{variant}</span><div className="mt-2 flex justify-center gap-3"><a href={`${shareBase}&variant=${variant}&format=square`} target="_blank" rel="noreferrer" className="text-[11px] text-cyan-200 hover:underline">Square</a><a href={`${shareBase}&variant=${variant}&format=wide`} target="_blank" rel="noreferrer" className="text-[11px] text-cyan-200 hover:underline">Wide</a></div></div>)}</div>
    </section>
  </div>;
}
