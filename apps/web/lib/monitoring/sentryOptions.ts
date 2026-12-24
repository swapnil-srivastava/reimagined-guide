// Settings shared by the browser, server and edge Sentry.init() calls.
// Sentry's free Developer plan has a small monthly quota, so sampling is low in
// production and personal data is not collected (EU visitors, GDPR).
import type { BrowserOptions, ErrorEvent } from "@sentry/nextjs";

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
  // Common noise that isn't a bug in our code.
  ignoreErrors: [
    "ResizeObserver loop limit exceeded",
    "ResizeObserver loop completed with undelivered notifications",
    "Non-Error promise rejection captured",
    /^Script error\.?$/,
    /chrome-extension:\/\//,
    /moz-extension:\/\//,
    /safari-(web-)?extension:\/\//,
  ],
  // Only production builds (which includes Vercel previews) send events, so
  // `next dev` errors don't use up the quota.
  beforeSend(event: ErrorEvent) {
    return isProduction ? event : null;
  },
  // Same for traces, which count against the span quota.
  beforeSendTransaction(event) {
    return isProduction ? event : null;
  },
} satisfies Partial<BrowserOptions>;
