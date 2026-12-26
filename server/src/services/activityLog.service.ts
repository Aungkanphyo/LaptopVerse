import mongoose from 'mongoose';
import ActivityLog from '../models/activityLog.model';

const MAX_LIMIT = 100;

interface ActivityLogFilters {
    action?: unknown;
    resource?: unknown;
    adminId?: unknown;
}

export const getActivityLogs = async (
    rawPage: number = 1,
    rawLimit: number = 20,
    filters: ActivityLogFilters = {}
) => {
    const page = Math.max(1, Number.isFinite(rawPage) ? Math.floor(rawPage) : 1);
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 20));
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = {};
    if (typeof filters.action === 'string' && filters.action.trim()) {
        query.action = filters.action.trim();
    }
    if (typeof filters.resource === 'string' && filters.resource.trim()) {
        query.resource = filters.resource.trim();
    }
    if (typeof filters.adminId === 'string' && mongoose.isValidObjectId(filters.adminId)) {
        query.admin = new mongoose.Types.ObjectId(filters.adminId);
    }

    const [logs, total] = await Promise.all([
        ActivityLog.find(query)
            .populate('admin', 'fullName email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        ActivityLog.countDocuments(query),
    ]);

    return {
        logs,
        pagination: {
            total,
            page,
            pages: Math.ceil(total / limit),
            hasNextPage: page * limit < total,
            hasPrevPage: page > 1,
        },
    };
};
