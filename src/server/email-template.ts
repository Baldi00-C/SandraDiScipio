/**
 * Look of the form emails: the colors and type of the site (tokens.css) in
 * the HTML that mail programs understand, so tables and inline styles. The
 * logo is a PNG on the site, because Gmail and Outlook do not show SVG.
 */
import type { Row, Section } from "./form-request";

export interface EmailLink {
  label: string;
  href: string;
}

export interface EmailContent {
  /** Small line above the title. */
  eyebrow: string;
  title: string;
  intro: string;
  /** Main action, below the intro. */
  action?: EmailLink;
  sections: Section[];
  notes: string[];
  /** Contact details at the bottom. */
  links: EmailLink[];
  tagline: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Same values as src/styles/tokens.css: emails cannot read CSS variables
const color = {
  ink: "#1d1d1b",
  roseDeep: "#8c5a5a",
  paper: "#fcf7f7",
  blush: "#f4e3e3",
  line: "#e2c8c8",
  muted: "#6a5656",
  white: "#ffffff",
} as const;

const font = "font-family:'Plus Jakarta Sans','Helvetica Neue',Arial,sans-serif";
const eyebrow = `${font};color:${color.roseDeep};font-size:12px;line-height:18px;font-weight:600;letter-spacing:0.16em;text-transform:uppercase`;
const label = `${font};color:${color.muted};font-size:14px;line-height:22px;font-weight:400;text-align:left;vertical-align:top`;
const value = `${font};color:${color.ink};font-size:16px;line-height:24px;vertical-align:top;word-break:break-word`;
const small = `${font};color:${color.muted};font-size:14px;line-height:22px`;
const table = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

/** Longer answers get the full width, below their label. */
const longAnswer = 90;

function anchor({ label: text, href }: EmailLink, style: string): string {
  return `<a href="${escapeHtml(href)}" style="${style}">${escapeHtml(text)}</a>`;
}

/** Escaped text with its line breaks; a line that is only a web address becomes a link. */
function answerHtml(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      /^https?:\/\/\S+$/.test(line)
        ? anchor({ label: line, href: line }, `color:${color.roseDeep};text-decoration:underline`)
        : escapeHtml(line)
    )
    .join("<br>");
}

function rowHtml({ label: name, value: answer }: Row): string {
  const border = `border-top:1px solid ${color.line}`;
  if (answer.length > longAnswer || answer.includes("\n")) {
    return `<tr><td colspan="2" style="${border};padding:12px 0"><div style="${label}">${escapeHtml(name)}</div><div style="${value};padding-top:4px">${answerHtml(answer)}</div></td></tr>`;
  }
  return `<tr><td width="38%" style="${label};${border};padding:12px 16px 12px 0">${escapeHtml(name)}</td><td style="${value};${border};padding:12px 0">${answerHtml(answer)}</td></tr>`;
}

function sectionHtml({ title, rows }: Section): string {
  return `<h2 style="${font};margin:0;padding:32px 0 12px;color:${color.ink};font-size:18px;line-height:26px;font-weight:700">${escapeHtml(title)}</h2><table ${table}>${rows.map(rowHtml).join("")}</table>`;
}

export function renderHtml(locale: string, siteUrl: string, content: EmailContent): string {
  const { title, intro, action, sections, notes, links, tagline } = content;
  const button = action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px"><tr><td bgcolor="${color.ink}" style="border-radius:999px">${anchor(action, `${font};display:inline-block;padding:12px 28px;color:${color.white};font-size:14px;line-height:22px;font-weight:600;text-decoration:none`)}</td></tr></table>`
    : "";
  const remarks = notes.map((note) => `<p style="${small};margin:0 0 8px">${escapeHtml(note)}</p>`).join("");
  const contacts = links
    .map((link) => anchor(link, `color:${color.ink};text-decoration:underline`))
    .join(` <span style="color:${color.roseDeep}">&nbsp;·&nbsp;</span> `);
  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${color.paper}">
<table ${table} bgcolor="${color.paper}"><tr><td align="center" style="padding:32px 12px">
<table ${table} bgcolor="${color.white}" style="max-width:600px;border:1px solid ${color.line}">
<tr><td style="padding:28px 28px 24px;border-bottom:1px solid ${color.line}"><img src="${escapeHtml(siteUrl)}/email/logo.png" width="240" alt="Sandra Di Scipio" style="${font};display:block;width:240px;max-width:100%;height:auto;border:0;color:${color.ink};font-size:20px"></td></tr>
<tr><td style="padding:32px 28px 40px">
<p style="${eyebrow};margin:0 0 12px">${escapeHtml(content.eyebrow)}</p>
<h1 style="${font};margin:0 0 16px;color:${color.ink};font-size:28px;line-height:36px;font-weight:700">${escapeHtml(title)}</h1>
<p style="${font};margin:0;color:${color.ink};font-size:16px;line-height:26px">${escapeHtml(intro)}</p>${button}
${sections.map(sectionHtml).join("\n")}
</td></tr>
<tr><td bgcolor="${color.blush}" style="padding:28px">${remarks}
<p style="${font};margin:${notes.length ? "16px" : "0"} 0 4px;color:${color.ink};font-size:16px;line-height:24px;font-weight:700">Sandra Di Scipio</p>
<p style="${small};margin:0">${escapeHtml(tagline)}</p>${contacts ? `<p style="${small};margin:12px 0 0">${contacts}</p>` : ""}
</td></tr>
</table>
</td></tr></table>
</body>
</html>`;
}

export function renderText({ eyebrow: topic, title, intro, sections, notes, links, tagline }: EmailContent): string {
  const blocks = sections.map(({ title: heading, rows }) =>
    [heading.toUpperCase(), ...rows.map((row) => `${row.label}: ${row.value}`)].join("\n")
  );
  const signature = ["Sandra Di Scipio", tagline, ...links.map((link) => link.label)].join("\n");
  return [`${title} · ${topic}`, intro, ...blocks, ...notes, signature].join("\n\n");
}
