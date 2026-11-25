import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
    getIqExportErrorMessage,
    getIqExportErrors,
    useGetIqExportSettings,
    useUpdateIqExportSettings,
    type IqExportProblem,
    type IqExportSettings,
    type IqExportSettingsUpdate,
} from '@/api-queries/iq-export';
import { IqExportErrorList } from './components';

type ElectronWindow = Window & { electronAPI?: unknown };

interface SettingsFormValues {
    enabled: boolean;
    exportFolder: string;
    archiveFolder: string;
    fileName: string;
    runTime: string;
    waitForPickup: boolean;
    maxSyncLagMinutes: number;
}

const DEFAULT_VALUES: SettingsFormValues = {
    enabled: false,
    exportFolder: '',
    archiveFolder: '',
    fileName: 'OTImport.txt',
    runTime: '02:00',
    waitForPickup: false,
    maxSyncLagMinutes: 15,
};

const toFormValues = (settings?: IqExportSettings): SettingsFormValues => ({
    enabled: settings?.enabled ?? false,
    exportFolder: settings?.exportFolder ?? '',
    archiveFolder: settings?.archiveFolder ?? '',
    fileName: settings?.fileName || DEFAULT_VALUES.fileName,
    runTime: settings?.runTime || DEFAULT_VALUES.runTime,
    waitForPickup: settings?.waitForPickup ?? false,
    maxSyncLagMinutes: settings?.maxSyncLagMinutes ?? DEFAULT_VALUES.maxSyncLagMinutes,
});

const SettingsTab = () => {
    const [isWeb, setIsWeb] = useState(true);
    const [formError, setFormError] = useState<string | null>(null);
    const [formErrors, setFormErrors] = useState<IqExportProblem[]>([]);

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
        setIsWeb(!(window as ElectronWindow).electronAPI);
    }, []);

    useEffect(() => {
        if (settingsQuery.data?.data) reset(toFormValues(settingsQuery.data.data));
    }, [settingsQuery.data?.data, reset]);

    const enabled = watch('enabled');
    const exportFolder = watch('exportFolder');
    const lastExportedDate = settingsQuery.data?.data?.lastExportedDate;

    const onSubmit = (values: SettingsFormValues) => {
        if (isWeb) return;
        setFormError(null);
        setFormErrors([]);

        const payload: IqExportSettingsUpdate = {};
        if (dirtyFields.enabled) payload.enabled = values.enabled;
        if (dirtyFields.exportFolder) payload.exportFolder = values.exportFolder;
        if (dirtyFields.archiveFolder) payload.archiveFolder = values.archiveFolder;
        if (dirtyFields.fileName) payload.fileName = values.fileName;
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
                toast.error(message);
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
        <form className="max-w-3xl space-y-4 p-4" onSubmit={handleSubmit(onSubmit)}>
            <fieldset disabled={isWeb} className="space-y-4">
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
                            placeholder="C:\\Users\\Depot\\Dropbox\\IQSync"
                            required={enabled}
                            {...register('exportFolder')}
                        />
                        {enabled && !exportFolder.trim() ? (
                            <p className="text-xs text-amber-700">A full folder path is required when enabled.</p>
                        ) : null}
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
                        <Label htmlFor="iq-file-name">File name</Label>
                        <Input id="iq-file-name" {...register('fileName')} />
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

            {isWeb ? <p className="text-sm text-amber-700">Set this up in One Touch on the depot PC.</p> : null}

            {formError ? <p className="text-sm text-red-700">{formError}</p> : null}
            <IqExportErrorList errors={formErrors} />

            <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={isWeb || updateSettings.isPending}>
                    {updateSettings.isPending ? 'Saving…' : 'Save settings'}
                </Button>
            </div>
        </form>
    );
};

export default SettingsTab;
