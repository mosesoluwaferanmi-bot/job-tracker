import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { hashPassword, hashResetToken } from "@/lib/auth";

const resetSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const tokenHash = hashResetToken(parsed.data.token);
    const record = await db.orm.public.PasswordResetToken
      .where({ tokenHash })
      .first();

    // TODO: Check if !record OR record.expiresAt < new Date()
    if (!record || record.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Reset link is invalid or has expired (5-minute limit)." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);

    // Update password and delete all reset tokens for this user
    await db.orm.public.User
      .where({ id: record.userId })
      .update({ passwordHash });

    await db.orm.public.PasswordResetToken
      .where({ userId: record.userId })
      .deleteAll();

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}