import type { NextConfig } from 'next';

const CSP = [
  "default-src 'self'",
  // Next.js inline scripts (required for hydration)
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  // Tailwind inline styles
  "style-src 'self' 'unsafe-inline'",
  // OWM weather icons + YouTube thumbnails
  "img-src 'self' data: https://openweathermap.org https://*.ytimg.com",
  // Google Fonts (if added later), none currently
  "font-src 'self'",
  // Backend API calls
  "connect-src 'self'",
  // Google Maps Embed iframe
  "frame-src https://www.google.com",
]
  .join('; ')
  .trim();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'openweathermap.org' },
    ],
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: CSP },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
