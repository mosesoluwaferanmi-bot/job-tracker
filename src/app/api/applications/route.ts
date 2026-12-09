import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { getCurrentUser } from "@/lib/auth";

const createApplicationSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  jobTitle: z.string().min(1, "Job title is required"),
  jobUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  location: z.string().optional(),
  status: z
    .enum(["SAVED", "APPLIED", "INTERVIEWING", "OFFERED", "REJECTED", "WITHDRAWN"])
    .optional(),
  notes: z.string().optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
       return NextResponse.json({ error: "Unauthorised"}, {status: 401 });
    }

    const applications = await db.orm.public.JobApplication
      .where((a) => a.userId.eq(user.userId))
      .orderBy((a) => a.createdAt.desc())
      .all();

    return NextResponse.json({ applications }, { status: 200 });
  } catch (err) {
    console.error("GET /api/applications error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// 2. CREATE a new job application for the logged-in user
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createApplicationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const application = await db.orm.public.JobApplication.create({
      companyName: data.companyName,
      jobTitle: data.jobTitle,
      jobUrl: data.jobUrl || null,
      location: data.location || null,
      status: data.status ?? "SAVED",
      notes: data.notes || null,
      
      userId: user.userId, 
    });

    return NextResponse.json({ application }, { status: 201 });
  } catch (err) {
    console.error("POST /api/applications error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}