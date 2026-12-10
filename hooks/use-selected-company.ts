'use client';

import { useAuthUser } from '@/stores/auth-user.store';

/**
 * The company currently selected in the company switcher.
 *
 * Every company-scoped request must use this id:
 *  - it is injected as the `Company-Id` header by the axios interceptor (never as a
 *    body/query `companyId`), and
 *  - it is part of the react-query cache key so a company switch never serves the
 *    previous company's cached data.
 *
 * It is read from `state.company` (the *selected* company) and NOT from
 * `state.user.companyId` (the company the user originally logged into). Those two
 * diverge as soon as the user switches company, and the persisted user object keeps
 * the original company's group membership until the next login.
 */
export const useSelectedCompanyId = (): string | null => useAuthUser((state) => state.company?.id ?? null);
