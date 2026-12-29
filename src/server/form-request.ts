/**
 * A checked form request, ready to become an email, and the reader that takes
 * it out of the raw form data. The server never trusts the browser: every
 * value is checked again here.
 */
import type { Locale } from "../i18n/config";
import type { FormKind } from "../lib/form-api";

export interface Row {
  label: string;
  value: string;
}

export interface Section {
  title: string;
  rows: Row[];
}

export interface Attachment {
  filename: string;
  contentType: string;
  bytes: ArrayBuffer;
}

export interface FormRequest {
  kind: FormKind;
  locale: Locale;
  name: string;
  email: string;
  /** Name of the quote path, in the visitor's language; empty for a contact. */
  pathName: string;
  sections: Section[];
  attachments: Attachment[];
}

export type ParseResult = { ok: true; request: FormRequest } | { ok: false; fields: string[] };

/** Longest values. The prompts of the quote builder can pass the 4000 characters of the free texts. */
export const maxLine = 200;
export const maxText = 5000;

export class FieldReader {
  readonly invalid: string[] = [];

  constructor(private readonly data: FormData) {}

  fail(name: string): void {
    if (!this.invalid.includes(name)) this.invalid.push(name);
  }

  /** One line of text: no line breaks, so it is safe in a subject. */
  line(name: string, required = false): string {
    return this.read(name, maxLine, required, (value) => value.replace(/\s+/g, " "));
  }

  text(name: string, required = false): string {
    return this.read(name, maxText, required, (value) => value);
  }

  /** Values of a repeated text field. */
  all(name: string): string[] {
    return this.data.getAll(name).filter((value): value is string => typeof value === "string");
  }

  private read(name: string, max: number, required: boolean, tidy: (value: string) => string): string {
    const raw = this.data.get(name);
    // Forms send line breaks as CRLF, while `maxlength` counts them as one.
    const text = typeof raw === "string" ? raw.replace(/\r\n?/g, "\n") : "";
    // eslint-disable-next-line no-control-regex
    const value = tidy(text.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")).trim();
    if (value.length > max || (required && !value)) this.fail(name);
    return value;
  }
}
