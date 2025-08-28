import { apiUrls } from '@/api';

export const getApiKey = (value: any) => {
    return (Object.keys(apiUrls) as Array<keyof typeof apiUrls>).find((key) => apiUrls[key] === value)!;
};
