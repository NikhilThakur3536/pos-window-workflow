import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { axiosInstance, handleError, apiUrls, queryKeys } from '@/api-queries';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuthUser } from '@/stores/auth-user.store';
import { useCreateStockContractPrice, useUpdateStockContractPrice, createPriceDiscountSchema, updatePriceDiscountSchema, StockContractPrice } from '@/api-queries/contract-prices';

interface Debtor {
  id: string;
  accountNumber: string;
  name: string;
  tradingAs: string | null;
  contact: string | null;
  cellphoneNumber: string | null;
  emailAddress: string | null;
  postalAddress: string | null;
  postalCode: string | null;
  deliveryAddress: string | null;
  createdAt: string;
  updatedAt: string;
}

interface DebtorResponse {
  count: number;
  rows: Debtor[];
}

interface Stock {
  id: string;
  itemCode: string;
  description: string;
  alternativeDescription: string | null;
  barcode: string | null;
  stockTypeId: string | null;
  itemCategoryId: string | null;
  gpPercentLatestCost: number | null;
  majorDepartmentId: string | null;
  minorDepartmentId: string | null;
  createdAt: string;
  updatedAt: string;
  pricingTypes: {
    priceExclusive: number;
    priceInclusive: number;
    gpPercent: number;
    markupPercentLatestCost: number;
    type: {
      id: string;
      name: string;
    };
  }[];
  CompanyStockInventory: {
    unitCost: string;
  }[];
  costTypes?: {
    latestCost: number;
  };
}

interface StockResponse {
  count: number;
  data: {
    count: number;
    rows: Stock[];
  };
}

interface DebtorSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDebtorSelect: (debtorCode: string) => void;
}

interface StockSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStockSelect: (stock: Stock) => void;
}

interface StockContractPriceFormProps {
  open: boolean;
  onClose: () => void;
  editData: StockContractPrice | null;
}

const fetchDebtors = async (): Promise<DebtorResponse> => {
  const response = await axiosInstance.post(apiUrls.debtors.list.url, {});
  return response.data;
};

const fetchStocks = async (): Promise<StockResponse> => {
  const response = await axiosInstance.get(apiUrls.stocks.list.url);
  return response.data;
};

const DebtorSelectorModal: React.FC<DebtorSelectorModalProps> = ({ isOpen, onClose, onDebtorSelect }) => {
  const { data, isLoading, error } = useQuery<DebtorResponse, Error>({
    queryKey: [queryKeys.DEBTOR],
    queryFn: fetchDebtors,
    enabled: isOpen,
  });

  useEffect(() => {
    if (error) {
      handleError('Failed to fetch debtors', error);
    }
  }, [error]);

  const handleRowClick = (debtor: Debtor) => {
    onDebtorSelect(debtor.accountNumber);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Select Debtor</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="text-center text-gray-600">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Debtor Code
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Postal Address
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created At
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data?.rows.map((debtor) => (
                  <tr
                    key={debtor.id}
                    onClick={() => handleRowClick(debtor)}
                    className="hover:bg-gray-100 cursor-pointer"
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {debtor.accountNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {debtor.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {debtor.cellphoneNumber || debtor.contact || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {debtor.emailAddress || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {debtor.postalAddress || '-'} {debtor.postalCode || ''}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(debtor.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

const StockSelectorModal: React.FC<StockSelectorModalProps> = ({ isOpen, onClose, onStockSelect }) => {
  const { data, isLoading, error } = useQuery<StockResponse, Error>({
    queryKey: [queryKeys.COMPANY.STOCK_DETAILS],
    queryFn: fetchStocks,
    enabled: isOpen,
  });

  useEffect(() => {
    if (error) {
      handleError('Failed to fetch stock details', error);
    }
  }, [error]);

  const handleRowClick = (stock: Stock) => {
    onStockSelect(stock);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Select Stock</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="text-center text-gray-600">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Item Code
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Alternative Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Barcode
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created At
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price Excl
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Price Incl
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    GP%
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Markup @ Latest Cost
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Latest Cost
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pricing Type
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data?.data?.rows.map((stock) => {
                  const pricing = stock.pricingTypes.find(
                    (pt) => pt.type.name === 'Retail Price'
                  ) || stock.pricingTypes[0];
                  return (
                    <tr
                      key={stock.id}
                      onClick={() => handleRowClick(stock)}
                      className="hover:bg-gray-100 cursor-pointer"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {stock.itemCode || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {stock.description || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {stock.alternativeDescription || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {stock.barcode || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {stock.itemCategoryId || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(stock.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {pricing?.priceExclusive || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {pricing?.priceInclusive || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {pricing?.gpPercent || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {pricing?.markupPercentLatestCost || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {stock.costTypes?.latestCost || 0}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {pricing?.type.name || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

const StockContractPriceForm = React.memo(({ open, onClose, editData }: StockContractPriceFormProps) => {
  const createItemData = useCreateStockContractPrice();
  const updateItemData = useUpdateStockContractPrice();
  const companyId = useAuthUser((state) => state?.user?.companyId);
  const isEditing = !!editData;
  const [isDebtorModalOpen, setIsDebtorModalOpen] = useState<boolean>(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState<boolean>(false);

  const { data: stockData } = useQuery<StockResponse, Error>({
    queryKey: [queryKeys.COMPANY.STOCK_DETAILS],
    queryFn: fetchStocks,
    enabled: open,
  });

  const defaultValues = useMemo(
    () => ({
      discountType: editData?.discountType || 'Discount per Product per Debtor',
      sellPriceExcl: editData?.sellPriceExcl ?? 0,
      sellPriceIncl: editData?.sellPriceIncl ?? 0,
      latestCost: editData?.latestCost ?? 0,
      profitAtLatestCost: editData?.profitAtLatestCost ?? undefined,
      gpPercent: editData?.gpPercent ?? undefined,
      discountPercent: editData?.discountPercent ?? 0,
      startDate: editData?.startDate || format(new Date(), 'yyyy-MM-dd'),
      endDate: editData?.endDate ?? undefined,
      debtorCode: editData?.debtorCode ?? undefined,
      productCode: editData?.productCode ?? undefined,
      departmentCode: editData?.departmentCode ?? undefined,
      companyStockDetailId: editData?.companyStockDetailId ?? undefined,
      ...(editData?.discountType !== 'Discount per Product per Debtor' ? { minorDepartmentCode: editData?.minorDepartmentCode ?? undefined } : {}),
      debtorGroupCode: editData?.debtorGroupCode ?? undefined,
      id: editData?.id ?? undefined,
    }),
    [editData]
  );

  const form = useForm({
    resolver: zodResolver(isEditing ? updatePriceDiscountSchema : createPriceDiscountSchema),
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues,
  });

  const { handleSubmit, control, watch, formState, reset, setError, setValue, trigger } = form;
  const discountType = watch('discountType');

  // Ensure companyStockDetailId is set in form state for edit mode
  useEffect(() => {
    if (isEditing && editData?.companyStockDetailId) {
      setValue('companyStockDetailId', editData.companyStockDetailId);
    }
  }, [editData, isEditing, setValue]);

  // Trigger form validation after stock selection to update formState.isValid
  useEffect(() => {
    if (discountType === 'Discount per Product per Debtor') {
      trigger(['debtorCode', 'productCode', 'companyStockDetailId']);
    }
  }, [discountType, form.getValues('debtorCode'), form.getValues('productCode'), form.getValues('companyStockDetailId'), trigger]);

  const isSubmitDisabled = useMemo(() => {
    if (!formState.isValid) {
      console.log('Form Errors:', formState.errors); // Debug: Log form errors
      return true;
    }

    if (!isEditing) {
      if (discountType === 'Discount per Product per Debtor') {
        const debtorCode = form.getValues('debtorCode');
        const productCode = form.getValues('productCode');
        if (!debtorCode || !productCode) {
          if (!debtorCode) form.setError('debtorCode', { message: 'Debtor Code is required' });
          if (!productCode) form.setError('productCode', { message: 'Product Code is required' });
          return true;
        }
      } else if (discountType === 'Discount per Department per Debtor') {
        if (!form.getValues('debtorCode')) {
          form.setError('debtorCode', { message: 'Debtor Code is required' });
          return true;
        }
      } else if (
        discountType === "Discount per Product per Debtor's Group" ||
        discountType === "Discount per Department per Debtor's group"
      ) {
        if (!form.getValues('debtorGroupCode')) {
          form.setError('debtorGroupCode', { message: 'Debtor Group Code is required' });
          return true;
        }
      }
    } else {
      // In edit mode, ensure id is present
      if (!form.getValues('id')) {
        form.setError('id', { message: 'ID is required for updating' });
        return true;
      }
    }
    return false;
  }, [discountType, form, isEditing, formState.isValid, formState.errors]);

  const debounce = (fn: Function, delay: number) => {
    let timeoutId: NodeJS.Timeout;
    return (...args: any[]) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn(...args), delay);
    };
  };

  const onSubmit = useCallback(
    (values: any) => {
      console.log('Form Payload:', values); // Debug: Log the payload
      form.clearErrors(['debtorCode', 'productCode', 'debtorGroupCode', 'companyStockDetailId', 'id']);
      // Ensure minorDepartmentCode is not included for 'Discount per Product per Debtor'
      if (values.discountType === 'Discount per Product per Debtor') {
        delete values.minorDepartmentCode;
      }

      if (isEditing) {
        if (!values.id) {
          toast.error('Stock Contract Price ID is required');
          return;
        }
        updateItemData.mutate({ id: values.id, ...values }, {
          onSuccess: (data) => {
            if (data.success) {
              toast.success('Stock Contract Price updated successfully');
              reset();
              onClose();
            } else {
              toast.error('Stock Contract Price update failed');
            }
          },
          onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Internal Server Error!');
          },
        });
      } else {
        // Remove id from payload for create
        delete values.id;
        createItemData.mutate(values, {
          onSuccess: (data) => {
            if (data.success) {
              toast.success('Stock Contract Price created successfully');
              reset();
              onClose();
            } else {
              toast.error('Stock Contract Price creation failed');
            }
          },
          onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Internal Server Error!');
          },
        });
      }
    },
    [isEditing, createItemData, updateItemData, reset, onClose, form]
  );

  const handleDebtorSelect = useCallback((debtorCode: string) => {
    setValue('debtorCode', debtorCode);
    setIsDebtorModalOpen(false);
    trigger(['debtorCode']); // Trigger validation
  }, [setValue, trigger]);

  const handleStockSelect = useCallback((stock: Stock) => {
    console.log('Selected Stock:', stock); // Debug
    setValue('productCode', stock.itemCode);
    setValue('companyStockDetailId', stock.id);
    console.log('Set companyStockDetailId:', stock.id); // Debug
    const pricing = stock.pricingTypes.find(
      (pt) => pt.type.name === 'Retail Price'
    ) || stock.pricingTypes[0];
    if (pricing) {
      setValue('sellPriceExcl', pricing.priceExclusive);
      setValue('sellPriceIncl', pricing.priceInclusive);
      setValue('gpPercent', pricing.gpPercent);
      const latestCost = stock.costTypes?.latestCost || parseFloat(stock.CompanyStockInventory[0]?.unitCost || '0');
      setValue('latestCost', latestCost);
      setValue('profitAtLatestCost', pricing.priceExclusive - latestCost);
    }
    setIsStockModalOpen(false);
    trigger(['productCode', 'companyStockDetailId', 'sellPriceExcl', 'sellPriceIncl', 'gpPercent', 'latestCost', 'profitAtLatestCost']); // Trigger validation
  }, [setValue, trigger]);

  useEffect(() => {
    console.log('editData:', editData); // Debug: Log editData to verify companyStockDetailId
    return () => console.log('StockContractPriceForm unmounted');
  }, [editData]);

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit Stock Contract Price' : 'Add New Stock Contract Price'}</DialogTitle>
            <DialogDescription>
              {isEditing
                ? 'Update the details of the stock contract price.'
                : 'Enter the details to create a new stock contract price.'}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={control}
                  name="discountType"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="discountType">Discount Type</Label>
                      <FormControl>
                        <Select onValueChange={(value) => { field.onChange(value); trigger(); }} value={field.value}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select discount type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Discount per Product per Debtor">Discount per Product per Debtor</SelectItem>
                            <SelectItem value="Discount per Department per Debtor">Discount per Department per Debtor</SelectItem>
                            <SelectItem value="Discount per Product per Debtor's Group">Discount per Product per Debtor's Group</SelectItem>
                            <SelectItem value="Discount per Department per Debtor's group">Discount per Department per Debtor's group</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                {(discountType === 'Discount per Product per Debtor' || discountType === 'Discount per Department per Debtor') && (
                  <FormField
                    control={control}
                    name="debtorCode"
                    render={({ field }) => (
                      <FormItem>
                        <Label htmlFor="debtorCode">Debtor Code *</Label>
                        <FormControl>
                          <Input
                            placeholder="Click to select debtor"
                            {...field}
                            value={field.value ?? ''}
                            onClick={() => setIsDebtorModalOpen(true)}
                            readOnly
                          />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                )}
                {discountType === 'Discount per Product per Debtor' && (
                  <FormField
                    control={control}
                    name="productCode"
                    render={({ field }) => (
                      <FormItem>
                        <Label htmlFor="productCode">Product Code *</Label>
                        <FormControl>
                          <Input
                            placeholder="Click to select stock"
                            {...field}
                            value={field.value ?? ''}
                            onClick={() => setIsStockModalOpen(true)}
                            readOnly
                          />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                )}
                {(discountType === "Discount per Product per Debtor's Group" || discountType === "Discount per Department per Debtor's group") && (
                  <FormField
                    control={control}
                    name="debtorGroupCode"
                    render={({ field }) => (
                      <FormItem>
                        <Label htmlFor="debtorGroupCode">Debtor Group Code *</Label>
                        <FormControl>
                          <Input placeholder="e.g., GROUP789" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                )}
                {discountType !== 'Discount per Product per Debtor' && (
                  <FormField
                    control={control}
                    name="departmentCode"
                    render={({ field }) => (
                      <FormItem>
                        <Label htmlFor="departmentCode">Department Code</Label>
                        <FormControl>
                          <Input placeholder="e.g., DEPT123" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                )}
                {discountType === 'Discount per Product per Debtor' && (
                  <FormField
                    control={control}
                    name="gpPercent"
                    render={({ field }) => (
                      <FormItem>
                        <Label htmlFor="gpPercent">GP Percent *</Label>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="e.g., 20"
                            {...field}
                            value={field.value ?? ''}
                            onChange={(e) => {
                              const value = e.target.value ? parseFloat(e.target.value) : 0;
                              debounce(() => field.onChange(value), 300)();
                            }}
                          />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                )}
                {discountType !== 'Discount per Product per Debtor' && (
                  <FormField
                    control={control}
                    name="minorDepartmentCode"
                    render={({ field }) => (
                      <FormItem>
                        <Label htmlFor="minorDepartmentCode">Minor Department Code</Label>
                        <FormControl>
                          <Input placeholder="e.g., MINOR456" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={control}
                  name="sellPriceExcl"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="sellPriceExcl">Sell Price Excl. *</Label>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="e.g., 100.00"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => {
                            const value = e.target.value ? parseFloat(e.target.value) : 0;
                            debounce(() => field.onChange(value), 300)();
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="sellPriceIncl"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="sellPriceIncl">Sell Price Incl. *</Label>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="e.g., 120.00"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => {
                            const value = e.target.value ? parseFloat(e.target.value) : 0;
                            debounce(() => field.onChange(value), 300)();
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="latestCost"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="latestCost">Latest Cost *</Label>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="e.g., 80.00"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => {
                            const value = e.target.value ? parseFloat(e.target.value) : 0;
                            debounce(() => field.onChange(value), 300)();
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="profitAtLatestCost"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profitAtLatestCost">Profit @ Latest Cost *</Label>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="e.g., 20.00"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => {
                            const value = e.target.value ? parseFloat(e.target.value) : 0;
                            debounce(() => field.onChange(value), 300)();
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="discountPercent"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="discountPercent">Discount Percent *</Label>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="e.g., 10"
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => {
                            const value = e.target.value ? parseFloat(e.target.value) : 0;
                            debounce(() => field.onChange(value), 300)();
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="startDate">Start Date *</Label>
                      <FormControl>
                        <Input type="date" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="endDate">End Date</Label>
                      <FormControl>
                        <Input type="date" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={onClose} disabled={formState.isSubmitting}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={formState.isSubmitting || createItemData.isPending || updateItemData.isPending || isSubmitDisabled}
                >
                  {formState.isSubmitting || createItemData.isPending || updateItemData.isPending
                    ? 'Processing...'
                    : isEditing
                    ? 'Update Stock Contract Price'
                    : 'Create Stock Contract Price'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      <DebtorSelectorModal
        isOpen={isDebtorModalOpen}
        onClose={() => setIsDebtorModalOpen(false)}
        onDebtorSelect={handleDebtorSelect}
      />
      <StockSelectorModal
        isOpen={isStockModalOpen}
        onClose={() => setIsStockModalOpen(false)}
        onStockSelect={handleStockSelect}
      />
    </>
  );
});

export default StockContractPriceForm;
