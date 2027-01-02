import Order from "../models/order.model";
import Product from "../models/product.model";
import User from "../models/user.model";
import { LOW_STOCK_THRESHOLD } from "../constants/inventory.constants";
import { APIFeatures } from "../utils/apiFeatures.utils";
import { AppError } from "../utils/error.utils";
import { withTransaction } from "../utils/transaction.util";
import { createLog } from "./logger.service";
import {
    IS_CASH_RECEIVED_EXPR,
    IS_CONFIRMED_ORDER_EXPR,
    IS_PENDING_SETTLEMENT_EXPR,
} from "../utils/settlement.utils";
import {
    getMongoTrendDateFormat,
    resolveTrendGranularity,
    type INormalizedDateRange,
    type TrendGranularity,
} from "../utils/dateRange.utils";

export interface ILivePendingCodStats {
    pendingCodReceivable: number;
    pendingCodCount: number;
    deliveredUnsettledAmount: number;
    deliveredUnsettledCount: number;
}

export interface IPeriodTrendPoint {
    bucket: string;
    revenue: number;
    orders: number;
}

export interface IPeriodSalesTrend {
    granularity: TrendGranularity;
    points: IPeriodTrendPoint[];
}

const USER_FILTER_FIELDS = ['role', 'status', 'isVerified'];
const USER_SORT_FIELDS = ['createdAt', 'fullName', 'email', 'role', 'status'];

export const getAllUsers = async (queryStr: any) => {
    const features = new APIFeatures(
        User.find().select(
            '-password -verificationOTP -otpExpires -resetPasswordToken -resetPasswordExpire -twoFactorSecret -lastUsed2FAToken -sessions'
        ),
        queryStr
    )
        .search(['fullName', 'email'])
        .filter({ allowedFields: USER_FILTER_FIELDS, numericFields: [] });

    const totalUsers = await features.query.clone().countDocuments();
    const users = await features.sort(USER_SORT_FIELDS).paginate().query;

    return {
        users,
        totalUsers,
    };
};

const PENDING_COD_GROUP_FIELDS = {
    pendingCodReceivable: {
        $sum: {
            $cond: [IS_PENDING_SETTLEMENT_EXPR, "$totalPrice", 0],
        },
    },
    pendingCodCount: {
        $sum: {
            $cond: [IS_PENDING_SETTLEMENT_EXPR, 1, 0],
        },
    },
    deliveredUnsettledAmount: {
        $sum: {
            $cond: [
                {
                    $and: [
                        IS_PENDING_SETTLEMENT_EXPR,
                        { $eq: ["$orderStatus", "Delivered"] },
                    ],
                },
                "$totalPrice",
                0,
            ],
        },
    },
    deliveredUnsettledCount: {
        $sum: {
            $cond: [
                {
                    $and: [
                        IS_PENDING_SETTLEMENT_EXPR,
                        { $eq: ["$orderStatus", "Delivered"] },
                    ],
                },
                1,
                0,
            ],
        },
    },
};

/**
 * Computes Always-Live Pending COD Receivable metrics across the entire store,
 * intentionally unaffected by dashboard date range filters so unsettled cash is never hidden.
 */
export const getLivePendingCodStats = async (): Promise<ILivePendingCodStats> => {
    const [result] = await Order.aggregate([
        {
            $match: {
                orderStatus: { $ne: "Cancelled" },
                "paymentInfo.status": "succeeded",
            },
        },
        {
            $group: {
                _id: null,
                ...PENDING_COD_GROUP_FIELDS,
            },
        },
    ]);

    return {
        pendingCodReceivable: result?.pendingCodReceivable ?? 0,
        pendingCodCount: result?.pendingCodCount ?? 0,
        deliveredUnsettledAmount: result?.deliveredUnsettledAmount ?? 0,
        deliveredUnsettledCount: result?.deliveredUnsettledCount ?? 0,
    };
};

const getLocalStartOfDaysAgo = (daysAgo: number, tzOffsetMinutes = 0): Date => {
    const now = new Date();
    const shifted = new Date(now.getTime() + tzOffsetMinutes * 60_000);
    const utcStart = Date.UTC(
        shifted.getUTCFullYear(),
        shifted.getUTCMonth(),
        shifted.getUTCDate() - daysAgo,
        0,
        0,
        0,
        0
    );
    return new Date(utcStart - tzOffsetMinutes * 60_000);
};

/**
 * Get Overall Stats (Users, Period Orders & Revenue, and Always-Live Pending COD)
 */
export const getAdminStats = async (dateRange?: INormalizedDateRange) => {
    const hasDateFilter = Boolean(dateRange?.hasFilter && dateRange.createdAtMatch);

    const orderPipeline: Record<string, unknown>[] = [];
    if (hasDateFilter && dateRange?.createdAtMatch) {
        orderPipeline.push({
            $match: {
                createdAt: dateRange.createdAtMatch,
            },
        });
    }

    orderPipeline.push({
        $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            processingOrders: {
                $sum: { $cond: [{ $eq: ["$orderStatus", "Processing"] }, 1, 0] },
            },
            shippedOrders: {
                $sum: { $cond: [{ $eq: ["$orderStatus", "Shipped"] }, 1, 0] },
            },
            deliveredOrders: {
                $sum: { $cond: [{ $eq: ["$orderStatus", "Delivered"] }, 1, 0] },
            },
            cancelledOrders: {
                $sum: { $cond: [{ $eq: ["$orderStatus", "Cancelled"] }, 1, 0] },
            },
            totalRevenue: {
                $sum: {
                    $cond: [IS_CONFIRMED_ORDER_EXPR, "$totalPrice", 0],
                },
            },
            cashReceived: {
                $sum: {
                    $cond: [IS_CASH_RECEIVED_EXPR, "$totalPrice", 0],
                },
            },
            // In All-Time mode, compute live pending COD in the same aggregation pass
            ...(!hasDateFilter ? PENDING_COD_GROUP_FIELDS : {}),
        },
    });

    const [
        totalUsers,
        activeCustomers,
        periodNewUsers,
        orderStatsResult,
        separateLiveCodStats,
    ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: "user", status: "active" }),
        hasDateFilter && dateRange?.createdAtMatch
            ? User.countDocuments({ createdAt: dateRange.createdAtMatch })
            : Promise.resolve<number | null>(null),
        Order.aggregate(orderPipeline as never[]),
        hasDateFilter ? getLivePendingCodStats() : Promise.resolve<ILivePendingCodStats | null>(null),
    ]);

    const periodStats = orderStatsResult[0] || {
        totalOrders: 0,
        processingOrders: 0,
        shippedOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        totalRevenue: 0,
        cashReceived: 0,
        pendingCodReceivable: 0,
        pendingCodCount: 0,
        deliveredUnsettledAmount: 0,
        deliveredUnsettledCount: 0,
    };

    const liveCod: ILivePendingCodStats = separateLiveCodStats ?? {
        pendingCodReceivable: periodStats.pendingCodReceivable ?? 0,
        pendingCodCount: periodStats.pendingCodCount ?? 0,
        deliveredUnsettledAmount: periodStats.deliveredUnsettledAmount ?? 0,
        deliveredUnsettledCount: periodStats.deliveredUnsettledCount ?? 0,
    };

    return {
        totalUsers,
        activeCustomers,
        newUsersInPeriod: periodNewUsers ?? totalUsers,
        totalOrders: periodStats.totalOrders,
        processingOrders: periodStats.processingOrders,
        shippedOrders: periodStats.shippedOrders,
        deliveredOrders: periodStats.deliveredOrders,
        cancelledOrders: periodStats.cancelledOrders,
        totalRevenue: periodStats.totalRevenue,
        cashReceived: periodStats.cashReceived,
        pendingCodReceivable: liveCod.pendingCodReceivable,
        pendingCodCount: liveCod.pendingCodCount,
        deliveredUnsettledAmount: liveCod.deliveredUnsettledAmount,
        deliveredUnsettledCount: liveCod.deliveredUnsettledCount,
    };
};

/**
 * Get Sales Statistics for Graph (Last 7 Days in All-Time mode, or Daily within selected period)
 */
export const getSalesStats = async (dateRange?: INormalizedDateRange) => {
    const timezone = dateRange?.timezone ?? "+00:00";
    const createdAtFilter =
        dateRange?.hasFilter && dateRange.createdAtMatch
            ? dateRange.createdAtMatch
            : { $gte: getLocalStartOfDaysAgo(6, dateRange?.tzOffsetMinutes ?? 0) };

    const salesData = await Order.aggregate([
        {
            $match: {
                createdAt: createdAtFilter,
                orderStatus: { $ne: "Cancelled" },
                "paymentInfo.status": "succeeded",
            },
        },
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: "%Y-%m-%d",
                        date: "$createdAt",
                        timezone,
                    },
                },
                sales: { $sum: "$totalPrice" },
                orderCount: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ]);

    return salesData;
};

/**
 * Get Adaptive Sales Trend (hourly / daily / monthly) when an explicit date filter is active.
 */
export const getPeriodSalesTrend = async (
    dateRange?: INormalizedDateRange
): Promise<IPeriodSalesTrend | null> => {
    if (!dateRange?.hasFilter || !dateRange.createdAtMatch) {
        return null;
    }

    const granularity = resolveTrendGranularity(dateRange);
    const dateFormat = getMongoTrendDateFormat(granularity);

    const rows = await Order.aggregate<{
        bucket: string;
        revenue: number;
        orders: number;
    }>([
        {
            $match: {
                createdAt: dateRange.createdAtMatch,
                orderStatus: { $ne: "Cancelled" },
                "paymentInfo.status": "succeeded",
            },
        },
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: dateFormat,
                        date: "$createdAt",
                        timezone: dateRange.timezone,
                    },
                },
                revenue: { $sum: "$totalPrice" },
                orders: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
        {
            $project: {
                _id: 0,
                bucket: "$_id",
                revenue: 1,
                orders: 1,
            },
        },
    ]);

    return {
        granularity,
        points: rows,
    };
};

/**
 * Get Top 5 Selling Products (filtered by period when dateRange is provided)
 */
export const getTopSellingProducts = async (dateRange?: INormalizedDateRange) => {
    const matchStage: Record<string, unknown> = {
        orderStatus: { $ne: "Cancelled" },
        "paymentInfo.status": "succeeded",
    };
    if (dateRange?.hasFilter && dateRange.createdAtMatch) {
        matchStage.createdAt = dateRange.createdAtMatch;
    }

    const topProducts = await Order.aggregate([
        {
            $match: matchStage,
        },
        { $unwind: "$orderItems" }, // Order ထဲက item တစ်ခုချင်းစီကို ခွဲထုတ်တယ်
        {
            $group: {
                _id: "$orderItems.product", // Product ရဲ့ id အလိုက် group တွေခွဲပြီးတော့ဖွဲ့တယ်
                name: { $first: "$orderItems.name" },
                totalQuantity: {
                    $sum: {
                        $convert: {
                            input: "$orderItems.quantity",
                            to: "int",
                            onError: 0, // နံပါတ်မဟုတ်တဲ့စာသားတွေ့ရင် 0 လို့သတ်မှတ်ပြီး skip လုပ်မယ်
                            onNull: 0,
                        },
                    },
                },
                totalRevenue: {
                    $sum: {
                        $multiply: [
                            {
                                $convert: {
                                    input: "$orderItems.price",
                                    to: "double",
                                    onError: 0,
                                    onNull: 0,
                                },
                            },
                            {
                                $convert: {
                                    input: "$orderItems.quantity",
                                    to: "int",
                                    onError: 0,
                                    onNull: 0,
                                },
                            },
                        ],
                    },
                },
            },
        },
        { $sort: { totalQuantity: -1 } }, // descending အလိုက်စီထားတယ်
        { $limit: 5 },
    ]);

    return topProducts;
};

export const getLowStockProducts = async () => {
    const lowStockProducts = await Product.find({
        stock: { $lte: LOW_STOCK_THRESHOLD },
    })
        .sort({ stock: 1, name: 1 })
        .select("name stock price");

    return lowStockProducts;
};

export const getOrderStatusDistribution = async (dateRange?: INormalizedDateRange) => {
    const matchStage: Record<string, unknown> = {
        orderStatus: { $exists: true, $ne: null },
    };
    if (dateRange?.hasFilter && dateRange.createdAtMatch) {
        matchStage.createdAt = dateRange.createdAtMatch;
    }

    const distribution = await Order.aggregate([
        {
            $match: matchStage,
        },
        {
            $group: {
                _id: "$orderStatus",
                count: { $sum: 1 },
            },
        },
        { $sort: { count: -1 } },
    ]);

    return distribution;
};

export const getRecentOrders = async (dateRange?: INormalizedDateRange) => {
    const filter =
        dateRange?.hasFilter && dateRange.createdAtMatch
            ? { createdAt: dateRange.createdAtMatch }
            : {};

    return await Order.find(filter)
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("user", "fullName email") // User model ကနေ fullName နဲ့ email ကိုသာ ယူမယ်
        .select("orderCode user totalPrice orderStatus createdAt"); // Order ကနေလိုတာဘဲယူ
};

export const updateUserRole = async (
    targetUserId: string,
    newRole: 'admin' | 'manager' | 'user',
    adminId: string,
    actorRole?: string
) => {
    if (actorRole !== 'admin') {
        throw new AppError("Action denied: Only admins can update user roles.", 403);
    }

    return await withTransaction(async (session) => {
        if (targetUserId === adminId) {
            throw new AppError("Action denied: You cannot change your own role.", 400);
        }

        const user = await User.findById(targetUserId).session(session);
        if (!user) throw new AppError('User not found.', 404);

        const oldRole = user.role;

        user.role = newRole;
        await user.save({ session });

        await createLog({
            admin: adminId,
            action: "UPDATE_USER_ROLE",
            resource: "User",
            resourceId: targetUserId,
            targetName: user.fullName,
            details: {
                from: oldRole,
                to: newRole,
                targetEmail: user.email
            },
        }, session);

        return user;
    });
};

export const updateUserStatus = async (
    targetUserId: string,
    newStatus: 'active' | 'banned' | 'deactivated',
    adminId: string,
    actorRole?: string
) => {
    if (actorRole !== 'admin') {
        throw new AppError("Action denied: Only admins can update user status.", 403);
    }

    return await withTransaction(async (session) => {
        if (targetUserId === adminId) {
            throw new AppError("Action denied: You cannot ban or deactivate your own account.", 400);
        }

        const user = await User.findById(targetUserId).session(session);
        if (!user) throw new AppError('User not found.', 404);

        const oldStatus = user.status;
        user.status = newStatus;
        // Immediately revoke all sessions & JWTs when banning or deactivating an account
        if (newStatus === 'banned' || newStatus === 'deactivated') {
            user.sessions = [];
            user.tokenVersion = (user.tokenVersion ?? 0) + 1;
        }
        await user.save({ session });

        const logAction =
            newStatus === 'banned'
                ? 'BAN_USER'
                : newStatus === 'deactivated'
                  ? 'DEACTIVATE_USER'
                  : 'ACTIVATE_USER';

        await createLog({
            admin: adminId,
            action: logAction,
            resource: "User",
            resourceId: targetUserId,
            targetName: user.fullName,
            details: {
                previousStatus: oldStatus,
                currentStatus: newStatus,
                targetEmail: user.email
            }
        }, session);

        return user;
    });
};