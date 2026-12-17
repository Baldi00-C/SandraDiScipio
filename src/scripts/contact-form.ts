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
    const control = field.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
    if (!control) return;
    control.setAttribute("aria-invalid", String(wrong));
    const message = field.querySelector<HTMLElement>(wrong ? "[data-error]" : "[data-help]");
    if (message?.id) control.setAttribute("aria-describedby", message.id);
  });
}

function initForm(form: HTMLFormElement): void {
  const status = form.querySelector<HTMLElement>("[data-status]");
  const submit = form.querySelector<HTMLButtonElement>("[data-submit]");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const values = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      privacy: data.get("privacy") === "accepted",
    };
    const invalid = invalidContactFields(values);
    showErrors(form, invalid);
    if (invalid.length > 0) {
      form
        .querySelector<HTMLElement>(`[data-field="${invalid[0]}"] input, [data-field="${invalid[0]}"] textarea`)
        ?.focus();
      return;
    }

    if (!endpoint) {
      const subject = (form.dataset.subject ?? "").replace("{name}", values.name.trim());
      window.location.href = contactMailtoHref(form.dataset.to ?? "", subject, values);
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
