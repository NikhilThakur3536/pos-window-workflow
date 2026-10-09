import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { UserDetails } from '@/api-queries/user';
import { useUserLogin } from '@/api-queries/auth';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { LoginSchema, loginSchema } from '@/schema/auth';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input, PasswordInput } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

interface DeleteConfirmationProps {
    open: boolean;
    onClose: () => void;
    onSuccess: (user: UserDetails) => void;
}

const SupervisorLogin = ({ open, onClose, onSuccess }: DeleteConfirmationProps) => {
    const userLogin = useUserLogin();

    const form = useForm({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: 'jon@yopmail.com',
            password: '123456',
        },
    });

    const onSubmit = (values: LoginSchema) => {
        return userLogin.mutate(values, {
            onSuccess: (data) => {
                const user = data.data.user;
                onSuccess(user);
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader className="gap-0">
                    <DialogTitle>Access Credentials</DialogTitle>
                    <DialogDescription className="text-xs">
                        Enter the correct credentials to allow stock addition
                    </DialogDescription>
                </DialogHeader>

                <Separator />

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

                        <Separator />

                        <Button
                            disabled={userLogin.isPending}
                            type="submit"
                            className="w-full bg-green-600 py-2.5 font-medium text-white hover:bg-green-700"
                        >
                            {userLogin.isPending && <Loader2 className="size-4 animate-spin" />}
                            Access Sign In
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default SupervisorLogin;
