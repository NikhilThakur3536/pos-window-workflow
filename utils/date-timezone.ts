import moment from 'moment-timezone';

/**
 * Approval list filters collect plain `YYYY-MM-DD` dates from the date picker,
 * but the APIs expect day boundaries expressed in the user's timezone (for
 * example `2026-11-12T00:00:00+05:30`). Converting here keeps a request made in
 * India from being interpreted in the server's UTC day.
 */
const parseFilterDate = (value: string, timezone: string) => {
    const parsed = moment.tz(value, ['YYYY-MM-DD', moment.ISO_8601], true, timezone);
    return parsed.isValid() ? parsed : null;
};

export const getUserTimezone = (): string => moment.tz.guess();

export const toStartOfDayWithTimezone = (value?: string, timezone?: string): string | undefined => {
    if (!value) return undefined;
    const parsed = parseFilterDate(value, timezone || getUserTimezone());
    return parsed ? parsed.startOf('day').format('YYYY-MM-DDTHH:mm:ssZ') : undefined;
};

export const toEndOfDayWithTimezone = (value?: string, timezone?: string): string | undefined => {
    if (!value) return undefined;
    const parsed = parseFilterDate(value, timezone || getUserTimezone());
    return parsed ? parsed.endOf('day').format('YYYY-MM-DDTHH:mm:ss.SSSZ') : undefined;
};
