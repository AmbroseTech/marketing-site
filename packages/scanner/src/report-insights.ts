import { computeOverallScore, type ModuleScores, type ScanFinding } from "./scoring.js";

export interface SiteArchetype {
  id: string;
  name: string;
  description: string;
  traits: [string, string, string];
  expression: "thinking" | "happy" | "worried";
}

const ARCHETYPES: SiteArchetype[] = [
  { id: "trust-gap", name: "The Trust Gap", description: "The site is reachable, but important browser protections are missing.", traits: ["Security needs attention", "Trust signals matter", "Start with headers"], expression: "worried" },
  { id: "pretty-ghost", name: "The Pretty Ghost", description: "The experience looks promising, while search signals make it hard to discover.", traits: ["Strong interface", "Low search visibility", "Clarify page metadata"], expression: "thinking" },
  { id: "heavy-machine", name: "The Heavy Machine", description: "Visitors may wait too long before the useful part of the page appears.", traits: ["Slow first response", "Mobile performance risk", "Trim the payload"], expression: "worried" },
  { id: "content-desert", name: "The Content Desert", description: "The page gives too little information for visitors to understand the offer.", traits: ["Thin page copy", "Weak topic depth", "Explain the value"], expression: "thinking" },
  { id: "access-barrier", name: "The Access Barrier", description: "Some visitors may not be able to understand or operate the page reliably.", traits: ["Accessibility gaps", "Screen-reader friction", "Improve labels and structure"], expression: "worried" },
  { id: "fast-starter", name: "The Fast Starter", description: "The site responds quickly and has a solid base to build on.", traits: ["Quick response", "Strong foundation", "Keep the page lean"], expression: "happy" },
  { id: "invisible-expert", name: "The Invisible Expert", description: "Useful content is present, but search cues are not making it easy to find.", traits: ["Content depth", "Search gaps", "Improve page descriptions"], expression: "thinking" },
  { id: "quiet-gem", name: "The Quiet Gem", description: "The core experience is healthy, with a few overlooked improvements left.", traits: ["Balanced scores", "Good fundamentals", "Polish the weak spots"], expression: "happy" },
  { id: "fragile-foundation", name: "The Fragile Foundation", description: "The page works, but reliability or safety issues could undermine confidence.", traits: ["Mixed reliability", "Trust needs work", "Address high-impact issues"], expression: "worried" },
  { id: "unfinished-launch", name: "The Unfinished Launch", description: "Several fundamentals need work before the site can make a clear first impression.", traits: ["Multiple weak areas", "Early-stage signals", "Fix the basics first"], expression: "thinking" },
  { id: "balanced-builder", name: "The Balanced Builder", description: "The site performs consistently across the measured areas.", traits: ["Consistent quality", "No major score gaps", "Keep improving steadily"], expression: "happy" },
  { id: "work-in-progress", name: "The Work in Progress", description: "The results show a mix of strengths and practical next steps.", traits: ["Some strong signals", "Clear improvement path", "Prioritize quick wins"], expression: "thinking" }
];

const SCORE_KEYS: Array<keyof ModuleScores> = ["performance", "seo", "accessibility", "uiUx", "security", "content"];

export function getSiteArchetype(scores: ModuleScores): SiteArchetype {
  const overall = computeOverallScore(scores);
  const sorted = SCORE_KEYS.map((key) => scores[key]).sort((a, b) => a - b);
  const weakest = sorted[0] ?? 0;
  const spread = (sorted[5] ?? 0) - weakest;
  if (scores.security <= 50) return ARCHETYPES[0]!;
  if (scores.uiUx >= 75 && scores.seo <= 50) return ARCHETYPES[1]!;
  if (scores.performance <= 45) return ARCHETYPES[2]!;
  if (scores.content <= 45) return ARCHETYPES[3]!;
  if (scores.accessibility <= 50) return ARCHETYPES[4]!;
  if (scores.performance >= 85 && overall >= 70) return ARCHETYPES[5]!;
  if (scores.content >= 75 && scores.seo <= 50) return ARCHETYPES[6]!;
  if (overall >= 78 && spread <= 22 && weakest >= 62) return ARCHETYPES[7]!;
  if (scores.security < 65 || scores.performance < 60) return ARCHETYPES[8]!;
  if (overall < 52) return ARCHETYPES[9]!;
  if (spread <= 14 && weakest >= 68) return ARCHETYPES[10]!;
  return ARCHETYPES[11]!;
}

export function createSiteDna(scores: ModuleScores, categorySlug: string, siteKey = ""): { seed: number; points: Array<{ x: number; y: number; score: number }> } {
  const input = `${categorySlug}:${siteKey}:${SCORE_KEYS.map((key) => scores[key]).join(":")}`;
  let seed = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    seed ^= input.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  seed >>>= 0;
  const points = SCORE_KEYS.map((key, index) => {
    const angle = (Math.PI * 2 * index) / SCORE_KEYS.length - Math.PI / 2;
    const jitter = ((seed >>> (index * 4)) & 15) / 100;
    const radius = 18 + (scores[key] / 100) * 54 + jitter;
    return { x: 60 + Math.cos(angle) * radius, y: 60 + Math.sin(angle) * radius, score: scores[key] };
  });
  return { seed, points };
}

export interface PlannedFix extends ScanFinding {
  day: number;
  estimatedScoreGain: number;
  payoffPerMinute: number;
}

export function buildSevenDayPlan(findings: ScanFinding[]): PlannedFix[] {
  return findings
    .filter((finding) => finding.severity !== "info")
    .slice(0, 20)
    .map((finding, index) => ({
      ...finding,
      day: Math.min(7, Math.floor(index / 3) + 1),
      estimatedScoreGain: Math.max(0, Math.min(20, finding.expectedScoreGain)),
      payoffPerMinute: Math.round((finding.impactScore / ({ low: 30, medium: 90, high: 240 }[finding.effort])) * 100) / 100
    }));
}

export function applyExpectedFix(scores: ModuleScores, finding: ScanFinding): { moduleScores: ModuleScores; overallScore: number; scoreGain: number } {
  const key: keyof ModuleScores = finding.module === "uiUx" || finding.module === "bugs" ? "uiUx" :
    finding.module === "performance" ? "performance" : finding.module === "seo" ? "seo" :
      finding.module === "accessibility" ? "accessibility" : finding.module === "security" ? "security" : "content";
  const moduleScores = { ...scores, [key]: Math.min(100, scores[key] + Math.max(0, finding.expectedScoreGain)) };
  const overallScore = computeOverallScore(moduleScores);
  return { moduleScores, overallScore, scoreGain: Math.max(0, overallScore - computeOverallScore(scores)) };
}

export interface BuyerSignal {
  label: string;
  state: "green" | "red" | "unknown";
  evidence: string;
}

export function assessBuyerReadiness(input: {
  scores: ModuleScores;
  verified: boolean;
  hasAnalytics: boolean | null;
  hasPrivacyPage: boolean | null;
  hasContactPage: boolean | null;
  wordCount: number | null;
  techStack: string[];
}): { score: number; greenFlags: BuyerSignal[]; redFlags: BuyerSignal[]; missingItems: BuyerSignal[]; nextSteps: string[] } {
  const signals: BuyerSignal[] = [
    { label: "Ownership proof", state: input.verified ? "green" : "red", evidence: input.verified ? "Ownership is marked verified." : "Ownership has not been verified." },
    { label: "HTTPS transport", state: input.scores.security >= 70 ? "green" : "red", evidence: input.scores.security >= 70 ? "The passive security score is at least 70." : "The passive security score is below 70; review its security findings." },
    { label: "Analytics", state: input.hasAnalytics === null ? "unknown" : input.hasAnalytics ? "green" : "red", evidence: input.hasAnalytics === null ? "Not checked by this scan." : input.hasAnalytics ? "Analytics technology was detected." : "No analytics technology was detected on the scanned page." },
    { label: "Privacy page", state: input.hasPrivacyPage === null ? "unknown" : input.hasPrivacyPage ? "green" : "red", evidence: input.hasPrivacyPage === null ? "Other pages were not crawled." : input.hasPrivacyPage ? "A privacy page link was found." : "No privacy page link was found in the scanned pages." },
    { label: "Contact page", state: input.hasContactPage === null ? "unknown" : input.hasContactPage ? "green" : "red", evidence: input.hasContactPage === null ? "Other pages were not crawled." : input.hasContactPage ? "A contact page link was found." : "No contact page link was found in the scanned pages." },
    { label: "Content depth", state: input.wordCount === null ? "unknown" : input.wordCount >= 180 ? "green" : "red", evidence: input.wordCount === null ? "Visible word count was unavailable." : `${input.wordCount} visible words were measured on the scanned page.` },
    { label: "Technology support", state: input.techStack.length ? "green" : "unknown", evidence: input.techStack.length ? `Detected: ${input.techStack.join(", ")}.` : "No technology signals were detected." }
  ];
  const greenFlags = signals.filter((signal) => signal.state === "green");
  const redFlags = signals.filter((signal) => signal.state === "red");
  const missingItems = signals.filter((signal) => signal.state !== "green");
  const score = Math.round((greenFlags.length / signals.length) * 100);
  const nextSteps = [
    input.verified ? "Keep ownership verification current." : "Verify ownership to support buyer confidence.",
    input.hasPrivacyPage === false ? "Publish and link a clear privacy page." : "Make policies easy to find from the site.",
    input.hasContactPage === false ? "Add a reliable contact path for due diligence." : "Document who maintains the site and how it is supported."
  ];
  return { score, greenFlags, redFlags, missingItems, nextSteps };
}

export function makeVerdict(scores: ModuleScores, archetype: SiteArchetype): string {
  const entries = SCORE_KEYS.map((key) => [key, scores[key]] as const).sort((a, b) => a[1] - b[1]);
  const weakest = entries[0]?.[0];
  const best = entries.at(-1)?.[0];
  const labels: Record<keyof ModuleScores, string> = {
    performance: "speed", seo: "search visibility", accessibility: "accessibility", uiUx: "first impressions", security: "browser trust", content: "content depth"
  };
  if (!weakest || !best) return `${archetype.name}: the scan needs more data for a clear verdict.`;
  if (scores[weakest] === scores[best]) return `${archetype.name}: the measured areas are evenly matched.`;
  return `Strongest in ${labels[best]}; the clearest opportunity is ${labels[weakest]}.`;
}

export function getToneCopy(tone: "straight" | "gentle" | "roast", title: string, weakness: string): string {
  if (tone === "gentle") return `${title} has room to grow. A good next step is to improve ${weakness}.`;
  if (tone === "roast") return `${title} has one browser-sized plot twist: ${weakness} needs a little attention.`;
  return `${title}: prioritize ${weakness} based on this scan.`;
}
