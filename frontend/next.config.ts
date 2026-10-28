import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Serve <title>/<meta> inside <head> for every client (not streamed into <body> for browsers):
  // more reliable for social-link scrapers, SEO tools and Lighthouse. Cost is negligible here.
  htmlLimitedBots: /.*/,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Large media files: cache for a week in browsers/CDNs and revalidate in the background after that
      // Private artwork: cached for a week, and other websites cannot embed or hot-link it
      // (Cross-Origin-Resource-Policy makes browsers refuse to load it from any other site's pages).
      {
        source: '/animations/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          { key: 'X-Robots-Tag', value: 'noindex, noimageindex' },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5000',
        pathname: '/uploads/**',
      },
    ],
  },
};

export default nextConfig;
