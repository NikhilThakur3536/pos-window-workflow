import {
    StockDetails,
    useCompanyStockDetailById,
    useCreateCompanyStockDetail,
    useUpdateCompanyStockDetail,
} from '@/api/company/stock-details';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CreateStockDetailsSchema, createStockDetaisSchema } from '@/schema/company/stock-details';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryState } from 'nuqs';
import { useForm } from 'react-hook-form';

type StockDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export default function StockDialog({ open, onOpenChange }: StockDialogProps) {
    const [stockId, setStockId] = useQueryState('stockId', { defaultValue: '' });
    const stockDetails = useCompanyStockDetailById(stockId);

    return (
        <Dialog
            open={open}
            onOpenChange={(val) => {
                setStockId('');
                onOpenChange(val);
            }}
        >
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <div className="size-full overflow-auto">
                    <StockDetailsForm initialData={stockDetails.data?.data} />
                </div>
            </DialogContent>
        </Dialog>
    );
}

function StockDetailsForm({ initialData }: { initialData?: StockDetails }) {
    const [stockId] = useQueryState('stockId', { defaultValue: '' });
    const createStock = useCreateCompanyStockDetail();
    const updateStock = useUpdateCompanyStockDetail();
    const fn = !!stockId ? updateStock : createStock;

    const form = useForm({
        resolver: zodResolver(createStockDetaisSchema),
        defaultValues: initialData
            ? {
                  status: initialData.status,
                  timezone: initialData.timezone,
                  itemCode: initialData.itemCode,
                  description: initialData.description,
              }
            : {
                  status: 'active',
                  timezone: 'Asia/Kolkata',
                  itemCode: '',
                  description: '',
              },
    });

    const onSubmit = (data: CreateStockDetailsSchema) => {
        console.log('Form submitted:', data);
        // Handle form submission here
        fn.mutate(data, {
            onSuccess: (data) => {
                console.log('Data:', data);
            },
        });
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 p-5">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Item Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-gray-700">Item Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="itemCode"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Item Code</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="description"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Description</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="alternativeDescription"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Alternative Description</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="barcode"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Barcode</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="generalCode"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">General Code</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="active">Active</SelectItem>
                                                    <SelectItem value="inactive">Inactive</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="status"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Status</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="stockType"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Stock Type</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="stock">Stock</SelectItem>
                                                    <SelectItem value="non-stock">Non-Stock</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="itemCategory"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Item Category</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Stock Item">Stock Item</SelectItem>
                                                    <SelectItem value="Service">Service</SelectItem>
                                                    <SelectItem value="Assembly">Assembly</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    {/* Item Specifications */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-gray-700">Item Specifications</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="genericType"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Generic Type</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="type1">Type 1</SelectItem>
                                                    <SelectItem value="type2">Type 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="brand"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Brand</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="brand1">Brand 1</SelectItem>
                                                    <SelectItem value="brand2">Brand 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="model"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Model</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="model1">Model 1</SelectItem>
                                                    <SelectItem value="model2">Model 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="technicalSpecifications"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Technical Specifications</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="spec1">Specification 1</SelectItem>
                                                    <SelectItem value="spec2">Specification 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="supplierHierarchy"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Supplier Hierarchy</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="supplier1">Supplier 1</SelectItem>
                                                    <SelectItem value="supplier2">Supplier 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="supplierDepartment"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Supplier Department</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="dept1">Department 1</SelectItem>
                                                    <SelectItem value="dept2">Department 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="tariffCode"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Tariff Code</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="tariff1">Tariff 1</SelectItem>
                                                    <SelectItem value="tariff2">Tariff 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="material"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Material</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="material1">Material 1</SelectItem>
                                                    <SelectItem value="material2">Material 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="assemblyType"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Assembly Type</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="assembly1">Assembly 1</SelectItem>
                                                    <SelectItem value="assembly2">Assembly 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="importType"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Import Type</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="import1">Import 1</SelectItem>
                                                    <SelectItem value="import2">Import 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="colourDetailed"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Colour Detailed</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="red">Red</SelectItem>
                                                    <SelectItem value="blue">Blue</SelectItem>
                                                    <SelectItem value="green">Green</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="incoTerms"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Inco Terms</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="fob">FOB</SelectItem>
                                                    <SelectItem value="cif">CIF</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="guaranteeTerms"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Guarantee Terms</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="1year">1 Year</SelectItem>
                                                    <SelectItem value="2year">2 Years</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="buyer"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Buyer</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="buyer1">Buyer 1</SelectItem>
                                                    <SelectItem value="buyer2">Buyer 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    {/* Item Settings */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-gray-700">Item Settings</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="underBatchControl"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <FormLabel className="text-xs">Under Batch Control - Tick for Yes</FormLabel>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="disallowDecimals"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <FormLabel className="text-xs">Disallow Decimals - Tick to Disallow</FormLabel>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="section7Exempt"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <FormLabel className="text-xs">Section 7 Exempt - Tick for Yes</FormLabel>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="domesticReverseCharge"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <FormLabel className="text-xs">
                                            Domestic Reverse Charge - Tick for Yes
                                        </FormLabel>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="abcClassification"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">ABC Classification</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue placeholder="Not Defined" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="A">A</SelectItem>
                                                    <SelectItem value="B">B</SelectItem>
                                                    <SelectItem value="C">C</SelectItem>
                                                    <SelectItem value="Not Defined">Not Defined</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <div className="flex items-center space-x-2">
                                <FormField
                                    control={form.control}
                                    name="overrideGrvLabelQty"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                            <FormControl>
                                                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                            </FormControl>
                                            <FormLabel className="text-xs">Override GRV Label Qty - Override</FormLabel>
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="overrideQty"
                                    render={({ field }) => (
                                        <FormItem className="item-center flex gap-2">
                                            <FormControl>
                                                <Input {...field} className="h-8 w-16 text-xs" />
                                            </FormControl>
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <FormField
                                control={form.control}
                                name="excludeFromExtraCharge"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <FormLabel className="text-xs">
                                            Exclude from Extra Charge Cost Allocation on GRV - Tick for Yes
                                        </FormLabel>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="ignoreQuantityChange"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <FormLabel className="text-xs">
                                            Ignore {"'Quantity Change'"} Security Override - Tick for Yes
                                        </FormLabel>
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>
                </div>

                {/* Second Row */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                    {/* Item Categorisation */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-gray-700">Item Categorisation</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="majorDepartment"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Major Department</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="dept1">Department 1</SelectItem>
                                                    <SelectItem value="dept2">Department 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="minorDepartment"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Minor Department</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="minor1">Minor 1</SelectItem>
                                                    <SelectItem value="minor2">Minor 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="categories"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Categories</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="cat1">Category 1</SelectItem>
                                                    <SelectItem value="cat2">Category 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="ranges"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Ranges</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="range1">Range 1</SelectItem>
                                                    <SelectItem value="range2">Range 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="cycle"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Cycle</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="cycle1">Cycle 1</SelectItem>
                                                    <SelectItem value="cycle2">Cycle 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="taxRate"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Tax Rate</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="1">1</SelectItem>
                                                    <SelectItem value="15">15</SelectItem>
                                                    <SelectItem value="0">0</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    {/* Item Storage */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-gray-700">Item Storage</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="dcItemCode"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">DC Item Code</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="storageBinLocation"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Storage / BIN Location</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="packSize"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Pack Size</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="packDescription"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Pack Description</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="lifeTimeDays"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Life Time (Days)</FormLabel>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="defaultLineRep"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Default Line Rep</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="rep1">Rep 1</SelectItem>
                                                    <SelectItem value="rep2">Rep 2</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    {/* Volumetrics & Load/Storage Dimensions */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-gray-700">Volumetrics</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="unitOfMeasureHolding"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Unit of Measure(Holding)</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue placeholder="Units" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="units">Units</SelectItem>
                                                    <SelectItem value="kg">Kg</SelectItem>
                                                    <SelectItem value="litres">Litres</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="unitOfMeasureInput"
                                render={({ field }) => (
                                    <FormItem className="item-center flex gap-2">
                                        <FormLabel className="text-xs">Unit of Measure(Input)</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="units">Units</SelectItem>
                                                    <SelectItem value="kg">Kg</SelectItem>
                                                    <SelectItem value="litres">Litres</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <div className="pt-4">
                                <h4 className="mb-3 text-sm font-medium text-gray-700">Load / Storage Dimensions</h4>
                                <div className="space-y-3">
                                    <FormField
                                        control={form.control}
                                        name="weight"
                                        render={({ field }) => (
                                            <FormItem className="item-center flex gap-2">
                                                <FormLabel className="text-xs">Weight</FormLabel>
                                                <FormControl>
                                                    <Input {...field} className="h-7 text-xs" />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="length"
                                        render={({ field }) => (
                                            <FormItem className="item-center flex gap-2">
                                                <FormLabel className="text-xs">Length</FormLabel>
                                                <FormControl>
                                                    <Input {...field} className="h-7 text-xs" />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="width"
                                        render={({ field }) => (
                                            <FormItem className="item-center flex gap-2">
                                                <FormLabel className="text-xs">Width</FormLabel>
                                                <FormControl>
                                                    <Input {...field} className="h-7 text-xs" />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Item Price Settings & Item Status Settings */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium text-gray-700">Item Price Settings</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="allowSellingUnderCost"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <FormLabel className="text-xs">
                                            Allow Selling under cost - Tick for Yes
                                        </FormLabel>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="allowSellingIntoNegative"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <FormLabel className="text-xs">
                                            Allow Selling Into Negative - Tick for Yes
                                        </FormLabel>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="allowDiscount"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <FormLabel className="text-xs">Allow Discount - Click for Options</FormLabel>
                                    </FormItem>
                                )}
                            />

                            <div className="pt-4">
                                <h4 className="mb-3 text-sm font-medium text-gray-700">Item Status Settings</h4>
                                <div className="space-y-3">
                                    <FormField
                                        control={form.control}
                                        name="itemOnHold"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                                <FormControl>
                                                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                                </FormControl>
                                                <FormLabel className="text-xs">
                                                    Item on Hold - Click for Options
                                                </FormLabel>
                                            </FormItem>
                                        )}
                                    />

                                    <div className="flex items-center space-x-2">
                                        <Label className="text-xs">Set Dormant (Days)</Label>
                                        <FormField
                                            control={form.control}
                                            name="setDormantDays"
                                            render={({ field }) => (
                                                <FormItem className="item-center flex gap-2">
                                                    <FormControl>
                                                        <Input {...field} className="h-8 w-16 text-xs" />
                                                    </FormControl>
                                                </FormItem>
                                            )}
                                        />
                                    </div>

                                    <FormField
                                        control={form.control}
                                        name="storeSerialNumbers"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                                <FormControl>
                                                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                                </FormControl>
                                                <FormLabel className="text-xs">
                                                    Store Serial Numbers - Tick for Yes
                                                </FormLabel>
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="scaleItem"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-row items-center space-y-0 space-x-2">
                                                <FormControl>
                                                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                                </FormControl>
                                                <FormLabel className="text-xs">Scale Item - Tick for Yes</FormLabel>
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-4 pt-6">
                    <Button type="button" variant="outline" className="h-10 bg-transparent px-6">
                        Show Hints
                    </Button>
                    <Button type="submit" className="h-10 bg-green-600 px-6 hover:bg-green-700">
                        Accept
                    </Button>
                </div>
            </form>
        </Form>
    );
}
