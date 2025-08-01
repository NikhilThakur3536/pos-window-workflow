import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import { ComponentType } from 'react';
import { NextPageWithLayout } from '@/types/next-page.types';
import Providers from '@/components/query-client';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from 'sonner';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { cn } from '@/lib/utils';
import NavigationBar from '@/components/custom-components/navigation-bar';

// Layouts
import DashboardLayout from '@/components/custom-components/layouts/dashboard-layout';
import AuthLayout from '@/components/custom-components/layouts/auth-layout';

type AppPropsWithLayout = AppProps & {
    Component: NextPageWithLayout;
};

export default function MyApp({ Component, pageProps }: AppPropsWithLayout) {
    const isElectronApp = process.env.NEXT_PUBLIC_IS_ELECTRON_APP === 'true';
    const layoutType = Component.layoutType;

    let Layout: ComponentType<{ children: React.ReactNode }> | React.FC<{ children: React.ReactNode }> | null = null;

    if (layoutType === 'dashboard') Layout = DashboardLayout;
    else if (layoutType === 'auth') Layout = AuthLayout;

    return (
        <NuqsAdapter>
            <ThemeProvider>
                <Providers>
                    <div className={cn('antialiased')}>
                        {isElectronApp && <NavigationBar />}
                        {Layout ? (
                            <Layout>
                                <Component {...pageProps} />
                            </Layout>
                        ) : (
                            <Component {...pageProps} />
                        )}
                        <Toaster richColors closeButton />
                    </div>
                </Providers>
            </ThemeProvider>
        </NuqsAdapter>
    );
}
