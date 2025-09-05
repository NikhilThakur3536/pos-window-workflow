import { useUserLogin } from '@/api-queries/auth';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input, PasswordInput } from '@/components/ui/input';
import { AUTH_TOKEN_KEY } from '@/lib/constant';
import { LoginSchema, loginSchema } from '@/schema/auth';
import { useAuthUser } from '@/stores/auth-user.store';
import type { NextPageWithLayout } from '@/types/next-page.types';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

const LoginPage: NextPageWithLayout = () => {
    const authStore = useAuthUser();
    const loginFn = useUserLogin();
    const router = useRouter();
    const form = useForm({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: 'jon@yopmail.com',
            password: '123456',
        },
    });

    const onSubmit = (data: LoginSchema) => {
        loginFn.mutate(data, {
            onSuccess: (data) => {
                localStorage.setItem(AUTH_TOKEN_KEY, data.data.token);
                authStore.login(
                    {
                        ...data.data.user,
                        token: data.data.token,
                    },
                    data.data.user.currency,
                );
                router.push('/');
            },
        });
    };

    return (
        <div className="p-8">
            <div className="mb-8 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
                    <User className="h-8 w-8 text-blue-600" />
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
                    {"Don't have an account? "}
                    <Button asChild variant="link" className="text-blue-600 hover:text-blue-800 hover:underline">
                        <Link href="/signup">Create one here</Link>
                    </Button>
                </p>
            </div>
        </div>
    );
};

LoginPage.layoutType = 'auth';

export default LoginPage;
