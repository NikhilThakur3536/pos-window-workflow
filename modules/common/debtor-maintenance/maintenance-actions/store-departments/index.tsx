import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import FooterActions from '../footer-actions';
import { PlusIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useForm } from 'react-hook-form';

interface Department {
    id: string;
    name: string;
    description: string;
}

const StoreDepartments = () => {
    const [departments, setDepartments] = useState<Department[]>([
        {
            id: '1',
            name: 'Sales Department',
            description: 'Handles all sales inquiries and customer orders.',
        },
        {
            id: '2',
            name: 'Warehouse Operations',
            description: 'Manages inventory, shipping, and receiving.',
        },
        {
            id: '3',
            name: 'Customer Support',
            description: 'Provides assistance and resolves issues for customers.',
        },
    ]);
    const [showForm, setShowForm] = useState(false);
    const [editingDepartmentId, setEditingDepartmentId] = useState<string | null>(null);

    const { register, handleSubmit, reset, setValue } = useForm<Department>({
        defaultValues: {
            id: '',
            name: '',
            description: '',
        },
    });

    useEffect(() => {
        if (!showForm) {
            reset();
            setEditingDepartmentId(null);
        }
    }, [showForm, reset]);

    const handleAddOrUpdateDepartment = (data: Department) => {
        if (editingDepartmentId) {
            setDepartments((prev) => prev.map((d) => (d.id === editingDepartmentId ? { ...data, id: d.id } : d)));
        } else {
            setDepartments((prev) => [...prev, { ...data, id: String(prev.length + 1) }]);
        }
        setShowForm(false);
    };

    const handleDeleteDepartment = (id: string) => {
        setDepartments((prev) => prev.filter((d) => d.id !== id));
        if (editingDepartmentId === id) {
            setShowForm(false);
            setEditingDepartmentId(null);
            reset();
        }
    };

    const openAddForm = () => {
        reset({ id: '', name: '', description: '' });
        setEditingDepartmentId(null);
        setShowForm(true);
    };

    const openEditForm = (department: Department) => {
        reset(department);
        setEditingDepartmentId(department.id);
        setShowForm(true);
    };

    const handleCancelForm = () => {
        setShowForm(false);
    };

    const handleShowHints = () => {
        console.log('Show Hints clicked for Store Departments');
    };

    const handleAccept = () => {
        console.log('Store Departments Accepted:', departments);
    };

    return (
        <div className="flex h-full flex-col">
            <div className="h-[65vh] overflow-auto p-2">
                {!showForm ? (
                    <>
                        <div className="rounded-md border bg-white">
                            <div className="grid grid-cols-[1fr_1fr_80px_80px] items-center gap-2 border-b p-2 text-xs font-semibold">
                                <div className="text-sm">Name</div>
                                <div className="text-sm">Description</div>
                                <div className="text-center text-sm">Edit</div>
                                <div className="text-center text-sm">Delete</div>
                            </div>
                            {departments.map((department) => (
                                <div
                                    key={department.id}
                                    className="grid grid-cols-[1fr_1fr_80px_80px] items-center gap-2 border-b px-2 py-1 text-xs last:border-b-0"
                                >
                                    <div className="truncate">{department.name}</div>
                                    <div className="truncate">{department.description}</div>
                                    <div className="flex justify-center">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => openEditForm(department)}
                                            className="h-7 w-7"
                                        >
                                            <PencilIcon className="h-4 w-4 text-gray-500" />
                                        </Button>
                                    </div>
                                    <div className="flex justify-center">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleDeleteDepartment(department.id)}
                                            className="h-7 w-7"
                                        >
                                            <Trash2Icon className="h-4 w-4 text-red-500" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 flex justify-end gap-2">
                            <Button type="button" onClick={openAddForm} className="h-8 text-sm">
                                <PlusIcon className="mr-2 h-4 w-4" /> Add
                            </Button>
                        </div>
                    </>
                ) : (
                    <div className="flex h-full items-center justify-center">
                        <Card className="min-w-[480px] gap-0 overflow-hidden py-0 pb-2">
                            <CardHeader className="mb-2 gap-0 bg-white py-1">
                                <CardTitle className="text-sm">
                                    {editingDepartmentId ? 'Edit Store' : 'Add New Store'}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="grid gap-2 p-4 py-2">
                                <form onSubmit={handleSubmit(handleAddOrUpdateDepartment)} className="grid gap-2">
                                    <div className="grid grid-cols-3 items-center gap-2">
                                        <Label htmlFor="name" className="text-sm">
                                            Name
                                        </Label>
                                        <Input id="name" {...register('name')} className="col-span-2 h-8" />
                                    </div>
                                    <div className="grid grid-cols-3 items-center gap-2">
                                        <Label htmlFor="description" className="text-sm">
                                            Description
                                        </Label>
                                        <Input
                                            id="description"
                                            {...register('description')}
                                            className="col-span-2 h-8"
                                        />
                                    </div>
                                    <div className="mt-4 flex justify-end gap-2">
                                        <Button type="button" variant="outline" onClick={handleCancelForm}>
                                            Cancel
                                        </Button>
                                        <Button type="submit">Save</Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>

            <div className="mt-4 flex-none">
                <FooterActions onShowHints={handleShowHints} onAccept={handleAccept} />
            </div>
        </div>
    );
};

export default StoreDepartments;
