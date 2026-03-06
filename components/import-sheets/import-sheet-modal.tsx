import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Download, Upload, X } from 'lucide-react';
import { axiosFormDataInstance } from '@/api-queries';
import { useState } from 'react';
import { toast } from 'sonner';
import moment from 'moment-timezone';

type ImportSheetModalProps = {
    open: boolean;
    onClose: () => void;
    route: string;
    module: string;
    type?: string;
    isDirect?: boolean;
    customRoute?: string;
    fileFieldName?: string;
};

const ImportSheetModal = ({
    open,
    onClose,
    route,
    module,
    type = 'company',
    isDirect = false,
    customRoute,
    fileFieldName,
}: ImportSheetModalProps) => {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [percentage, setPercentage] = useState<number | null>(null);
    const [isUploading, setIsUploading] = useState<boolean>(false);
    const [response, setResponse] = useState<any>(null);
    const [isReloadRequired, setIsReloadRequired] = useState(false);

    const handleFileChange = (e: any) => {
        setSelectedFile(e.target.files[0]);
    };

    const onSubmit = async () => {
        if (!selectedFile) {
            toast.warning('Please select a file to upload');
            return false;
        }

        const formData: any = new FormData();
        formData.append(fileFieldName || route, selectedFile);
        formData.append('timezone', moment.tz.guess());

        if (isDirect) {
            formData.append('isDirect', true);
        }

        setIsUploading(true);
        const resData = await axiosFormDataInstance
            .post(`/${type}${customRoute || `/import/${route}`}`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                onUploadProgress: (progressEvent: any) => {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setPercentage(percentCompleted);
                },
            })
            .then((response) => {
                setIsUploading(false);
                return response;
            })
            .catch((error) => {
                toast.error(error?.response.data.error);
                setIsUploading(false);
            })
            .finally(() => setIsReloadRequired(true));
        setResponse(resData?.data || null);
    };

    const onReset = () => {
        setSelectedFile(null);
        setPercentage(null);
        setIsUploading(false);
        setResponse(null);
    };

    const onDownloadSample = () => {
        const url = `/import-sheets/${module?.toLowerCase()}_sample.xlsx`;
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `${module?.replace(/_/g, ' ')} Sample Sheet.xlsx`;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
    };

    const onCloseDialog = () => {
        if (isReloadRequired) {
            window.location.reload();
        }
        onClose();
        onReset();
    };

    return (
        <Dialog open={open} onOpenChange={onCloseDialog}>
            <DialogContent className="sm:max-w-fit-content">
                <DialogHeader>
                    <DialogTitle className="">{module?.replace(/_/g, ' ')} Import</DialogTitle>
                    <DialogDescription>
                        Select an .csv or .xlsx file to upload & import {module?.toLowerCase()?.replace(/_/g, ' ')} in
                        system.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex w-full flex-col gap-2">
                    <Label>Import Sheet *</Label>
                    <Input
                        onChange={handleFileChange}
                        id="import_sheet"
                        className="w-full"
                        type="file"
                        accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                    />
                </div>
                {percentage !== null && (
                    <div>
                        {isUploading ? (
                            <p className="text-sm text-gray-500">
                                Please wait ... file is uploading <b className="font-medium">{percentage}%</b>
                            </p>
                        ) : (
                            <p className="text-sm text-gray-500">
                                File has been uploaded <b className="font-medium">{percentage}%</b>
                            </p>
                        )}
                    </div>
                )}
                <div className="space-y-1">
                    <Label className="text-muted-foreground">Response :-</Label>
                    <div>
                        <p className="text-muted-foreground text-sm">#. Success Records : {response?.successRecords}</p>
                        <p className="text-muted-foreground text-sm">#. Failed Records : {response?.failedRecords}</p>
                    </div>
                    {response?.errors?.length > 0 && (
                        <div className="flex max-h-[170px] flex-col gap-2 overflow-y-auto border p-1">
                            {response?.errors?.map((error: any, index: number) => (
                                <span key={index} className="text-muted-foreground text-xs">
                                    <b className="font-medium">Row {error?.row}</b> : {error?.errors?.toString()}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
                <div className="flex justify-between gap-2">
                    <div>
                        <Button onClick={onDownloadSample} variant={'outline'} size={'sm'}>
                            <Download /> Download Sample
                        </Button>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={onReset} variant={'outline'} size={'sm'}>
                            <X /> Reset
                        </Button>
                        <Button onClick={onSubmit} size={'sm'}>
                            <Upload /> Import
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default ImportSheetModal;
