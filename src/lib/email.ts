export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Job Tracker <onboarding@resend.dev>";

  if (!apiKey) {
    console.log(`\n[DEV EMAIL] Password reset link for ${to}:\n${resetUrl}\n`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject: "Reset your Job Tracker password (expires in 5 minutes)",
      html: `<p>Click below to reset your password. This link expires in <strong>5 minutes</strong>:</p>
             <p><a href="${resetUrl}">${resetUrl}</a></p>`,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend email failed: ${text}`);
  }
}