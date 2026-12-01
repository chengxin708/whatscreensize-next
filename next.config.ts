import type { NextConfig } from 'next';

/**
 * Fully static site: every page is rendered at build time from /data.
 * The NAS pushes new prices to git each morning, which triggers a rebuild.
 */
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: false,
  images: { unoptimized: true },
};

export default nextConfig;
