import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { createSessionToken, hashPassword } from "@/lib/auth";

const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    // 1. Check if email already exists
    const existing = await db.orm.public.User
      .where((u) => u.email.eq(normalizedEmail))
      .first();

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    // 2. Hash password & create user (notice .select omits passwordHash!)
    const passwordHash = await hashPassword(password);
    const user = await db.orm.public.User
      .select("id", "name", "email")
      .create({ name, email: normalizedEmail, passwordHash });

    // 3. Sign session cookie
    const token = await createSessionToken({ userId: user.id, email: user.email });
    const res = NextResponse.json({ user }, { status: 201 });

    res.cookies.set("session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return res;
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}