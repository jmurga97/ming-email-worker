# ming-email-worker

Internal multi-product transactional email service for Cloudflare Workers.

The worker exposes one HTTP contract to trusted backend consumers through Cloudflare service
bindings:

```text
Product backend -> service binding -> ming-email-worker -> Cloudflare Email Service
```

It is not a browser-facing API. `workers_dev` is disabled, no Cloudflare route is configured, and
the worker does not include CORS middleware.

## Responsibilities

- validate the internal request contract with Zod;
- enforce product, template, sender-profile, and recipient policy;
- render controlled React Email templates to HTML and plain text;
- send through the Cloudflare `send_email` binding;
- return stable JSON envelopes and provider error codes;
- log delivery outcomes without logging email addresses or message content.

The product backend remains responsible for browser CORS, Turnstile, rate limiting, honeypots,
payload limits, and business validation.

## API

The only route is:

```text
POST /send?productId=<product-id>
```

Every response uses one of these envelopes:

```json
{
  "success": true,
  "data": {
    "messageId": "provider-message-id"
  }
}
```

```json
{
  "success": false,
  "error": {
    "code": "STABLE_ERROR_CODE",
    "message": "Safe error message"
  }
}
```

Unknown routes return `404`. The legacy `POST /send/otp` route does not exist.

### OTP

OTP recipients may vary, but the sender, subject, branding, and content structure are controlled
by server configuration and the registered template.

```json
{
  "template": "otp",
  "fromProfile": "roncalphoto-default",
  "to": "admin@example.com",
  "data": {
    "otp": "123456",
    "expiresIn": "5 minutos"
  },
  "metadata": {
    "requestId": "request-123",
    "source": "auth"
  }
}
```

### Contact form

The recipient is always read from product configuration. A caller cannot provide or override
`to`, `subject`, `from`, HTML, or plain text. `replyTo` must match `data.email`.

```json
{
  "template": "contact-form",
  "fromProfile": "roncalphoto-default",
  "replyTo": "person@example.com",
  "data": {
    "name": "Person",
    "email": "person@example.com",
    "message": "I would like more information."
  },
  "metadata": {
    "requestId": "request-456",
    "source": "contact-form"
  }
}
```

### QMenut reservations

QMenut uses `fromProfile: "qmenut-default"` and supplies `to` through its trusted backend.
The worker registers these closed capabilities:

| Template                | Audience | Lifecycle                                   |
| ----------------------- | -------- | ------------------------------------------- |
| `reservation-booked`    | Guest    | Table reserved immediately                  |
| `reservation-reminder`  | Guest    | Reminder with an optional attendance check  |
| `reservation-cancelled` | Guest    | Reservation cancelled by the guest or staff |

All three require `data.locale`, `restaurantName`, `branchName`, `date` (`YYYY-MM-DD`),
`time` (`HH:mm`, restaurant local time), positive integer `partySize`, nullable `guestName`,
nullable `branchPhone`, and an HTTP(S) `manageUrl` (null before the branch has a domain).
The manage link opens the guest's reservations; opening it never confirms or cancels a reservation.
Booking and reminder emails explain that an unconfirmed reservation still holds its table.
Cancellation emails do not attribute who cancelled. Unknown fields are rejected; there are no
owner emails or `audience` field.

```json
{
  "template": "reservation-booked",
  "fromProfile": "qmenut-default",
  "to": "guest@example.com",
  "data": {
    "locale": "en-GB",
    "restaurantName": "Casa QMenut",
    "branchName": "Centro",
    "date": "2026-11-06",
    "time": "21:00",
    "partySize": 4,
    "guestName": "María",
    "branchPhone": null,
    "manageUrl": "https://casa.example/en/reservar?reserva=example-reservation"
  }
}
```

English locales (`en`, `en-GB`, `en_US`, case-insensitive) select English; all other locales
fall back to Spanish. Subjects and HTML/plain text use the same selection, independently of
the product branding locale. Local dates are formatted without shifting time zones.
The product policy controls localized subjects under `subjects.reservations[template].en/es`;
both are required for each enabled reservation template. Other templates are unchanged. These templates need no new sender or service binding; deploy this
worker before relying on the reservation caller. Local API calls can use a remote email worker
and send real emails, so verify rendering locally without invoking delivery.

### QMenut referrals

`referral-access` (product `qmenut`, `fromProfile: "qmenut-default"`) emails a participant's
single-use link. `data` is `{ purpose: "verify" | "access", url }`; the subject comes from
`subjects.referralAccess[purpose]`.

## Campaigns (`CampaignRpc`)

A `WorkerEntrypoint` for trusted backends, bound with `entrypoint: "CampaignRpc"`. Methods return
`{ success: true, data }` or `{ success: false, error: { code, message, retryable } }` and never
throw. Copy comes only from versioned templates in `src/shared/templates/qmenut/referral-invite.ts`;
callers pick the reward and recipients, never subject, body or sender.

Referral invitation v2 includes a visible reply-based opt-out: "responde BAJA". A `reply_received`
webhook whose first line is exactly `BAJA`, `STOP` or `UNSUBSCRIBE` (case-insensitive, with an optional
trailing period or exclamation mark) adds the address to Instantly's workspace block list and emits
both the reply event and a `lead_unsubscribed` event. Quoted invitation text does not trigger an opt-out.

Referral invitation v3 uses React Email with the Ming light palette, Geist font stacks, hairline
borders and a black action button. HTML and plain text are rendered together; versions 1 and 2
retain their original copy. Ming light tokens are resolved to inline values for email compatibility.

| Method                                                 | Does                                                                                                                                                             |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `preview({ productId, rewardCents, templateVersion })` | Subject and HTML of the invite                                                                                                                                   |
| `sendTest({ …offer, to, offerUrl })`                   | `[Prueba]` copy to a staff inbox through `SEND_EMAIL`                                                                                                            |
| `createCampaign({ …offer, name })`                     | Instantly campaign: every day 09:00–18:00 Caracas, 150 emails/day per campaign, stop on reply, unsubscribe header, mailboxes from `INSTANTLY_ACCOUNTS_<PRODUCT>` |
| `addLeads({ productId, campaignId, leads })`           | Up to 1,000 leads with `offerUrl` and `recipientId` custom variables, `skip_if_in_workspace`; returns accepted input indexes                                     |
| `setCampaignState({ productId, campaignId, state })`   | `active` or `paused`                                                                                                                                             |
| `suppress({ productId, emails })`                      | Workspace block list                                                                                                                                             |

Products (`src/modules/campaigns/instantly.ts`): `qmenut` and `qmenut-dev`, each with its own API
key secret, mailboxes and events queue.

### Activation checklist

The integration requires Instantly Hyper Growth or above for webhooks. The QMenut API prepares
and activates scheduled batches automatically; leave the schedule stopped until the following
steps and a controlled end-to-end check are complete.

1. Connect and prepare the campaign sending mailboxes in the Instantly production workspace.
   Set `INSTANTLY_ACCOUNTS_QMENUT` in `wrangler.toml` to their comma-separated addresses. These
   are Instantly mailboxes, not the Cloudflare transactional sender. Configure a separate workspace,
   API key and `INSTANTLY_ACCOUNTS_QMENUT_DEV` only if live development campaigns are needed.
2. Create an Instantly API v2 key for the production workspace. Store it as the Worker secret
   `INSTANTLY_API_KEY_QMENUT`. Create a separate random webhook secret and store it as
   `INSTANTLY_WEBHOOK_SECRET`; configure the identical value in Instantly's webhook header below.
   Use `bunx wrangler secret put <SECRET_NAME>` and do not commit secret values.
3. Confirm both event queues in this file exist, as well as the QMenut consumer and dead-letter
   queues. Deploy the reviewed email Worker, then deploy the QMenut API and its referral and Lab
   applications using the QMenut deployment procedure. A dry-run does not deploy resources.
4. In Instantly, configure an all-events, all-campaigns webhook to the production URL below with
   the `Authorization: Bearer <INSTANTLY_WEBHOOK_SECRET>` header. For a separate development
   workspace use the `qmenut-dev` URL suffix and its own API key and mailboxes.
5. With only staff-controlled addresses, verify the campaign creation, personalized links, delivery,
   event processing, pause and opt-out flow end to end. Check that Instantly's actual webhook
   payload includes the fields required by QMenut; in particular, verify reply-based opt-outs and
   event-to-recipient matching. Do not assume an accepted send means delivery.
6. Import the intended contacts in Lab, inspect the audience and offer, then start the daily plan.
   The QMenut scheduler selects up to 150 contacts per day; Instantly also limits each campaign to
   150 emails per day between 09:00 and 18:00 Caracas time, including weekends. The latter is a
   per-campaign limit, not a workspace-wide cap; concurrent campaigns can exceed 150 in total.

QMenut's `REFERRAL_DELIVERY=simulate` does not send real invitations. Production must use live
delivery after verification. See QMenut's `docs/domains/referrals.md` and
`docs/operations/deployment.md` for the product workflow and deployment prerequisites.

### Webhooks

`POST https://email-hooks.qmenut.app/webhooks/instantly/<productId>` with
`Authorization: Bearer <INSTANTLY_WEBHOOK_SECRET>`, set as a custom header on the Instantly webhook.
Each delivery becomes one queue message:

```ts
{
  v: (1, id, type, campaignId, email, recipientId, at);
}
```

`id` is the SHA-256 of the raw body, so Instantly retries deduplicate downstream; `type` is
Instantly's `event_type` (`email_sent`, `link_clicked`, `reply_received`, `email_bounced`,
`lead_unsubscribed`, `campaign_completed`, …).

## Runtime configuration

Email policy is stored in `src/config/email-policy.json` and validated with Zod. Invalid or
internally inconsistent configuration prevents delivery.

| Setting      | Source                         | Purpose                                         |
| ------------ | ------------------------------ | ----------------------------------------------- |
| Email policy | `src/config/email-policy.json` | Senders, profiles, products, and product policy |
| `NODE_ENV`   | Wrangler variable              | `development`, `test`, or `production`          |
| `LOG_LEVEL`  | Wrangler variable              | `debug`, `info`, `warn`, or `error`             |
| `SEND_EMAIL` | Cloudflare binding             | Cloudflare Email Service binding                |

Example:

```json
{
  "senderProfiles": {
    "roncalphoto-default": {
      "email": "noreply@mail.murga.ing",
      "name": "RoncalPhoto"
    }
  },
  "products": {
    "roncalphoto": {
      "branding": {
        "name": "RoncalPhoto",
        "locale": "es"
      },
      "allowedTemplates": ["otp", "contact-form"],
      "allowedFromProfiles": ["roncalphoto-default"],
      "subjects": {
        "otp": "Tu codigo de acceso a RoncalPhoto",
        "contactForm": "Nuevo contacto desde RoncalPhoto"
      },
      "contactRecipient": "studio@example.com"
    }
  }
}
```

Each allowed profile referenced by a product must exist. A product enabling `contact-form` must
configure `contactRecipient`.

Every sender profile address must be listed in `allowed_sender_addresses` for the `SEND_EMAIL`
binding in `wrangler.toml`. Wrangler is the authority that restricts which addresses the worker
can use as senders.

## Local development

Requirements:

- Bun 1.3.6 or compatible;
- a Cloudflare account with Email Service access;
- a verified sender domain;
- Wrangler credentials when using the remote email binding.

Install dependencies and create local runtime variables:

```bash
bun install
cp .dev.vars.example .dev.vars
bun run dev
```

The checked-in `.dev.vars.example` contains only non-secret runtime settings. Email policy is read
from `src/config/email-policy.json`. Do not commit `.dev.vars`.

The development command uses the remote `SEND_EMAIL` binding. Sending requires the configured
domain and address to be onboarded in Cloudflare Email Service with the required SPF, DKIM, DMARC,
and bounce configuration.

## Service-binding consumer

Configure the consuming worker:

```toml
[[services]]
binding = "EMAIL_WORKER"
service = "ming-email-worker"
```

Call the internal service:

```ts
const response = await env.EMAIL_WORKER.fetch(
  "https://email-worker.internal/send?productId=roncalphoto",
  {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  },
);
```

Infrastructure topology is the authentication boundary in this version. Do not expose the worker
with a public route. If public HTTP access is introduced later, add explicit consumer
authentication and abuse controls before enabling it.

## Error codes

| Code                              | HTTP status | Meaning                                  |
| --------------------------------- | ----------- | ---------------------------------------- |
| `INVALID_BODY`                    | `400`       | Request validation failed                |
| `INVALID_JSON`                    | `400`       | Body is not valid JSON                   |
| `PRODUCT_NOT_ALLOWED`             | `403`       | Product is not configured                |
| `TEMPLATE_NOT_ALLOWED`            | `403`       | Product cannot use the template          |
| `SENDER_PROFILE_NOT_ALLOWED`      | `403`       | Product cannot use the profile           |
| `SENDER_NOT_ALLOWED`              | `403`       | Profile address is outside the allowlist |
| `INVALID_RUNTIME_CONFIG`          | `500`       | Runtime policy configuration is invalid  |
| `EMAIL_SENDER_NOT_VERIFIED`       | `502`       | Cloudflare rejected an unverified sender |
| `EMAIL_SENDER_DOMAIN_UNAVAILABLE` | `502`       | Sender domain is unavailable             |
| `EMAIL_RATE_LIMITED`              | `429`       | Provider rate limit was exceeded         |
| `EMAIL_TOO_MANY_RECIPIENTS`       | `502`       | Provider recipient limit was exceeded    |
| `EMAIL_SEND_FAILED`               | `502`       | Unknown provider delivery failure        |

## Logging

Structured logs include:

- product;
- template;
- rejected or error outcome;
- stable error code.

Only failed or rejected sends are logged. Logs never include OTP values, contact messages,
recipient addresses, reply-to addresses, or message IDs.

## Commands

```bash
bun run dev
bun run email:dev
bun run build
bun run deploy
bun run cf-typegen
bun run check
bun test
bun run lint
bun run lint:fix
bun run format
```

`bun run email:dev` opens the React Email preview using the same registered components that the
worker renders in production. Templates, their Zod data schemas, and their HTML/text renderers are
owned and deployed by this repository; product repositories consume only `POST /send`.

`bun run deploy` does not provision verified domains or consumer service bindings. Configure those
resources before production deployment.

## Project structure

```text
src/
├── app/                    # Hono bootstrap and top-level route registration
├── config/                 # Bindings, runtime policy, handlers, and status codes
├── modules/email/
│   ├── routes/             # POST /send?productId=<product-id>
│   ├── schemas/            # Discriminated request contract
│   ├── services/           # Policy resolution and delivery
│   └── templates/          # Closed React Email registry
├── shared/                 # Errors, response helpers, logging, and OpenAPI helpers
└── index.ts                # Cloudflare Worker entrypoint
tests/                      # Bun unit and route tests
```
