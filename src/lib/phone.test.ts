import { describe, expect, it } from "vitest";

import {
  defaultPhoneCountry,
  dialCode,
  fullPhone,
  guessPhoneCountry,
  isValidPhone,
  phoneCountryOptions,
} from "./phone";

describe("phoneCountryOptions", () => {
  it("names the countries in the language of the page, with the prefix", () => {
    expect(phoneCountryOptions("it").find(({ value }) => value === "ES")?.label).toBe("+34 Spagna");
    expect(phoneCountryOptions("en").find(({ value }) => value === "ES")?.label).toBe("+34 Spain");
  });

  it("sorts the countries by name", () => {
    const names = phoneCountryOptions("it").map(({ label }) => label.replace(/^\+\d+ /, ""));
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "it")));
  });
});

describe("isValidPhone", () => {
  it("needs a prefix and at least 6 digits", () => {
    expect(isValidPhone("IT", "333 123 4567")).toBe(true);
    expect(isValidPhone("", "333 123 4567")).toBe(false);
    expect(isValidPhone("IT", "12345")).toBe(false);
  });
});

describe("fullPhone", () => {
  it("writes the number with its prefix", () => {
    expect(fullPhone("VE", " 412 555 0101 ")).toBe("+58 412 555 0101");
    expect(dialCode("XX")).toBe("");
  });
});

describe("guessPhoneCountry", () => {
  it("takes the country of the language settings first", () => {
    expect(guessPhoneCountry(["es-VE", "es"], "Europe/Rome", "ES")).toBe("VE");
  });

  it("falls back on the time zone, then on the page", () => {
    expect(guessPhoneCountry(["it"], "Europe/Zurich", "IT")).toBe("CH");
    expect(guessPhoneCountry(["en"], "Asia/Tokyo", defaultPhoneCountry("en"))).toBe("GB");
  });
});
