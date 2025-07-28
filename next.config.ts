import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    output: 'export',
    images: {
        unoptimized: true,
    },
    assetPrefix: '/',
    compiler: {
        removeConsole: process.env.NODE_ENV !== 'development',
    },
};

export default nextConfig;
