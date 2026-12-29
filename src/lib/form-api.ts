/**
 * Contract between the site forms and the Worker endpoints (T-05.3, T-05.4),
 * and the browser side of it. The Worker says whether sending is configured
 * and gives the public Turnstile key, so the forms never claim that a request
 * left when it did not.
 *
 * Payload (multipart/form-data): `locale`, the answers under their field
 * names (repeated for multiple choices and links), `privacy=accepted`, the
 * Turnstile token, the empty honeypot and, for a quote, `path` and the files
 * under `attachments` and `referenceFiles`.
 */

export const formEndpoints = {
  config: "/api/forms/",
  contact: "/api/contact/",
  quote: "/api/quote/",
} as const;

export type FormKind = "contact" | "quote";

/** Field a person never sees: only bots fill it (D-030). */
export const honeypotField = "extraDetails";
export const turnstileField = "turnstileToken";

/** Answer of `GET /api/forms/`. */
export type FormConfig = { ready: true; siteKey: string } | { ready: false };

export type FormError =
  "not_configured" | "rate_limited" | "too_large" | "bad_request" | "invalid" | "captcha" | "send_failed";

/** Answer of the two form endpoints. `copySent` is about the visitor's copy. */
export type FormResponse = { ok: true; copySent: boolean } | { ok: false; error: FormError; fields?: string[] };

export type FormOutcome = "sent" | "sentWithoutCopy" | "unavailable" | "rateLimited" | "failed";

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

const browserFetch: Fetcher = (input, init) => fetch(input, init);

export async function loadFormConfig(fetcher: Fetcher = browserFetch): Promise<FormConfig> {
  const response = await fetcher(formEndpoints.config, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as FormConfig;
}

/** Sends a form; every problem becomes an outcome the page can explain. */
export async function sendForm(
  kind: FormKind,
  data: FormData,
  getToken: (siteKey: string) => Promise<string>,
  fetcher: Fetcher = browserFetch
): Promise<FormOutcome> {
  try {
    const config = await loadFormConfig(fetcher);
    if (!config.ready) return "unavailable";
    data.set(turnstileField, await getToken(config.siteKey));
    const response = await fetcher(formEndpoints[kind], {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" },
    });
    const result = (await response.json()) as FormResponse;
    if (result.ok) return result.copySent ? "sent" : "sentWithoutCopy";
    if (result.error === "not_configured") return "unavailable";
    return result.error === "rate_limited" ? "rateLimited" : "failed";
  } catch {
    return "failed";
  }
}
