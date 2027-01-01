import * as Sentry from "@sentry/cloudflare";
import { createApp } from "./app";
import type { AppBindings } from "./types/env";

const app = createApp();

export default Sentry.withSentry(
  (env: AppBindings) => ({
    dsn: env.SENTRY_DSN,
    enabled: Boolean(env.SENTRY_DSN),
    environment: env.SENTRY_ENVIRONMENT ?? "production",
    tracesSampleRate: 1.0,
    integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpBodies: [],
      httpHeaders: {
        request: { deny: ["x-api-key", "authorization", "cookie", "cf-connecting-ip"] },
        response: { deny: ["set-cookie"] },
      },
      databaseQueryData: false,
    },
  }),
  {
    fetch(request, env, ctx) {
      return app.fetch(request, env, ctx);
    },
  } satisfies ExportedHandler<AppBindings>,
);
