import type { Locale } from "../config";
import { emailEn } from "./en";
import { emailEs } from "./es";
import { emailIt, type EmailDictionary } from "./it";

export type { EmailDictionary } from "./it";

const dictionaries: Record<Locale, EmailDictionary> = { it: emailIt, en: emailEn, es: emailEs };

/** Texts of the form emails in a locale. */
export function emailText(locale: Locale): EmailDictionary {
  return dictionaries[locale];
}
