import { useCallback, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
    getIqExportErrorMessage,
    getIqExportErrors,
    isIqExportValidationError,
    useGetIqExportSettings,
    useUpdateIqExportSettings,
    type IqExportProblem,
    type IqExportSettings,
    type IqExportSettingsUpdate,
} from '@/api-queries/iq-export';
import { IqExportErrorList } from './components';

interface SettingsFormValues {
    enabled: boolean;
    exportFolder: string;
    archiveFolder: string;
    fileName: string;
    outletsFileName: string;
    runTime: string;
    waitForPickup: boolean;
    maxSyncLagMinutes: number;
}

const DEFAULT_VALUES: SettingsFormValues = {
    enabled: false,
    exportFolder: '',
    archiveFolder: '',
    fileName: 'OTImport.txt',
    outletsFileName: 'RETAIL_OUTLETS.txt',
    runTime: '02:00',
    waitForPickup: false,
    maxSyncLagMinutes: 15,
};

const toFormValues = (settings?: IqExportSettings): SettingsFormValues => ({
    enabled: settings?.enabled ?? false,
    exportFolder: settings?.exportFolder ?? '',
    archiveFolder: settings?.archiveFolder ?? '',
    fileName: settings?.fileName || DEFAULT_VALUES.fileName,
    outletsFileName: settings?.outletsFileName || DEFAULT_VALUES.outletsFileName,
    runTime: settings?.runTime || DEFAULT_VALUES.runTime,
    waitForPickup: settings?.waitForPickup ?? false,
    maxSyncLagMinutes: settings?.maxSyncLagMinutes ?? DEFAULT_VALUES.maxSyncLagMinutes,
});

const SettingsTab = () => {
    const [formError, setFormError] = useState<string | null>(null);
    const [formErrors, setFormErrors] = useState<IqExportProblem[]>([]);
    const clearSubmitErrors = useCallback(() => {
        setFormError(null);
        setFormErrors([]);
    }, []);

    const settingsQuery = useGetIqExportSettings();
    const updateSettings = useUpdateIqExportSettings();

    const {
        control,
        handleSubmit,
        reset,
        register,
        watch,
        formState: { dirtyFields },
    } = useForm<SettingsFormValues>({ defaultValues: DEFAULT_VALUES });

    useEffect(() => {
        if (settingsQuery.data?.data) reset(toFormValues(settingsQuery.data.data));
    }, [settingsQuery.data?.data, reset]);

    // Clear the API error as soon as the user edits any setting; do not wait for a successful save.
    // RHF may mutate its watched object in place, so compare a serialized snapshot instead.
    const valuesSignature = JSON.stringify(watch());
    const previousSignatureRef = useRef(valuesSignature);
    useEffect(() => {
        if (valuesSignature === previousSignatureRef.current) return;
        previousSignatureRef.current = valuesSignature;
        clearSubmitErrors();
    }, [valuesSignature, clearSubmitErrors]);

    const enabled = watch('enabled');
    const exportFolder = watch('exportFolder');
    const fileName = watch('fileName');
    const outletsFileName = watch('outletsFileName');
    const settings = settingsQuery.data?.data;
    const lastExportedDate = settings?.lastExportedDate;
    // settings/get computes the company-specific names; the configured names are a
    // fallback while a save is in flight.
    const exportFileName = settings?.exportFileName || fileName;
    const outletsExportFileName = settings?.outletsExportFileName || outletsFileName;
    const filesSummary = [exportFileName, outletsExportFileName].filter(Boolean).join(' · ') || '—';

    const onSubmit = (values: SettingsFormValues) => {
        clearSubmitErrors();

        const payload: IqExportSettingsUpdate = {};
        if (dirtyFields.enabled) payload.enabled = values.enabled;
        if (dirtyFields.exportFolder) payload.exportFolder = values.exportFolder;
        if (dirtyFields.archiveFolder) payload.archiveFolder = values.archiveFolder;
        if (dirtyFields.fileName) payload.fileName = values.fileName;
        if (dirtyFields.outletsFileName) payload.outletsFileName = values.outletsFileName;
        if (dirtyFields.runTime) payload.runTime = values.runTime;
        if (dirtyFields.waitForPickup) payload.waitForPickup = values.waitForPickup;
        if (dirtyFields.maxSyncLagMinutes) {
            payload.maxSyncLagMinutes = Number.isFinite(values.maxSyncLagMinutes)
                ? values.maxSyncLagMinutes
                : DEFAULT_VALUES.maxSyncLagMinutes;
        }

        if (!Object.keys(payload).length) {
            toast.info('No settings changed');
            return;
        }

        updateSettings.mutate(payload, {
            onSuccess: (response) => {
                reset(toFormValues(response.data ?? values));
                toast.success('Settings saved');
            },
            onError: (error) => {
                const message = getIqExportErrorMessage(error, 'Failed to save IQ export settings');
                setFormError(message);
                setFormErrors(getIqExportErrors(error));
                if (!isIqExportValidationError(error)) toast.error(message);
            },
        });
    };

    if (settingsQuery.isError) {
        return (
            <div className="p-4 text-sm text-red-700">
                {getIqExportErrorMessage(settingsQuery.error, 'Failed to load IQ export settings')}
            </div>
        );
    }

    return (
        <form className="max-w-3xl space-y-4 p-4 pb-28" onSubmit={handleSubmit(onSubmit)}>
            <fieldset className="space-y-4">
                <div className="flex items-center justify-between rounded-md border px-3 py-2">
                    <div>
                        <Label htmlFor="iq-enabled">Enabled</Label>
                        <p className="text-muted-foreground text-[11px]">Run the nightly IQ export on this PC.</p>
                    </div>
                    <Controller
                        control={control}
                        name="enabled"
                        render={({ field }) => (
                            <Switch
                                id="iq-enabled"
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                aria-label="Enabled"
                            />
                        )}
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1 sm:col-span-2">
                        <Label htmlFor="iq-export-folder">
                            Export folder {enabled ? <span className="text-red-600">*</span> : null}
                        </Label>
                        <Input
                            id="iq-export-folder"
                            placeholder={'C:\\Users\\Depot\\Dropbox\\IQSync'}
                            required={enabled}
                            {...register('exportFolder')}
                        />
                        {enabled && !exportFolder.trim() ? (
                            <p className="text-xs text-amber-700">A full folder path is required when enabled.</p>
                        ) : null}
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                        <Label htmlFor="iq-export-file-names">Files:</Label>
                        <Input
                            id="iq-export-file-names"
                            readOnly
                            value={filesSummary}
                            className="bg-gray-50 text-xs"
                        />
                        <p className="text-muted-foreground text-[11px]">
                            Generated names include the selected company name.
                        </p>
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                        <Label htmlFor="iq-archive-folder">Archive folder</Label>
                        <Input
                            id="iq-archive-folder"
                            placeholder="leave empty = IQSync_archive"
                            {...register('archiveFolder')}
                        />
                    </div>

                    <div className="space-y-1">
                        <Label htmlFor="iq-file-name">Sales file name</Label>
                        <Input id="iq-file-name" {...register('fileName')} />
                    </div>

                    <div className="space-y-1">
                        <Label htmlFor="iq-outlets-file-name">Outlets file name</Label>
                        <Input id="iq-outlets-file-name" {...register('outletsFileName')} />
                    </div>

                    <div className="space-y-1">
                        <Label htmlFor="iq-run-time">Run time</Label>
                        <Input id="iq-run-time" placeholder="HH:MM" {...register('runTime')} />
                    </div>

                    <div className="flex items-center justify-between rounded-md border px-3 py-2">
                        <Label htmlFor="iq-wait-pickup">Wait for pickup</Label>
                        <Controller
                            control={control}
                            name="waitForPickup"
                            render={({ field }) => (
                                <Switch
                                    id="iq-wait-pickup"
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    aria-label="Wait for pickup"
                                />
                            )}
                        />
                    </div>

                    <div className="space-y-1">
                        <Label htmlFor="iq-max-sync-lag">Max sync lag (minutes)</Label>
                        <Input
                            id="iq-max-sync-lag"
                            type="number"
                            min={0}
                            {...register('maxSyncLagMinutes', { valueAsNumber: true })}
                        />
                    </div>

                    <div className="space-y-1">
                        <Label htmlFor="iq-last-exported">Last exported date</Label>
                        <Input id="iq-last-exported" value={lastExportedDate || ''} readOnly placeholder="—" />
                    </div>
                </div>
            </fieldset>

            {formError ? (
                <p className="text-sm text-red-700" role="alert" aria-live="polite">
                    {formError}
                </p>
            ) : null}
            <IqExportErrorList errors={formErrors} />

            <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={updateSettings.isPending}>
                    {updateSettings.isPending ? 'Saving…' : 'Save settings'}
                </Button>
            </div>
        </form>
    );
};

export default SettingsTab;
