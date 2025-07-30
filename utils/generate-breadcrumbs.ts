export const generateBreadcrumbs = (path: string): { label: string; href: string }[] => {
    const segments = path.split('/').filter(Boolean);
    let href = '';
    return segments.map((seg) => {
        href += `/${seg}`;
        return {
            label: decodeURIComponent(seg).replace(/-/g, ' '),
            href,
        };
    });
};
