import { CreditorListPayload } from "@/modules/common/creditors/maintenance";
import { CompanyCreditor, UpdatedCompanyCreditor } from "@/types/creditor.types";


const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZlMjNiNDBiLTA2NzktNDJiZS1hY2Q1LTI2NzgyMGZlYjNiZiIsImRvbWFpbklkIjoiZTU4Y2RiOGMtZGQ0Mi00YmY5LWEyNWUtYmE5NjVjMzZkYjIyIiwiY29tcGFueUlkIjoiNjE2NmM4MmMtMWI1OC00OTZkLWJkNDktNGI4MjNiODRkMjliIiwiaWF0IjoxNzU1MDY1NTYxfQ.2ISRzQVFTLjRydAEEA8RbAQ2KLvO8-ma3xo_XYX_dPo'
const BASE_URL = 'https://desktopretail.infoware.xyz'

interface CreditorListResponse{
    count: number;
    rows: CompanyCreditor[];
}

export const creditorListFn = async (payload: CreditorListPayload): Promise<CreditorListResponse> => {
    const response = await fetch(`${BASE_URL}/api/company/creditor/all`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        method: 'POST',
        body: JSON.stringify(payload),
    });
    return response.json();
};


export const getCreditorFn = async (creditorId: string): Promise<UpdatedCompanyCreditor> => {


    const response = await fetch(`${BASE_URL}/api/company/creditor/get`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ creditorId }),
        method: 'POST',
    });
    return response.json();
};


export const createCreditorFn = async (payload: any): Promise<CompanyCreditor> => {


    const response = await fetch(`${BASE_URL}/api/company/creditor/create`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        method: 'POST',
    });
    return response.json();
};

export const updateCreditorFn = async (payload: any): Promise<UpdatedCompanyCreditor> => {

    const response = await fetch(`${BASE_URL}/api/company/creditor/update`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        method: 'POST',
    });
    return response.json();
};


export const  deleteCreditorFn = async (creditorId: string): Promise<void> => {

    const response = await fetch(`${BASE_URL}/api/company/creditor/delete`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ creditorId }),
        method: 'POST',
    });
}   