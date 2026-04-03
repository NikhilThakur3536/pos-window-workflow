import { UserLoginResponse, useUserLogin } from '@/api-queries/auth';
import { Company } from '@/api-queries/company-details';
import { CompanySelection } from '@/components/custom-components/layouts/company-selection';
import { GetTerminalId } from '@/components/system-settings/terminal-id';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input, PasswordInput } from '@/components/ui/input';
import { AUTH_TOKEN_KEY } from '@/lib/constant';
import { LoginSchema, loginSchema } from '@/schema/auth';
import { useAuthUser } from '@/stores/auth-user.store';
import type { NextPageWithLayout } from '@/types/next-page.types';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

const LoginPage: NextPageWithLayout = () => {
    const authStore = useAuthUser();
    const loginFn = useUserLogin();
    const router = useRouter();
    const form = useForm({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: 'jon@yopmail.com',
            password: '123456',
            ...(process.env.NEXT_PUBLIC_APP_TYPE ? { deviceType: process.env.NEXT_PUBLIC_APP_TYPE } : {}),
        },
    });

    const [loggedInData, setLoggedInData] = useState<UserLoginResponse | null>(null);

    const onSubmit = (values: LoginSchema) => {
        return loginFn.mutate(values, {
            onSuccess: (data) => {
                const { user, token } = data.data;

                const isAdmin = user.companyUserGroups?.[0]?.group?.name?.toLowerCase() === 'admin';

                if (isAdmin) {
                    setLoggedInData(data);
                    setIsDialogOpen(true);
                } else {
                    localStorage.setItem(AUTH_TOKEN_KEY, token);
                    authStore.login(
                        {
                            ...user,
                            token,
                        },
                        user.currency,
                    );

                    authStore.setCompany(user.company);
                    router.push('/');
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        });
    };

    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleSelectedCompany = (company: Company) => {
        if (loggedInData) {
            const { user, token } = loggedInData?.data;
            localStorage.setItem(AUTH_TOKEN_KEY, token);
            authStore.login(
                {
                    ...user,
                    token,
                },
                user.currency,
            );

            authStore.setCompany(company);
            router.push('/');
        }
    };

    const [showTerminalId, setShowTerminalId] = useState(false);

    return (
        <>
            <div className="p-8">
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full">
                        <img src={`/assets/images/logo.jpg`} className="h-full w-full rounded-full" />
                    </div>
                    <h1 className="mb-2 text-xl font-semibold text-gray-800">Sign In</h1>
                    <p className="text-sm text-gray-600">Enter your credentials to access your account</p>
                </div>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Email Address</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Enter your email" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="password"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Password</FormLabel>
                                    <FormControl>
                                        <PasswordInput placeholder="Enter your password" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2"></div>
                            <Button
                                asChild
                                variant="link"
                                type="button"
                                className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
                            >
                                <Link href="/forget-password">Forgot password?</Link>
                            </Button>
                        </div>

                        <div className="space-y-3">
                            <Button
                                disabled={loginFn.isPending}
                                type="submit"
                                className="w-full bg-blue-600 py-2.5 font-medium text-white hover:bg-blue-700"
                            >
                                {loginFn.isPending && <Loader2 className="size-4 animate-spin" />}
                                Sign In
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full border-gray-300 bg-transparent text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </Button>
                        </div>
                    </form>
                </Form>

                <div className="mt-6 border-t border-gray-200 pt-6 text-center">
                    <p className="text-xs text-gray-500">
                        {'Register your terminal? '}
                        <Button
                            variant="link"
                            className="text-blue-600 hover:text-blue-800 hover:underline"
                            onClick={() => setShowTerminalId(true)}
                        >
                            Fetch Terminal ID
                        </Button>
                    </p>
                </div>
            </div>

            {showTerminalId && <GetTerminalId isOpen={showTerminalId} onClose={() => setShowTerminalId(false)} />}

            {loggedInData && (
                <CompanySelection
                    isOpen={isDialogOpen}
                    onClose={() => setIsDialogOpen(false)}
                    onSelectCompany={handleSelectedCompany}
                    token={loggedInData?.data?.token}
                />
            )}
        </>
    );
};

LoginPage.layoutType = 'auth';

export default LoginPage;
