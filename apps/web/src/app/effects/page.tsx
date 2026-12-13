import { GlassCard } from "@proofbase/ui";
import { ScanPipelineDiagram } from "@proofbase/ui/illustrations";

export const metadata = { title: "Background effects demo | Proofbase" };

export default function EffectsDemoPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-300">UI component demo</p>
        <h1 className="mt-3 text-3xl font-bold text-white">Wave field</h1>
        <p className="mt-2 max-w-2xl text-slate-300">Move your pointer or tap anywhere to send a ripple through the background. Change the effects level in the footer.</p>
      </div>
      <GlassCard className="p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-white">A calm signal behind the content</h2>
        <p className="mt-2 leading-7 text-slate-200">The visual layer loads after the page, stays out of the way of controls, and follows your motion and data preferences.</p>
        <p className="mt-5 text-sm text-slate-400">Keyboard users can trigger a ripple by activating any button or link.</p>
      </GlassCard>
      <GlassCard className="p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-white">Scan flow diagram</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">Each step uses public information and produces a plain-language report.</p>
        <div className="mt-4"><ScanPipelineDiagram /></div>
      </GlassCard>
    </div>
  );
}
