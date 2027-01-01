/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== 'production';

function getAppVersion() {
  const raw = (
    process.env.NEXT_PUBLIC_APP_VERSION ||
    process.env.VERCEL_GIT_COMMIT_MESSAGE ||
    process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_MESSAGE ||
    ''
  ).trim();

  // Беремо лише перший рядок (заголовок коміту без тіла опису)
  const firstLine = raw.split(/\r?\n/)[0]?.trim() || '';

  // Пропускаємо тільки формат версії (Beta/Alpha/RC/Release X.Y.Z, vX.Y.Z або X.Y.Z),
  // щоб випадкові службові коментарі комітів не світилися до входу
  const match = firstLine.match(
    /^(?:(?:Beta|Alpha|RC|Release)\s+\d+\.\d+(?:\.\d+)*|v?\d+\.\d+(?:\.\d+)*)(?:-[0-9A-Za-z.-]+)?(?=$|[\s:–—,-])/i
  );

  return match ? match[0] : 'Beta 0.8.85';
}

const cspDirectives = [
  "default-src 'self'",
  isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  ...(isDev
    ? []
    : [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]),
  {
    key: 'Content-Security-Policy',
    value: cspDirectives,
  },
  {
    key: 'X-Robots-Tag',
    value: 'noindex, nofollow, noarchive',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'off',
  },
];

const nextConfig = {
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_APP_VERSION: getAppVersion(),
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;