import { describe, expect, it } from "vitest";

import { detectFileType } from "./attachments";

const bytes = (text: string) => Uint8Array.from(text, (character) => character.charCodeAt(0));

describe("detectFileType", () => {
  it.each([
    ["\xff\xd8\xff\xe0", "image/jpeg"],
    ["\x89PNG\r\n\x1a\n", "image/png"],
    ["RIFF\x00\x00\x00\x00WEBPVP8 ", "image/webp"],
    ["\x00\x00\x00\x18ftypheic", "image/heic"],
    ["\x00\x00\x00\x18ftypmif1", "image/heic"],
    ["%PDF-1.7", "application/pdf"],
    ["\r\n%PDF-1.4", "application/pdf"],
  ])("recognises %j", (head, type) => {
    expect(detectFileType(bytes(head))).toBe(type);
  });

  it("refuses other contents, whatever the name", () => {
    expect(detectFileType(bytes("<html><script>"))).toBeNull();
    expect(detectFileType(bytes("\x00\x00\x00\x18ftypisom"))).toBeNull();
    expect(detectFileType(new Uint8Array())).toBeNull();
  });
});
