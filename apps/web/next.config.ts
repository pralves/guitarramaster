import type { NextConfig } from 'next';
const seguranca = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
];
const config: NextConfig = {
  output: 'standalone', poweredByHeader: false, transpilePackages: ['@gm/core'],
  async headers() { return [{ source: '/:path*', headers: seguranca }]; },
  async redirects() { return [{ source: '/minicurso', destination: '/cursos/minicurso', permanent: false }]; },
};
export default config;
