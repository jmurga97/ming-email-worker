import { createApp } from "@/app/create-app";
import { handleInstantlyWebhook, WEBHOOK_PREFIX } from "@/modules/campaigns/instantly-webhook";

import type { AppBindings } from "@/config/types";

export { CampaignRpc } from "@/modules/campaigns/campaign-rpc";

const app = createApp();

export default {
  fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith(WEBHOOK_PREFIX)) return handleInstantlyWebhook(request, env);
    // The public hostname exists for provider webhooks only; /send stays reachable through service bindings alone.
    if (env.PUBLIC_HOOKS_HOST && url.hostname === env.PUBLIC_HOOKS_HOST) {
      return new Response(null, { status: 404 });
    }
    return app.fetch(request, env, ctx);
  },
} satisfies ExportedHandler<AppBindings["Bindings"]>;
