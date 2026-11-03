# AGENTS.md

## Project

Standalone internal transactional email worker built with Bun, Hono, Zod, React Email, and
Cloudflare Workers.

## Rules

- Use Bun exclusively.
- Keep TypeScript strict and avoid `any`.
- Dont implement tests without asking.
- Run `bun run lint`, `bun run check`, and `bun run build` before merging.
- Keep `POST /send` (service bindings) and the `CampaignRpc` entrypoint as the only product contracts.
  The public `PUBLIC_HOOKS_HOST` serves `/webhooks/*` only.
- Never accept arbitrary subject, sender, recipient policy, HTML, or plain text from consumers.
- Add new email capabilities as closed registered templates with dedicated Zod data schemas.
- Keep browser CORS, CAPTCHA, rate limiting, honeypots, and public validation in product backends.
- Do not log OTP values, message bodies, or email addresses.
- Preserve module boundaries enforced by ESLint.
- Use Prettier for formatting and keep code readable over abstract.

## Architecture

```text
Product backend -> Cloudflare service binding -> ming-email-worker -> Email Service
```

The worker relies on private service-binding topology. The only public route is the provider webhook
on `PUBLIC_HOOKS_HOST`, authenticated by a shared secret header; `src/index.ts` answers 404 to
anything else on that host.

```text
Product backend -> CampaignRpc (service binding) -> Instantly API
Instantly -> POST /webhooks/instantly/<productId> -> Queue ming-email-events-<productId> -> product
```
