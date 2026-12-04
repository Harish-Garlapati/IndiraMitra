/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@sakhisetu/shared-types', '@sakhisetu/validation', '@sakhisetu/config'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
