import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    output: 'standalone',
    images: {
        unoptimized: true,
    },
    compiler: {
        removeConsole: process.env.NODE_ENV !== 'development',
    },
};

export default nextConfig;
