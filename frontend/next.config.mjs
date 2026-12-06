import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rawBackendOrigin = (
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://127.0.0.1:4000/api/v1'
).replace(/\/api\/v1\/?$/, '');
const backendOrigin = /^https?:\/\//i.test(rawBackendOrigin)
  ? rawBackendOrigin
  : 'http://127.0.0.1:4000';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(__dirname, '..'),
  experimental: {
    externalDir: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${backendOrigin}/api/v1/:path*`,
      },
    ];
  },
  webpack: (config) => {
    config.resolve.modules = [path.resolve(__dirname, 'node_modules'), ...(config.resolve.modules || [])];
    return config;
  },
};

export default nextConfig;
