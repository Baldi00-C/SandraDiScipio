import { describe, expect, it } from "vitest";

import { contactMailtoHref, invalidContactFields, type ContactValues } from "./contact-form";

const valid: ContactValues = { name: "Anna", email: "anna@example.com", message: "A new kitchen", privacy: true };

describe("invalidContactFields", () => {
  it("accepts a complete form", () => {
    expect(invalidContactFields(valid)).toEqual([]);
  });

  it("lists every missing or wrong field in the order of the form", () => {
    expect(invalidContactFields({ name: " ", email: "anna@", message: "", privacy: false })).toEqual([
      "name",
      "email",
      "message",
      "privacy",
    ]);
  });
});

describe("invalidContactFields in the full form", () => {
  it("asks for a subject", () => {
    expect(invalidContactFields({ ...valid, subject: "" })).toEqual(["subject"]);
  });

  it("asks to specify the subject only for Other", () => {
    expect(invalidContactFields({ ...valid, subject: "other", subjectOther: " " })).toEqual(["subjectOther"]);
    expect(invalidContactFields({ ...valid, subject: "other", subjectOther: "Garden" })).toEqual([]);
    expect(invalidContactFields({ ...valid, subject: "renovation" })).toEqual([]);
  });
});

describe("contactMailtoHref", () => {
  it("writes subject and body with the message, name and email", () => {
    const href = contactMailtoHref("sandra@example.com", "Request from Anna", valid);
    expect(href).toBe(
      "mailto:sandra@example.com?subject=Request%20from%20Anna&body=A%20new%20kitchen%0A%0AAnna%0Aanna%40example.com"
    );
  });

  it("adds the phone when there is one", () => {
    expect(contactMailtoHref("s@example.com", "S", { ...valid, phone: "+39 333" })).toContain("%0A%2B39%20333");
  });
});
