/**
 * Emails of the forms (D-009, D-014, D-027): the request to Sandra, with the
 * files, and the copy to the visitor, with only the file names (D-015). Both
 * in the language of the form, as HTML and plain text.
 */
import { emailText } from "../i18n/email";
import { fill } from "../lib/quote";
import type { Attachment, FormRequest, Section } from "./form-request";

export interface EmailMessage {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
  attachments: Attachment[];
}

export interface EmailAddresses {
  /** Sender on the domain verified in Resend. */
  from: string;
  /** Sandra's inbox. */
  sandra: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface Content {
  title: string;
  intro: string;
  sections: Section[];
  notes: string[];
}

const styles = {
  body: "margin:0;padding:32px 16px;background:#ffffff;color:#1d1d1b;font-family:'Plus Jakarta Sans',Arial,sans-serif;font-size:16px;line-height:1.5",
  title: "margin:0 0 16px;font-size:26px;line-height:1.25",
  section: "margin:32px 0 8px;padding-top:16px;border-top:1px solid #d9d9d9;font-size:18px",
  label:
    "padding:8px 16px 8px 0;width:160px;color:#5f5f5f;font-size:14px;font-weight:normal;text-align:left;vertical-align:top",
  value: "padding:8px 0;font-size:16px;vertical-align:top;white-space:pre-line;word-break:break-word",
} as const;

function renderHtml(locale: string, { title, intro, sections, notes }: Content): string {
  const tables = sections
    .map(({ title: heading, rows }) => {
      const lines = rows.map(
        ({ label, value }) =>
          `<tr><th scope="row" style="${styles.label}">${escapeHtml(label)}</th><td style="${styles.value}">${escapeHtml(value)}</td></tr>`
      );
      return `<h2 style="${styles.section}">${escapeHtml(heading)}</h2><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${lines.join("")}</table>`;
    })
    .join("");
  const footer = notes.map((note) => `<p style="margin:24px 0 0;color:#5f5f5f;font-size:14px">${escapeHtml(note)}</p>`);
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body style="${styles.body}"><div style="max-width:640px;margin:0 auto"><h1 style="${styles.title}">${escapeHtml(title)}</h1><p style="margin:0">${escapeHtml(intro)}</p>${tables}${footer.join("")}<p style="margin:32px 0 0;font-weight:bold">Sandra Di Scipio</p></div></body></html>`;
}

function renderText({ title, intro, sections, notes }: Content): string {
  const blocks = sections.map(({ title: heading, rows }) =>
    [heading.toUpperCase(), ...rows.map(({ label, value }) => `${label}: ${value}`)].join("\n")
  );
  return [title, intro, ...blocks, ...notes, "Sandra Di Scipio"].join("\n\n");
}

/** The email Sandra receives: replying writes to the visitor. */
export function requestEmail(request: FormRequest, addresses: EmailAddresses): EmailMessage {
  const { request: text, path } = emailText(request.locale);
  const quote = request.kind === "quote";
  const values = { name: request.name, email: request.email, path: request.pathName };
  const content: Content = {
    title: quote ? text.quoteTitle : text.contactTitle,
    intro: fill(text.intro, values),
    sections: quote
      ? [{ title: path, rows: [{ label: path, value: request.pathName }] }, ...request.sections]
      : request.sections,
    notes: [],
  };
  return {
    from: addresses.from,
    to: addresses.sandra,
    replyTo: request.email,
    subject: fill(quote ? text.quoteSubject : text.contactSubject, values),
    html: renderHtml(request.locale, content),
    text: renderText(content),
    attachments: request.attachments,
  };
}

/** The visitor's copy: replying writes to Sandra. Files are only listed by name. */
export function copyEmail(request: FormRequest, addresses: EmailAddresses): EmailMessage {
  const { copy: text, path } = emailText(request.locale);
  const quote = request.kind === "quote";
  const content: Content = {
    title: fill(text.title, { name: request.name }),
    intro: quote ? text.quoteIntro : text.contactIntro,
    sections: quote
      ? [{ title: path, rows: [{ label: path, value: request.pathName }] }, ...request.sections]
      : request.sections,
    notes: [text.outro, text.ignore],
  };
  return {
    from: addresses.from,
    to: request.email,
    replyTo: addresses.sandra,
    subject: quote ? text.quoteSubject : text.contactSubject,
    html: renderHtml(request.locale, content),
    text: renderText(content),
    attachments: [],
  };
}

/**
 * JSON body for Resend. Base64 needs no JSON escaping, so the files are joined
 * as they are: 20 MB through `JSON.stringify` would cost several times the CPU.
 */
export function resendBody(message: EmailMessage): Blob {
  const { from, to, replyTo, subject, html, text, attachments } = message;
  const head = JSON.stringify({ from, to: [to], reply_to: replyTo, subject, html, text });
  if (attachments.length === 0) return new Blob([head], { type: "application/json" });
  const parts: string[] = [head.slice(0, -1), ',"attachments":['];
  attachments.forEach(({ filename, contentType, bytes }, index) => {
    const open = JSON.stringify({ filename, content_type: contentType }).slice(0, -1);
    parts.push(`${index ? "," : ""}${open},"content":"`, Buffer.from(bytes).toString("base64"), '"}');
  });
  parts.push("]}");
  return new Blob(parts, { type: "application/json" });
}

type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

/** Sends one email. Logs only the status: never addresses or answers. */
export async function sendEmail(message: EmailMessage, apiKey: string, fetcher: Fetcher): Promise<boolean> {
  try {
    const response = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        // Resend refuses requests without it
        "User-Agent": "website-forms/1.0",
      },
      body: resendBody(message),
    });
    if (!response.ok) console.error("Resend refused an email", response.status);
    return response.ok;
  } catch {
    console.error("Resend not reachable");
    return false;
  }
}
