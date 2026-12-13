import { useId } from "react";

export type MascotExpression = "thinking" | "happy" | "worried";

const expressionCopy: Record<MascotExpression, string> = {
  thinking: "ready to inspect a site",
  happy: "celebrating a good result",
  worried: "helping you recover from an error"
};

export function ScanBuddy({ expression = "thinking", size = 112, className = "" }: {
  expression?: MascotExpression;
  size?: number;
  className?: string;
}) {
  const id = useId().replaceAll(":", "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 150"
      className={`scan-buddy-float ${className}`}
      role="img"
      aria-label={`Nori the scan-bot is ${expressionCopy[expression]}.`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`${id}-shell`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#24375c" />
          <stop offset="1" stopColor="#10182d" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#86f3ff" />
          <stop offset="1" stopColor="#9f82ff" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <ellipse cx="80" cy="137" rx="37" ry="7" fill="#040712" opacity=".55" />
      <path d="M79 21V12" stroke="#7deaff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="80" cy="9" r="5" fill="#c178ff" filter={`url(#${id}-glow)`} />
      <path d="M37 57c0-12 9-21 21-21h44c12 0 21 9 21 21v49c0 12-9 21-21 21H58c-12 0-21-9-21-21V57Z" fill={`url(#${id}-shell)`} stroke="#5b75a5" strokeWidth="2" />
      <path d="M46 59c0-8 6-14 14-14h40c8 0 14 6 14 14v30H46V59Z" fill="#081326" stroke="#294465" />
      <path d="M62 102h36" stroke="#51698d" strokeWidth="2" strokeLinecap="round" />
      <circle cx="54" cy="116" r="4" fill={expression === "worried" ? "#ffb86c" : "#49e5f2"} />
      <circle cx="106" cy="116" r="4" fill="#a67dff" />
      {expression === "worried" && <path d="m61 54 8 2m30-2-8 2" stroke="#8ca7cc" strokeWidth="2.5" strokeLinecap="round" />}
      {expression === "thinking" && <path d="M69 78h4m14 0h4" stroke={`url(#${id}-glass)`} strokeWidth="7" strokeLinecap="round" filter={`url(#${id}-glow)`} />}
      {expression === "happy" && <path d="M65 77c0-5 3-8 7-8s7 3 7 8m9 0c0-5 3-8 7-8s7 3 7 8" fill="none" stroke={`url(#${id}-glass)`} strokeWidth="4" strokeLinecap="round" filter={`url(#${id}-glow)`} />}
      {expression === "worried" && <path d="M64 78c1-5 4-7 8-6s6 4 6 8m10-2c1-5 4-7 8-6s6 4 6 8" fill="none" stroke={`url(#${id}-glass)`} strokeWidth="4" strokeLinecap="round" />}
      {expression === "happy" ? <path d="M70 97c5 7 15 7 20 0" fill="none" stroke="#92eaf2" strokeWidth="3" strokeLinecap="round" /> : expression === "worried" ? <path d="M72 98c5-5 11-5 16 0" fill="none" stroke="#ffb86c" strokeWidth="3" strokeLinecap="round" /> : <path d="M73 96h14" stroke="#92eaf2" strokeWidth="3" strokeLinecap="round" />}
      <path d="M37 75H27v23h10m86-23h10v23h-10" fill="#182846" stroke="#5b75a5" strokeWidth="2" strokeLinejoin="round" />
      <path d="M26 84h-5m114 0h-5" stroke="#80eeff" strokeWidth="2" strokeLinecap="round" />
      <path d="M68 127v8m24-8v8" stroke="#5873a3" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export type WorkflowDiagramData = { title: string; description: string; steps: string[] };

export const workflowDiagramContent: Record<"scan" | "ranking" | "deal" | "hiring", WorkflowDiagramData> = {
  scan: {
    title: "Passive scan pipeline",
    description: "A public URL is fetched, rendered, checked for quality and passive security signals, scored, and turned into a report.",
    steps: ["Public URL", "Fetch pages", "Render views", "Run checks", "Score signals", "Read report"]
  },
  ranking: {
    title: "Category ranking",
    description: "Site quality, verified signals, reliability, freshness, and trust data determine a site's organic category position.",
    steps: ["Site signals", "Verified metrics", "Category score", "Rank and percentile"]
  },
  deal: {
    title: "Sale conversation and handover",
    description: "A buyer makes an offer, both people negotiate, they may choose a third-party escrow provider, then complete handover and mark the sale. Proofbase never holds the sale funds.",
    steps: ["Listed", "Offer", "Negotiate", "Their escrow", "Handover", "Sold"]
  },
  hiring: {
    title: "Hiring pipeline",
    description: "An owner posts a role, reviews applications, shortlists candidates, interviews, and shares a decision.",
    steps: ["Role posted", "Apply", "Review", "Interview", "Decision"]
  }
};

function FlowDiagram({ data }: { data: WorkflowDiagramData }) {
  const titleId = useId();
  const height = 38 + data.steps.length * 58;
  return (
    <svg
      width="100%"
      viewBox={`0 0 360 ${height}`}
      role="img"
      aria-labelledby={`${titleId}-title ${titleId}-description`}
      className="mx-auto block max-w-md"
      xmlns="http://www.w3.org/2000/svg"
    >
      <title id={`${titleId}-title`}>{data.title}</title>
      <desc id={`${titleId}-description`}>{data.description}</desc>
      <defs>
        <linearGradient id={`${titleId}-path`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#22d3ee" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      {data.steps.map((step, index) => {
        const y = 20 + index * 58;
        return (
          <g key={step}>
            {index < data.steps.length - 1 && <path className="workflow-diagram-path" d={`M180 ${y + 40}v17`} stroke={`url(#${titleId}-path)`} strokeWidth="2" strokeDasharray="4 4" />}
            <rect x="32" y={y} width="296" height="42" rx="13" fill="#0b1328" stroke="#31506d" />
            <circle className="workflow-diagram-node" cx="54" cy={y + 21} r="5" fill={index === data.steps.length - 1 ? "#a78bfa" : "#22d3ee"} />
            <text x="72" y={y + 26} fill="#e2e8f0" fontFamily="system-ui, sans-serif" fontSize="14" fontWeight="600">{step}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function ScanPipelineDiagram() { return <FlowDiagram data={workflowDiagramContent.scan} />; }
export function CategoryRankingDiagram() { return <FlowDiagram data={workflowDiagramContent.ranking} />; }
export function DealFlowDiagram() { return <FlowDiagram data={workflowDiagramContent.deal} />; }
export function HiringPipelineDiagram() { return <FlowDiagram data={workflowDiagramContent.hiring} />; }
