// Server runtime Sentry setup, loaded from instrumentation.ts.
import * as Sentry from "@sentry/nextjs";
import { sharedSentryOptions } from "./lib/monitoring/sentryOptions";

Sentry.init({
  ...sharedSentryOptions,
  dsn: process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN,
  integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
});
