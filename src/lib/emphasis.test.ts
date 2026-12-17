import { describe, expect, it } from "vitest";

import { emphasisParts, plainText } from "./emphasis";

describe("emphasisParts", () => {
  it("splits plain and bold parts", () => {
    expect(emphasisParts("Ogni spazio ha una **storia** da raccontare")).toEqual([
      { text: "Ogni spazio ha una ", strong: false },
      { text: "storia", strong: true },
      { text: " da raccontare", strong: false },
    ]);
  });

  it("handles a fully bold text and text without markers", () => {
    expect(emphasisParts("**Parliamone!**")).toEqual([{ text: "Parliamone!", strong: true }]);
    expect(emphasisParts("Senza enfasi")).toEqual([{ text: "Senza enfasi", strong: false }]);
  });

  it("leaves unmatched asterisks as text", () => {
    expect(plainText("Un **solo marcatore")).toBe("Un **solo marcatore");
  });
});

describe("plainText", () => {
  it("removes the markers", () => {
    expect(plainText("Il tuo **progetto** inizia da qui.")).toBe("Il tuo progetto inizia da qui.");
  });
});
