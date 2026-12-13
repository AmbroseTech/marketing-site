import { NextResponse } from "next/server";
import { getStore, renderSiteBadgeSvg } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const store = getStore();
  const site = store.sites.find((s) => s.slug === slug || s.domain === slug || s.id === slug);

  if (!site) {
    return NextResponse.json({ error: "Site not found." }, { status: 404 });
  }

  const svg = renderSiteBadgeSvg(site);
  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300"
    }
  });
}
