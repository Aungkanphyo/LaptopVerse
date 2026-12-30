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

/**
 * Get Overall Stats (Users, Orders, Revenue)
 */
export const getAdminStats = async () => {
    // Total Users Count
    const totalUsers = await User.countDocuments();

    // Total Orders Count
    const totalOrders = await Order.countDocuments();

    // Revenue & Cash Settlement Breakdown (Total Confirmed Sales vs Cash Received vs Pending COD)
    const revenueStats = await Order.aggregate([
        {
            $match: {
                orderStatus: { $ne: 'Cancelled' },
                'paymentInfo.status': 'succeeded',
            }
        },
        {
            $group: {
                _id: null,
                totalRevenue: {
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
            }
        }
    ]);

    const financials = revenueStats[0] || {
        totalRevenue: 0,
        cashReceived: 0,
        pendingCodReceivable: 0,
        pendingCodCount: 0,
        deliveredUnsettledAmount: 0,
        deliveredUnsettledCount: 0,
    };

    return {
        totalUsers,
        totalOrders,
        totalRevenue: financials.totalRevenue,
        cashReceived: financials.cashReceived,
        pendingCodReceivable: financials.pendingCodReceivable,
        pendingCodCount: financials.pendingCodCount,
        deliveredUnsettledAmount: financials.deliveredUnsettledAmount,
        deliveredUnsettledCount: financials.deliveredUnsettledCount,
    };
};

/**
 * Get Sales Statistics for Graph (Last 7 Days)
 */
export const getSalesStats = async () => {
    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);

    const salesData = await Order.aggregate([
        {
            // Only confirmed, non-cancelled orders within the last 7 days
            $match: {
                createdAt: { $gte: last7Days },
                orderStatus: { $ne: 'Cancelled' },
                'paymentInfo.status': 'succeeded',
            }
        },
        {
            // ရက်စွဲအလိုက် Group ဖွဲ့
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                sales: { $sum: "$totalPrice" },
                orderCount: { $sum: 1 }
            }
        },
        { $sort: { "_id": 1 } } // ရက်စွဲအလိုက် စီမယ်
    ]);

    return salesData;
};

/**
 * Get Top 5 Selling Products
 */
export const getTopSellingProducts = async () => {
    const topProducts = await Order.aggregate([
        {
            $match: {
                orderStatus: { $ne: 'Cancelled' },
                'paymentInfo.status': 'succeeded',
            }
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
                            onNull: 0
                        }
                    }
                },
                totalRevenue: {
                    $sum: {
                        $multiply: [
                            {
                                $convert: {
                                    input: "$orderItems.price",
                                    to: "double",
                                    onError: 0,
                                    onNull: 0
                                }
                            },
                            {
                                $convert: {
                                    input: "$orderItems.quantity",
                                    to: "int",
                                    onError: 0,
                                    onNull: 0
                                }
                            }
                        ]
                    }
                }
            }
        },
        { $sort: { totalQuantity: -1 } }, // descending အလိုက်စီထားတယ်
        { $limit: 5 }
    ]);

    return topProducts;
}

export const getLowStockProducts = async () => {
    const lowStockProducts = await Product.find({
        stock: { $lte: LOW_STOCK_THRESHOLD }
    })
        .sort({ stock: 1, name: 1 })
        .select('name stock price');

    return lowStockProducts;
};

export const getOrderStatusDistribution = async () => {
    const distribution = await Order.aggregate([
        {
            $match: { orderStatus: { $exists: true, $ne: null}}
        },
        {
            $group: {
                _id: "$orderStatus",
                count: { $sum: 1 }
            }
        },
        { $sort: { count: -1} }
    ]);

    return distribution;
};

export const getRecentOrders = async () => {
    return await Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('user', 'fullName email') // User model ကနေ fullName နဲ့ email ကိုသာ ယူမယ်
        .select('orderCode user totalPrice orderStatus createdAt'); // Order ကနေလိုတာဘဲယူ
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