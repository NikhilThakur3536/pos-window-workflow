import Loader from '@/components/loader';

export default function LoadingPage() {
    return (
        <div className="flex h-dvh w-full items-center justify-center">
            <Loader className="border-6" />
        </div>
    );
}
