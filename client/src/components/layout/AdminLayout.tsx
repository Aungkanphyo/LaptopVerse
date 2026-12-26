import { Link, Outlet } from "react-router-dom";
import { AdminSidebar } from "./AdminSidebar";
import { useAppSelector } from "@/hooks/redux.hooks";
import { Navigate } from "react-router-dom";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAdminChatSync } from "@/features/chat/hooks/useAdminChatSync";
import { useAuthBootstrap } from "@/hooks/useAuthBootstrap";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

const AdminLayout = () => {
    const { user, isAuthenticated } = useAppSelector((s) => s.auth);
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    useAuthBootstrap();
    const { totalUnreadMessages } = useAdminChatSync();

    // Protection logic inside the layout as well
    if (!isAuthenticated || !user || (user.role !== "admin" && user.role !== "manager")) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="min-h-screen bg-[#070913] text-slate-100 flex">
            {/* Sidebar */}
            <AdminSidebar
                collapsed={collapsed}
                setCollapsed={setCollapsed}
                mobileOpen={mobileOpen}
                setMobileOpen={setMobileOpen}
                unreadChatCount={totalUnreadMessages}
            />

            {/* Main Content Area */}
            <div className={cn(
                "flex-1 min-w-0 w-full flex flex-col transition-all duration-300",
                collapsed ? "lg:ml-20" : "lg:ml-64"
            )}>
                <header className="h-16 border-b border-slate-800/80 bg-[#0e1322] flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30 shadow-sm">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setMobileOpen(true)}
                            className="lg:hidden text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-xl"
                            aria-label="Open menu"
                            aria-expanded={mobileOpen}
                        >
                            <Menu className="size-5" />
                        </Button>

                        <h2 className="text-sm font-semibold text-slate-400 truncate">
                            Admin Dashboard
                        </h2>
                    </div>
                    <div className="flex items-center gap-4">
                        <Link to="/admin/profile" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                            <div className="hidden sm:flex flex-col items-end">
                                <span className="text-sm font-bold text-white">{user.fullName}</span>
                                <span className="text-xs text-slate-400 capitalize">{user.role}</span>
                            </div>
                            <div className="size-9 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold shadow-sm overflow-hidden">
                                {user.avatar?.url ? (
                                    <img src={user.avatar.url} alt={user.fullName} className="size-full object-cover" />
                                ) : (
                                    user.fullName.charAt(0).toUpperCase()
                                )}
                            </div>
                        </Link>
                    </div>
                </header>

                <main className="p-4 sm:p-6 lg:p-8 flex-1">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
