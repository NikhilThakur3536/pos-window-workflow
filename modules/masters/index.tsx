import React, { useState } from 'react';
import Link from 'next/link';
import { CreditCard, Building, Store, Settings, TicketPercent, Grid } from 'lucide-react';
import { Input } from '@/components/ui/input';

const MastersList = () => {
    const allItems = [
        { name: 'Tills', href: '/utilities/set-up/masters/tills', icon: CreditCard },
        { name: 'Pricing Types', href: '/utilities/set-up/masters/pricing-types', icon: TicketPercent },
        { name: 'Categories & Sub Categories', href: '/utilities/set-up/masters/categories', icon: Grid },
        { name: 'Stores', href: '/', icon: Store },
        { name: 'Settings', href: '/', icon: Settings },
        { name: 'Settings2', href: '/', icon: Settings },
        { name: 'Settings3', href: '/', icon: Settings },
        { name: 'Settings4', href: '/', icon: Settings },
        { name: 'Settings5', href: '/', icon: Settings },
    ];

    const [search, setSearch] = useState('');

    const filteredItems = allItems.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));

    const columns = 5;
    const totalWithPlaceholders = Math.max(Math.ceil(filteredItems.length / columns) * columns, columns);

    return (
        <div className="m-6">
            <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-800">Default Tables</h2>
                <Input
                    type="text"
                    placeholder="Search masters..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-64 rounded border p-2 text-sm"
                />
            </div>

            <nav className="rounded-lg border bg-white shadow-sm">
                <ul className="grid grid-cols-5">
                    {filteredItems.length === 0 ? (
                        <li className="col-span-5 p-6 text-center text-gray-500">No master found</li>
                    ) : (
                        Array.from({ length: totalWithPlaceholders }).map((_, idx) => {
                            const item = filteredItems[idx];

                            return (
                                <li key={idx} className={`flex border-r border-b last:border-r-0`}>
                                    {item ? (
                                        <Link
                                            href={item.href}
                                            className="flex flex-1 items-center gap-2 p-2 transition hover:bg-gray-50"
                                        >
                                            <item.icon className="h-5 w-5 text-gray-600" />
                                            <span className="text-sm font-medium text-gray-800">{item.name}</span>
                                        </Link>
                                    ) : (
                                        <div className="flex flex-1 p-4" />
                                    )}
                                </li>
                            );
                        })
                    )}
                </ul>
            </nav>
        </div>
    );
};

export default MastersList;
