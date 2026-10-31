import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Copy, Mail, MessageCircle, Send, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getConfiguredTerminalId, useTerminalConfigsState } from '@/stores/terminal.store';
import { toast } from 'sonner';

interface GetTerminalIdProps {
    isOpen: boolean;
    onClose: () => void;
}

export function GetTerminalId({ isOpen, onClose }: GetTerminalIdProps) {
    const uniqueDeviceId = useTerminalConfigsState((state) => state.uniqueDeviceId);
    const setConfiguredTerminalId = useTerminalConfigsState((state) => state.setConfiguredTerminalId);

    const [copied, setCopied] = useState(false);
    const [copiedEmail, setCopiedEmail] = useState(false);
    const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
    const [copiedTelegram, setCopiedTelegram] = useState(false);
    const [configuredTerminalId, setTerminalId] = useState('');

    useEffect(() => {
        if (isOpen) setTerminalId(getConfiguredTerminalId());
    }, [isOpen]);

    const saveTerminalId = () => {
        const terminalId = configuredTerminalId.trim();
        if (!terminalId) {
            toast.error('Enter the terminal ID configured for this counter.');
            return;
        }

        setConfiguredTerminalId(terminalId);
        toast.success('Terminal ID saved. Log in again to use it for this session.');
        onClose();
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(uniqueDeviceId);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleEmail = () => {
        const subject = encodeURIComponent('Device ID');
        const body = encodeURIComponent(`Device ID: ${uniqueDeviceId}`);
        const url = `mailto:?subject=${subject}&body=${body}`;
        navigator.clipboard.writeText(url);
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 2000);
    };

    const handleWhatsApp = () => {
        const text = encodeURIComponent(`Device ID: ${uniqueDeviceId}`);
        const url = `https://wa.me/?text=${text}`;
        navigator.clipboard.writeText(url);
        setCopiedWhatsApp(true);
        setTimeout(() => setCopiedWhatsApp(false), 2000);
    };

    const handleTelegram = () => {
        const text = encodeURIComponent(`Device ID: ${uniqueDeviceId}`);
        const url = `https://t.me/share/url?text=${text}`;
        navigator.clipboard.writeText(url);
        setCopiedTelegram(true);
        setTimeout(() => setCopiedTelegram(false), 2000);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex w-full max-w-md flex-col gap-0 overflow-hidden p-0">
                <div className="p-6 pb-4">
                    <h2 className="mb-1 text-xl font-semibold">Terminal Configuration</h2>
                    <p className="text-sm text-gray-500">
                        Configure the till ID and view this device&apos;s registration ID.
                    </p>
                </div>

                <div className="px-6 pb-6">
                    <div className="mb-6 space-y-2">
                        <Label htmlFor="configured-terminal-id">Configured Terminal ID</Label>
                        <Input
                            id="configured-terminal-id"
                            value={configuredTerminalId}
                            onChange={(event) => setTerminalId(event.target.value)}
                            placeholder="Enter the ID configured for this till"
                        />
                        <p className="text-xs text-muted-foreground">
                            Use the same ID configured for this counter in Till Maintenance. It is saved on this device
                            and used for login and till requests.
                        </p>
                        <Button type="button" onClick={saveTerminalId}>
                            Save Terminal ID
                        </Button>
                    </div>

                    <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
                        <p className="mb-1 text-xs tracking-wide text-gray-500 uppercase">Device ID</p>
                        <p className="font-mono text-lg font-medium break-all">{uniqueDeviceId}</p>
                    </div>

                    <div className="space-y-2">
                        <button
                            onClick={handleCopy}
                            className="flex w-full items-center justify-center gap-3 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white transition-colors hover:bg-blue-700"
                        >
                            {copied ? (
                                <>
                                    <Check className="h-5 w-5" />
                                    Copied!
                                </>
                            ) : (
                                <>
                                    <Copy className="h-5 w-5" />
                                    Copy to Clipboard
                                </>
                            )}
                        </button>

                        <div className="pt-2">
                            <p className="mb-3 text-center text-xs text-gray-500">Or copy share link for</p>
                            <div className="grid grid-cols-3 gap-2">
                                <button
                                    onClick={handleEmail}
                                    className="relative flex flex-col items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-3 transition-colors hover:bg-gray-50"
                                >
                                    {copiedEmail ? (
                                        <>
                                            <Check className="h-5 w-5 text-green-600" />
                                            <span className="text-xs font-medium text-green-600">Copied!</span>
                                        </>
                                    ) : (
                                        <>
                                            <Mail className="h-5 w-5 text-gray-600" />
                                            <span className="text-xs font-medium text-gray-700">Email</span>
                                        </>
                                    )}
                                </button>
                                <button
                                    onClick={handleWhatsApp}
                                    className="relative flex flex-col items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-3 transition-colors hover:bg-gray-50"
                                >
                                    {copiedWhatsApp ? (
                                        <>
                                            <Check className="h-5 w-5 text-green-600" />
                                            <span className="text-xs font-medium text-green-600">Copied!</span>
                                        </>
                                    ) : (
                                        <>
                                            <MessageCircle className="h-5 w-5 text-green-600" />
                                            <span className="text-xs font-medium text-gray-700">WhatsApp</span>
                                        </>
                                    )}
                                </button>
                                <button
                                    onClick={handleTelegram}
                                    className="relative flex flex-col items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-3 transition-colors hover:bg-gray-50"
                                >
                                    {copiedTelegram ? (
                                        <>
                                            <Check className="h-5 w-5 text-green-600" />
                                            <span className="text-xs font-medium text-green-600">Copied!</span>
                                        </>
                                    ) : (
                                        <>
                                            <Send className="h-5 w-5 text-blue-500" />
                                            <span className="text-xs font-medium text-gray-700">Telegram</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
