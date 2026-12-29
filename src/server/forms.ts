/**
 * Form endpoints on the Worker (T-05.3, T-05.4): configuration check, limits,
 * honeypot, Turnstile, validation, then the email to Sandra and the copy to
 * the visitor. The request counts as sent only when Resend took Sandra's email.
 */
import { contact } from "../data/contact";
import { isLocale } from "../i18n/config";
import { attachmentLimits } from "../lib/attachments";
import {
  honeypotField,
  turnstileField,
  type FormConfig,
  type FormError,
  type FormKind,
  type FormResponse,
} from "../lib/form-api";
import { parseContact } from "./contact-request";
import { copyEmail, requestEmail, sendEmail, type EmailSettings } from "./email";
import { parseQuote } from "./quote-request";

/** Worker settings: secrets on Cloudflare, `.dev.vars` on a computer. */
export interface FormEnv {
  RESEND_API_KEY?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  /** Optional: sender, when it is not the default one on the site domain. */
  FORMS_FROM_EMAIL?: string;
  /** Optional: inbox of the requests, when it is not the public address. */
  FORMS_TO_EMAIL?: string;
  FORM_RATE_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

const defaultSender = "Sandra Di Scipio <noreply@sandradiscipio.com>";
/** Answers and multipart wrapping around the files. */
const formOverheadBytes = 256 * 1024;
const maxBodyBytes: Record<FormKind, number> = {
  contact: formOverheadBytes,
  quote: attachmentLimits.maxTotalBytes + formOverheadBytes,
};

const statuses: Record<FormError, number> = {
  not_configured: 503,
  rate_limited: 429,
  too_large: 413,
  bad_request: 400,
  invalid: 422,
  captcha: 403,
  send_failed: 502,
};

function json(body: FormConfig | FormResponse, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

const failure = (error: FormError, fields?: string[]) =>
  json({ ok: false, error, ...(fields ? { fields } : {}) }, statuses[error]);

/** The settings, or null while something is missing: then nothing is sent. */
function settingsOf(env: FormEnv) {
  const { RESEND_API_KEY, TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, FORM_RATE_LIMITER } = env;
  if (!RESEND_API_KEY || !TURNSTILE_SITE_KEY || !TURNSTILE_SECRET_KEY || !FORM_RATE_LIMITER) return null;
  const addresses: Omit<EmailSettings, "siteUrl"> = {
    from: env.FORMS_FROM_EMAIL || defaultSender,
    sandra: env.FORMS_TO_EMAIL || contact.email,
  };
  return {
    resendKey: RESEND_API_KEY,
    siteKey: TURNSTILE_SITE_KEY,
    turnstileSecret: TURNSTILE_SECRET_KEY,
    limiter: FORM_RATE_LIMITER,
    addresses,
  };
}

export function handleFormConfig(env: FormEnv): Response {
  const settings = settingsOf(env);
  return json(settings ? { ready: true, siteKey: settings.siteKey } : { ready: false });
}

async function isHuman(token: string, secret: string, ip: string, fetcher: Fetcher): Promise<boolean> {
  if (!token) return false;
  try {
    const response = await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token, remoteip: ip }),
    });
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    console.error("Turnstile not reachable");
    return false;
  }
}

export async function handleForm(
  kind: FormKind,
  request: Request,
  env: FormEnv,
  fetcher: Fetcher = (input, init) => fetch(input, init)
): Promise<Response> {
  const settings = settingsOf(env);
  if (!settings) return failure("not_configured");

  // A browser always declares the length; without it the limit cannot be checked
  const length = Number(request.headers.get("Content-Length") ?? NaN);
  if (!(length <= maxBodyBytes[kind])) return failure("too_large");

  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (!(await settings.limiter.limit({ key: `ip:${ip}` })).success) return failure("rate_limited");

  let data: FormData;
  try {
    data = await request.formData();
  } catch {
    return failure("bad_request");
  }
  const locale = data.get("locale");
  if (!isLocale(locale)) return failure("bad_request");
  if (data.get(honeypotField)) return failure("bad_request");

  const token = data.get(turnstileField);
  if (!(await isHuman(typeof token === "string" ? token : "", settings.turnstileSecret, ip, fetcher))) {
    return failure("captcha");
  }

  const parsed = kind === "contact" ? parseContact(data, locale) : await parseQuote(data, locale);
  if (!parsed.ok) return failure("invalid", parsed.fields);

  // The copy goes to an address anyone can type: no more than a few per address
  const recipient = parsed.request.email.toLowerCase();
  if (!(await settings.limiter.limit({ key: `to:${recipient}` })).success) return failure("rate_limited");

  const { resendKey } = settings;
  const addresses = { ...settings.addresses, siteUrl: new URL(request.url).origin };
  if (!(await sendEmail(requestEmail(parsed.request, addresses), resendKey, fetcher))) return failure("send_failed");
  const copySent = await sendEmail(copyEmail(parsed.request, addresses), resendKey, fetcher);
  return json({ ok: true, copySent });
}
