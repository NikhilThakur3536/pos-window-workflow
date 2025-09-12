import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface InvoiceCount {
    terminalId: string;
    asInvoiceCount: number;
    csInvoiceCount: number;
    setTerminalId: (state: string) => void;
    setASInvoiceCount: (state: number) => void;
    setCSInvoiceCount: (state: number) => void;
}

export const useInvoiceCountState = create<InvoiceCount>()(
    persist(
        (set) => ({
            terminalId: '',
            asInvoiceCount: 0,
            csInvoiceCount: 0,
            setTerminalId: (state) => set({ terminalId: state }),
            setASInvoiceCount: (state) => set({ asInvoiceCount: state }),
            setCSInvoiceCount: (state) => set({ csInvoiceCount: state }),
        }),
        {
            name: 'retail-pos-invoice-count-store',
        },
    ),
);
