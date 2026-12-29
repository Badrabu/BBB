import {
  CONTACT_CATEGORY_LABELS,
  type ContactCategory,
} from "@shared/constants/brand";

export interface ContactEmailPayload {
  submissionId: string;
  name: string;
  email: string;
  organization: string;
  category: ContactCategory;
  subject: string;
  message: string;
  sourceAttribution: string;
  projectName?: string | null;
}

export interface EmailSendResult {
  status: "sent" | "failed" | "skipped";
  providerId: string;
  error: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isValidEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export async function getContactEmailConfig(db: D1Database): Promise<{
  recipientEmail: string;
  senderEmail: string;
  senderName: string;
}> {
  const { results } = await db
    .prepare(
      `SELECT key, value FROM site_settings
       WHERE key IN ('contact_recipient_email', 'contact_sender_email', 'contact_sender_name')`
    )
    .all<{ key: string; value: string }>();

  const map = new Map((results ?? []).map((r) => [r.key, r.value.trim()]));
  return {
    recipientEmail: map.get("contact_recipient_email") ?? "",
    senderEmail: map.get("contact_sender_email") ?? "",
    senderName: map.get("contact_sender_name") || "BUILT BY BADRDEEN",
  };
}

export async function sendContactNotificationEmail(options: {
  apiKey?: string;
  recipientEmail: string;
  senderEmail: string;
  senderName: string;
  payload: ContactEmailPayload;
  fetchFn?: typeof fetch;
}): Promise<EmailSendResult> {
  const apiKey = options.apiKey?.trim();
  const recipient = options.recipientEmail.trim();
  const sender = options.senderEmail.trim();
  const senderName = options.senderName.trim() || "BUILT BY BADRDEEN";

  if (!apiKey) {
    return {
      status: "skipped",
      providerId: "",
      error: "RESEND_API_KEY secret is not configured.",
    };
  }
  if (!isValidEmailAddress(recipient) || !isValidEmailAddress(sender)) {
    return {
      status: "skipped",
      providerId: "",
      error:
        "Contact recipient or sender email is not configured in Admin Settings.",
    };
  }

  const { payload } = options;
  const categoryLabel = CONTACT_CATEGORY_LABELS[payload.category];
  const emailSubject = payload.subject
    ? `[${categoryLabel}] ${payload.subject}`
    : `[${categoryLabel}] New message from ${payload.name}`;

  const textLines = [
    `New contact submission on BUILT BY BADRDEEN`,
    `Submission ID: ${payload.submissionId}`,
    `Category: ${categoryLabel}`,
    `From: ${payload.name} <${payload.email}>`,
    ...(payload.organization ? [`Organization: ${payload.organization}`] : []),
    ...(payload.projectName ? [`Project: ${payload.projectName}`] : []),
    ...(payload.sourceAttribution
      ? [`Attribution Source: ${payload.sourceAttribution}`]
      : []),
    "",
    "Message:",
    payload.message,
  ];

  const html = `
    <div style="font-family:Inter,system-ui,-apple-system,sans-serif;color:#111827;max-width:600px;margin:0 auto;padding:24px;background:#F6F4EF;border:1px solid #D9E0E7;border-radius:10px;">
      <p style="font-family:monospace;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#4B756B;margin:0 0 8px;">BUILT BY BADRDEEN · CONTACT INBOX</p>
      <h1 style="font-size:20px;margin:0 0 16px;color:#0B1220;">${escapeHtml(emailSubject)}</h1>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:16px;">
        <tr><td style="padding:4px 0;color:#525F70;width:130px;">From</td><td style="padding:4px 0;"><strong>${escapeHtml(payload.name)}</strong> &lt;${escapeHtml(payload.email)}&gt;</td></tr>
        ${payload.organization ? `<tr><td style="padding:4px 0;color:#525F70;">Organization</td><td style="padding:4px 0;">${escapeHtml(payload.organization)}</td></tr>` : ""}
        <tr><td style="padding:4px 0;color:#525F70;">Category</td><td style="padding:4px 0;">${escapeHtml(categoryLabel)}</td></tr>
        ${payload.projectName ? `<tr><td style="padding:4px 0;color:#525F70;">Project</td><td style="padding:4px 0;">${escapeHtml(payload.projectName)}</td></tr>` : ""}
        ${payload.sourceAttribution ? `<tr><td style="padding:4px 0;color:#525F70;">Source</td><td style="padding:4px 0;">${escapeHtml(payload.sourceAttribution)}</td></tr>` : ""}
      </table>
      <div style="background:#FFFFFF;border:1px solid #D9E0E7;border-radius:8px;padding:16px;font-size:14px;line-height:1.65;white-space:pre-wrap;">${escapeHtml(payload.message)}</div>
      <p style="font-family:monospace;font-size:11px;color:#8995A5;margin:16px 0 0;">ID: ${escapeHtml(payload.submissionId)} · Reply directly to respond to ${escapeHtml(payload.name)}.</p>
    </div>
  `.trim();

  const doFetch = options.fetchFn ?? fetch;
  try {
    const res = await doFetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `${senderName} <${sender}>`,
        to: [recipient],
        reply_to: payload.email,
        subject: emailSubject,
        text: textLines.join("\n"),
        html,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      error?: string;
    };

    if (!res.ok) {
      return {
        status: "failed",
        providerId: "",
        error: data.message || data.error || `Resend returned HTTP ${res.status}`,
      };
    }

    return {
      status: "sent",
      providerId: data.id ?? "",
      error: "",
    };
  } catch (err) {
    return {
      status: "failed",
      providerId: "",
      error: err instanceof Error ? err.message : "Network error contacting Resend",
    };
  }
}
