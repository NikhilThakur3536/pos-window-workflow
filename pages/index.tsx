import { Button } from '@/components/ui/button';
import Link from 'next/link';

const links = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Maintenance', href: '/dashboard/maintenance' },
    { label: 'List', href: '/dashboard/list' },
    { label: 'Showcase', href: '/showcase' },
    { label: 'Form', href: '/form' },
    { label: 'Form 1', href: '/form/1' },
    { label: 'Form 56', href: '/form/56' },
    { label: 'Debtor Receipt', href: '/dashboard/debtor-receipt' },
    { label: 'Login', href: '/auth/login' },
    { label: 'Signup', href: '/auth/signup' },
    { label: 'Verification', href: '/auth/verification' },
    { label: 'Forget Password', href: '/auth/forget-password' },
    { label: 'Reset Password', href: '/auth/reset-password' },
];

export default function Home() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4">
            {links.map((link) => (
                <Button key={link.label} asChild className="w-40">
                    <Link href={link.href}>{link.label}</Link>
                </Button>
            ))}
        </div>
    );
}
