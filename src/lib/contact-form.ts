/**
 * Contact form of the Home (Figma `01 · Home`, D-122): name, email, message
 * and the privacy consent. Until `PUBLIC_CONTACT_ENDPOINT` is set (T-05.3:
 * email to Sandra and copy to the visitor with Resend, D-009, D-027), the
 * request opens the visitor's email app with the message already written.
 */

export interface ContactValues {
  name: string;
  email: string;
  message: string;
  privacy: boolean;
}

export type ContactField = keyof ContactValues;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Fields that are missing or wrong, in the order of the form. */
export function invalidContactFields(values: ContactValues): ContactField[] {
  const invalid: ContactField[] = [];
  if (!values.name.trim()) invalid.push("name");
  if (!emailPattern.test(values.email.trim())) invalid.push("email");
  if (!values.message.trim()) invalid.push("message");
  if (!values.privacy) invalid.push("privacy");
  return invalid;
}

/** mailto: link to Sandra with subject and body already written. */
export function contactMailtoHref(to: string, subject: string, values: ContactValues): string {
  const body = `${values.message.trim()}\n\n${values.name.trim()}\n${values.email.trim()}`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
