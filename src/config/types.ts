import type { EmailLogContext } from "@/shared/lib/logger";
import type { OpenAPIHono } from "@hono/zod-openapi";

export interface EmailAddress {
  email: string;
  name?: string;
}

export interface EmailMessageInput {
  to: string | string[];
  from: EmailAddress;
  subject: string;
  html?: string;
  text?: string;
  replyTo?: EmailAddress;
}

export interface EmailSendResult {
  messageId: string;
}

export interface EmailBinding {
  send(message: EmailMessageInput): Promise<EmailSendResult>;
}

/** Normalized Instantly event forwarded to a product queue. */
export interface CampaignEventMessage {
  v: 1;
  id: string;
  type: string;
  campaignId: string | null;
  email: string | null;
  recipientId: string | null;
  at: number;
}

export interface Bindings {
  SEND_EMAIL: EmailBinding;
  NODE_ENV: string;
  LOG_LEVEL: string;
  /** Hostname of the public webhook route; it serves /webhooks/* and nothing else. */
  PUBLIC_HOOKS_HOST?: string;
  INSTANTLY_WEBHOOK_SECRET?: string;
  INSTANTLY_API_KEY_QMENUT?: string;
  INSTANTLY_API_KEY_QMENUT_DEV?: string;
  /** Comma-separated sending mailboxes connected in that Instantly workspace. */
  INSTANTLY_ACCOUNTS_QMENUT?: string;
  INSTANTLY_ACCOUNTS_QMENUT_DEV?: string;
  EVENTS_QMENUT: Queue<CampaignEventMessage>;
  EVENTS_QMENUT_DEV: Queue<CampaignEventMessage>;
}

export type AppBindings = {
  Bindings: Bindings;
  Variables: {
    emailLogContext?: EmailLogContext;
  };
};

export type App = OpenAPIHono<AppBindings>;
