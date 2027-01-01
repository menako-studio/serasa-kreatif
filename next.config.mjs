import { withSentryConfig } from '@sentry/nextjs/config'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Required for Docker multi-stage builds
  // Vercel deployment is unaffected by this setting
  output: 'standalone',

  // Bake the key in even when empty, so /api/contact sees the same value as the browser bundle.
  // Otherwise a key added only at runtime (Docker) makes the API demand a token no form can send.
  env: {
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '',
  },

  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.sanity.io', pathname: '/**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' },
      { protocol: 'https', hostname: 'picsum.photos', pathname: '/**' },
      { protocol: 'https', hostname: 'placehold.co', pathname: '/**' },
      { protocol: 'https', hostname: 'img.youtube.com', pathname: '/**' },
    ],
  },
  experimental: {
    optimizePackageImports: ['framer-motion'],
  },

  // SEO: one canonical host. GSC showed https://www.serasakreatif.id/ and http://www.serasakreatif.id/
  // being served and indexed alongside https://serasakreatif.id/, splitting impressions and link
  // signals across duplicate URLs. Permanent (308) redirect everything on the www host to the apex.
  // (http -> https is already enforced by Vercel for custom domains.)
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.serasakreatif.id' }],
        destination: 'https://serasakreatif.id/:path*',
        permanent: true,
      },
    ]
  },

  async headers() {
    return [
      {
        // public/admin.html is a static CMS admin UI: keep it out of the index.
        source: '/admin.html',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
      },
    ]
  },
}

// Sentry configuration
// See: https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/
const sentryConfig = {
  // Suppress Sentry build output logs
  silent: !process.env.CI,

  // Hide source maps from the client bundle (security best practice)
  hideSourceMaps: true,

  webpack: {
    // Disables the Sentry logger to reduce build output noise
    treeshake: {
      removeDebugLogging: true,
    },
    // Skip Vercel Cron Monitor creation (we don't use it)
    automaticVercelMonitors: false,
  },

  // Source map upload is automatically skipped when SENTRY_AUTH_TOKEN is not set.
  // To enable source maps for better error stack traces, add SENTRY_AUTH_TOKEN
  // to GitHub Secrets and set SENTRY_ORG + SENTRY_PROJECT in .env.local
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
}

export default withSentryConfig(nextConfig, sentryConfig)
