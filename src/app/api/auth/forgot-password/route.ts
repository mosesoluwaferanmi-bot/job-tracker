import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { generateResetToken, hashResetToken } from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/rateLimit";
import { error } from "console";


const forgotSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid email" },
        { status: 400 }
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const limit = checkRateLimit(`reset:${normalizedEmail}`);
    if (limit.limited) {
      return NextResponse.json(
        { error: `Too many requests. Locked for ${limit.minutesLeft}minute(s).`},
        { status: 429}
      );
    }

 
    const user = await db.orm.public.User
      .where((u) => u.email.eq(normalizedEmail))
      .first();

    if (user) {
      // Delete any old unused tokens for this user so only the latest code works
      await db.orm.public.PasswordResetToken
        .where({ userId: user.id })
        .deleteAll();

      const rawToken = generateResetToken();
      const tokenHash = hashResetToken(rawToken);

      // TODO: Set expiresAt to 5 minutes from now: new Date(Date.now() + 5 * 60 * 1000)
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // <-- replace with 5 minutes from now

      await db.orm.public.PasswordResetToken.create({
        tokenHash,
        expiresAt,
        userId: user.id,
      });

      const origin = new URL(req.url).origin;
      const resetUrl = `${origin}/reset-password?token=${rawToken}`;
      await sendPasswordResetEmail(user.email, resetUrl);
    }

    // Always return 200 so attackers cannot probe which emails exist
    return NextResponse.json(
      { message: "If an account with that email exists, a reset link has been sent." },
      { status: 200 }
    );
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}