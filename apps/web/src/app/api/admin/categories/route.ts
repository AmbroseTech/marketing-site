import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { appendAuditLog, getStore } from "@/lib/store";

const CreateCategorySchema = z.object({
  name: z.string().min(2).max(60)
});

const ToggleCategorySchema = z.object({
  slug: z.string().min(1),
  isActive: z.boolean()
});

export async function POST(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Category name must be 2–60 characters." }, { status: 400 });
  }

  const name = parsed.data.name.trim();
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const store = getStore();
  if (store.categories.some((c) => c.slug === slug)) {
    return NextResponse.json({ error: "Category already exists." }, { status: 409 });
  }

  const category = { slug, name, isActive: true };
  store.categories.push(category);

  appendAuditLog(admin.email, "category.created", slug, `Added category "${name}".`);
  return NextResponse.json({ category }, { status: 201 });
}

export async function PATCH(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ToggleCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid category update." }, { status: 400 });
  }

  const store = getStore();
  const cat = store.categories.find((c) => c.slug === parsed.data.slug);
  if (!cat) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  cat.isActive = parsed.data.isActive;
  appendAuditLog(
    admin.email,
    "category.toggled",
    cat.slug,
    `Set category "${cat.name}" active=${cat.isActive}.`
  );
  return NextResponse.json({ category: cat });
}
