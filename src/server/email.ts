/**
 * Emails of the forms (D-009, D-014, D-027): the request to Sandra, with the
 * files, and the copy to the visitor, with only the file names (D-015). Both
 * in the language of the form, as HTML and plain text.
 */
import { contact, emailHref, phoneHref, whatsappHref } from "../data/contact";
import { useTranslations } from "../i18n";
import { emailText } from "../i18n/email";
import { fill } from "../lib/quote";
import { renderHtml, renderText, type EmailContent } from "./email-template";
import type { Attachment, FormRequest } from "./form-request";

export interface EmailMessage {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
  attachments: Attachment[];
}

export interface EmailSettings {
  /** Sender on the domain verified in Resend. */
  from: string;
  /** Sandra's inbox. */
  sandra: string;
  /** Address of the site that got the request: the logo is there. */
  siteUrl: string;
}

/** The email Sandra receives: replying writes to the visitor. */
export function requestEmail(request: FormRequest, settings: EmailSettings): EmailMessage {
  const { request: text } = emailText(request.locale);
  const quote = request.kind === "quote";
  const values = { name: request.name, email: request.email, path: request.pathName };
  const subject = fill(quote ? text.quoteSubject : text.contactSubject, values);
  const content: EmailContent = {
    eyebrow: quote ? request.pathName : text.eyebrow,
    title: quote ? text.quoteTitle : text.contactTitle,
    intro: fill(text.intro, values),
    action: {
      label: fill(text.reply, values),
      href: `mailto:${encodeURIComponent(request.email).replace("%40", "@")}?subject=${encodeURIComponent(`Re: ${subject}`)}`,
    },
    sections: request.sections,
    notes: [],
    links: [],
    tagline: useTranslations(request.locale)("footer.tagline"),
  };
  return {
    from: settings.from,
    to: settings.sandra,
    replyTo: request.email,
    subject,
    html: renderHtml(request.locale, settings.siteUrl, content),
    text: renderText(content),
    attachments: request.attachments,
  };
}

/** The visitor's copy: replying writes to Sandra. Files are only listed by name. */
export function copyEmail(request: FormRequest, settings: EmailSettings): EmailMessage {
  const { copy: text } = emailText(request.locale);
  const quote = request.kind === "quote";
  const t = useTranslations(request.locale);
  const content: EmailContent = {
    eyebrow: quote ? request.pathName : text.eyebrow,
    title: fill(text.title, { name: request.name }),
    intro: quote ? text.quoteIntro : text.contactIntro,
    sections: request.sections,
    notes: [text.outro, text.ignore],
    links: [
      { label: "WhatsApp", href: whatsappHref(t("whatsapp.message")) },
      { label: contact.email, href: emailHref() },
      { label: contact.phoneDisplay, href: phoneHref() },
    ],
    tagline: t("footer.tagline"),
  };
  return {
    from: settings.from,
    to: request.email,
    replyTo: settings.sandra,
    subject: quote ? text.quoteSubject : text.contactSubject,
    html: renderHtml(request.locale, settings.siteUrl, content),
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
