import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createApplication, getStore, updateApplicationStage } from "@/lib/store";

const createSchema = z.object({
  listingId: z.string().min(1),
  applicantEmail: z.string().email().optional(),
  roleTitle: z.string().min(2).max(120).optional(),
  fitScore: z.number().min(1).max(5).optional()
});

const patchSchema = z.object({
  applicationId: z.string().min(1),
  status: z.enum(["NEW", "SHORTLISTED", "INTERVIEW", "REJECTED", "ACCEPTED"]),
  fitScore: z.number().min(1).max(5).optional()
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  return NextResponse.json({ applications: getStore().applications });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid application payload." }, { status: 400 });
  }
  const applicantEmail = user?.email ?? parsed.data.applicantEmail;
  if (!applicantEmail) {
    return NextResponse.json({ error: "Sign in or provide an applicant email." }, { status: 401 });
  }
  const application = createApplication({
    listingId: parsed.data.listingId,
    applicantEmail,
    roleTitle: parsed.data.roleTitle,
    fitScore: parsed.data.fitScore
  });
  if (!application) {
    return NextResponse.json({ error: "Co-founder or hiring listing not found." }, { status: 404 });
  }
  return NextResponse.json({ application }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid application update." }, { status: 400 });
  }
  const application = updateApplicationStage({
    applicationId: parsed.data.applicationId,
    status: parsed.data.status,
    fitScore: parsed.data.fitScore,
    actorEmail: user.email
  });
  if (!application) {
    return NextResponse.json({ error: "Application not found." }, { status: 404 });
  }
  return NextResponse.json({ application });
}
