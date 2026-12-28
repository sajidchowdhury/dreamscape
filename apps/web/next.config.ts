import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@dreamscape/api-client',
    '@dreamscape/design-tokens',
    '@dreamscape/shared-types',
  ],
};

export default nextConfig;
