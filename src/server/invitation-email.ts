import { Resend } from "resend";

export async function sendWorkspaceInvitation({ email, workspaceName, inviteUrl }: { email: string; workspaceName: string; inviteUrl: string }) {
  if (!process.env.RESEND_API_KEY) return false;
  const resend = new Resend(process.env.RESEND_API_KEY);
  const result = await resend.emails.send({ from: process.env.RESEND_FROM_EMAIL || "CareerPilot AI <noreply@example.com>", to: email, subject: `Invitation to join ${workspaceName}`, html: `<p>You have been invited to join ${escapeHtml(workspaceName)} on CareerPilot AI.</p><p><a href="${escapeHtml(inviteUrl)}">Accept invitation</a></p><p>This link expires in 7 days.</p>` });
  if (result.error) throw new Error("Workspace invitation email delivery failed.");
  return true;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}
