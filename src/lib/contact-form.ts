/**
 * Contact form (Figma `01 · Home` and `07 · Contatti`, D-069, D-074, D-075,
 * D-122, D-123). The short form of the Home asks name, email, message and
 * the privacy consent; the full form of the Contact page adds the optional
 * phone and the subject, with "Altro" asking to specify it. Until
 * `PUBLIC_CONTACT_ENDPOINT` is set (T-05.3: email to Sandra and copy to the
 * visitor with Resend, D-009, D-027), sending opens the visitor's email app
 * with the message already written.
 */

import { fullPhone, isValidPhone } from "./phone";

/** Subjects of the full form (D-075), in the order of the menu. */
export const contactSubjects = ["renovation", "interior", "architecture", "other"] as const;
export type ContactSubject = (typeof contactSubjects)[number];

export interface ContactValues {
  name: string;
  email: string;
  message: string;
  privacy: boolean;
  phone?: string;
  /** Country of the phone prefix (D-124), "" while none is chosen. */
  phonePrefix?: string;
  /** Only in the full form: "" while nothing is chosen. */
  subject?: string;
  subjectOther?: string;
}

export type ContactField = "name" | "email" | "phone" | "subject" | "subjectOther" | "message" | "privacy";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Fields that are missing or wrong, in the order of the form. */
export function invalidContactFields(values: ContactValues): ContactField[] {
  const invalid: ContactField[] = [];
  if (!values.name.trim()) invalid.push("name");
  if (!emailPattern.test(values.email.trim())) invalid.push("email");
  // The phone is optional; once written it needs its prefix (D-124)
  if (values.phone?.trim() && !isValidPhone(values.phonePrefix ?? "", values.phone)) invalid.push("phone");
  if (values.subject !== undefined) {
    if (!contactSubjects.includes(values.subject as ContactSubject)) invalid.push("subject");
    else if (values.subject === "other" && !values.subjectOther?.trim()) invalid.push("subjectOther");
  }
  if (!values.message.trim()) invalid.push("message");
  if (!values.privacy) invalid.push("privacy");
  return invalid;
}

/** mailto: link to Sandra with subject and body already written. */
export function contactMailtoHref(to: string, subject: string, values: ContactValues): string {
  const lines = [values.message.trim(), "", values.name.trim(), values.email.trim()];
  if (values.phone?.trim()) lines.push(fullPhone(values.phonePrefix ?? "", values.phone));
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}
