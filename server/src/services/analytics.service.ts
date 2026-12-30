import Order from "../models/order.model";
import User from "../models/user.model";
import {
    IS_CASH_RECEIVED_EXPR,
    IS_CONFIRMED_ORDER_EXPR,
    IS_PENDING_SETTLEMENT_EXPR,
} from "../utils/settlement.utils";

export const getDashboardStats = async () => {
    const orderStatsPromise = Order.aggregate([
        {
            $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                // Adding totalPrice of non-cancelled orders with verified/confirmed payment
                totalGrossRevenue: {
                    $sum: {
                        $cond: [IS_CONFIRMED_ORDER_EXPR, "$totalPrice", 0]
                    }
                },
                cashReceived: {
                    $sum: {
                        $cond: [IS_CASH_RECEIVED_EXPR, "$totalPrice", 0]
                    }
                },
                pendingCodReceivable: {
                    $sum: {
                        $cond: [IS_PENDING_SETTLEMENT_EXPR, "$totalPrice", 0]
                    }
                },
                pendingCodCount: {
                    $sum: {
                        $cond: [IS_PENDING_SETTLEMENT_EXPR, 1, 0]
                    }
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
                        ]
                    }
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
                        ]
                    }
                },
                processingOrders: { $sum: { $cond: [{ $eq: ["$orderStatus", "Processing"] }, 1, 0] } },
                shippedOrders: { $sum: {$cond: [{$eq: ["$orderStatus", "Shipped"]}, 1, 0]} },
                deliveredOrders: {$sum: {$cond: [{$eq: ["$orderStatus", "Delivered"]}, 1, 0]} },
                cancelledOrders: {$sum: {$cond: [{$eq: ["$orderStatus", "Cancelled"]}, 1, 0]} },
            }
        }
    ]);

    // Top 5 Selling Products (confirmed, non-cancelled orders only)
    const topProductsPromise = Order.aggregate([
        {
            $match: {
                orderStatus: { $ne: "Cancelled" },
                "paymentInfo.status": "succeeded",
            }
        },
        {$unwind: "$orderItems"},
        {
            $group: {
                _id: "$orderItems.product",
                name: {$first: "$orderItems.name"},
                totalQuantitySold: {$sum: "$orderItems.quantity"},
                totalRevenue: {$sum: {$multiply: ["$orderItems.price", "$orderItems.quantity"]}}
            }
        },
        {$sort: {totalQuantitySold: -1}},
        {$limit: 5}
    ]);

    // Customer Statistics
    const totalUsersPromise = User.countDocuments({role: "user"});
    const activeUsersPromise = User.countDocuments({role: "user", status: "active"});

    // Execution in Parallel
    const [orderStats, topProducts, totalUsers, activeUsers] = await Promise.all([
        orderStatsPromise,
        topProductsPromise,
        totalUsersPromise,
        activeUsersPromise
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

    return {
        financials: {
            totalRevenue: orders.totalGrossRevenue,
            cashReceived: orders.cashReceived ?? 0,
            pendingCodReceivable: orders.pendingCodReceivable ?? 0,
            pendingCodCount: orders.pendingCodCount ?? 0,
            deliveredUnsettledAmount: orders.deliveredUnsettledAmount ?? 0,
            deliveredUnsettledCount: orders.deliveredUnsettledCount ?? 0,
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
            active: activeUsers
        },
        topSellingProducts: topProducts
    }
};

/**
 * Admin: Monthly Sales Trend Calculation
 * We will take the last 12 months of data
 */
export const getMonthlySalesTrend = async () => {
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    return await Order.aggregate([
        // Only confirmed, non-cancelled orders from the last 12 months
        {
            $match: {
                createdAt: { $gte: twelveMonthsAgo },
                orderStatus: { $ne: "Cancelled" },
                "paymentInfo.status": "succeeded",
            }
        },
        // Extracting month and year from date
        {
            $project: {
                year: { $year: "$createdAt" },
                month: { $month: "$createdAt" },
                totalPrice: 1
            }
        },
        {
            $group: {
                _id: { year: "$year", month: "$month" },
                totalRevenue: { $sum: "$totalPrice" },
                orderCount: { $sum: 1 }
            }
        },
        // Sorting (by year and month)
        {
            $sort: { "_id.year": 1, "_id.month": 1 }
        },
        // Clear output format editing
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
                        { $toString: "$_id.month" }
                    ]
                }
            }
        }
    ]);
};
