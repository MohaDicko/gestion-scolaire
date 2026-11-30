import withSerwistInit from "@serwist/next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  images: {
    domains: [],
  },

  // ── SECURITY HEADERS ─────────────────────────────────────────
  async headers() {
    const isDev = process.env.NODE_ENV === 'development';

    // Content Security Policy
    // In dev: allow unsafe-eval for HMR. In prod: strict.
    const scriptSrc = isDev
      ? "script-src 'self' 'unsafe-eval' 'unsafe-inline'"
      : "script-src 'self' 'unsafe-inline'";

    const cspDirectives = [
      "default-src 'self'",
      scriptSrc,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://sdk.openui5.org",
      "font-src 'self' data: https://fonts.gstatic.com https://sdk.openui5.org",
      // Allow images from self, data URIs, blobs, Supabase and HTTPS sources (logos, icons)
      "img-src 'self' data: blob: https: http:",
      // Allow API calls to self, Supabase, Upstash
      "connect-src 'self' https://*.supabase.co https://*.upstash.io",
      // Never allow this page to be embedded in a frame
      "frame-ancestors 'none'",
      // Block all plugins
      "object-src 'none'",
      // Upgrade insecure requests in production
      ...(isDev ? [] : ["upgrade-insecure-requests"]),
    ];

    return [
      {
        source: '/(.*)',
        headers: [
          // Prevent clickjacking (belt AND suspenders with frame-ancestors in CSP)
          { key: 'X-Frame-Options', value: 'DENY' },
          // Prevent MIME type sniffing attacks
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Force HTTPS for 2 years, including subdomains
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          // Control referrer information leakage
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Restrict browser feature access
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
          // XSS Protection for legacy browsers (modern browsers use CSP)
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          // Content Security Policy
          { key: 'Content-Security-Policy', value: cspDirectives.join('; ') },
        ],
      },
      // Cache static assets aggressively ONLY in production (dev chunks have no content hash)
      ...(isDev
        ? [
            {
              source: '/((?!_next/static|_next/image|favicon.ico|images|logos|api).*)',
              headers: [
                { key: 'Cache-Control', value: 'no-store, must-revalidate' },
                { key: 'Clear-Site-Data', value: '"cache"' },
              ],
            },
            {
              source: '/_next/static/(.*)',
              headers: [
                { key: 'Cache-Control', value: 'no-store, must-revalidate' },
              ],
            },
          ]
        : [
            {
              source: '/_next/static/(.*)',
              headers: [
                { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
              ],
            },
          ]),
    ];
  },

  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default withSerwist(nextConfig);
