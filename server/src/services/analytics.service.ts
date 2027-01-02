import Order from "../models/order.model";
import User from "../models/user.model";
import {
    IS_CASH_RECEIVED_EXPR,
    IS_CONFIRMED_ORDER_EXPR,
    IS_PENDING_SETTLEMENT_EXPR,
} from "../utils/settlement.utils";
import type { INormalizedDateRange } from "../utils/dateRange.utils";
import { getLivePendingCodStats, type ILivePendingCodStats } from "./admin.service";

const getLocalStartOfMonthsAgo = (monthsAgo: number, tzOffsetMinutes = 0): Date => {
    const now = new Date();
    const shifted = new Date(now.getTime() + tzOffsetMinutes * 60_000);
    const utcStart = Date.UTC(
        shifted.getUTCFullYear(),
        shifted.getUTCMonth() - monthsAgo,
        1,
        0,
        0,
        0,
        0
    );
    return new Date(utcStart - tzOffsetMinutes * 60_000);
};

export const getDashboardStats = async (dateRange?: INormalizedDateRange) => {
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
            // Adding totalPrice of non-cancelled orders with verified/confirmed payment
            totalGrossRevenue: {
                $sum: {
                    $cond: [IS_CONFIRMED_ORDER_EXPR, "$totalPrice", 0],
                },
            },
            cashReceived: {
                $sum: {
                    $cond: [IS_CASH_RECEIVED_EXPR, "$totalPrice", 0],
                },
            },
            ...(!hasDateFilter
                ? {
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
                  }
                : {}),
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
        },
    });

    const orderStatsPromise = Order.aggregate(orderPipeline as never[]);

    const topProductsMatch: Record<string, unknown> = {
        orderStatus: { $ne: "Cancelled" },
        "paymentInfo.status": "succeeded",
    };
    if (hasDateFilter && dateRange?.createdAtMatch) {
        topProductsMatch.createdAt = dateRange.createdAtMatch;
    }

    // Top 5 Selling Products (confirmed, non-cancelled orders only)
    const topProductsPromise = Order.aggregate([
        {
            $match: topProductsMatch,
        },
        { $unwind: "$orderItems" },
        {
            $group: {
                _id: "$orderItems.product",
                name: { $first: "$orderItems.name" },
                totalQuantitySold: { $sum: "$orderItems.quantity" },
                totalRevenue: {
                    $sum: { $multiply: ["$orderItems.price", "$orderItems.quantity"] },
                },
            },
        },
        { $sort: { totalQuantitySold: -1 } },
        { $limit: 5 },
    ]);

    // Customer Statistics (totals remain live; newInPeriod tracks new customer signups in range)
    const totalUsersPromise = User.countDocuments({ role: "user" });
    const activeUsersPromise = User.countDocuments({ role: "user", status: "active" });
    const newUsersPromise =
        hasDateFilter && dateRange?.createdAtMatch
            ? User.countDocuments({ role: "user", createdAt: dateRange.createdAtMatch })
            : Promise.resolve<number | null>(null);
    const livePendingCodPromise = hasDateFilter
        ? getLivePendingCodStats()
        : Promise.resolve<ILivePendingCodStats | null>(null);

    // Execution in Parallel
    const [orderStats, topProducts, totalUsers, activeUsers, newUsersInPeriod, separateLiveCod] =
        await Promise.all([
            orderStatsPromise,
            topProductsPromise,
            totalUsersPromise,
            activeUsersPromise,
            newUsersPromise,
            livePendingCodPromise,
        ]);

    const orders = orderStats[0] || {
        totalOrders: 0,
        totalGrossRevenue: 0,
        cashReceived: 0,
        pendingCodReceivable: 0,
        pendingCodCount: 0,
        deliveredUnsettledAmount: 0,
        deliveredUnsettledCount: 0,
        processingOrders: 0,
        shippedOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
    };

    const liveCod: ILivePendingCodStats = separateLiveCod ?? {
        pendingCodReceivable: orders.pendingCodReceivable ?? 0,
        pendingCodCount: orders.pendingCodCount ?? 0,
        deliveredUnsettledAmount: orders.deliveredUnsettledAmount ?? 0,
        deliveredUnsettledCount: orders.deliveredUnsettledCount ?? 0,
    };

    return {
        financials: {
            totalRevenue: orders.totalGrossRevenue,
            cashReceived: orders.cashReceived ?? 0,
            pendingCodReceivable: liveCod.pendingCodReceivable,
            pendingCodCount: liveCod.pendingCodCount,
            deliveredUnsettledAmount: liveCod.deliveredUnsettledAmount,
            deliveredUnsettledCount: liveCod.deliveredUnsettledCount,
        },
        orders: {
            total: orders.totalOrders,
            processing: orders.processingOrders,
            shipped: orders.shippedOrders,
            delivered: orders.deliveredOrders,
            cancelled: orders.cancelledOrders,
        },
        customers: {
            total: totalUsers,
            active: activeUsers,
            newInPeriod: newUsersInPeriod ?? totalUsers,
        },
        topSellingProducts: topProducts,
    };
};

/**
 * Admin: Monthly Sales Trend Calculation
 * Defaults to the last 12 months in All-Time mode, or uses the requested date range.
 */
export const getMonthlySalesTrend = async (dateRange?: INormalizedDateRange) => {
    const timezone = dateRange?.timezone ?? "+00:00";
    const createdAtFilter =
        dateRange?.hasFilter && dateRange.createdAtMatch
            ? dateRange.createdAtMatch
            : { $gte: getLocalStartOfMonthsAgo(11, dateRange?.tzOffsetMinutes ?? 0) };

    return await Order.aggregate([
        {
            $match: {
                createdAt: createdAtFilter,
                orderStatus: { $ne: "Cancelled" },
                "paymentInfo.status": "succeeded",
            },
        },
        {
            $project: {
                year: { $year: { date: "$createdAt", timezone } },
                month: { $month: { date: "$createdAt", timezone } },
                totalPrice: 1,
            },
        },
        {
            $group: {
                _id: { year: "$year", month: "$month" },
                totalRevenue: { $sum: "$totalPrice" },
                orderCount: { $sum: 1 },
            },
        },
        {
            $sort: { "_id.year": 1, "_id.month": 1 },
        },
        {
            $project: {
                _id: 0,
                year: "$_id.year",
                month: "$_id.month",
                revenue: "$totalRevenue",
                orders: "$orderCount",
                date: {
                    $concat: [
                        { $toString: "$_id.year" },
                        "-",
                        { $toString: "$_id.month" },
                    ],
                },
            },
        },
    ]);
};
