import { describe, expect, it, vi } from "vitest";

import { honeypotField, turnstileField, type FormKind, type FormResponse } from "../lib/form-api";
import { handleForm, handleFormConfig, type FormEnv } from "./forms";

interface SentEmail {
  from: string;
  to: string[];
  reply_to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content_type: string; content: string }[];
}

const allow = { limit: async () => ({ success: true }) };
const configured: FormEnv = {
  RESEND_API_KEY: "resend-key",
  TURNSTILE_SITE_KEY: "site-key",
  TURNSTILE_SECRET_KEY: "turnstile-secret",
  FORMS_FROM_EMAIL: "Site <noreply@example.com>",
  FORMS_TO_EMAIL: "sandra@example.com",
  FORM_RATE_LIMITER: allow,
};

type Values = Record<string, string | string[]>;

const contactValues: Values = {
  locale: "it",
  name: "Anna Verdi",
  email: "anna@example.com",
  message: "Vorrei rifare la cucina.\nGrazie",
  privacy: "accepted",
  [honeypotField]: "",
  [turnstileField]: "token",
};

const turnkeyValues: Values = {
  ...contactValues,
  path: "turnkey",
  propertyType: "apartment",
  location: "Milano",
  size: "90",
  ownership: "owned",
  intervention: "full",
  rooms: ["kitchen", "other"],
  roomsOther: "Taverna",
  furniture: "partly",
  timing: "noRush",
  atmospheres: ["warm"],
  colors: ["sage"],
  referenceLinks: ["https://pinterest.com/anna"],
  preferredContact: "whatsapp",
  phone: "333 1234567",
  phonePrefix: "IT",
};

const designValues: Values = {
  ...contactValues,
  path: "design",
  locale: "es",
  spaceType: "house",
  rooms: "whole",
  adults: "2",
  children: "0",
  designTiming: "within1m",
  preferredContact: "email",
};

const jpeg = (name: string, size = 100) => {
  const content = new Uint8Array(size);
  content.set([0xff, 0xd8, 0xff]);
  return new File([content], name, { type: "image/jpeg" });
};

/** Fakes Turnstile and Resend: no request leaves the tests. */
function services({ human = true, resend = [200, 200] }: { human?: boolean; resend?: number[] } = {}) {
  const emails: SentEmail[] = [];
  const statuses = [...resend];
  const fetcher = vi.fn(async (url: string, init: RequestInit) => {
    if (url.includes("siteverify")) return Response.json({ success: human });
    emails.push((await new Response(init.body).json()) as SentEmail);
    return new Response("{}", { status: statuses.shift() ?? 200 });
  });
  return { emails, fetcher };
}

async function send(
  kind: FormKind,
  values: Values,
  options: { env?: FormEnv; files?: [string, File][]; length?: string | null; fake?: ReturnType<typeof services> } = {}
) {
  const { env = configured, files = [], fake = services() } = options;
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) [value].flat().forEach((item) => data.append(name, item));
  files.forEach(([name, file]) => data.append(name, file));
  const encoded = new Response(data);
  const body = await encoded.arrayBuffer();
  const headers = new Headers({
    "Content-Type": encoded.headers.get("Content-Type")!,
    "CF-Connecting-IP": "192.0.2.1",
  });
  const length = options.length === undefined ? String(body.byteLength) : options.length;
  if (length !== null) headers.set("Content-Length", length);
  const request = new Request("https://example.com/api/", { method: "POST", body, headers });
  const response = await handleForm(kind, request, env, fake.fetcher);
  return { status: response.status, result: (await response.json()) as FormResponse, ...fake };
}

describe("configuration", () => {
  it.each(["RESEND_API_KEY", "TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY", "FORM_RATE_LIMITER"] as const)(
    "sends nothing without %s",
    async (key) => {
      const env = { ...configured, [key]: undefined };
      expect(await handleFormConfig(env).json()).toEqual({ ready: false });
      const { status, result, fetcher } = await send("contact", contactValues, { env });
      expect([status, result]).toEqual([503, { ok: false, error: "not_configured" }]);
      expect(fetcher).not.toHaveBeenCalled();
    }
  );

  it("gives the browser only the public key", async () => {
    expect(await handleFormConfig(configured).json()).toEqual({ ready: true, siteKey: "site-key" });
  });
});

describe("contact form", () => {
  it("writes to Sandra and sends the copy, each answering the other", async () => {
    const { status, result, emails } = await send("contact", contactValues);
    expect([status, result]).toEqual([200, { ok: true, copySent: true }]);
    expect(emails).toHaveLength(2);
    expect(emails[0]).toMatchObject({
      from: "Site <noreply@example.com>",
      to: ["sandra@example.com"],
      reply_to: "anna@example.com",
      subject: "Nuova richiesta di contatto da Anna Verdi",
    });
    expect(emails[0]!.text).toContain("Vorrei rifare la cucina.\nGrazie");
    expect(emails[1]).toMatchObject({
      to: ["anna@example.com"],
      reply_to: "sandra@example.com",
      subject: "Ho ricevuto il tuo messaggio",
    });
  });

  it.each([
    ["en", "New contact request from Anna Verdi", "Subject: Other: Garden"],
    ["es", "Nueva solicitud de contacto de Anna Verdi", "Asunto: Otro: Garden"],
  ])("uses the language of the form (%s), with subject and phone", async (locale, subject, row) => {
    const values = { ...contactValues, locale, subject: "other", subjectOther: "Garden", phone: "333123456" };
    const { emails } = await send("contact", { ...values, phonePrefix: "IT" });
    expect(emails[0]!.subject).toBe(subject);
    expect(emails[0]!.text).toContain(row);
    expect(emails[0]!.text).toContain("+39 333123456");
    expect(emails[1]!.html).toContain(`<html lang="${locale}">`);
  });

  it("escapes the answers and keeps the subject on one line", async () => {
    const { emails } = await send("contact", {
      ...contactValues,
      name: "Anna\r\nBcc: x@example.com",
      message: '<img src="x">',
    });
    expect(emails[0]!.subject).toBe("Nuova richiesta di contatto da Anna Bcc: x@example.com");
    expect(emails[0]!.html).toContain("&lt;img src=&quot;x&quot;&gt;");
    expect(emails[0]!.html).not.toContain('<img src="x"');
  });

  it("has the logo of the site that got the request, a reply button and Sandra's contacts in the copy", async () => {
    const { emails } = await send("contact", contactValues);
    emails.forEach(({ html }) => expect(html).toContain('src="https://example.com/email/logo.png"'));
    expect(emails[0]!.html).toContain("mailto:anna@example.com?subject=Re%3A%20Nuova");
    expect(emails[0]!.html).toContain("Rispondi a Anna Verdi");
    expect(emails[1]!.html).toContain("https://wa.me/");
    expect(emails[1]!.html).not.toContain("Rispondi a Anna Verdi");
  });

  it("links only the lines that are a web address", async () => {
    const message = 'https://example.org/a?b=1&c="2"\njavascript:alert(1)';
    const { emails } = await send("contact", { ...contactValues, message });
    expect(emails[0]!.html).toContain('href="https://example.org/a?b=1&amp;c=&quot;2&quot;"');
    expect(emails[0]!.html).not.toContain('href="javascript');
  });

  it("names the wrong fields and sends nothing", async () => {
    const { status, result, emails } = await send("contact", {
      ...contactValues,
      email: "anna@example.com,other@example.com",
      message: "x".repeat(5001),
      privacy: "",
    });
    expect([status, result]).toEqual([422, { ok: false, error: "invalid", fields: ["message", "email", "privacy"] }]);
    expect(emails).toHaveLength(0);
  });

  it("counts a line break as one character, like the browser", async () => {
    const { status } = await send("contact", { ...contactValues, message: "x\n".repeat(2000) });
    expect(status).toBe(200);
  });
});

describe("protection from spam", () => {
  it("refuses a filled honeypot, a missing token and a failed check", async () => {
    const trapped = await send("contact", { ...contactValues, [honeypotField]: "spam" });
    expect(trapped.status).toBe(400);
    expect(trapped.fetcher).not.toHaveBeenCalled();
    expect((await send("contact", { ...contactValues, [turnstileField]: "" })).status).toBe(403);
    const bot = await send("contact", contactValues, { fake: services({ human: false }) });
    expect(bot.status).toBe(403);
    expect(bot.emails).toHaveLength(0);
  });

  it("limits by IP address and by recipient of the copy", async () => {
    for (const blocked of ["ip:192.0.2.1", "to:anna@example.com"]) {
      const limiter = { limit: async ({ key }: { key: string }) => ({ success: key !== blocked }) };
      const { status, result, emails } = await send("contact", contactValues, {
        env: { ...configured, FORM_RATE_LIMITER: limiter },
      });
      expect([status, result]).toEqual([429, { ok: false, error: "rate_limited" }]);
      expect(emails).toHaveLength(0);
    }
  });

  it("refuses a body that is too heavy, undeclared or not a form", async () => {
    expect((await send("contact", contactValues, { length: "1000000" })).status).toBe(413);
    expect((await send("quote", turnkeyValues, { length: "30000000" })).status).toBe(413);
    expect((await send("contact", contactValues, { length: null })).status).toBe(413);
    expect((await send("contact", { ...contactValues, locale: "de" })).status).toBe(400);
  });
});

describe("Resend problems", () => {
  it("does not say sent when Sandra's email fails", async () => {
    const { status, result, emails } = await send("contact", contactValues, { fake: services({ resend: [500] }) });
    expect([status, result]).toEqual([502, { ok: false, error: "send_failed" }]);
    expect(emails).toHaveLength(1);
  });

  it("says when only the copy failed", async () => {
    const { result } = await send("contact", contactValues, { fake: services({ resend: [200, 422] }) });
    expect(result).toEqual({ ok: true, copySent: false });
  });
});

describe("quote request", () => {
  it("sends every answer, with the files only to Sandra", async () => {
    const { status, emails } = await send("quote", turnkeyValues, {
      files: [
        ["attachments", jpeg("pianta.jpg")],
        ["referenceFiles", jpeg("C:\\foto\\mood.jpg")],
      ],
    });
    expect(status).toBe(200);
    const [request, copy] = emails;
    expect(request!.subject).toBe("Nuova richiesta di preventivo da Anna Verdi · Chiavi in mano");
    for (const row of [
      "Ambienti: Cucina, Altro: Taverna",
      "Superficie: 90 m²",
      "Atmosfere: Calda e accogliente",
      "Reference: https://pinterest.com/anna",
      "Telefono: +39 333 1234567",
      "Allegati: pianta.jpg",
      "Immagini: mood.jpg",
    ]) {
      expect(request!.text).toContain(row);
      expect(copy!.text).toContain(row);
    }
    expect(request!.attachments?.map(({ filename, content_type }) => [filename, content_type])).toEqual([
      ["pianta.jpg", "image/jpeg"],
      ["mood.jpg", "image/jpeg"],
    ]);
    expect(Buffer.from(request!.attachments![0]!.content, "base64")).toHaveLength(100);
    expect(copy!.attachments).toBeUndefined();
  });

  it("accepts the short design brief in Spanish", async () => {
    const { status, emails } = await send("quote", designValues);
    expect(status).toBe(200);
    expect(emails[0]!.subject).toContain("Nueva solicitud de presupuesto");
    expect(emails[0]!.text).toContain("Adultos: 2");
    expect(emails[0]!.text).not.toContain("Niños");
  });

  it("refuses missing answers, unknown options and wrong values", async () => {
    const { status, result, emails } = await send("quote", {
      ...turnkeyValues,
      propertyType: "castle",
      ownership: [],
      size: "0",
      referenceLinks: "javascript:alert(1)",
      phone: "",
    });
    expect(status).toBe(422);
    expect(result).toMatchObject({ fields: ["propertyType", "size", "ownership", "referenceLinks", "phone"] });
    expect(emails).toHaveLength(0);
    expect((await send("quote", { ...turnkeyValues, path: "other" })).status).toBe(422);
  });

  it("keeps the attachment limits", async () => {
    const six = Array.from({ length: 6 }, (_, index): [string, File] => ["attachments", jpeg(`${index}.jpg`)]);
    const refused: [string, File][][] = [
      six,
      [["attachments", jpeg("heavy.jpg", 20 * 1024 * 1024 + 1)]],
      [["attachments", new File(["<script>"], "fake.jpg")]],
      [["attachments", jpeg("photo.exe")]],
    ];
    for (const files of refused) {
      const { status, result, emails } = await send("quote", turnkeyValues, { files });
      expect([status, result]).toEqual([422, { ok: false, error: "invalid", fields: ["attachments"] }]);
      expect(emails).toHaveLength(0);
    }
  });

  it("accepts five files of 20 MB in all", async () => {
    const files = Array.from({ length: 5 }, (_, index): [string, File] => [
      "attachments",
      jpeg(`${index}.jpg`, 4 * 1024 * 1024),
    ]);
    const { status, emails } = await send("quote", turnkeyValues, { files });
    expect(status).toBe(200);
    expect(emails[0]!.attachments).toHaveLength(5);
  });
});
