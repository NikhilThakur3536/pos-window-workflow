import z from 'zod';

export const createCompanyPricingTypeSchema = z.object({
    name: z.string().min(1, { message: 'Name is required' }),
    timezone: z.string().min(1, { message: 'Timezone is required' }),
    status: z.string().optional(),
    companyId: z.string().optional(),
    domainId: z.string().optional(),
});

export type CreateCompanyPricingTypeSchema = z.infer<typeof createCompanyPricingTypeSchema>;