'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle, Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function ForgetPasswordPage() {
    const [email, setEmail] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log('Forgot Password attempt:', { email });
    };

    return (
        <div className="p-8">
            <div className="text-center mb-8">
                <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Lock className="w-8 h-8 text-orange-600" />
                </div>
                <h1 className="text-xl font-semibold text-gray-800 mb-2">Forgot Password</h1>
                <p className="text-sm text-gray-600">Enter your email to receive a password reset link</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="resetEmail" className="text-sm font-medium text-gray-700">
                        Email Address
                    </Label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                            id="resetEmail"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="pl-10 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                            placeholder="Enter your email address"
                            required
                        />
                    </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                    <div className="flex items-start">
                        <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                        <div className="text-sm text-blue-800">
                            <p className="font-medium mb-1">Password Reset Instructions</p>
                            <p>
                                We&apos;ll send you an email with a link to reset your password. The link will expire in
                                24 hours for security.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="space-y-3">
                    <Button
                        asChild
                        type="submit"
                        className="w-full bg-orange-600 hover:bg-orange-700 text-white font-medium py-2.5"
                    >
                        <Link href="/reset-password">Send Reset Link</Link>
                    </Button>
                    <Button
                        asChild
                        type="button"
                        variant="outline"
                        className="w-full border-gray-300 text-gray-700 hover:bg-gray-50 bg-transparent"
                    >
                        <Link href="/login">Back to Sign In</Link>
                    </Button>
                </div>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-200 text-center">
                <p className="text-xs text-gray-500">
                    Remember your password?{' '}
                    <Button
                        asChild
                        variant="link"
                        size="link"
                        className="text-blue-600 hover:text-blue-800 hover:underline"
                    >
                        <Link href="/login">Sign in here</Link>
                    </Button>
                </p>
            </div>
        </div>
    );
}
