import type { IActivityLogItem } from '@/types/admin.types';

export const ACTION_FILTER_OPTIONS = [
    'UPDATE_USER_ROLE',
    'BAN_USER',
    'DEACTIVATE_USER',
    'ACTIVATE_USER',
    'POST_ADMIN',
    'PUT_ADMIN',
    'PATCH_ADMIN',
    'DELETE_ADMIN',
    'GET_ADMIN',
] as const;

export const RESOURCE_FILTER_OPTIONS = ['User', 'admin'] as const;

export const getActionBadgeClass = (action: string): string => {
    const upper = action.toUpperCase();
    if (upper.includes('BAN') || upper.includes('DELETE')) {
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
    if (upper.includes('DEACTIVATE')) {
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    }
    if (upper.includes('ACTIVATE') || upper.startsWith('POST_')) {
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    }
    if (upper.includes('UPDATE') || upper.startsWith('PUT_') || upper.startsWith('PATCH_')) {
        return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
    }
    if (upper.startsWith('GET_')) {
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    }
    return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
};

export const getLogAdminInfo = (admin: IActivityLogItem['admin']) => {
    if (!admin) {
        return { name: 'System', email: '', id: '' };
    }
    if (typeof admin === 'string') {
        return { name: `ID: ${admin.slice(-6).toUpperCase()}`, email: '', id: admin };
    }
    return {
        name: admin.fullName || 'Unknown Admin',
        email: admin.email || '',
        id: admin._id || '',
    };
};

export const summarizeLogDetails = (details: IActivityLogItem['details']): string => {
    if (!details || typeof details !== 'object') return '—';

    if (typeof details.from === 'string' && typeof details.to === 'string') {
        return `Role: ${details.from} → ${details.to}`;
    }
    if (typeof details.previousStatus === 'string' && typeof details.currentStatus === 'string') {
        return `Status: ${details.previousStatus} → ${details.currentStatus}`;
    }
    if (typeof details.method === 'string' && typeof details.path === 'string') {
        return `${details.method} ${details.path}`;
    }
    return 'View payload';
};
