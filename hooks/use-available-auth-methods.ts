'use client';

import { useEffect, useMemo, useState } from 'react';
import type { AuthMethod } from '@/api-queries/security';

const DEFAULT_METHODS: AuthMethod[] = ['PASSWORD', 'FINGERPRINT'];

interface ElectronFingerprintApi {
    fingerprintCapture?: (payload: { deviceId?: string }) => Promise<unknown>;
}

const hasFingerprintScanner = (): boolean => {
    if (typeof window === 'undefined') return false;
    const api = (window as unknown as { electronAPI?: ElectronFingerprintApi }).electronAPI;
    return typeof api?.fingerprintCapture === 'function';
};

/**
 * Intersects the authentication methods the backend allows for an approval with
 * what this client can actually perform. Fingerprint is never offered on a web
 * build or a desktop build without the scanner bridge — the spec only allows
 * fingerprint "when BE allows it and scanner integration is available".
 */
export const useAvailableAuthMethods = (allowed?: AuthMethod[]) => {
    const [scannerAvailable, setScannerAvailable] = useState<boolean>(() => hasFingerprintScanner());

    useEffect(() => {
        // The Electron bridge can be injected after hydration; re-check on mount.
        setScannerAvailable(hasFingerprintScanner());
    }, []);

    const methods = useMemo<AuthMethod[]>(() => {
        const requested = allowed && allowed.length ? allowed : DEFAULT_METHODS;
        return requested.filter((method) => method !== 'FINGERPRINT' || scannerAvailable);
    }, [allowed, scannerAvailable]);

    return {
        methods,
        passwordAvailable: methods.includes('PASSWORD'),
        fingerprintAvailable: methods.includes('FINGERPRINT'),
        scannerAvailable,
        /** Backend offered a method list we cannot satisfy on this device. */
        noMethodAvailable: methods.length === 0,
        requestedFingerprintOnly:
            !!allowed?.length && allowed.includes('FINGERPRINT') && !allowed.includes('PASSWORD') && !scannerAvailable,
    };
};
