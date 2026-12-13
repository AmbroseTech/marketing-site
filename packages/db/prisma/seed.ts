import { PrismaClient, UserRole, ListingType, ScanStatus, AbuseReportStatus, FeatureFlagMode } from "@prisma/client";

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "Sports", slug: "sports" },
  { name: "Games", slug: "games" },
  { name: "Fashion", slug: "fashion" },
  { name: "AI", slug: "ai" },
  { name: "Social", slug: "social" },
  { name: "E-commerce", slug: "e-commerce" },
  { name: "Education", slug: "education" },
  { name: "Health", slug: "health" },
  { name: "Fintech", slug: "fintech" },
  { name: "News and Media", slug: "news-and-media" },
  { name: "Entertainment", slug: "entertainment" },
  { name: "Travel", slug: "travel" },
  { name: "Food", slug: "food" },
  { name: "Developer Tools", slug: "developer-tools" },
  { name: "SaaS", slug: "saas" },
  { name: "Portfolio and Blog", slug: "portfolio-and-blog" },
  { name: "Crypto and Web3", slug: "crypto-and-web3" },
  { name: "Real Estate", slug: "real-estate" },
  { name: "Jobs", slug: "jobs" },
  { name: "Other", slug: "other" }
];

const BOOST_TIERS = [
  {
    name: "Spark",
    minUsd: 3,
    maxUsd: 9,
    durationDays: 3,
    rotationWeight: 1,
    placements: "Featured strip in the site's category"
  },
  {
    name: "Rise",
    minUsd: 10,
    maxUsd: 29,
    durationDays: 7,
    rotationWeight: 2,
    placements: "Category featured strip + highlighted card on its board"
  },
  {
    name: "Surge",
    minUsd: 30,
    maxUsd: 79,
    durationDays: 14,
    rotationWeight: 4,
    placements: "Homepage rotation + share-ready spotlight card for X"
  },
  {
    name: "Orbit",
    minUsd: 80,
    maxUsd: 149,
    durationDays: 30,
    rotationWeight: 6,
    placements: "Weekly newsletter slot + priority rotation"
  },
  {
    name: "Apex",
    minUsd: 150,
    maxUsd: 200,
    durationDays: 30,
    rotationWeight: 8,
    placements: "Maximum rotation weight + newsletter spotlight + weekly performance report"
  }
];

const FEATURE_FLAGS = [
  { key: "boosts", label: "Boost Visibility Slider", description: "Allow verified owners to purchase featured boosts via Pesapal.", enabled: true, mode: FeatureFlagMode.ON },
  { key: "monitoring", label: "Monthly Monitoring", description: "Automatic scheduled re-scans and uptime alerts for verified sites.", enabled: true, mode: FeatureFlagMode.ON },
  { key: "pdf_export", label: "PDF Report Export", description: "Paid downloadable PDF audit reports.", enabled: false, mode: FeatureFlagMode.OFF },
  { key: "ga_connector", label: "Google Analytics Connector", description: "Optional read-only GA4 and Search Console verified traffic sync.", enabled: false, mode: FeatureFlagMode.OFF },
  { key: "active_zap_scans", label: "Active OWASP ZAP Scans", description: "Opt-in active security testing for verified sites with owner consent.", enabled: false, mode: FeatureFlagMode.OFF },
  { key: "chat", label: "Chat", description: "Messaging for people connected through a listing, application, or offer.", enabled: false, mode: FeatureFlagMode.OFF },
  { key: "chat_attachments", label: "Chat attachments", description: "File uploads and previews in chat. Requires Chat.", enabled: false, mode: FeatureFlagMode.OFF },
  { key: "chat_voice_notes", label: "Chat voice notes", description: "Voice-note recording and playback. Requires Chat.", enabled: false, mode: FeatureFlagMode.OFF },
  { key: "calls_audio", label: "Audio calls", description: "One-to-one audio calls. Requires Chat.", enabled: false, mode: FeatureFlagMode.OFF },
  { key: "calls_video", label: "Video calls", description: "One-to-one video calls and screen share. Requires Audio calls.", enabled: false, mode: FeatureFlagMode.OFF },
  { key: "push_notifications", label: "Push notifications", description: "Web Push for messages and calls. Requires Chat.", enabled: false, mode: FeatureFlagMode.OFF }
];

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.DEMO_SEED_ENABLED !== "true") {
    throw new Error("Refusing to seed demo data in production.");
  }

  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: cat
    });
  }

  for (const tier of BOOST_TIERS) {
    await prisma.boostTier.upsert({
      where: { name: tier.name },
      update: tier,
      create: tier
    });
  }

  for (const flag of FEATURE_FLAGS) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: { label: flag.label, description: flag.description },
      create: { ...flag, allowlistEmails: [], comingSoon: false }
    });
  }

  const admin = await prisma.user.upsert({
    where: { email: "ambroseabaasa1@gmail.com" },
    update: { role: UserRole.ADMIN, name: "Ambrose Abaasa" },
    create: {
      email: "ambroseabaasa1@gmail.com",
      name: "Ambrose Abaasa",
      role: UserRole.ADMIN,
      country: "Uganda",
      bio: "Founder & Platform Administrator",
      publicProfile: true
    }
  });

  const allCategories = await prisma.category.findMany();

  for (let i = 1; i <= 50; i++) {
    const cat = allCategories[(i - 1) % allCategories.length]!;
    const domain = `demo-site-${i}.proofbase.example`;
    const verified = i <= 32;
    const score = 58 + ((i * 7) % 39);

    const site = await prisma.site.upsert({
      where: { domain },
      update: {},
      create: {
        ownerId: admin.id,
        url: `https://${domain}`,
        domain,
        slug: `demo-site-${i}`,
        title: `[DEMO] ${cat.name} Platform #${i}`,
        verifiedAt: verified ? new Date(Date.now() - i * 86400_000) : null,
        isDemo: true
      }
    });

    await prisma.siteCategory.upsert({
      where: { siteId_categoryId: { siteId: site.id, categoryId: cat.id } },
      update: { confidence: 0.92 },
      create: { siteId: site.id, categoryId: cat.id, confidence: 0.92 }
    });

    const scan = await prisma.scan.create({
      data: {
        siteId: site.id,
        status: ScanStatus.COMPLETED,
        stage: "completed",
        progress: 100,
        startedAt: new Date(Date.now() - 120_000),
        finishedAt: new Date(),
        overallScore: score,
        crawlPages: 18 + (i % 40),
        moduleScores: {
          performance: Math.min(100, score + 4),
          seo: Math.min(100, score + 2),
          accessibility: Math.max(40, score - 5),
          uiUx: Math.min(100, score + 1),
          security: Math.max(45, score - 3),
          content: score
        },
        valuation: {
          lowUsd: 4000 + i * 650,
          midUsd: 7500 + i * 1100,
          highUsd: 12000 + i * 1800,
          confidence: verified ? "high" : "low",
          label: verified ? "Verified" : "Estimated"
        },
        estUsers: {
          monthlyActiveLow: 600 + i * 120,
          monthlyActiveHigh: 1400 + i * 240,
          label: verified ? "Verified" : "Estimated"
        }
      }
    });

    await prisma.site.update({
      where: { id: site.id },
      data: { latestScanId: scan.id }
    });

    if (verified && i <= 15) {
      const types = [ListingType.SALE, ListingType.COFOUNDER, ListingType.HIRING];
      const type = types[i % 3]!;
      await prisma.listing.create({
        data: {
          siteId: site.id,
          type,
          title:
            type === ListingType.SALE
              ? `[DEMO] ${cat.name} SaaS #${i} for sale`
              : type === ListingType.COFOUNDER
                ? `[DEMO] Technical Co-founder for ${cat.name} #${i}`
                : `[DEMO] Full-Stack Engineer for ${cat.name} #${i}`,
          description: "Seeded demo listing for local development and testing.",
          askingPrice: type === ListingType.SALE ? 12000 + i * 1500 : null,
          equityRange: type === ListingType.COFOUNDER ? "15% - 30%" : null,
          payRange: type === ListingType.HIRING ? "$2,500 - $4,500/mo" : null,
          expiresAt: new Date(Date.now() + 45 * 86400_000)
        }
      });
    }
  }

  await prisma.abuseReport.create({
    data: {
      reporterId: admin.id,
      targetType: "site",
      targetId: "demo-site-49",
      reason: "Suspicious automated traffic spike reported on unverified listing.",
      status: AbuseReportStatus.OPEN
    }
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "system.seed",
      target: "database",
      metadata: { seededSites: 50, adminEmail: admin.email }
    }
  });

  console.log("Seeded Proofbase database with admin ambroseabaasa1@gmail.com and 50 demo sites.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
