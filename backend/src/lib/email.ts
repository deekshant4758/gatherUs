import { env } from "./env";
import { formatDateTime } from "./format";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

type ConfirmationEmail = {
  to: string;
  attendeeName: string;
  eventName: string;
  eventDate: string;
  venue: string;
  ticketName: string;
  code: string;
};

export async function sendRegistrationEmail(data: ConfirmationEmail): Promise<boolean> {
  const ticketUrl = `${env.appUrl}/ticket/${encodeURIComponent(data.code)}`;
  const subject = `You're registered for ${data.eventName}`;

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#f6f6f9;font-family:'DM Sans',Arial,sans-serif;color:#191a23;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e6e6ef;border-radius:14px;overflow:hidden;">
          <tr><td style="padding:28px 32px 0;">
            <p style="margin:0;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#6b6b80;">GatherUs</p>
            <h1 style="margin:16px 0 8px;font-family:Georgia,serif;font-size:28px;line-height:1.2;font-weight:600;">You're in, ${escapeHtml(data.attendeeName.split(" ")[0] || data.attendeeName)}.</h1>
            <p style="margin:0 0 20px;color:#55556b;font-size:15px;line-height:1.6;">Your seat for <strong>${escapeHtml(data.eventName)}</strong> is confirmed. We can't wait to see you there.</p>
          </td></tr>
          <tr><td style="padding:0 32px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6e6ef;border-bottom:1px solid #e6e6ef;">
              <tr><td style="padding:16px 0;font-size:14px;color:#55556b;">When</td><td align="right" style="padding:16px 0;font-size:14px;font-weight:600;">${escapeHtml(data.eventDate)}</td></tr>
              <tr><td style="padding:0 0 16px;font-size:14px;color:#55556b;">Where</td><td align="right" style="padding:0 0 16px;font-size:14px;font-weight:600;">${escapeHtml(data.venue || "See event page")}</td></tr>
              <tr><td style="padding:0 0 16px;font-size:14px;color:#55556b;">Ticket</td><td align="right" style="padding:0 0 16px;font-size:14px;font-weight:600;">${escapeHtml(data.ticketName)}</td></tr>
              <tr><td style="padding:0 0 16px;font-size:14px;color:#55556b;">Registration ID</td><td align="right" style="padding:0 0 16px;font-size:14px;font-weight:600;font-family:monospace;">${escapeHtml(data.code)}</td></tr>
            </table>
          </td></tr>
          <tr><td style="padding:24px 32px 32px;">
            <a href="${ticketUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;padding:12px 20px;font-size:14px;font-weight:600;">View your ticket</a>
            <p style="margin:20px 0 0;color:#83839a;font-size:12px;line-height:1.6;">The ticket page contains a QR code to show at the door. If you can't attend, simply let the organizer know.</p>
          </td></tr>
        </table>
        <p style="margin:16px 0 0;color:#9595a8;font-size:12px;">Sent with GatherUs · ${escapeHtml(formatDateTime(new Date()))}</p>
      </td></tr>
    </table>
  </body>
</html>`;

  if (!env.brevoApiKey) {
    console.info(`[gatherus:email] BREVO_API_KEY not set. Confirmation for ${data.to}: ${ticketUrl}`);
    return false;
  }

  if (/resend\.dev/i.test(env.emailFrom)) {
    console.error(
      `[gatherus:email] EMAIL_FROM is the old default sender ("${env.emailFrom}"). Set it to an address verified in Brevo → Senders & IPs.`,
    );
    return false;
  }

  const sender = parseSender(env.emailFrom);

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.brevoApiKey,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender,
        to: [{ email: data.to }],
        subject,
        htmlContent: html,
      }),
    });
    if (!response.ok) {
      console.error(`[gatherus:email] Brevo responded ${response.status}: ${await response.text()}`);
      return false;
    }
    console.info(`[gatherus:email] Sent confirmation for ${data.code} to ${data.to}.`);
    return true;
  } catch (error) {
    console.error("[gatherus:email] Failed to send confirmation email:", error);
    return false;
  }
}

function parseSender(value: string): { name: string; email: string } {
  const match = value.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (match) {
    return { name: match[1] || "GatherUs", email: match[2].trim() };
  }
  return { name: "GatherUs", email: value.trim() };
}
