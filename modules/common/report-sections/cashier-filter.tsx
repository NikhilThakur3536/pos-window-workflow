import SelectPopover from '@/components/select-popover';
import { useGetUsers } from '@/api-queries/user';
import { asBlock, asRows, text } from './values';

export default function CashierFilter({ value, onChange }: { value?: string; onChange: (id?: string) => void }) {
    const query = useGetUsers({ limit: 1000 });
    const raw: unknown = query.data?.data;
    const users = asRows(Array.isArray(raw) ? raw : asBlock(raw)?.rows);

    return (
        <div className="w-48">
            <SelectPopover
                title="Cashier"
                onlyTitle="All cashiers"
                options={users.map((user) => ({ value: text(user.id), label: text(user) || text(user.email) }))}
                selectedValue={value || ''}
                onSelect={(id) => onChange(id || undefined)}
            />
        </div>
    );
}
