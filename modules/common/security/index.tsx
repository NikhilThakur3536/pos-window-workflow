'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import GroupActions from './group-actions';
import ActionPolicy from './action-policy';
import ApprovalsList from './approvals-list';
import ApprovalsSummary from './approvals-summary';

const Security = () => {
    return (
        <div className="m-6 space-y-3">
            <Tabs defaultValue="group-actions">
                <TabsList className="flex w-max flex-wrap h-auto">
                    <TabsTrigger value="group-actions">Group Action Permissions</TabsTrigger>
                    <TabsTrigger value="action-policy">Action Policy</TabsTrigger>
                    <TabsTrigger value="approvals">Approvals</TabsTrigger>
                    <TabsTrigger value="summary">Approval Summary</TabsTrigger>
                </TabsList>
                <TabsContent value="group-actions">
                    <GroupActions />
                </TabsContent>
                <TabsContent value="action-policy">
                    <ActionPolicy />
                </TabsContent>
                <TabsContent value="approvals">
                    <ApprovalsList />
                </TabsContent>
                <TabsContent value="summary">
                    <ApprovalsSummary />
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default Security;
