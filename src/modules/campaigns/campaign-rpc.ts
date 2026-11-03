import { WorkerEntrypoint } from "cloudflare:workers";
import { z } from "zod";

import emailPolicy from "@/config/email-policy.json";
import {
  REFERRAL_INVITE_VERSIONS,
  renderReferralInvite,
} from "@/shared/templates/qmenut/referral-invite";

import { CAMPAIGN_PRODUCTS, instantly, productSettings, ProviderError } from "./instantly";

import type { CampaignProductId } from "./instantly";
import type { Bindings } from "@/config/types";

type CampaignResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string; retryable: boolean } };

const productIdSchema = z.enum(
  Object.keys(CAMPAIGN_PRODUCTS) as [CampaignProductId, ...CampaignProductId[]],
);
const offerSchema = z.object({
  productId: productIdSchema,
  rewardCents: z.number().int().min(100).max(100_000),
  templateVersion: z.union(REFERRAL_INVITE_VERSIONS.map((version) => z.literal(version))),
});
const leadSchema = z.object({
  email: z.email(),
  name: z.string().max(120).nullable(),
  recipientId: z.string().min(1).max(64),
  offerUrl: z.url(),
});

// Instantly's timezone enum; the audience is in Venezuela.
const SCHEDULE = {
  schedules: [
    {
      name: "Laborables Caracas",
      timing: { from: "09:00", to: "18:00" },
      days: { 0: true, 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
      timezone: "America/Caracas",
    },
  ],
};

async function attempt<T>(run: () => Promise<T>): Promise<CampaignResult<T>> {
  try {
    return { success: true, data: await run() };
  } catch (error) {
    if (error instanceof ProviderError) {
      console.error(
        JSON.stringify({ event: "campaign_provider_error", retryable: error.retryable }),
      );
      return {
        success: false,
        error: { code: "PROVIDER_ERROR", message: error.message, retryable: error.retryable },
      };
    }
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: {
          code: "INVALID_INPUT",
          message: error.issues[0]?.message ?? "Invalid input",
          retryable: false,
        },
      };
    }
    console.error(JSON.stringify({ event: "campaign_unhandled_error" }));
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Internal error", retryable: true },
    };
  }
}

/**
 * Campaign capability for trusted product backends (service binding RPC, never public).
 * Copy comes only from the registered referral-invite versions; callers choose the reward and
 * recipients, never the subject, body or sender. Methods return envelopes and never throw.
 */
export class CampaignRpc extends WorkerEntrypoint<Bindings> {
  preview(input: unknown) {
    return attempt(async () => {
      const offer = offerSchema.parse(input);
      const invite = await renderReferralInvite({
        version: offer.templateVersion,
        rewardCents: offer.rewardCents,
        offerUrl: "https://referidos.qmenut.app/i/ejemplo",
      });
      return { subject: invite.subject, html: invite.body };
    });
  }

  /** Test copy to a staff inbox through the transactional transport, marked as a test. */
  sendTest(input: unknown) {
    return attempt(async () => {
      const { to, offerUrl, ...offer } = offerSchema
        .extend({ to: z.email(), offerUrl: z.url() })
        .parse(input);
      const invite = await renderReferralInvite({
        version: offer.templateVersion,
        rewardCents: offer.rewardCents,
        offerUrl,
      });
      await this.env.SEND_EMAIL.send({
        to,
        from: emailPolicy.senderProfiles["qmenut-default"],
        subject: `[Prueba] ${invite.subject}`,
        html: invite.body,
        text: invite.text,
      });
      return null;
    });
  }

  createCampaign(input: unknown) {
    return attempt(async () => {
      const { name, ...offer } = offerSchema
        .extend({ name: z.string().min(1).max(200) })
        .parse(input);
      const { apiKey, accounts } = productSettings(this.env, offer.productId);
      const invite = await renderReferralInvite({
        version: offer.templateVersion,
        rewardCents: offer.rewardCents,
        offerUrl: "{{offerUrl}}",
      });
      const campaign = await instantly<{ id: string }>(apiKey, "/campaigns", {
        name,
        campaign_schedule: SCHEDULE,
        sequences: [
          {
            steps: [
              {
                type: "email",
                delay: 0,
                variants: [{ subject: invite.subject, body: invite.body }],
              },
            ],
          },
        ],
        email_list: accounts,
        daily_limit: 150,
        stop_on_reply: true,
        link_tracking: true,
        open_tracking: false,
        insert_unsubscribe_header: true,
      });
      return { campaignId: campaign.id };
    });
  }

  /** Up to 1,000 leads; `createdIndexes` are the input positions Instantly accepted. */
  addLeads(input: unknown) {
    return attempt(async () => {
      const { productId, campaignId, leads } = z
        .object({
          productId: productIdSchema,
          campaignId: z.string().min(1),
          leads: z.array(leadSchema).min(1).max(1000),
        })
        .parse(input);
      const { apiKey } = productSettings(this.env, productId);
      const result = await instantly<{ created_leads?: Array<{ index: number }> }>(
        apiKey,
        "/leads/add",
        {
          campaign_id: campaignId,
          // One invitation per person across the whole workspace.
          skip_if_in_workspace: true,
          leads: leads.map((lead) => ({
            email: lead.email,
            first_name: lead.name ?? undefined,
            custom_variables: { offerUrl: lead.offerUrl, recipientId: lead.recipientId },
          })),
        },
      );
      return { createdIndexes: (result.created_leads ?? []).map((lead) => lead.index) };
    });
  }

  setCampaignState(input: unknown) {
    return attempt(async () => {
      const { productId, campaignId, state } = z
        .object({
          productId: productIdSchema,
          campaignId: z.string().min(1),
          state: z.enum(["active", "paused"]),
        })
        .parse(input);
      const { apiKey } = productSettings(this.env, productId);
      const action = state === "active" ? "activate" : "pause";
      await instantly(apiKey, `/campaigns/${encodeURIComponent(campaignId)}/${action}`);
      return null;
    });
  }

  /** Workspace block list, so an opt-out recorded by the product stops every Instantly campaign. */
  suppress(input: unknown) {
    return attempt(async () => {
      const { productId, emails } = z
        .object({ productId: productIdSchema, emails: z.array(z.email()).min(1).max(1000) })
        .parse(input);
      const { apiKey } = productSettings(this.env, productId);
      await instantly(apiKey, "/block-lists-entries/bulk-create", { bl_values: emails });
      return null;
    });
  }
}
