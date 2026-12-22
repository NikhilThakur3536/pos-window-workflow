import { AlertCircle, AlertTriangle } from 'lucide-react';
import moment from 'moment-timezone';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

export const formatDateTime = (value: string | null | undefined) =>
    value ? moment(value).format('DD MMM YYYY, HH:mm') : 'Never';

export function Warning({ children }: { children: React.ReactNode }) {
    return (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
            <AlertTriangle />
            <AlertDescription className="text-amber-900">{children}</AlertDescription>
        </Alert>
    );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return (
        <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>
                <p>{message}</p>
                <Button variant="outline" size="sm" onClick={onRetry}>
                    Retry
                </Button>
            </AlertDescription>
        </Alert>
    );
}
