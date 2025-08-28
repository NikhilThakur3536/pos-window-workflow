import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import UserGroups from './user-groups';
import Users from './users';

const UserGroupMaintenance = () => {
    return (
        <Tabs defaultValue="groups" className="w-full bg-white p-3">
            <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="groups" className="text-sm">
                    Groups / Profiles
                </TabsTrigger>
                <TabsTrigger value="users" className="text-sm">
                    Users
                </TabsTrigger>
            </TabsList>

            <TabsContent value="groups">
                <UserGroups />
            </TabsContent>

            <TabsContent value="users">
                <Users />
            </TabsContent>
        </Tabs>
    );
};

export default UserGroupMaintenance;
