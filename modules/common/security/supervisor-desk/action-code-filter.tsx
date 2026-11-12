'use client';

import { useMemo } from 'react';
import SelectPopover from '@/components/select-popover';
import { useGetSecurityActions } from '@/api-queries/security';

interface ActionCodeFilterProps {
    value: string;
    onChange: (value: string) => void;
    wrapperClass?: string;
}

const ALL_ACTIONS = '__ALL_ACTIONS__';

/**
 * Action Code filter backed by the security action catalogue.
 *
 * The backend `data` array is the only source of options — no hardcoded
 * catalogue and no UUIDs. `name (code)` is shown, but the compact `code` is
 * what gets submitted as `actionCode`. Choosing "All actions" clears the
 * value so the caller omits `actionCode` from the request payload.
 */
const ActionCodeFilter = ({ value, onChange, wrapperClass }: ActionCodeFilterProps) => {
    const actionsQuery = useGetSecurityActions();

    const options = useMemo(() => {
        const seen = new Set<string>();
        const catalogue = (actionsQuery.data?.data ?? [])
            .filter((action) => {
                const code = action?.code?.trim();
                if (!code || seen.has(code)) return false;
                seen.add(code);
                return true;
            })
            .map((action) => ({
                value: action.code,
                label: `${action.name || action.code} (${action.code})`,
            }))
            .sort((a, b) => a.label.localeCompare(b.label));

        return [{ value: ALL_ACTIONS, label: 'All actions' }, ...catalogue];
    }, [actionsQuery.data]);

    return (
        <SelectPopover
            title="action"
            onlyTitle="All actions"
            options={options}
            selectedValue={value || ALL_ACTIONS}
            onSelect={(selected) => onChange(selected === ALL_ACTIONS ? '' : String(selected || ''))}
            wrapperClass={wrapperClass}
            disabled={actionsQuery.isLoading}
        />
    );
};

export default ActionCodeFilter;
