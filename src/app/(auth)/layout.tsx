import { User } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white border border-gray-300 shadow-lg">
                {/* Window Title Bar */}
                <div className="bg-gray-50 border-b border-gray-300 px-4 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-blue-500 rounded-sm flex items-center justify-center">
                            <User className="w-2.5 h-2.5 text-white" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">User Authentication</span>
                    </div>
                    <div className="flex items-center gap-1">
                        {/* <button className="w-6 h-6 hover:bg-gray-200 flex items-center justify-center">
                            <Minus className="w-3 h-3 text-gray-600" />
                        </button>
                        <button className="w-6 h-6 hover:bg-gray-200 flex items-center justify-center">
                            <Square className="w-3 h-3 text-gray-600" />
                        </button>
                        <button className="w-6 h-6 hover:bg-red-500 hover:text-white flex items-center justify-center">
                            <X className="w-3 h-3" />
                        </button> */}
                    </div>
                </div>
                {children}
                <div className="bg-gray-50 border-t border-gray-300 px-4 py-2">
                    <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>Ready</span>
                        <span>Secure Connection</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
