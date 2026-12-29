/**
 * Cloudflare Turnstile in the forms (D-030, T-05.4). The script loads only
 * when a form is sent, and the widget shows up only if Cloudflare needs the
 * visitor to do something. A new token is made for every attempt, because
 * tokens expire after five minutes and work once.
 */
interface TurnstileOptions {
  sitekey: string;
  action: string;
  language: string;
  appearance: "interaction-only";
  retry: "never";
  "response-field": boolean;
  callback: (token: string) => void;
  "error-callback": () => boolean;
  "timeout-callback": () => void;
  "unsupported-callback": () => void;
  "before-interactive-callback": () => void;
}

interface Turnstile {
  render(container: HTMLElement, options: TurnstileOptions): string;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const scriptUrl = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const waitMs = 30_000;

let loading: Promise<Turnstile> | null = null;

function loadTurnstile(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    script.onerror = () => {
      script.remove();
      reject(new Error("turnstile"));
    };
    document.head.append(script);
  }).catch((error: unknown) => {
    // Let the next attempt load it again.
    loading = null;
    throw error;
  });
  return loading;
}

export async function getTurnstileToken(
  container: HTMLElement,
  siteKey: string,
  action: string,
  language: string
): Promise<string> {
  const turnstile = await loadTurnstile();
  let widgetId = "";
  let timer = 0;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error("turnstile"));
      timer = window.setTimeout(fail, waitMs);
      widgetId = turnstile.render(container, {
        sitekey: siteKey,
        action,
        language,
        appearance: "interaction-only",
        retry: "never",
        "response-field": false,
        callback: resolve,
        "error-callback": () => {
          fail();
          return true;
        },
        "timeout-callback": fail,
        "unsupported-callback": fail,
        // The visitor is solving it: Turnstile has its own time limit.
        "before-interactive-callback": () => window.clearTimeout(timer),
      });
    });
  } finally {
    window.clearTimeout(timer);
    if (widgetId) turnstile.remove(widgetId);
  }
}
