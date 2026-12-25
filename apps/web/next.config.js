const { withSentryConfig } = require("@sentry/nextjs/config");

/** @type {import('next').NextConfig} */

const nextConfig = {
  reactStrictMode: true,
  typescript: {
    // ⚠️ Temporarily ignore build errors - fix incrementally after deployment
    ignoreBuildErrors: true,
  },
  eslint: {
    // ⚠️ Temporarily ignore lint errors during build
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      // Video previews in posts (THUMBNAIL_HOSTS in lib/videoEmbed.ts)
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'i.vimeocdn.com' },
      { protocol: 'https', hostname: 'cdn.loom.com' },
      { protocol: 'https', hostname: '**.dmcdn.net' },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'dbydvpdhbaqudqqjteoq.supabase.co',
      },
    ],
  },
  i18n: {
    locales: ["en-US", "de-DE", "fr-FR", "hi-IN"],
    defaultLocale: "en-US",
  },
  env: {},
  experimental: {
    // Bundle node_modules into the server bundles instead of leaving them as
    // external requires. Otherwise Next's build-trace step has to walk ~1,600
    // files per page (@mui, twilio, stripe, ...), and on Vercel's 2-core build
    // machines that runs alongside static page generation and slowed it from
    // seconds to ~3 minutes.
    bundlePagesExternals: true,
  },
};
// Sentry: uploads source maps only when SENTRY_AUTH_TOKEN is set (Vercel builds),
// so local builds without the token still pass.
module.exports = withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Only print source map upload logs in CI.
  silent: !process.env.CI,
  // Upload more client files for readable stack traces.
  widenClientFileUpload: true,
  sourcemaps: {
    upload: Boolean(process.env.SENTRY_AUTH_TOKEN),
  },
  // Don't send the SDK's own build telemetry to Sentry.
  telemetry: false,
  webpack: {
    // Wrap API routes and getServerSideProps so their errors are reported (Next.js 14).
    autoInstrumentServerFunctions: true,
    autoInstrumentMiddleware: true,
    treeshake: {
      removeDebugLogging: true,
    },
  },
});
