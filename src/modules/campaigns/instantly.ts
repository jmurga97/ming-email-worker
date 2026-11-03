import type { Bindings } from "@/config/types";

const API_BASE = "https://api.instantly.ai/api/v2";
const REQUEST_TIMEOUT_MS = 25_000;

/**
 * Products with campaign capabilities. Each environment has its own Instantly workspace, API key,
 * sending mailboxes and events queue, so dev campaigns never touch production data.
 */
export const CAMPAIGN_PRODUCTS = {
  qmenut: {
    apiKey: "INSTANTLY_API_KEY_QMENUT",
    accounts: "INSTANTLY_ACCOUNTS_QMENUT",
    events: "EVENTS_QMENUT",
  },
  "qmenut-dev": {
    apiKey: "INSTANTLY_API_KEY_QMENUT_DEV",
    accounts: "INSTANTLY_ACCOUNTS_QMENUT_DEV",
    events: "EVENTS_QMENUT_DEV",
  },
} as const satisfies Record<
  string,
  { apiKey: keyof Bindings; accounts: keyof Bindings; events: keyof Bindings }
>;

export type CampaignProductId = keyof typeof CAMPAIGN_PRODUCTS;

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export function productSettings(env: Bindings, productId: CampaignProductId) {
  const product = CAMPAIGN_PRODUCTS[productId];
  const apiKey = env[product.apiKey];
  const accounts = (env[product.accounts] ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
  if (!apiKey || accounts.length === 0) {
    throw new ProviderError(`Instantly is not configured for ${productId}`, false);
  }

  return { apiKey, accounts };
}

export async function instantly<T>(apiKey: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof payload === "object" && payload !== null && "message" in payload
        ? String(payload.message)
        : `HTTP ${response.status}`;
    throw new ProviderError(message, response.status === 429 || response.status >= 500);
  }

  return payload as T;
}
