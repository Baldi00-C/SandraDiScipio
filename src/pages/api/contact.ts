/** Receives the contact form (T-05.3): see src/server/forms.ts. */
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import { handleForm } from "../../server/forms";

export const prerender = false;

export const POST: APIRoute = ({ request }) => handleForm("contact", request, env);
