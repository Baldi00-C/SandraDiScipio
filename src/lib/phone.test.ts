import { describe, expect, it } from "vitest";

import { dialCode, fullPhone, isValidPhone, phoneCountryOptions } from "./phone";

describe("phoneCountryOptions", () => {
  it("names the countries in the language of the page, with the prefix", () => {
    expect(phoneCountryOptions("it").find(({ value }) => value === "ES")?.label).toBe("Spagna +34");
    expect(phoneCountryOptions("en").find(({ value }) => value === "ES")?.label).toBe("Spain +34");
  });

  it("sorts the countries by name", () => {
    const labels = phoneCountryOptions("it").map(({ label }) => label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, "it")));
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
