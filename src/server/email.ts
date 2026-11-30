import { Resend } from "resend";

export async function sendPasswordResetEmail({ email, name, resetUrl }: { email: string; name: string | null; resetUrl: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const resend = new Resend(apiKey);
  const from = process.env.RESEND_FROM_EMAIL || "CareerPilot AI <noreply@example.com>";
  const result = await resend.emails.send({
    from,
    to: email,
    subject: "Reset your CareerPilot password",
    html: `<p>Hi ${escapeHtml(name || "there")},</p><p>Use the link below to reset your password. It expires in 30 minutes.</p><p><a href="${escapeHtml(resetUrl)}">Reset password</a></p><p>If you didn’t request this, you can ignore this email.</p>`,
  });
  if (result.error) throw new Error("Password reset email delivery failed.");
  return true;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}
