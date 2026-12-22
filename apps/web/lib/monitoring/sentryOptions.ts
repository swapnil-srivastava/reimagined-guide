// Settings shared by the browser, server and edge Sentry.init() calls.
// Sentry's free Developer plan has a small monthly quota, so sampling is low in
// production and personal data is not collected (EU visitors, GDPR).
import type { BrowserOptions } from "@sentry/nextjs";

const isProduction = process.env.NODE_ENV === "production";

export const sharedSentryOptions = {
  // Only send events when a DSN is configured (it is unset in most local runs).
  enabled: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN),
  // Every trace locally, 5% in production to protect the free quota.
  tracesSampleRate: isProduction ? 0.05 : 1.0,
  // No IP address, user fields, cookies, request bodies or query strings.
  // Query strings on this site can hold download and booking tokens.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpBodies: [],
    urlQueryParams: false,
  },
} satisfies Partial<BrowserOptions>;
