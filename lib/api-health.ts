// Tracks backend failures so the app can tell a genuinely slow startup apart from one
// that is stuck because requests are failing.
//
// Every failed request counts: transport errors / timeouts (no response at all) and any
// HTTP error response (4xx or 5xx). The watchdog only evaluates this while the app is
// stuck on the loading overlay, so ordinary in-app business errors are not affected.

let lastApiFailureAt = 0;

export function recordApiFailure(): void {
    lastApiFailureAt = Date.now();
}

export function getLastApiFailureAt(): number {
    return lastApiFailureAt;
}
