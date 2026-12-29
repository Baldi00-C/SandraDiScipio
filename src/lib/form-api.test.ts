import { describe, expect, it, vi } from "vitest";

import { sendForm, turnstileField } from "./form-api";

const ready = () => Response.json({ ready: true, siteKey: "site-key" });
const token = async () => "token";

describe("sendForm", () => {
  it("sends nothing while sending is not configured", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ ready: false }));
    const getToken = vi.fn(token);
    expect(await sendForm("quote", new FormData(), getToken, fetcher)).toBe("unavailable");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(getToken).not.toHaveBeenCalled();
  });

  it("posts the form with the Turnstile token", async () => {
    const data = new FormData();
    data.append("name", "Anna");
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(ready())
      .mockResolvedValueOnce(Response.json({ ok: true, copySent: true }));
    const getToken = vi.fn(token);
    expect(await sendForm("contact", data, getToken, fetcher)).toBe("sent");
    expect(getToken).toHaveBeenCalledWith("site-key");
    expect(fetcher).toHaveBeenLastCalledWith("/api/contact/", expect.objectContaining({ method: "POST", body: data }));
    expect(data.get(turnstileField)).toBe("token");
  });

  it.each([
    [{ ok: true, copySent: false }, "sentWithoutCopy"],
    [{ ok: false, error: "not_configured" }, "unavailable"],
    [{ ok: false, error: "rate_limited" }, "rateLimited"],
    [{ ok: false, error: "captcha" }, "failed"],
    [{ ok: false, error: "send_failed" }, "failed"],
  ])("explains the answer %j", async (answer, outcome) => {
    const fetcher = vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(Response.json(answer));
    expect(await sendForm("quote", new FormData(), token, fetcher)).toBe(outcome);
  });

  it("fails when Turnstile, the network or the answer does not work", async () => {
    const noToken = async () => Promise.reject(new Error("turnstile"));
    expect(await sendForm("quote", new FormData(), noToken, async () => ready())).toBe("failed");
    expect(await sendForm("quote", new FormData(), token, async () => Promise.reject(new Error("offline")))).toBe(
      "failed"
    );
    const htmlError = vi
      .fn()
      .mockResolvedValueOnce(ready())
      .mockResolvedValueOnce(new Response("<html>", { status: 500 }));
    expect(await sendForm("quote", new FormData(), token, htmlError)).toBe("failed");
  });
});
