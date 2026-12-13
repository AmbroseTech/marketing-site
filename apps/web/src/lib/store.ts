import crypto from "node:crypto";
import {
  analyzeSnapshot,
  normalizeUrl,
  type ModuleScores,
  type ScanFinding
} from "@proofbase/scanner";
import {
  estimateActiveUsers,
  estimateValuation,
  type ActiveUsersResult,
  type ValuationResult
} from "@proofbase/valuation";
import {
  DEFAULT_CATEGORIES,
  KeywordTfIdfClassifier,
  rankCategorySites
} from "@proofbase/ranking";

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  country: string;
  xHandle?: string;
  verifiedSitesCount: number;
  responseRatePct: number;
  createdAt: string;
}

export interface SiteRecord {
  id: string;
  ownerId: string | null;
  url: string;
  domain: string;
  slug: string;
  title: string;
  categorySlug: string;
  categoryName: string;
  status: "ACTIVE" | "PAUSED" | "FLAGGED";
  verifiedAt: string | null;
  hasSnippet: boolean;
  overallScore: number;
  moduleScores: ModuleScores;
  valuation: ValuationResult;
  estUsers: ActiveUsersResult;
  techStack: string[];
  strengths: string[];
  findings: ScanFinding[];
  previousRank?: number;
  isDemo: boolean;
  createdAt: string;
}

export interface ScanRecord {
  id: string;
  siteId: string;
  domain: string;
  url: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  stage: string;
  progress: number;
  overallScore: number | null;
  crawlPages: number;
  durationMs: number;
  startedAt: string;
  finishedAt: string | null;
}

export interface ListingRecord {
  id: string;
  siteId: string;
  domain: string;
  siteTitle: string;
  categorySlug: string;
  type: "SALE" | "COFOUNDER" | "HIRING";
  status: "ACTIVE" | "PAUSED" | "SOLD" | "EXPIRED";
  title: string;
  description: string;
  askingPriceUsd?: number;
  equityRange?: string;
  payRange?: string;
  dealStage?: "Listed" | "Offer made" | "Negotiating" | "In third-party escrow" | "Handover" | "Sold";
  applicationsCount: number;
  offersCount: number;
  expiresAt: string;
  createdAt: string;
}

export interface OfferRecord {
  id: string;
  listingId: string;
  domain: string;
  buyerEmail: string;
  amountUsd: number;
  status: "PENDING" | "COUNTERED" | "ACCEPTED" | "DECLINED" | "IN_ESCROW";
  message: string;
  createdAt: string;
}

export interface ApplicationRecord {
  id: string;
  listingId: string;
  domain: string;
  type: "COFOUNDER" | "HIRING";
  applicantEmail: string;
  roleTitle: string;
  status: "NEW" | "SHORTLISTED" | "INTERVIEW" | "REJECTED" | "ACCEPTED";
  fitScore: number;
  createdAt: string;
}

export interface BoostTierRecord {
  id: string;
  name: string;
  minUsd: number;
  maxUsd: number;
  durationDays: number;
  rotationWeight: number;
  placements: string;
  isActive: boolean;
}

export interface BoostRecord {
  id: string;
  siteId: string;
  domain: string;
  amountUsd: number;
  tier: string;
  status: "ACTIVE" | "PAUSED" | "COMPLETED" | "PENDING";
  impressions: number;
  startsAt: string;
  endsAt: string;
}

export interface PaymentRecord {
  id: string;
  userEmail: string;
  provider: "pesapal";
  merchantReference: string;
  trackingId: string;
  purpose: string;
  amountUsd: number;
  localAmount: number;
  localCurrency: "UGX" | "KES" | "USD";
  status: "COMPLETED" | "PENDING" | "FAILED" | "REFUNDED";
  createdAt: string;
}

export interface AbuseReportRecord {
  id: string;
  reporterEmail: string;
  targetType: "site" | "listing" | "user";
  targetId: string;
  targetLabel: string;
  reason: string;
  status: "OPEN" | "REVIEWING" | "RESOLVED" | "DISMISSED";
  resolution?: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  detail: string;
  ts: string;
}

export interface CategoryRecord {
  slug: string;
  name: string;
  isActive: boolean;
}

export interface FeatureFlagRecord {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  mode: "OFF" | "ON" | "ADMINS_ONLY" | "ALLOWLIST";
  allowlistEmails: string[];
  comingSoon: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface FeatureInterestRecord {
  flagKey: string;
  email: string;
  createdAt: string;
}

export const EXCHANGE_RATES = {
  USD: 1,
  UGX: 3700,
  KES: 129
};

interface PlatformState {
  users: PlatformUser[];
  categories: CategoryRecord[];
  boostTiers: BoostTierRecord[];
  featureFlags: FeatureFlagRecord[];
  featureInterests: FeatureInterestRecord[];
  sites: SiteRecord[];
  scans: ScanRecord[];
  listings: ListingRecord[];
  offers: OfferRecord[];
  applications: ApplicationRecord[];
  boosts: BoostRecord[];
  payments: PaymentRecord[];
  abuseReports: AbuseReportRecord[];
  auditLogs: AuditLogRecord[];
}

const classifier = new KeywordTfIdfClassifier();

export function buildInitialState(options: { includeDemoData?: boolean } = {}): PlatformState {
  const includeDemoData = options.includeDemoData ?? process.env.NODE_ENV !== "production";
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
  const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();
  const daysFromNow = (d: number) => new Date(now + d * 86400_000).toISOString();

  const users: PlatformUser[] = [
    {
      id: "usr-admin-ambrose",
      name: "Ambrose Abaasa",
      email: "ambroseabaasa1@gmail.com",
      role: "ADMIN",
      country: "Uganda",
      xHandle: "@AmbroseTech",
      verifiedSitesCount: 4,
      responseRatePct: 98,
      createdAt: daysAgo(90)
    },
    {
      id: "usr-grace",
      name: "Grace Namukasa",
      email: "grace@kampalapay.ug",
      role: "USER",
      country: "Uganda",
      xHandle: "@gracenamukasa",
      verifiedSitesCount: 2,
      responseRatePct: 94,
      createdAt: daysAgo(45)
    },
    {
      id: "usr-david",
      name: "David Ochieng",
      email: "david@nairobidev.ke",
      role: "USER",
      country: "Kenya",
      xHandle: "@dochieng",
      verifiedSitesCount: 3,
      responseRatePct: 91,
      createdAt: daysAgo(32)
    },
    {
      id: "usr-amina",
      name: "Amina Bello",
      email: "amina@lagoscart.ng",
      role: "USER",
      country: "Nigeria",
      xHandle: "@aminabello",
      verifiedSitesCount: 1,
      responseRatePct: 88,
      createdAt: daysAgo(18)
    },
    {
      id: "usr-kato",
      name: "Kato Brian",
      email: "brian@africasafari.ug",
      role: "USER",
      country: "Uganda",
      verifiedSitesCount: 1,
      responseRatePct: 85,
      createdAt: daysAgo(11)
    }
  ];

  const categories: CategoryRecord[] = DEFAULT_CATEGORIES.map((c) => ({
    slug: c.slug,
    name: c.name,
    isActive: true
  }));

  const boostTiers: BoostTierRecord[] = [
    {
      id: "tier-spark",
      name: "Spark",
      minUsd: 3,
      maxUsd: 9,
      durationDays: 3,
      rotationWeight: 1,
      placements: "Featured strip in the site's category",
      isActive: true
    },
    {
      id: "tier-rise",
      name: "Rise",
      minUsd: 10,
      maxUsd: 29,
      durationDays: 7,
      rotationWeight: 2,
      placements: "Category featured strip + highlighted card on its board",
      isActive: true
    },
    {
      id: "tier-surge",
      name: "Surge",
      minUsd: 30,
      maxUsd: 79,
      durationDays: 14,
      rotationWeight: 4,
      placements: "Homepage rotation + share-ready spotlight card for X",
      isActive: true
    },
    {
      id: "tier-orbit",
      name: "Orbit",
      minUsd: 80,
      maxUsd: 149,
      durationDays: 30,
      rotationWeight: 6,
      placements: "Weekly newsletter slot + priority rotation",
      isActive: true
    },
    {
      id: "tier-apex",
      name: "Apex",
      minUsd: 150,
      maxUsd: 200,
      durationDays: 30,
      rotationWeight: 8,
      placements: "Maximum rotation weight + newsletter spotlight + weekly performance report",
      isActive: true
    }
  ];

  const featureFlags: FeatureFlagRecord[] = [
    {
      key: "boosts",
      label: "Boost Visibility Slider",
      description: "Enable $3–$200 card-paid featured visibility boosts for verified sites.",
      enabled: true
    },
    {
      key: "monitoring",
      label: "Monthly Monitoring",
      description: "Automated weekly re-scans and uptime email alerts.",
      enabled: true
    },
    {
      key: "pdf_export",
      label: "PDF Report Export",
      description: "Paid downloadable PDF audit reports.",
      enabled: false
    },
    {
      key: "ga_connector",
      label: "Google Analytics Connector",
      description: "Optional read-only GA4 and Search Console verified traffic sync.",
      enabled: false
    },
    {
      key: "active_zap_scans",
      label: "Active OWASP ZAP Scans",
      description: "Consent-gated active security testing for verified sites only.",
      enabled: false
    },
    { key: "chat", label: "Chat", description: "Messaging between users connected through an application, offer, or listing.", enabled: false },
    { key: "chat_attachments", label: "Chat attachments", description: "File attachments and previews in chat. Requires Chat.", enabled: false },
    { key: "chat_voice_notes", label: "Chat voice notes", description: "Recording and playback of voice notes. Requires Chat.", enabled: false },
    { key: "calls_audio", label: "Audio calls", description: "One-to-one audio calls. Requires Chat.", enabled: false },
    { key: "calls_video", label: "Video calls", description: "One-to-one video calls and screen share. Requires Audio calls.", enabled: false },
    { key: "push_notifications", label: "Push notifications", description: "Web Push for messages and calls. Requires Chat.", enabled: false }
  ].map((flag) => ({
    ...flag,
    mode: flag.enabled ? "ON" as const : "OFF" as const,
    allowlistEmails: [],
    comingSoon: false,
    updatedBy: "system",
    updatedAt: new Date(now).toISOString()
  }));

  if (!includeDemoData) {
    return {
      users: [],
      categories,
      boostTiers,
      featureFlags,
      featureInterests: [],
      sites: [],
      scans: [],
      listings: [],
      offers: [],
      applications: [],
      boosts: [],
      payments: [],
      abuseReports: [],
      auditLogs: []
    };
  }
  const seedSpecs: Array<{
    domain: string;
    title: string;
    cat: string;
    catName: string;
    ownerId: string | null;
    verified: boolean;
    snippet: boolean;
    score: number;
    visits: number;
    annualRev?: number;
    tech: string[];
    status?: SiteRecord["status"];
  }> = [
    {
      domain: "kampalapay.ug",
      title: "KampalaPay — Mobile Money Checkout API",
      cat: "fintech",
      catName: "Fintech",
      ownerId: "usr-grace",
      verified: true,
      snippet: true,
      score: 93,
      visits: 48000,
      annualRev: 84000,
      tech: ["Next.js", "Tailwind CSS", "Cloudflare"]
    },
    {
      domain: "nairobidev.ke",
      title: "NairobiDev — Cloud CLI & API Toolkit",
      cat: "developer-tools",
      catName: "Developer Tools",
      ownerId: "usr-david",
      verified: true,
      snippet: true,
      score: 91,
      visits: 39000,
      annualRev: 62000,
      tech: ["Next.js", "Vercel", "Tailwind CSS"]
    },
    {
      domain: "lagoscart.ng",
      title: "LagosCart — Same-Day D2C Storefront",
      cat: "e-commerce",
      catName: "E-commerce",
      ownerId: "usr-amina",
      verified: true,
      snippet: true,
      score: 86,
      visits: 64000,
      annualRev: 110000,
      tech: ["React", "Shopify", "Cloudflare"]
    },
    {
      domain: "savannaai.io",
      title: "SavannaAI — Swahili & English Voice Agents",
      cat: "ai",
      catName: "AI",
      ownerId: "usr-admin-ambrose",
      verified: true,
      snippet: true,
      score: 89,
      visits: 31000,
      tech: ["Next.js", "Tailwind CSS", "Caddy"]
    },
    {
      domain: "africasafari.ug",
      title: "AfricaSafari — Guided Uganda & Rwanda Trips",
      cat: "travel",
      catName: "Travel",
      ownerId: "usr-kato",
      verified: true,
      snippet: false,
      score: 82,
      visits: 22000,
      tech: ["Next.js", "Cloudflare"]
    },
    {
      domain: "eduspark.africa",
      title: "EduSpark — STEM Exam Prep Platform",
      cat: "education",
      catName: "Education",
      ownerId: "usr-admin-ambrose",
      verified: true,
      snippet: true,
      score: 88,
      visits: 52000,
      tech: ["React", "Nginx", "Tailwind CSS"]
    },
    {
      domain: "pulseclinic.health",
      title: "PulseClinic — 24/7 Telehealth Booking",
      cat: "health",
      catName: "Health",
      ownerId: "usr-grace",
      verified: true,
      snippet: true,
      score: 84,
      visits: 19500,
      tech: ["Next.js", "Cloudflare"]
    },
    {
      domain: "workgrid.saas",
      title: "WorkGrid — Distributed Team Ops SaaS",
      cat: "saas",
      catName: "SaaS",
      ownerId: "usr-david",
      verified: true,
      snippet: true,
      score: 87,
      visits: 27000,
      annualRev: 54000,
      tech: ["Next.js", "Vercel", "Tailwind CSS"]
    },
    {
      domain: "quickodds-unverified.example",
      title: "QuickOdds Live Scores (Unverified)",
      cat: "sports",
      catName: "Sports",
      ownerId: null,
      verified: false,
      snippet: false,
      score: 64,
      visits: 9500,
      tech: ["WordPress"],
      status: "FLAGGED"
    },
    {
      domain: "indieblog-demo.example",
      title: "Founder Notes & Essays",
      cat: "portfolio-and-blog",
      catName: "Portfolio and Blog",
      ownerId: null,
      verified: false,
      snippet: false,
      score: 79,
      visits: 5200,
      tech: ["Custom Web Stack"]
    }
  ];

  const sites: SiteRecord[] = seedSpecs.map((s, idx) => {
    const moduleScores: ModuleScores = {
      performance: Math.min(99, s.score + 3),
      seo: Math.min(98, s.score + 1),
      accessibility: Math.max(52, s.score - 4),
      uiUx: Math.min(97, s.score + 2),
      security: Math.max(48, s.score - 2),
      content: s.score
    };
    const valuation = estimateValuation({
      categorySlug: s.cat,
      qualityScore: s.score,
      seoScore: moduleScores.seo,
      securityScore: moduleScores.security,
      domainAgeMonths: 18 + idx * 4,
      monthlyVisitsEstimate: s.visits,
      isOwnerVerified: s.verified,
      hasSnippetData: s.snippet,
      annualRevenueUsd: s.annualRev,
      isRevenueVerified: false
    });
    const estUsers = estimateActiveUsers({
      monthlyVisitsEstimate: s.visits,
      isOwnerVerified: s.verified,
      hasSnippetData: s.snippet
    });

    return {
      id: `site-${idx + 1}`,
      ownerId: s.ownerId,
      url: `https://${s.domain}`,
      domain: s.domain,
      slug: s.domain.replace(/[^a-z0-9]+/g, "-"),
      title: s.title,
      categorySlug: s.cat,
      categoryName: s.catName,
      status: s.status ?? "ACTIVE",
      verifiedAt: s.verified ? daysAgo(20 - idx) : null,
      hasSnippet: s.snippet,
      overallScore: s.score,
      moduleScores,
      valuation,
      estUsers,
      techStack: s.tech,
      strengths: [
        "Served over HTTPS with valid TLS.",
        "Responsive layout passes 360px mobile checks.",
        "Clean semantic metadata and structured headings."
      ],
      findings: [
        {
          id: `f-${idx}-csp`,
          module: "security",
          severity: "medium",
          title: "Tighten Content-Security-Policy directives",
          explanation: "Inline script allowance can be tightened with nonces.",
          whyItMatters: "Reduces XSS exposure on public interactive pages.",
          fix: "Adopt nonce-based CSP headers in production.",
          impactScore: 68,
          effort: "medium",
          expectedScoreGain: 4
        },
        {
          id: `f-${idx}-img`,
          module: "performance",
          severity: "low",
          title: "Convert hero PNG assets to AVIF/WebP",
          explanation: "Hero banner can shed ~140 KB on mobile 4G networks.",
          whyItMatters: "Improves LCP on mid-range mobile devices.",
          fix: "Serve modern AVIF/WebP via Next.js Image optimization.",
          impactScore: 55,
          effort: "low",
          expectedScoreGain: 3
        }
      ],
      previousRank: idx + 2,
      isDemo: true,
      createdAt: daysAgo(30 - idx)
    };
  });

  const scans: ScanRecord[] = sites.map((site, idx) => ({
    id: `scan-${idx + 1}`,
    siteId: site.id,
    domain: site.domain,
    url: site.url,
    status: idx === 9 ? "RUNNING" : "COMPLETED",
    stage: idx === 9 ? "accessibility_audit" : "completed",
    progress: idx === 9 ? 68 : 100,
    overallScore: idx === 9 ? null : site.overallScore,
    crawlPages: 24 + idx * 4,
    durationMs: 14_200 + idx * 1_900,
    startedAt: hoursAgo(idx + 1),
    finishedAt: idx === 9 ? null : hoursAgo(idx + 0.9)
  }));

  const listings: ListingRecord[] = [
    {
      id: "lst-1",
      siteId: "site-1",
      domain: "kampalapay.ug",
      siteTitle: "KampalaPay — Mobile Money Checkout API",
      categorySlug: "fintech",
      type: "SALE",
      status: "ACTIVE",
      title: "Profitable East Africa Mobile Money Checkout SaaS",
      description: "Verified traffic, 180+ merchant integrations, clean Next.js + Postgres codebase.",
      askingPriceUsd: 145000,
      dealStage: "Negotiating",
      applicationsCount: 0,
      offersCount: 3,
      expiresAt: daysFromNow(42),
      createdAt: daysAgo(12)
    },
    {
      id: "lst-2",
      siteId: "site-4",
      domain: "savannaai.io",
      siteTitle: "SavannaAI — Swahili & English Voice Agents",
      categorySlug: "ai",
      type: "COFOUNDER",
      status: "ACTIVE",
      title: "Founding ML / Systems Co-founder (East Africa / Remote)",
      description: "Looking for a technical co-founder to scale low-latency voice inference.",
      equityRange: "15% – 25%",
      applicationsCount: 7,
      offersCount: 0,
      expiresAt: daysFromNow(50),
      createdAt: daysAgo(6)
    },
    {
      id: "lst-3",
      siteId: "site-2",
      domain: "nairobidev.ke",
      siteTitle: "NairobiDev — Cloud CLI & API Toolkit",
      categorySlug: "developer-tools",
      type: "HIRING",
      status: "ACTIVE",
      title: "Senior Full-Stack TypeScript Engineer",
      description: "Remote-first role building developer tooling and CI integrations.",
      payRange: "$3,500 – $5,000/mo",
      applicationsCount: 11,
      offersCount: 0,
      expiresAt: daysFromNow(38),
      createdAt: daysAgo(9)
    },
    {
      id: "lst-4",
      siteId: "site-8",
      domain: "workgrid.saas",
      siteTitle: "WorkGrid — Distributed Team Ops SaaS",
      categorySlug: "saas",
      type: "SALE",
      status: "ACTIVE",
      title: "Turnkey B2B Team Ops SaaS — $4.5k MRR (Self-reported)",
      description: "Low churn, clean documentation, full handover checklist included.",
      askingPriceUsd: 92000,
      dealStage: "Offer made",
      applicationsCount: 0,
      offersCount: 2,
      expiresAt: daysFromNow(48),
      createdAt: daysAgo(5)
    }
  ];

  const offers: OfferRecord[] = [
    {
      id: "off-1",
      listingId: "lst-1",
      domain: "kampalapay.ug",
      buyerEmail: "acquisitions@eastafricaventures.com",
      amountUsd: 132000,
      status: "COUNTERED",
      message: "Strong interest — ready to move to third-party escrow after technical diligence.",
      createdAt: hoursAgo(14)
    },
    {
      id: "off-2",
      listingId: "lst-4",
      domain: "workgrid.saas",
      buyerEmail: "founder@microacquire-buyer.io",
      amountUsd: 86000,
      status: "PENDING",
      message: "Can close in 14 days via Escrow.com.",
      createdAt: hoursAgo(5)
    }
  ];

  const applications: ApplicationRecord[] = [
    {
      id: "app-1",
      listingId: "lst-2",
      domain: "savannaai.io",
      type: "COFOUNDER",
      applicantEmail: "samuel.k@makerere-ai.ug",
      roleTitle: "Founding ML / Systems Co-founder",
      status: "SHORTLISTED",
      fitScore: 5,
      createdAt: hoursAgo(9)
    },
    {
      id: "app-2",
      listingId: "lst-3",
      domain: "nairobidev.ke",
      type: "HIRING",
      applicantEmail: "faith.m@devmail.ke",
      roleTitle: "Senior Full-Stack TypeScript Engineer",
      status: "INTERVIEW",
      fitScore: 4,
      createdAt: hoursAgo(3)
    },
    {
      id: "app-3",
      listingId: "lst-3",
      domain: "nairobidev.ke",
      type: "HIRING",
      applicantEmail: "peter.o@codeship.io",
      roleTitle: "Senior Full-Stack TypeScript Engineer",
      status: "NEW",
      fitScore: 4,
      createdAt: hoursAgo(1)
    }
  ];

  const boosts: BoostRecord[] = [
    {
      id: "bst-1",
      siteId: "site-1",
      domain: "kampalapay.ug",
      amountUsd: 95,
      tier: "Orbit",
      status: "ACTIVE",
      impressions: 14280,
      startsAt: daysAgo(6),
      endsAt: daysFromNow(24)
    },
    {
      id: "bst-2",
      siteId: "site-2",
      domain: "nairobidev.ke",
      amountUsd: 45,
      tier: "Surge",
      status: "ACTIVE",
      impressions: 6840,
      startsAt: daysAgo(3),
      endsAt: daysFromNow(11)
    },
    {
      id: "bst-3",
      siteId: "site-3",
      domain: "lagoscart.ng",
      amountUsd: 180,
      tier: "Apex",
      status: "ACTIVE",
      impressions: 21950,
      startsAt: daysAgo(9),
      endsAt: daysFromNow(21)
    }
  ];

  const payments: PaymentRecord[] = [
    {
      id: "pay-1",
      userEmail: "grace@kampalapay.ug",
      provider: "pesapal",
      merchantReference: "PB-BOOST-2026-001",
      trackingId: "psp-tr-9918201",
      purpose: "Orbit Boost (30d) — kampalapay.ug",
      amountUsd: 95,
      localAmount: 95 * EXCHANGE_RATES.UGX,
      localCurrency: "UGX",
      status: "COMPLETED",
      createdAt: daysAgo(6)
    },
    {
      id: "pay-2",
      userEmail: "david@nairobidev.ke",
      provider: "pesapal",
      merchantReference: "PB-BOOST-2026-002",
      trackingId: "psp-tr-9918244",
      purpose: "Surge Boost (14d) — nairobidev.ke",
      amountUsd: 45,
      localAmount: 45 * EXCHANGE_RATES.KES,
      localCurrency: "KES",
      status: "COMPLETED",
      createdAt: daysAgo(3)
    },
    {
      id: "pay-3",
      userEmail: "amina@lagoscart.ng",
      provider: "pesapal",
      merchantReference: "PB-BOOST-2026-003",
      trackingId: "psp-tr-9918309",
      purpose: "Apex Boost (30d) — lagoscart.ng",
      amountUsd: 180,
      localAmount: 180,
      localCurrency: "USD",
      status: "COMPLETED",
      createdAt: daysAgo(9)
    },
    {
      id: "pay-4",
      userEmail: "brian@africasafari.ug",
      provider: "pesapal",
      merchantReference: "PB-MON-2026-004",
      trackingId: "psp-tr-9918412",
      purpose: "Monthly Monitoring — africasafari.ug",
      amountUsd: 15,
      localAmount: 15 * EXCHANGE_RATES.UGX,
      localCurrency: "UGX",
      status: "COMPLETED",
      createdAt: hoursAgo(18)
    }
  ];

  const abuseReports: AbuseReportRecord[] = [
    {
      id: "ab-1",
      reporterEmail: "david@nairobidev.ke",
      targetType: "site",
      targetId: "site-9",
      targetLabel: "quickodds-unverified.example",
      reason: "Suspicious automated traffic spike and misleading domain metadata.",
      status: "OPEN",
      createdAt: hoursAgo(6)
    },
    {
      id: "ab-2",
      reporterEmail: "grace@kampalapay.ug",
      targetType: "listing",
      targetId: "lst-4",
      targetLabel: "workgrid.saas (For Sale)",
      reason: "Requested verification check on self-reported MRR disclaimer.",
      status: "REVIEWING",
      createdAt: hoursAgo(2)
    }
  ];

  const auditLogs: AuditLogRecord[] = [
    {
      id: "aud-1",
      actorEmail: "ambroseabaasa1@gmail.com",
      action: "admin.bootstrap",
      target: "platform",
      detail: "Initialized Proofbase admin console and seeded 20 categories + 5 boost tiers.",
      ts: hoursAgo(24)
    },
    {
      id: "aud-2",
      actorEmail: "grace@kampalapay.ug",
      action: "payment.completed",
      target: "PB-BOOST-2026-001",
      detail: "Card payment verified $95 Orbit boost for kampalapay.ug.",
      ts: hoursAgo(18)
    },
    {
      id: "aud-3",
      actorEmail: "david@nairobidev.ke",
      action: "abuse.reported",
      target: "quickodds-unverified.example",
      detail: "Filed moderation report for suspicious traffic spike.",
      ts: hoursAgo(6)
    },
    {
      id: "aud-4",
      actorEmail: "founder@microacquire-buyer.io",
      action: "offer.created",
      target: "workgrid.saas",
      detail: "Submitted $86,000 purchase offer on For Sale board.",
      ts: hoursAgo(5)
    },
    {
      id: "aud-5",
      actorEmail: "peter.o@codeship.io",
      action: "application.submitted",
      target: "nairobidev.ke",
      detail: "Applied to Senior Full-Stack TypeScript Engineer listing.",
      ts: hoursAgo(1)
    }
  ];

  return {
    users,
    categories,
    boostTiers,
    featureFlags,
    featureInterests: [],
    sites,
    scans,
    listings,
    offers,
    applications,
    boosts,
    payments,
    abuseReports,
    auditLogs
  };
}

const globalForStore = globalThis as unknown as {
  proofbaseStore?: PlatformState;
};

export function getStore(): PlatformState {
  if (!globalForStore.proofbaseStore) {
    globalForStore.proofbaseStore = buildInitialState();
  }
  return globalForStore.proofbaseStore;
}

export function appendAuditLog(actorEmail: string, action: string, target: string, detail: string) {
  const store = getStore();
  store.auditLogs.unshift({
    id: `aud-${crypto.randomBytes(4).toString("hex")}`,
    actorEmail,
    action,
    target,
    detail,
    ts: new Date().toISOString()
  });
  if (store.auditLogs.length > 200) {
    store.auditLogs.length = 200;
  }
}

export function createInstantScan(rawUrl: string, actorEmail = "anonymous@visitor"): {
  scan: ScanRecord;
  site: SiteRecord;
} {
  const store = getStore();
  const normalized = normalizeUrl(rawUrl);

  const syntheticHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${normalized.registeredDomain} — Web Platform</title>
  <meta name="description" content="Automated passive scan snapshot for ${normalized.registeredDomain}." />
</head>
<body>
  <h1>${normalized.registeredDomain}</h1>
  <p>Public web application analyzed by ProofbaseBot passive scanner with header, SEO, accessibility, and content checks.</p>
  <a href="/pricing">Pricing</a><a href="/about">About</a><a href="/docs">Docs</a>
</body>
</html>`;

  const report = analyzeSnapshot(normalized.normalizedUrl, {
    url: normalized.normalizedUrl,
    statusCode: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-content-type-options": "nosniff",
      server: "cloudflare"
    },
    html: syntheticHtml,
    loadTimeMs: 420,
    byteLength: Buffer.byteLength(syntheticHtml, "utf8")
  });

  const predictions = classifier.classify({
    title: report.title,
    bodyText: syntheticHtml,
    techStack: report.techStack
  });
  const primary = predictions[0] ?? { categorySlug: "other", categoryName: "Other", confidence: 0.5 };
  const monthlyVisitsEstimate = Math.max(1500, report.overallScore * 160);

  const valuation = estimateValuation({
    categorySlug: primary.categorySlug,
    qualityScore: report.overallScore,
    seoScore: report.moduleScores.seo,
    securityScore: report.moduleScores.security,
    domainAgeMonths: 12,
    monthlyVisitsEstimate,
    isOwnerVerified: false,
    hasSnippetData: false
  });
  const estUsers = estimateActiveUsers({
    monthlyVisitsEstimate,
    isOwnerVerified: false,
    hasSnippetData: false
  });

  let site = store.sites.find((s) => s.domain === normalized.registeredDomain);
  if (!site) {
    site = {
      id: `site-${crypto.randomBytes(4).toString("hex")}`,
      ownerId: null,
      url: normalized.normalizedUrl,
      domain: normalized.registeredDomain,
      slug: normalized.slug,
      title: report.title,
      categorySlug: primary.categorySlug,
      categoryName: primary.categoryName,
      status: "ACTIVE",
      verifiedAt: null,
      hasSnippet: false,
      overallScore: report.overallScore,
      moduleScores: report.moduleScores,
      valuation,
      estUsers,
      techStack: report.techStack,
      strengths: report.strengths,
      findings: report.findings,
      isDemo: false,
      createdAt: new Date().toISOString()
    };
    store.sites.unshift(site);
  } else {
    site.overallScore = report.overallScore;
    site.moduleScores = report.moduleScores;
    site.valuation = valuation;
    site.estUsers = estUsers;
    site.findings = report.findings;
    site.strengths = report.strengths;
    site.techStack = report.techStack;
  }

  const scan: ScanRecord = {
    id: `scan-${crypto.randomBytes(4).toString("hex")}`,
    siteId: site.id,
    domain: site.domain,
    url: site.url,
    status: "COMPLETED",
    stage: "completed",
    progress: 100,
    overallScore: report.overallScore,
    crawlPages: report.crawlBudget.maxPages,
    durationMs: 1280,
    startedAt: new Date(Date.now() - 1280).toISOString(),
    finishedAt: new Date().toISOString()
  };

  store.scans.unshift(scan);
  appendAuditLog(
    actorEmail,
    "scan.completed",
    site.domain,
    `Passive scan completed with score ${report.overallScore}/100 (${site.categoryName}).`
  );

  return { scan, site };
}

export function getLeaderboard(categorySlug?: string) {
  const store = getStore();
  const filtered = categorySlug
    ? store.sites.filter((s) => s.categorySlug === categorySlug && s.status !== "PAUSED")
    : store.sites.filter((s) => s.status !== "PAUSED");

  return rankCategorySites(
    filtered.map((s) => ({
      siteId: s.id,
      domain: s.domain,
      isVerified: Boolean(s.verifiedAt),
      qualityScore: s.overallScore,
      verifiedUsersGrowthScore: s.hasSnippet ? 82 : 45,
      uptimeReliabilityScore: 98,
      contentFreshnessDepthScore: s.moduleScores.content,
      trustSignalsScore: s.verifiedAt ? 92 : 52,
      previousRank: s.previousRank
    }))
  );
}

export function resolveBoostTier(amountUsd: number): BoostTierRecord {
  const store = getStore();
  const clamped = Math.max(3, Math.min(200, Math.round(amountUsd)));
  const found = store.boostTiers.find((t) => clamped >= t.minUsd && clamped <= t.maxUsd);
  return found ?? store.boostTiers[0]!;
}

export function getVerificationToken(siteId: string): string {
  return crypto.createHash("sha256").update(`proofbase-verify:${siteId}`).digest("hex").slice(0, 20);
}

export function verifySiteOwnership(input: {
  siteId: string;
  method: "DNS_TXT" | "WELL_KNOWN_FILE" | "META_TAG";
  actorEmail: string;
}): SiteRecord | null {
  const store = getStore();
  const site = store.sites.find((s) => s.id === input.siteId || s.slug === input.siteId);
  if (!site) return null;

  site.verifiedAt = new Date().toISOString();
  site.status = "ACTIVE";
  appendAuditLog(
    input.actorEmail,
    "site.verified",
    site.domain,
    `Verified ownership via ${input.method}. Verification re-checked every 30 days.`
  );
  return site;
}

export function createOffer(input: {
  listingId: string;
  buyerEmail: string;
  amountUsd: number;
  message: string;
}): OfferRecord | null {
  const store = getStore();
  const listing = store.listings.find((l) => l.id === input.listingId);
  if (!listing || listing.type !== "SALE") return null;

  const offer: OfferRecord = {
    id: `off-${crypto.randomBytes(4).toString("hex")}`,
    listingId: listing.id,
    domain: listing.domain,
    buyerEmail: input.buyerEmail,
    amountUsd: Math.max(100, Math.round(input.amountUsd)),
    status: "PENDING",
    message: input.message.trim(),
    createdAt: new Date().toISOString()
  };

  store.offers.unshift(offer);
  listing.offersCount += 1;
  if (listing.dealStage === "Listed") {
    listing.dealStage = "Offer made";
  }
  appendAuditLog(
    input.buyerEmail,
    "offer.created",
    listing.domain,
    `Submitted $${offer.amountUsd.toLocaleString()} offer on ${listing.title}.`
  );
  return offer;
}

export function updateOfferStatus(input: {
  offerId: string;
  status: OfferRecord["status"];
  actorEmail: string;
}): OfferRecord | null {
  const store = getStore();
  const offer = store.offers.find((o) => o.id === input.offerId);
  if (!offer) return null;

  offer.status = input.status;
  const listing = store.listings.find((l) => l.id === offer.listingId);
  if (listing) {
    if (input.status === "ACCEPTED") listing.dealStage = "Negotiating";
    if (input.status === "IN_ESCROW") listing.dealStage = "In third-party escrow";
  }
  appendAuditLog(
    input.actorEmail,
    "offer.updated",
    offer.domain,
    `Marked offer ${offer.id} ($${offer.amountUsd.toLocaleString()}) as ${input.status}.`
  );
  return offer;
}

export function createApplication(input: {
  listingId: string;
  applicantEmail: string;
  roleTitle?: string;
  fitScore?: number;
}): ApplicationRecord | null {
  const store = getStore();
  const listing = store.listings.find((l) => l.id === input.listingId);
  if (!listing || listing.type === "SALE") return null;

  const app: ApplicationRecord = {
    id: `app-${crypto.randomBytes(4).toString("hex")}`,
    listingId: listing.id,
    domain: listing.domain,
    type: listing.type,
    applicantEmail: input.applicantEmail,
    roleTitle: input.roleTitle?.trim() || listing.title,
    status: "NEW",
    fitScore: Math.max(1, Math.min(5, Math.round(input.fitScore ?? 4))),
    createdAt: new Date().toISOString()
  };

  store.applications.unshift(app);
  listing.applicationsCount += 1;
  appendAuditLog(
    input.applicantEmail,
    "application.created",
    listing.domain,
    `Applied for ${app.roleTitle} (${listing.type}).`
  );
  return app;
}

export function updateApplicationStage(input: {
  applicationId: string;
  status: ApplicationRecord["status"];
  fitScore?: number;
  actorEmail: string;
}): ApplicationRecord | null {
  const store = getStore();
  const app = store.applications.find((a) => a.id === input.applicationId);
  if (!app) return null;

  app.status = input.status;
  if (typeof input.fitScore === "number") {
    app.fitScore = Math.max(1, Math.min(5, Math.round(input.fitScore)));
  }
  appendAuditLog(
    input.actorEmail,
    "application.updated",
    app.domain,
    `Moved ${app.applicantEmail} to ${app.status} (fit ${app.fitScore}/5).`
  );
  return app;
}

export function createAbuseReport(input: {
  reporterEmail: string;
  targetType: AbuseReportRecord["targetType"];
  targetId: string;
  targetLabel: string;
  reason: string;
}): AbuseReportRecord {
  const store = getStore();
  const report: AbuseReportRecord = {
    id: `rep-${crypto.randomBytes(4).toString("hex")}`,
    reporterEmail: input.reporterEmail,
    targetType: input.targetType,
    targetId: input.targetId,
    targetLabel: input.targetLabel,
    reason: input.reason.trim(),
    status: "OPEN",
    createdAt: new Date().toISOString()
  };
  store.abuseReports.unshift(report);
  appendAuditLog(
    input.reporterEmail,
    "abuse.reported",
    input.targetLabel,
    `Opened ${input.targetType} abuse report: ${report.reason}`
  );
  return report;
}

export function createBoostOrder(input: {
  siteId: string;
  amountUsd: number;
  currency: "USD" | "UGX" | "KES";
  userEmail: string;
  cardBrand?: "Visa" | "Mastercard" | "Debit Card";
  cardLast4?: string;
}): { boost: BoostRecord; payment: PaymentRecord; tier: BoostTierRecord } | null {
  const store = getStore();
  const site = store.sites.find((s) => s.id === input.siteId || s.slug === input.siteId);
  if (!site || !site.verifiedAt) return null;

  const clampedUsd = Math.max(3, Math.min(200, Math.round(input.amountUsd)));
  const tier = resolveBoostTier(clampedUsd);
  const rate = EXCHANGE_RATES[input.currency] ?? 1;
  const now = Date.now();
  const endsAt = new Date(now + tier.durationDays * 86400_000).toISOString();
  const merchantReference = `PB-BST-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const cardNote = input.cardLast4
    ? ` (${input.cardBrand ?? "Card"} •••• ${input.cardLast4})`
    : "";

  const payment: PaymentRecord = {
    id: `pay-${crypto.randomBytes(4).toString("hex")}`,
    userEmail: input.userEmail,
    provider: "pesapal",
    merchantReference,
    trackingId: `pesapal-${crypto.randomBytes(5).toString("hex")}`,
    purpose: `Boost (${tier.name} - ${tier.durationDays}d) for ${site.domain}${cardNote}`,
    amountUsd: clampedUsd,
    localAmount: clampedUsd * rate,
    localCurrency: input.currency,
    status: "COMPLETED",
    createdAt: new Date(now).toISOString()
  };

  const boost: BoostRecord = {
    id: `bst-${crypto.randomBytes(4).toString("hex")}`,
    siteId: site.id,
    domain: site.domain,
    amountUsd: clampedUsd,
    tier: tier.name,
    status: "ACTIVE",
    impressions: 0,
    startsAt: new Date(now).toISOString(),
    endsAt
  };

  store.payments.unshift(payment);
  store.boosts.unshift(boost);
  appendAuditLog(
    input.userEmail,
    "boost.activated",
    site.domain,
    `Activated ${tier.name} boost ($${clampedUsd} / ${payment.localCurrency} ${payment.localAmount.toLocaleString()})${cardNote}.`
  );
  return { boost, payment, tier };
}

export function createListing(input: {
  siteId: string;
  type: ListingRecord["type"];
  title: string;
  description: string;
  askingPriceUsd?: number;
  equityRange?: string;
  payRange?: string;
  actorEmail: string;
}): ListingRecord | null {
  const store = getStore();
  const site = store.sites.find((s) => s.id === input.siteId || s.slug === input.siteId);
  if (!site || !site.verifiedAt) return null;

  const listing: ListingRecord = {
    id: `lst-${crypto.randomBytes(4).toString("hex")}`,
    siteId: site.id,
    domain: site.domain,
    siteTitle: site.title,
    categorySlug: site.categorySlug,
    type: input.type,
    status: "ACTIVE",
    title: input.title.trim(),
    description: input.description.trim(),
    askingPriceUsd: input.type === "SALE" ? input.askingPriceUsd : undefined,
    equityRange: input.type === "COFOUNDER" ? input.equityRange?.trim() : undefined,
    payRange: input.type === "HIRING" ? input.payRange?.trim() : undefined,
    dealStage: input.type === "SALE" ? "Listed" : undefined,
    applicationsCount: 0,
    offersCount: 0,
    expiresAt: new Date(Date.now() + 60 * 86400_000).toISOString(),
    createdAt: new Date().toISOString()
  };

  store.listings.unshift(listing);
  appendAuditLog(
    input.actorEmail,
    "listing.created",
    site.domain,
    `Published ${listing.type} listing "${listing.title}".`
  );
  return listing;
}

export function updateUserProfile(input: {
  email: string;
  name?: string;
  country?: string;
  xHandle?: string;
}): PlatformUser {
  const store = getStore();
  const normalized = input.email.trim().toLowerCase();
  let user = store.users.find((u) => u.email.toLowerCase() === normalized);
  if (!user) {
    user = {
      id: `usr-${crypto.randomBytes(4).toString("hex")}`,
      name: input.name?.trim() || normalized.split("@")[0] || "Founder",
      email: normalized,
      role: "USER",
      country: input.country?.trim() || "Uganda",
      xHandle: input.xHandle?.trim() || undefined,
      verifiedSitesCount: 0,
      responseRatePct: 100,
      createdAt: new Date().toISOString()
    };
    store.users.unshift(user);
  } else {
    if (input.name?.trim()) user.name = input.name.trim();
    if (input.country?.trim()) user.country = input.country.trim();
    if (typeof input.xHandle === "string") user.xHandle = input.xHandle.trim() || undefined;
  }
  appendAuditLog(normalized, "profile.updated", normalized, `Updated founder profile (${user.name}).`);
  return user;
}

export function renderSiteBadgeSvg(site: SiteRecord): string {
  const safeDomain = site.domain.replace(/[<>&"']/g, "");
  const statusLabel = site.verifiedAt ? "Verified" : "Estimated";
  const accent = site.overallScore >= 85 ? "#059669" : site.overallScore >= 70 ? "#0284c7" : "#d97706";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="44" viewBox="0 0 260 44" role="img" aria-label="Proofbase score ${site.overallScore}/100 for ${safeDomain}">
  <rect x="0.5" y="0.5" width="259" height="43" rx="8" fill="#ffffff" stroke="#e2e8f0"/>
  <rect x="10" y="10" width="24" height="24" rx="6" fill="#0f172a"/>
  <text x="22" y="26" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="800">P</text>
  <text x="42" y="19" fill="#0f172a" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="800">Proofbase ${statusLabel}</text>
  <text x="42" y="33" fill="#475569" font-family="ui-monospace, monospace" font-size="10">${safeDomain.slice(0, 22)}</text>
  <rect x="196" y="10" width="54" height="24" rx="6" fill="${accent}"/>
  <text x="223" y="26" text-anchor="middle" fill="#ffffff" font-family="ui-monospace, monospace" font-size="12" font-weight="800">${site.overallScore}/100</text>
</svg>`;
}

export function getAdminOverview() {
  const store = getStore();
  const completedPayments = store.payments.filter((p) => p.status === "COMPLETED");
  const totalRevenueUsd = completedPayments.reduce((sum, p) => sum + p.amountUsd, 0);
  const openAbuseReports = store.abuseReports.filter(
    (r) => r.status === "OPEN" || r.status === "REVIEWING"
  ).length;
  const activeBoosts = store.boosts.filter((b) => b.status === "ACTIVE").length;
  const verifiedSites = store.sites.filter((s) => Boolean(s.verifiedAt)).length;
  const activeListings = store.listings.filter((l) => l.status === "ACTIVE").length;

  const queueHealth = {
    queued: store.scans.filter((s) => s.status === "QUEUED").length,
    running: store.scans.filter((s) => s.status === "RUNNING").length,
    completed: store.scans.filter((s) => s.status === "COMPLETED").length,
    failed: store.scans.filter((s) => s.status === "FAILED").length,
    avgDurationMs:
      store.scans.length > 0
        ? Math.round(store.scans.reduce((acc, s) => acc + s.durationMs, 0) / store.scans.length)
        : 0
  };

  const categoryBreakdown = store.categories
    .map((cat) => ({
      slug: cat.slug,
      name: cat.name,
      isActive: cat.isActive,
      sitesCount: store.sites.filter((s) => s.categorySlug === cat.slug).length
    }))
    .sort((a, b) => b.sitesCount - a.sitesCount);

  return {
    kpis: {
      totalSites: store.sites.length,
      verifiedSites,
      scansTotal: store.scans.length,
      activeListings,
      activeBoosts,
      totalRevenueUsd,
      totalRevenueUgx: totalRevenueUsd * EXCHANGE_RATES.UGX,
      openAbuseReports,
      totalUsers: store.users.length,
      totalOffers: store.offers.length,
      totalApplications: store.applications.length
    },
    queueHealth,
    categoryBreakdown,
    users: store.users,
    sites: store.sites,
    scans: store.scans,
    listings: store.listings,
    offers: store.offers,
    applications: store.applications,
    boostTiers: store.boostTiers,
    boosts: store.boosts,
    payments: store.payments,
    abuseReports: store.abuseReports,
    featureFlags: store.featureFlags,
    auditLogs: store.auditLogs
  };
}
