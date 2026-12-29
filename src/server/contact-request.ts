/** Server check of the contact form (D-122, D-123), with the rules of the browser. */
import { useTranslations, type Locale } from "../i18n";
import { emailText } from "../i18n/email";
import { contactSubjectLabels, invalidContactFields, type ContactSubject } from "../lib/contact-form";
import { fullPhone } from "../lib/phone";
import { FieldReader, type ParseResult, type Row } from "./form-request";

export function parseContact(data: FormData, locale: Locale): ParseResult {
  const t = useTranslations(locale);
  const reader = new FieldReader(data);
  const values = {
    name: reader.line("name"),
    email: reader.line("email"),
    message: reader.text("message"),
    phone: reader.line("phone"),
    phonePrefix: reader.line("phonePrefix"),
    privacy: data.get("privacy") === "accepted",
    // Only the full form has a subject
    ...(data.has("subject") ? { subject: reader.line("subject"), subjectOther: reader.line("subjectOther") } : {}),
  };
  invalidContactFields(values).forEach((field) => reader.fail(field));
  if (reader.invalid.length > 0) return { ok: false, fields: reader.invalid };

  const rows: Row[] = [
    { label: t("contactForm.name"), value: values.name },
    { label: t("contactForm.email"), value: values.email },
  ];
  if (values.phone) rows.push({ label: t("contact.phone"), value: fullPhone(values.phonePrefix, values.phone) });
  if (values.subject) {
    const label = t(contactSubjectLabels[values.subject as ContactSubject]);
    const value = values.subject === "other" ? `${label}: ${values.subjectOther}` : label;
    rows.push({ label: t("contactForm.subject"), value });
  }
  rows.push({ label: t("contactForm.message"), value: values.message });

  return {
    ok: true,
    request: {
      kind: "contact",
      locale,
      name: values.name,
      email: values.email,
      pathName: "",
      sections: [{ title: emailText(locale).contactSection, rows }],
      attachments: [],
    },
  };
}
