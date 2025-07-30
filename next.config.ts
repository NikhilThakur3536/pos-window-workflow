import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    output: 'export',
    assetPrefix: './',
    images: {
        unoptimized: true,
    },
    compiler: {
        removeConsole: process.env.NODE_ENV !== 'development',
    },
    eslint: {
        ignoreDuringBuilds: true,
    },
    typescript: {
        ignoreBuildErrors: true,
    },
};

export default nextConfig;
