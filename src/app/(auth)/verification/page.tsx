'use client';

import { Button } from '@/components/ui/button';
import { CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { useQueryState } from 'nuqs';

export default function VerificationPage() {
    const [email] = useQueryState('email', { defaultValue: '' });
    return (
        <div className="p-8">
            <div className="text-center mb-8">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h1 className="text-xl font-semibold text-gray-800 mb-2">Check Your Email</h1>
                <p className="text-sm text-gray-600 mb-4">
                    We&apos;ve sent a verification link to <strong>{email}</strong>
                </p>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-md p-4 mb-6">
                <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 mr-3 flex-shrink-0" />
                    <div className="text-sm text-green-800">
                        <p className="font-medium mb-1">Email Sent Successfully</p>
                        <p>Please check your inbox and click the verification link to complete the process.</p>
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                <div className="text-center text-sm text-gray-600">
                    <p>{"Didn't receive the email?"}</p>
                </div>

                <div className="space-y-3">
                    <Button
                        type="button"
                        variant="outline"
                        className="w-full border-gray-300 text-gray-700 hover:bg-gray-50 bg-transparent"
                    >
                        Resend Email
                    </Button>
                    <Button
                        asChild
                        type="button"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5"
                    >
                        <Link href="/login">Back to Sign In</Link>
                    </Button>
                </div>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-200 text-center">
                <p className="text-xs text-gray-500">
                    Need help?{' '}
                    <button className="text-blue-600 hover:text-blue-800 hover:underline">Contact Support</button>
                </p>
            </div>
        </div>
    );
}
