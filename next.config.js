/* eslint-disable @typescript-eslint/no-require-imports */
let withSentryConfig;
try {
  ({ withSentryConfig } = require('@sentry/nextjs/config'));
} catch {
  try {
    ({ withSentryConfig } = require('@sentry/nextjs'));
  } catch {
    withSentryConfig = (cfg) => cfg;
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  turbopack: {
    root: __dirname,
  },

  // Allow Google profile picture domains
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com', // Google profile pics
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
      },
    ],
  },

  async redirects() {
    return [
      {
        source: '/adhkaar',
        destination: '/adhkar',
        permanent: true,
      },
      {
        source: '/tracker',
        destination: '/adhkar',
        permanent: true,
      },
      {
        source: '/ramadhan',
        destination: '/ramadan',
        permanent: true,
      },
      {
        source: '/downloads',
        destination: '/download',
        permanent: true,
      },
      {
        source: '/careers',
        destination: '/about',
        permanent: true,
      },
    ];
  },

  // Required for PWA: serve sw.js at root without caching headers
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/',
          },
        ],
      },
      {
        source: '/manifest.json',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600',
          },
        ],
      },
    ];
  },
};

module.exports = typeof withSentryConfig === 'function'
  ? withSentryConfig(nextConfig, {
      silent: true,
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      widenClientFileUpload: true,
      hideSourceMaps: true,
      disableLogger: true,
    })
  : nextConfig;
