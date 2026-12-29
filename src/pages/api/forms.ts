/** Tells the forms whether sending is configured, with the public Turnstile key. */
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import { handleFormConfig } from "../../server/forms";

export const prerender = false;

export const GET: APIRoute = () => handleFormConfig(env);
