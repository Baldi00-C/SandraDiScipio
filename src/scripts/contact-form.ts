/**
 * Contact form behaviour (D-122): checks the fields on send, shows each error
 * in place of the help text and moves the focus to the first wrong field.
 * With `PUBLIC_CONTACT_ENDPOINT` the form is posted there; without it the
 * visitor's email app opens with the message already written.
 */
import { contactMailtoHref, invalidContactFields, type ContactField } from "../lib/contact-form";

const endpoint: string = (import.meta.env.PUBLIC_CONTACT_ENDPOINT as string | undefined) ?? "";

function showErrors(form: HTMLFormElement, invalid: ContactField[]): void {
  form.querySelectorAll<HTMLElement>("[data-field]").forEach((field) => {
    const wrong = invalid.includes(field.dataset.field as ContactField);
    field.querySelector<HTMLElement>("[data-error]")?.toggleAttribute("hidden", !wrong);
    field.querySelector<HTMLElement>("[data-help]")?.toggleAttribute("hidden", wrong);
    const message = field.querySelector<HTMLElement>(wrong ? "[data-error]" : "[data-help]");
    field
      .querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select")
      .forEach((control) => {
        control.setAttribute("aria-invalid", String(wrong));
        if (message?.id) control.setAttribute("aria-describedby", message.id);
      });
  });
}

function showSummary(form: HTMLFormElement, count: number): void {
  const summary = form.querySelector<HTMLElement>("[data-error-summary]");
  if (!summary) return;
  summary.hidden = count === 0;
  const text = summary.querySelector<HTMLElement>("[data-error-count]");
  if (text) {
    text.textContent =
      count === 1 ? (form.dataset.errorOne ?? "") : (form.dataset.errorMany ?? "").replace("{n}", String(count));
  }
}

function initForm(form: HTMLFormElement): void {
  const status = form.querySelector<HTMLElement>("[data-status]");
  const submit = form.querySelector<HTMLButtonElement>("[data-submit]");
  const subject = form.querySelector<HTMLSelectElement>("[data-subject-select]");
  const subjectOther = form.querySelector<HTMLElement>("[data-subject-other]");
  subject?.addEventListener("change", () => {
    if (!subjectOther) return;
    subjectOther.hidden = subject.value !== "other";
    subjectOther.querySelector("input")?.toggleAttribute("required", subject.value === "other");
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const values = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      privacy: data.get("privacy") === "accepted",
      ...(form.hasAttribute("data-full")
        ? {
            phone: String(data.get("phone") ?? ""),
            phonePrefix: String(data.get("phonePrefix") ?? ""),
            subject: String(data.get("subject") ?? ""),
            subjectOther: String(data.get("subjectOther") ?? ""),
          }
        : {}),
    };
    const invalid = invalidContactFields(values);
    showErrors(form, invalid);
    showSummary(form, invalid.length);
    if (invalid.length > 0) {
      const first = `[data-field="${invalid[0]}"]`;
      form.querySelector<HTMLElement>(`${first} select, ${first} input, ${first} textarea`)?.focus();
      return;
    }

    if (!endpoint) {
      const mailSubject = (form.dataset.subject ?? "").replace("{name}", values.name.trim());
      window.location.href = contactMailtoHref(form.dataset.to ?? "", mailSubject, values);
      if (status) status.textContent = form.dataset.mailOpened ?? "";
      return;
    }

    if (submit) submit.disabled = true;
    if (status) status.textContent = form.dataset.sending ?? "";
    try {
      const response = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(String(response.status));
      form.reset();
      if (status) status.textContent = form.dataset.sent ?? "";
    } catch {
      if (status) status.textContent = form.dataset.failed ?? "";
    } finally {
      if (submit) submit.disabled = false;
    }
  });
}

export function initContactForms(): void {
  document.querySelectorAll<HTMLFormElement>("[data-contact-form]").forEach(initForm);
}
