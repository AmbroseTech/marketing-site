export interface SiteSignals {
  title: string;
  metaDescription?: string;
  headings?: string[];
  bodyText?: string;
  techStack?: string[];
}

export interface CategoryPrediction {
  categorySlug: string;
  categoryName: string;
  confidence: number;
}

export interface SiteClassifier {
  classify(signals: SiteSignals): CategoryPrediction[];
}

export interface CategoryDefinition {
  slug: string;
  name: string;
  keywords: string[];
}

export const DEFAULT_CATEGORIES: CategoryDefinition[] = [
  { slug: "sports", name: "Sports", keywords: ["football", "soccer", "league", "match", "fitness", "sports", "athlete", "score"] },
  { slug: "games", name: "Games", keywords: ["game", "gaming", "esports", "multiplayer", "arcade", "quest", "steam", "play"] },
  { slug: "fashion", name: "Fashion", keywords: ["fashion", "apparel", "clothing", "streetwear", "boutique", "style", "wardrobe"] },
  { slug: "ai", name: "AI", keywords: ["ai", "llm", "machine learning", "neural", "agent", "copilot", "generative", "model", "prompt"] },
  { slug: "social", name: "Social", keywords: ["community", "forum", "chat", "social", "network", "followers", "feed", "messaging"] },
  { slug: "e-commerce", name: "E-commerce", keywords: ["shop", "store", "cart", "checkout", "shopify", "marketplace", "delivery", "products"] },
  { slug: "education", name: "Education", keywords: ["course", "learn", "academy", "tutorial", "school", "university", "students", "exam"] },
  { slug: "health", name: "Health", keywords: ["health", "clinic", "medical", "doctor", "wellness", "telehealth", "nutrition", "therapy"] },
  { slug: "fintech", name: "Fintech", keywords: ["payments", "banking", "mobile money", "wallet", "pesapal", "invoice", "fintech", "credit", "loans"] },
  { slug: "news-and-media", name: "News and Media", keywords: ["news", "magazine", "journalism", "breaking", "editorial", "podcast", "media", "press"] },
  { slug: "entertainment", name: "Entertainment", keywords: ["music", "movies", "streaming", "cinema", "concert", "tickets", "entertainment"] },
  { slug: "travel", name: "Travel", keywords: ["travel", "safari", "hotel", "flights", "booking", "tourism", "itinerary", "destination"] },
  { slug: "food", name: "Food", keywords: ["recipe", "restaurant", "menu", "food", "kitchen", "delivery", "coffee", "bakery"] },
  { slug: "developer-tools", name: "Developer Tools", keywords: ["api", "sdk", "cli", "developer", "github", "devops", "deploy", "compiler", "database"] },
  { slug: "saas", name: "SaaS", keywords: ["saas", "dashboard", "workflow", "crm", "analytics", "subscription", "workspace", "automation"] },
  { slug: "portfolio-and-blog", name: "Portfolio and Blog", keywords: ["portfolio", "blog", "resume", "freelance", "personal site", "essays", "projects"] },
  { slug: "crypto-and-web3", name: "Crypto and Web3", keywords: ["crypto", "blockchain", "web3", "defi", "wallet", "token", "ethereum", "solana"] },
  { slug: "real-estate", name: "Real Estate", keywords: ["property", "real estate", "apartments", "rent", "mortgage", "homes", "listings"] },
  { slug: "jobs", name: "Jobs", keywords: ["jobs", "hiring", "careers", "recruiting", "remote work", "salary", "candidates"] },
  { slug: "other", name: "Other", keywords: [] }
];

export class KeywordTfIdfClassifier implements SiteClassifier {
  constructor(private readonly categories: CategoryDefinition[] = DEFAULT_CATEGORIES) {}

  classify(signals: SiteSignals): CategoryPrediction[] {
    const corpus = [
      signals.title,
      signals.title,
      signals.metaDescription ?? "",
      ...(signals.headings ?? []),
      signals.bodyText ?? "",
      ...(signals.techStack ?? [])
    ]
      .join(" ")
      .toLowerCase();

    const scored = this.categories
      .filter((cat) => cat.slug !== "other")
      .map((cat) => {
        let hits = 0;
        for (const kw of cat.keywords) {
          const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const matches = corpus.match(new RegExp(`\\b${escaped}\\b`, "gi"));
          if (matches) {
            hits += matches.length;
          }
        }
        return { cat, hits };
      })
      .filter((item) => item.hits > 0)
      .sort((a, b) => b.hits - a.hits);

    if (scored.length === 0) {
      return [{ categorySlug: "other", categoryName: "Other", confidence: 0.45 }];
    }

    const totalHits = scored.slice(0, 3).reduce((acc, s) => acc + s.hits, 0);
    return scored.slice(0, 2).map((item) => ({
      categorySlug: item.cat.slug,
      categoryName: item.cat.name,
      confidence: Number(Math.min(0.98, Math.max(0.35, item.hits / Math.max(1, totalHits) + 0.15)).toFixed(2))
    }));
  }
}
