import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    /* config options here */
    output: 'export',
    images: {
        unoptimized: true,
    },
    experimental: {
        typedRoutes: true,
    },
};

export default nextConfig;
