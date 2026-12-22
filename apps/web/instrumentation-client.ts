// Browser Sentry setup. Loaded by @sentry/nextjs before the app starts.
import * as Sentry from "@sentry/nextjs";
import { sharedSentryOptions } from "./lib/monitoring/sentryOptions";

Sentry.init({
  ...sharedSentryOptions,
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  integrations: [Sentry.replayIntegration()],
  // The free plan has 50 replays a month: record only sessions that hit an error.
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
  // Ignore errors thrown from browser extensions.
  denyUrls: [
    /^chrome-extension:\/\//i,
    /^moz-extension:\/\//i,
    /^safari-(web-)?extension:\/\//i,
    /extensions\//i,
  ],
});

// Used by the App Router on Next.js 15+; harmless on the Pages Router.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
