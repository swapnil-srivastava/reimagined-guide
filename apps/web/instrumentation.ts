// Next.js instrumentation hook: loads the Sentry config for the current runtime.
import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Reports server request errors on Next.js 15+. On Next.js 14 this is not called;
// API routes and getServerSideProps are wrapped by the Sentry webpack plugin instead.
export const onRequestError = Sentry.captureRequestError;
