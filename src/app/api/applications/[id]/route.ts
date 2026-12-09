import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { getCurrentUser } from "@/lib/auth";

const updateApplicationSchema = z.object({
  companyName: z.string().min(1).optional(),
  jobTitle: z.string().min(1).optional(),
  jobUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  location: z.string().optional(),
  status: z
    .enum(["SAVED", "APPLIED", "INTERVIEWING", "OFFERED", "REJECTED", "WITHDRAWN"])
    .optional(),
  notes: z.string().optional(),
});

// 1. UPDATE a job application (e.g., move from APPLIED -> INTERVIEWING)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const appId = Number(id);
    if (!Number.isInteger(appId) || appId <= 0) {
      return NextResponse.json({ error: "Invalid application id" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateApplicationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const updated = await db.orm.public.JobApplication
      .where({ id: appId, userId: user.userId })
      .update(parsed.data)

    if (!updated) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    return NextResponse.json({ application: updated }, { status: 200 });
  } catch (err) {
    console.error("PATCH /api/applications/[id] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// 2. DELETE a job application
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const appId = Number(id);
    if (!Number.isInteger(appId) || appId <= 0) {
      return NextResponse.json({ error: "Invalid application id" }, { status: 400 });
    }

    const deleted = await db.orm.public.JobApplication
       .where({ id: appId, userId: user.userId })
       .delete();
    if (!deleted) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (err) {
    console.error("DELETE /api/applications/[id] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}