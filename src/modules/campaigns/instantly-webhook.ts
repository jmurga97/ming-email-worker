import { z } from "zod";

import { CAMPAIGN_PRODUCTS, instantly, productSettings } from "./instantly";

import type { CampaignProductId } from "./instantly";
import type { Bindings } from "@/config/types";

export const WEBHOOK_PREFIX = "/webhooks/instantly/";

const payloadSchema = z
  .object({
    event_type: z.string().min(1).max(80),
    campaign_id: z.string().nullish(),
    lead_email: z.string().nullish(),
    timestamp: z.string().nullish(),
    reply_text_snippet: z.string().nullish(),
    reply_text: z.string().nullish(),
    // Lead custom variables arrive as extra top-level keys.
    recipientId: z.string().max(64).nullish(),
  })
  .loose();

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function isAuthorized(request: Request, secret: string | undefined): Promise<boolean> {
  if (!secret) return false;
  const [expected, received] = await Promise.all([
    sha256Hex(`Bearer ${secret}`),
    sha256Hex(request.headers.get("authorization") ?? ""),
  ]);
  // Equal-length digests, compared without an early exit.
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ received.charCodeAt(index);
  }
  return difference === 0;
}

/**
 * POST /webhooks/instantly/<productId>, authenticated by the Authorization header configured on
 * the Instantly webhook. Forwards a normalized event to the product's queue. The event id is the
 * hash of the raw body, so Instantly's retries of the same delivery deduplicate downstream.
 */
export async function handleInstantlyWebhook(request: Request, env: Bindings): Promise<Response> {
  const productId = new URL(request.url).pathname.slice(WEBHOOK_PREFIX.length);
  if (request.method !== "POST" || !Object.keys(CAMPAIGN_PRODUCTS).includes(productId)) {
    return json({ success: false, error: { code: "NOT_FOUND" } }, 404);
  }
  if (!(await isAuthorized(request, env.INSTANTLY_WEBHOOK_SECRET))) {
    return json({ success: false, error: { code: "UNAUTHORIZED" } }, 401);
  }

  const raw = await request.text();
  let payload: z.infer<typeof payloadSchema>;
  try {
    payload = payloadSchema.parse(JSON.parse(raw));
  } catch {
    return json({ success: false, error: { code: "INVALID_BODY" } }, 400);
  }

  const at = payload.timestamp ? Date.parse(payload.timestamp) : Number.NaN;
  const campaignProductId = productId as CampaignProductId;
  const product = CAMPAIGN_PRODUCTS[campaignProductId];
  const event = {
    v: 1 as const,
    id: await sha256Hex(raw),
    type: payload.event_type,
    campaignId: payload.campaign_id ?? null,
    email: payload.lead_email?.trim().toLowerCase() ?? null,
    recipientId: payload.recipientId ?? null,
    at: Number.isNaN(at) ? Date.now() : at,
  };
  const messages = [{ body: event }];
  // Match only an explicit first-line command, never the opt-out text quoted from our invitation.
  const reply = (payload.reply_text_snippet?.trim() || payload.reply_text?.trim() || "")
    .split(/\r?\n/, 1)[0]
    ?.trim();
  if (
    event.type === "reply_received" &&
    event.email &&
    /^(?:baja|stop|unsubscribe)[.!]?$/i.test(reply ?? "")
  ) {
    const { apiKey } = productSettings(env, campaignProductId);
    await instantly(apiKey, "/block-lists-entries/bulk-create", { bl_values: [event.email] });
    messages.push({ body: { ...event, id: `${event.id}:unsubscribe`, type: "lead_unsubscribed" } });
  }
  await env[product.events].sendBatch(messages);
  console.log(
    JSON.stringify({ event: "campaign_webhook", product: productId, type: payload.event_type }),
  );

  return json({ success: true }, 200);
}
