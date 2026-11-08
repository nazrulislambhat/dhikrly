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
        source: '/downloads/Dhikrly-macOS.dmg',
        destination: 'https://github.com/nazrulislambhat/dhikrly/releases/latest/download/Dhikrly-macOS.dmg',
        permanent: false,
      },
      {
        source: '/downloads/Dhikrly.dmg',
        destination: 'https://github.com/nazrulislambhat/dhikrly/releases/latest/download/Dhikrly-macOS.dmg',
        permanent: false,
      },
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

module.exports = nextConfig;
