import { Button } from '@/components/ui/button';
import Link from 'next/link';

const links = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'Maintenance', href: '/dashboard/maintenance' },
    { label: 'Showcase', href: '/showcase' },
    { label: 'Form', href: '/form' },
    { label: 'Login', href: '/login' },
    { label: 'Signup', href: '/signup' },
    { label: 'Verification', href: '/verification' },
    { label: 'Forget Password', href: '/forget-password' },
    { label: 'Reset Password', href: '/reset-password' },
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
