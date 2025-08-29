import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft, Settings } from 'lucide-react';
import UserGroupSettingsForm from './user-group-setting-form';
import { UserGroupDetails } from '@/api-queries/user-groups';

interface UserGroupSettingsProps {
    selectedUser: UserGroupDetails;
    onSettingsClose: () => void;
}

type ModuleNode = {
    id: string;
    code: string;
    name: string;
    parentId: string | null;
    children?: ModuleNode[];
};

const modules: ModuleNode[] = [
    {
        id: '100000',
        code: '100000',
        name: 'Processing',
        parentId: null,
        children: [
            {
                id: '101000',
                code: '101000',
                name: 'Debtors',
                parentId: '100000',
                children: [
                    {
                        id: '101010',
                        code: '101010',
                        name: 'Create Debtor',
                        parentId: '101000',
                    },
                    {
                        id: '101020',
                        code: '101020',
                        name: 'Edit Debtor',
                        parentId: '101000',
                        children: [
                            {
                                id: '101021',
                                code: '101021',
                                name: 'Inline Edit',
                                parentId: '101020',
                            },
                            {
                                id: '101022',
                                code: '101022',
                                name: 'Advanced Editor',
                                parentId: '101020',
                                children: [
                                    {
                                        id: '101023',
                                        code: '101023',
                                        name: 'Audit Trail',
                                        parentId: '101022',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
            {
                id: '102000',
                code: '102000',
                name: 'Creditors',
                parentId: '100000',
            },
        ],
    },
    {
        id: '200000',
        code: '200000',
        name: 'Reports',
        parentId: null,
        children: [{ id: '201000', code: '201000', name: 'User Reports', parentId: '200000' }],
    },
];

const UserGroupSettings = ({ selectedUser, onSettingsClose }: UserGroupSettingsProps) => {
    const [selectedItem, setSelectedItem] = useState<{ id: string } | null>(null);
    const [open, setOpen] = useState(false);

    const onSelectModule = () => {
        setOpen(true);
        setSelectedItem({ id: '223232323' });
    };

    const onClose = () => {
        setSelectedItem(null);
        setOpen(false);
    };

    return (
        // <PageLoader isLoading={isLoading}>
        <div className="space-y-4 px-2">
            <div className="flex items-center justify-between">
                <h1 className="my-2 text-2xl">Setup Permissions for {selectedUser?.name}</h1>

                <Button className="d-flex items-center gap-2" variant="secondary" onClick={onSettingsClose}>
                    <ArrowLeft /> Back
                </Button>
            </div>

            <div>
                <div
                    className="flex cursor-pointer items-center gap-2 text-[14.5px] font-semibold"
                    onClick={onSelectModule}
                >
                    Processing <Settings className="!h-4 !w-4 shrink-0" />
                </div>
                <div
                    className="flex cursor-pointer items-center gap-2 text-[14.5px] font-semibold"
                    onClick={onSelectModule}
                >
                    Debtors <Settings className="!h-4 !w-4 shrink-0" />
                </div>
            </div>

            <UserGroupSettingsForm
                open={open}
                onClose={onClose}
                moduleId="232323232"
                selectedUser={selectedUser}
                key={selectedItem?.id || null}
            />
        </div>
        // </PageLoader>
    );
};

export default UserGroupSettings;
