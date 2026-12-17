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

describe("invalidContactFields with a phone", () => {
  it("accepts no phone, and a phone with its prefix", () => {
    expect(invalidContactFields({ ...valid, phone: "" })).toEqual([]);
    expect(invalidContactFields({ ...valid, phone: "333 1234567", phonePrefix: "IT" })).toEqual([]);
  });

  it("asks for the prefix once a number is written", () => {
    expect(invalidContactFields({ ...valid, phone: "333 1234567", phonePrefix: "" })).toEqual(["phone"]);
  });
});

describe("contactMailtoHref", () => {
  it("writes subject and body with the message, name and email", () => {
    const href = contactMailtoHref("sandra@example.com", "Request from Anna", valid);
    expect(href).toBe(
      "mailto:sandra@example.com?subject=Request%20from%20Anna&body=A%20new%20kitchen%0A%0AAnna%0Aanna%40example.com"
    );
  });

  it("adds the phone with its prefix when there is one", () => {
    expect(contactMailtoHref("s@example.com", "S", { ...valid, phonePrefix: "IT", phone: "333 1234567" })).toContain(
      "%0A%2B39%20333%201234567"
    );
  });
});
