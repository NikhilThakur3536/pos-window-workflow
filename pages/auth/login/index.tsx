import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, User } from 'lucide-react';
import Link from 'next/link';
import type React from 'react';
import { useState } from 'react';
import AuthLayout from '@/components/custom-components/auth-layout';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log('Login attempt:', { email, password, rememberMe });
    };

    return (
        <AuthLayout>
            <div className="p-8">
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
                        <User className="h-8 w-8 text-blue-600" />
                    </div>
                    <h1 className="mb-2 text-xl font-semibold text-gray-800">Sign In</h1>
                    <p className="text-sm text-gray-600">Enter your credentials to access your account</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                            Email Address
                        </Label>
                        <div className="relative">
                            <User className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
                            <Input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="border-gray-300 pl-10 focus:border-blue-500 focus:ring-blue-500"
                                placeholder="Enter your email"
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                            Password
                        </Label>
                        <div className="relative">
                            <Lock className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="border-gray-300 pl-10 focus:border-blue-500 focus:ring-blue-500"
                                placeholder="Enter your password"
                                required
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="remember"
                                checked={rememberMe}
                                onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                            />
                            <Label htmlFor="remember" className="text-sm text-gray-600">
                                Remember me
                            </Label>
                        </div>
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
                            asChild
                            type="submit"
                            className="w-full bg-blue-600 py-2.5 font-medium text-white hover:bg-blue-700"
                        >
                            <Link href="/verification">Sign In</Link>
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

                <div className="mt-6 border-t border-gray-200 pt-6 text-center">
                    <p className="text-xs text-gray-500">
                        {"Don't have an account? "}
                        <Button asChild variant="link" className="text-blue-600 hover:text-blue-800 hover:underline">
                            <Link href="/signup">Create one here</Link>
                        </Button>
                    </p>
                </div>
            </div>
        </AuthLayout>
    );
}
