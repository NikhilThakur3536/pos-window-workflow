import { apiUrls } from '@/api-queries';

export const getApiKey = (value: any) => {
    return (Object.keys(apiUrls) as Array<keyof typeof apiUrls>).find((key) => apiUrls[key] === value)!;
};

export const getIDBKey = (value: any) => {
    return `db_${getApiKey(value)}`;
};

export const getMutateIDBKey = (value: any) => {
    return `db_mutate_${getApiKey(value)}`;
};
