import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { KeyRound, ShoppingBag } from "lucide-react";
import { useAppSelector } from "@/hooks/redux.hooks";
import { useGetMyOrdersQuery } from "@/features/orders/orderApiSlice";
import { ProfileHeader } from "../components/profile/ProfileHeader";
import { CustomerOrdersTab } from "../components/profile/CustomerOrdersTab";
import { AccountSettingsTab } from "../components/profile/AccountSettingsTab";

type ProfileTab = "orders" | "account";

const Profile = () => {
    const { user } = useAppSelector((state) => state.auth);
    const [searchParams, setSearchParams] = useSearchParams();
    const {
        data: orderData,
        isLoading: isLoadingOrders,
        isError: isOrdersError,
        refetch,
    } = useGetMyOrdersQuery();

    const activeTab: ProfileTab =
        searchParams.get("tab") === "account" ? "account" : "orders";

    const orders = useMemo(() => orderData?.orders ?? [], [orderData]);

    const orderStats = useMemo(() => {
        let inProgress = 0;
        let delivered = 0;
        let totalSpent = 0;

        for (const order of orders) {
            if (order.orderStatus === "Processing" || order.orderStatus === "Shipped") {
                inProgress += 1;
            } else if (order.orderStatus === "Delivered") {
                delivered += 1;
            }
            if (order.orderStatus !== "Cancelled") {
                totalSpent += order.totalPrice || 0;
            }
        }

        return {
            total: orders.length,
            inProgress,
            delivered,
            totalSpent,
        };
    }, [orders]);

    const handleTabChange = (tab: ProfileTab) => {
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (tab === "orders") {
                    next.delete("tab");
                } else {
                    next.set("tab", tab);
                }
                return next;
            },
            { replace: true }
        );
    };

    return (
        <div className="min-h-screen bg-[#070913] text-slate-100 py-8 sm:py-10">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                {/* Compact Order-Focused Header & KPI Strip */}
                <ProfileHeader
                    user={user}
                    totalOrders={orderStats.total}
                    inProgressOrders={orderStats.inProgress}
                    deliveredOrders={orderStats.delivered}
                    totalSpent={orderStats.totalSpent}
                    isLoadingOrders={isLoadingOrders}
                />

                {/* Clean 2-Tab Switcher */}
                <div
                    role="tablist"
                    aria-label="Customer account sections"
                    className="inline-flex p-1.5 rounded-2xl bg-[#0e1322] border border-slate-800/90 gap-1"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "orders"}
                        onClick={() => handleTabChange("orders")}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                            activeTab === "orders"
                                ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                        }`}
                    >
                        <ShoppingBag className="size-4" />
                        <span>My Orders</span>
                        {!isLoadingOrders && (
                            <span
                                className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
                                    activeTab === "orders"
                                        ? "bg-white/20 text-white"
                                        : "bg-slate-800 text-slate-300"
                                }`}
                            >
                                {orderStats.total}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "account"}
                        onClick={() => handleTabChange("account")}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                            activeTab === "account"
                                ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                        }`}
                    >
                        <KeyRound className="size-4" />
                        <span>Account &amp; Password</span>
                    </button>
                </div>

                {/* Active Tab Content */}
                <div role="tabpanel">
                    {activeTab === "orders" ? (
                        <CustomerOrdersTab
                            orders={orders}
                            isLoading={isLoadingOrders}
                            isError={isOrdersError}
                            onRetry={refetch}
                        />
                    ) : (
                        <AccountSettingsTab key={user?._id || "account"} user={user} />
                    )}
                </div>
            </div>
        </div>
    );
};

export default Profile;
