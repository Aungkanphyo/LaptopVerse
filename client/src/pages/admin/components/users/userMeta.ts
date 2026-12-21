import type { UserRole, UserStatus } from '@/types/admin.types';

export const USER_ROLE_OPTIONS: Array<{
    value: UserRole;
    label: string;
    description: string;
    badgeClass: string;
}> = [
    {
        value: 'user',
        label: 'User',
        description: 'Standard customer access to storefront and orders.',
        badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
    },
    {
        value: 'manager',
        label: 'Manager',
        description: 'Can access the admin panel to manage store operations.',
        badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    },
    {
        value: 'admin',
        label: 'Admin',
        description: 'Full administrative access across the platform.',
        badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    },
];

export const USER_STATUS_OPTIONS: Array<{
    value: UserStatus;
    label: string;
    description: string;
    badgeClass: string;
    dotClass: string;
}> = [
    {
        value: 'active',
        label: 'Active',
        description: 'Account can sign in and place orders normally.',
        badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        dotClass: 'bg-emerald-400',
    },
    {
        value: 'banned',
        label: 'Banned',
        description: 'Account is blocked for policy violations or abuse.',
        badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
        dotClass: 'bg-rose-400',
    },
    {
        value: 'deactivated',
        label: 'Deactivated',
        description: 'Account is temporarily disabled without a permanent ban.',
        badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        dotClass: 'bg-amber-400',
    },
];

export const getRoleMeta = (role: UserRole) =>
    USER_ROLE_OPTIONS.find((item) => item.value === role) || USER_ROLE_OPTIONS[0];

export const getStatusMeta = (status: UserStatus) =>
    USER_STATUS_OPTIONS.find((item) => item.value === status) || USER_STATUS_OPTIONS[0];
