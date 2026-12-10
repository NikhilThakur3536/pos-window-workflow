'use client';

import { useMemo } from 'react';
import SelectPopover from '@/components/select-popover';
import { useGetApprovalResourceTypes } from '@/api-queries/security';

const ALL_RESOURCE_TYPES = '__ALL_RESOURCE_TYPES__';

interface ResourceTypeFilterProps {
    value: string;
    onChange: (value: string) => void;
    wrapperClass?: string;
}

/**
 * Resource Type filter backed by `POST /security/approvals/resource-types`.
 *
 * Options are shared by Pending Requests and My Approval History through the
 * cached query. The display label is the backend `name`, while the submitted
 * value is the `code`. Selecting "All resource types" clears the value so the
 * caller omits `resourceType` from the request payload.
 */
const ResourceTypeFilter = ({ value, onChange, wrapperClass }: ResourceTypeFilterProps) => {
    const resourceTypesQuery = useGetApprovalResourceTypes();

    const options = useMemo(() => {
        const seen = new Set<string>();
        const rows = (resourceTypesQuery.data?.data?.rows ?? [])
            .filter((row) => {
                const code = row?.code?.trim();
                if (!code || seen.has(code)) return false;
                seen.add(code);
                return true;
            })
            .map((row) => ({
                value: row.code,
                label: row.name || row.code,
            }))
            .sort((a, b) => a.label.localeCompare(b.label));

        // Historical approvals may reference a resource type the current
        // catalogue no longer lists. Keep the selected value visible by its
        // original code instead of silently dropping the filter.
        if (value && !seen.has(value)) {
            rows.push({ value, label: value });
        }

        return [{ value: ALL_RESOURCE_TYPES, label: 'All resource types' }, ...rows];
    }, [resourceTypesQuery.data, value]);

    return (
        <SelectPopover
            title="resource type"
            onlyTitle={resourceTypesQuery.isError ? 'Resource types unavailable' : 'All resource types'}
            options={options}
            selectedValue={value || ALL_RESOURCE_TYPES}
            onSelect={(selected) => onChange(selected === ALL_RESOURCE_TYPES ? '' : String(selected || ''))}
            wrapperClass={wrapperClass}
            disabled={resourceTypesQuery.isLoading}
        />
    );
};

export default ResourceTypeFilter;
