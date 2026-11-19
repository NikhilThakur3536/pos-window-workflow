// Tracks backend connectivity failures so the app can tell a genuinely slow startup
// apart from a backend that is down and refusing requests.
//
// Only transport-level failures (no response at all, e.g. network error / timeout) and
// 5xx responses are recorded. Ordinary 4xx business errors are ignored because they do
// not indicate an unhealthy backend.

let lastApiFailureAt = 0;

type MaybeAxiosError = { response?: { status?: number } };

export function recordApiFailure(error: unknown): void {
    const status = (error as MaybeAxiosError)?.response?.status;
    const isTransportFailure = status === undefined || status === 0;
    const isServerFailure = typeof status === 'number' && status >= 500;
    if (!isTransportFailure && !isServerFailure) return;
    lastApiFailureAt = Date.now();
}

export function getLastApiFailureAt(): number {
    return lastApiFailureAt;
}

export function resetApiFailureState(): void {
    lastApiFailureAt = 0;
}
