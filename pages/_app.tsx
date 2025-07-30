import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import Providers from '@/components/query-client';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from 'sonner';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { cn } from '@/lib/utils';
import NavigationBar from '@/components/custom-components/navigation-bar';

export default function MyApp({ Component, pageProps }: AppProps) {
    return (
        <NuqsAdapter>
            <ThemeProvider>
                <Providers>
                    <div className={cn('antialiased')}>
                        <NavigationBar />
                        <Component {...pageProps} />
                        <Toaster richColors closeButton />
                    </div>
                </Providers>
            </ThemeProvider>
        </NuqsAdapter>
    );
}
