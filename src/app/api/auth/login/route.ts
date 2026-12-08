import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { createSessionToken, verifyPassword } from "@/lib/auth";


const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const user = await db.orm.public.User
       .where((u) => u.email.eq(normalizedEmail))
       .first();

    if (!user || !(await verifyPassword(password,user.passwordHash))) {
        return NextResponse.json(
          { error: "Invalid email or password" },
          { status: 401 }
        );
    }

    const token = await createSessionToken({ userId: user.id, email: user.email })
    const res = NextResponse.json(
      { user: { id: user.id, name: user.name, email: user.email } },
      { status: 200 }
    );

    res.cookies.set("session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}