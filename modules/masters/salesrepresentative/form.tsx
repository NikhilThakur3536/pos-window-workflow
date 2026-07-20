'use client';

import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';

import {
  salesRepresentativeSchema,
  useCreateSalesRepresentative,
  useUpdateSalesRepresentative,
  SalesRepresentativeItem,
} from '@/api-queries/sales-rep';

type FormValues = typeof salesRepresentativeSchema;

interface SalesRepresentativeFormProps {
  open: boolean;
  onClose: () => void;
  editData: SalesRepresentativeItem | null;
}

const SalesRepresentativeForm = ({ open, editData, onClose }: SalesRepresentativeFormProps) => {
  const isEditing = !!editData;

  const createMutation = useCreateSalesRepresentative();
  const updateMutation = useUpdateSalesRepresentative();

  const form = useForm<FormValues>({
    resolver: zodResolver(salesRepresentativeSchema),
    defaultValues: {
      repNumber: editData?.repNumber ?? 0,
      isSalesManager: editData?.isSalesManager ?? false,
      name: editData?.name ?? '',
      email: editData?.email ?? '',
      cellNumber: editData?.cellNumber ?? '',
      baseCommissionOn: editData?.baseCommissionOn ?? '',
      comPercent: editData?.comPercent ?? 0,
      onHold: editData?.onHold ?? false,
      allowEmails: editData?.allowEmails ?? false,
      status: editData?.status ?? 'active',
      targets: editData?.targets ?? [{ targetLevel: 1, targetValue: 0, commissionPercent: 0 }],
    },
  });

  const { control, handleSubmit, reset, watch } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'targets',
  });

  useEffect(() => {
    if (editData) {
      reset({
        repNumber: editData.repNumber,
        isSalesManager: editData.isSalesManager,
        name: editData.name,
        email: editData.email,
        cellNumber: editData.cellNumber,
        baseCommissionOn: editData.baseCommissionOn,
        comPercent: editData.comPercent,
        onHold: editData.onHold,
        allowEmails: editData.allowEmails,
        status: editData.status,
        targets: editData.targets,
      });
    } else {
      reset({
        repNumber: 0,
        isSalesManager: false,
        name: '',
        email: '',
        cellNumber: '',
        baseCommissionOn: '',
        comPercent: 0,
        onHold: false,
        allowEmails: false,
        status: 'active',
        targets: [{ targetLevel: 1, targetValue: 0, commissionPercent: 0 }],
      });
    }
  }, [editData, reset]);

  const onSubmit = (values: FormValues) => {
    if (isEditing && editData) {
      updateMutation.mutate(
        { ...values, id: editData.id },
        {
          onSuccess: () => {
            toast.success('Sales Representative updated successfully');
            onClose();
          },
          onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Update failed');
          },
        }
      );
    } else {
      createMutation.mutate(values, {
        onSuccess: () => {
          toast.success('Sales Representative created successfully');
          reset();
          onClose();
        },
        onError: (error: any) => {
          toast.error(error?.response?.data?.message || 'Creation failed');
        },
      });
    }
  };

  const onOpenChange = () => {
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Sales Representative' : 'Add New Sales Representative'}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-6 py-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Name <MandatoryField /></Label>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Email <MandatoryField /></Label>
                      <FormControl>
                        <Input type="email" placeholder="john@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={control}
                  name="repNumber"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Rep Number <MandatoryField /></Label>
                      <FormControl>
                        <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="cellNumber"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Cell Number <MandatoryField /></Label>
                      <FormControl>
                        <Input placeholder="+1234567890" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={control}
                  name="isSalesManager"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Sales Manager</Label>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          className="mt-2"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="onHold"
                  render={({ field }) => (
                    <FormItem>
                      <Label>On Hold</Label>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          className="mt-2"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="allowEmails"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Allow Emails</Label>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          className="mt-2"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={control}
                  name="baseCommissionOn"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Base Commission On <MandatoryField /></Label>
                      <FormControl>
                        <Input placeholder="e.g. Sales, Revenue" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="comPercent"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Commission Percent <MandatoryField /></Label>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="10"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <Label>Status <MandatoryField /></Label>
                    <FormControl>
                      <Input placeholder="active / inactive" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Targets Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-medium">Targets</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append({ targetLevel: fields.length + 1, targetValue: 0, commissionPercent: 0 })}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Target
                  </Button>
                </div>

                {fields.map((field, index) => (
                  <div key={field.id} className="flex gap-4 items-start border p-4 rounded-lg">
                    <FormField
                      control={control}
                      name={`targets.${index}.targetLevel`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <Label>Level</Label>
                          <FormControl>
                            <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={control}
                      name={`targets.${index}.targetValue`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <Label>Target Value</Label>
                          <FormControl>
                            <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={control}
                      name={`targets.${index}.commissionPercent`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <Label>Commission %</Label>
                          <FormControl>
                            <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="mt-6 text-red-600"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {createMutation.isPending || updateMutation.isPending
                  ? 'Saving...'
                  : isEditing
                  ? 'Update'
                  : 'Create'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default SalesRepresentativeForm;