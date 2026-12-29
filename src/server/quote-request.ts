/**
 * Server check of a quote request (D-097 → D-103). Reads only the fields of
 * the chosen questionnaire, accepts only its options and turns the answers
 * into readable sections, one per chapter, in the visitor's language.
 */
import type { Locale } from "../i18n";
import { quoteText } from "../i18n/quote";
import { attachmentLimits, detectFileType, isAcceptedFile } from "../lib/attachments";
import { isValidEmail } from "../lib/email-address";
import { fullPhone, isValidPhone } from "../lib/phone";
import {
  contactPreferences,
  isPhoneRequired,
  maxReferenceLinks,
  moodboardOptions,
  normalizeLink,
  questionnaires,
  quotePaths,
  type QuoteField,
  type QuotePath,
} from "../lib/quote";
import { FieldReader, type Attachment, type ParseResult, type Row, type Section } from "./form-request";

const fileFields = ["attachments", "referenceFiles"] as const;

/** File name safe for an email: no path, no control characters, not too long. */
function safeName(name: string): string {
  // eslint-disable-next-line no-control-regex
  const base = (name.split(/[\\/]/).pop() ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  const dot = base.lastIndexOf(".");
  return `${base.slice(0, dot).slice(0, 100)}${base.slice(dot)}`;
}

function filesOf(data: FormData, name: string): File[] {
  // A file input left empty is sent as a nameless file of zero bytes
  return data.getAll(name).filter((value): value is File => value instanceof File && Boolean(value.name || value.size));
}

/** Checks number, weight, format and real content of the files (D-015). */
async function readFiles(data: FormData, reader: FieldReader): Promise<Attachment[]> {
  const files = fileFields.flatMap((name) => filesOf(data, name));
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (files.length > attachmentLimits.maxFiles || total > attachmentLimits.maxTotalBytes) {
    reader.fail("attachments");
    return [];
  }
  const attachments: Attachment[] = [];
  for (const file of files) {
    const bytes = await file.arrayBuffer();
    const contentType = isAcceptedFile(file)
      ? detectFileType(new Uint8Array(bytes, 0, Math.min(1024, bytes.byteLength)))
      : null;
    if (!contentType) reader.fail("attachments");
    else attachments.push({ filename: safeName(file.name), contentType, bytes });
  }
  return attachments;
}

export async function parseQuote(data: FormData, locale: Locale): Promise<ParseResult> {
  const path = data.get("path") as QuotePath;
  if (!quotePaths.includes(path)) return { ok: false, fields: ["path"] };

  const text = quoteText(locale);
  const reader = new FieldReader(data);
  const fieldTexts = text.fields as Record<string, { summary: string }>;
  const optionTexts = text.options as Record<string, Record<string, string>>;

  /** Labels of the chosen options; an unknown option makes the field invalid. */
  const choices = (name: string, allowed: readonly string[], required = false, single = false): string[] => {
    const chosen = [...new Set(reader.all(name))];
    if ((required && !chosen.length) || (single && chosen.length > 1) || chosen.some((id) => !allowed.includes(id))) {
      reader.fail(name);
      return [];
    }
    return chosen;
  };
  const labels = (name: string, ids: string[]) => ids.map((id) => optionTexts[name]?.[id] ?? id);
  const fileNames = (name: string) =>
    filesOf(data, name)
      .map((file) => safeName(file.name))
      .join(", ");

  const moodboardRows = (): Row[] => {
    const links = reader.all("referenceLinks").map(normalizeLink);
    if (links.length > maxReferenceLinks || links.some((link) => !link || link.length > 2000)) {
      reader.fail("referenceLinks");
    }
    const colors = moodboardOptions.colors.map(({ id }) => id);
    const pick = (name: string, allowed: readonly string[]) => labels(name, choices(name, allowed)).join(", ");
    return [
      { label: text.moodboard.summaryAtmospheres, value: pick("atmospheres", moodboardOptions.atmospheres) },
      { label: text.moodboard.summaryColors, value: pick("colors", colors) },
      { label: text.moodboard.summaryAvoid, value: reader.line("avoidColors") },
      { label: text.moodboard.summaryMaterials, value: pick("materials", moodboardOptions.materials) },
      { label: text.moodboard.summaryLinks, value: links.join("\n") },
      { label: text.moodboard.summaryImages, value: fileNames("referenceFiles") },
    ];
  };

  const contactRows = (): Row[] => {
    const name = reader.line("name", true);
    const email = reader.line("email", true);
    if (!isValidEmail(email)) reader.fail("email");
    const preference = choices("preferredContact", contactPreferences, true, true);
    const phone = reader.line("phone");
    const prefix = reader.line("phonePrefix");
    if (phone ? !isValidPhone(prefix, phone) : isPhoneRequired(preference[0])) reader.fail("phone");
    return [
      { label: text.contact.summaryName, value: name },
      { label: text.contact.summaryEmail, value: email },
      { label: text.contact.summaryPhone, value: fullPhone(prefix, phone) },
      { label: text.contact.summaryPreferred, value: labels("preferredContact", preference).join(", ") },
    ];
  };

  const fieldRows = (field: QuoteField): Row[] => {
    const { name, kind, required } = field;
    if (kind === "moodboard") return moodboardRows();
    if (kind === "contact") return contactRows();
    const label = fieldTexts[name]?.summary ?? name;
    if (kind === "files") return [{ label, value: fileNames(name) }];
    if (kind === "single" || kind === "multi") {
      const chosen = choices(name, field.options ?? [], required, kind === "single");
      const other = field.otherOption ? reader.line(`${name}Other`) : "";
      const values = chosen.map((id) => {
        const option = optionTexts[name]?.[id] ?? id;
        return id === field.otherOption && other ? `${option}: ${other}` : option;
      });
      return [{ label, value: values.join(", ") }];
    }
    if (kind === "number" || kind === "counter") {
      const value = reader.line(name, required);
      const number = Number(value);
      if (value && (!Number.isInteger(number) || number < (field.min ?? 0) || number > (field.max ?? Infinity))) {
        reader.fail(name);
      }
      if (!value || (kind === "counter" && number === 0)) return [{ label, value: "" }];
      return [{ label, value: kind === "number" ? `${number} m²` : String(number) }];
    }
    return [{ label, value: kind === "textarea" ? reader.text(name, required) : reader.line(name, required) }];
  };

  const { chapters, screens } = questionnaires[path];
  const sections: Section[] = chapters.map((chapter, index) => ({
    title: text.chapters[chapter as keyof typeof text.chapters],
    rows: screens
      .filter((screen) => screen.chapter === index)
      .flatMap((screen) => screen.fields.flatMap(fieldRows))
      .filter((row) => row.value),
  }));
  if (data.get("privacy") !== "accepted") reader.fail("privacy");
  const attachments = await readFiles(data, reader);
  if (reader.invalid.length > 0) return { ok: false, fields: reader.invalid };

  return {
    ok: true,
    request: {
      kind: "quote",
      locale,
      name: reader.line("name"),
      email: reader.line("email"),
      pathName: text.paths[path].name,
      sections: sections.filter((section) => section.rows.length > 0),
      attachments,
    },
  };
}
