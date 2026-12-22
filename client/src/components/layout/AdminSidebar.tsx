import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Package,
    Settings,
    LogOut,
    ChevronLeft,
    ChevronRight,
    Laptop,
    Bookmark,
    Tags,
    ReceiptIcon,
    BookOpen,
    Phone,
    MessageSquare,
    ShoppingBag,
    Loader2,
    AlertTriangle,
    Headset,
    LayoutDashboard,
    Users,
    History,
    X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAppDispatch, useAppSelector } from '@/hooks/redux.hooks';
import { useLogoutMutation } from '@/features/auth/authApiSlice';
import { logout } from '@/features/auth/authSlice';
import { useEffect, useState } from 'react';

interface SidebarItemProps {
    to: string;
    icon: React.ElementType;
    label: string;
    collapsed: boolean;
    active: boolean;
    badgeCount?: number;
    onClick?: () => void;
}

const SidebarItem = ({ to, icon: Icon, label, collapsed, active, badgeCount = 0, onClick }: SidebarItemProps) => {
    return (
        <Link
            to={to}
            onClick={onClick}
            className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 group font-medium text-sm",
                active
                    ? "bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.35)] font-semibold"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
            )}
        >
            <div className="relative shrink-0">
                <Icon className={cn("size-5 transition-colors", active ? "text-white" : "text-slate-400 group-hover:text-white")} />
                {collapsed && badgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                )}
            </div>

            {!collapsed && (
                <>
                    <span className="truncate flex-1">{label}</span>
                    {badgeCount > 0 && (
                        <span
                            className={cn(
                                'min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center',
                                active ? 'bg-white text-blue-600' : 'bg-rose-500 text-white'
                            )}
                        >
                            {badgeCount > 99 ? '99+' : badgeCount}
                        </span>
                    )}
                </>
            )}
        </Link>
    );
};

interface AdminSidebarProps {
    collapsed: boolean;
    setCollapsed: (collapsed: boolean) => void;
    mobileOpen: boolean;
    setMobileOpen: (open: boolean) => void;
    unreadChatCount?: number;
}

export const AdminSidebar = ({
    collapsed,
    setCollapsed,
    mobileOpen,
    setMobileOpen,
    unreadChatCount = 0,
}: AdminSidebarProps) => {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const userRole = useAppSelector((s) => s.auth.user?.role);
    const isAdmin = userRole === 'admin';
    const [logoutUser] = useLogoutMutation();
    const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState<boolean>(false);
    const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
    const isCollapsed = collapsed && !mobileOpen;

    useEffect(() => {
        if (!mobileOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setMobileOpen(false);
            }
        };

        const mediaQuery = window.matchMedia('(min-width: 1024px)');
        const handleBreakpointChange = (event: MediaQueryListEvent) => {
            if (event.matches) {
                setMobileOpen(false);
            }
        };

        if (mediaQuery.matches) {
            setMobileOpen(false);
            return;
        }

        window.addEventListener('keydown', handleKeyDown);
        mediaQuery.addEventListener('change', handleBreakpointChange);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            mediaQuery.removeEventListener('change', handleBreakpointChange);
        };
    }, [mobileOpen, setMobileOpen]);

    const handleConfirmLogout = async () => {
        try {
            setIsLoggingOut(true);
            await logoutUser({}).unwrap();
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            dispatch(logout());
            setIsLogoutDialogOpen(false);
            setIsLoggingOut(false);
            navigate('/login');
        }
    };

    const menuItems = [
        { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/admin/products', icon: Package, label: 'Manage Products' },
        { to: '/admin/orders', icon: ShoppingBag, label: 'Manage Orders' },
        { to: '/admin/transactions', icon: ReceiptIcon, label: 'Transactions' },
        { to: '/admin/support', icon: Headset, label: 'Customer Support', badgeCount: unreadChatCount },
        { to: '/admin/inquiries', icon: MessageSquare, label: 'User Inquiries' },
        { to: '/admin/users', icon: Users, label: 'Manage Users', adminOnly: true },
        { to: '/admin/activity-logs', icon: History, label: 'Activity Logs', adminOnly: true },
        { to: '/admin/brands', icon: Bookmark, label: 'Manage Brands' },
        { to: '/admin/categories', icon: Tags, label: 'Manage Categories' },
        { to: '/admin/payment-settings', icon: Settings, label: 'Payment Settings', adminOnly: true },
        { to: '/admin/guides', icon: BookOpen, label: 'Manage Buying Guides' },
        { to: '/admin/contact-settings', icon: Phone, label: 'Contact Settings', adminOnly: true },
    ].filter((item) => !item.adminOnly || isAdmin);

    return (
        <>
            {mobileOpen && (
                <div
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
                    aria-hidden="true"
                />
            )}

            <aside
                className={cn(
                    "fixed left-0 top-0 z-50 h-screen border-r border-slate-800/80 bg-[#0e1322] transition-all duration-300 ease-in-out flex flex-col text-slate-300",
                    mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
                    collapsed ? "w-64 lg:w-20" : "w-64"
                )}
            >
                {/* Logo Section */}
                <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800/80">
                    {!isCollapsed && (
                        <Link to="/" className="flex items-center gap-2 font-black text-xl tracking-tight text-white">
                            <div className="size-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-[0_0_10px_rgba(37,99,235,0.4)]">
                                <Laptop className="size-5" />
                            </div>
                            <span className="bg-linear-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">LaptopVerse</span>
                        </Link>
                    )}
                    {isCollapsed && (
                        <Link to="/" className="mx-auto text-blue-500">
                            <Laptop className="size-6" />
                        </Link>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setCollapsed(!collapsed)}
                        className="hidden lg:flex text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-xl"
                    >
                        {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setMobileOpen(false)}
                        className="lg:hidden text-slate-400 hover:text-white hover:bg-slate-800/60 rounded-xl"
                        aria-label="Close menu"
                    >
                        <X className="size-5" />
                    </Button>
                </div>

                {/* Navigation Section */}
                <div className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
                    <div className={cn("px-3 mb-3 text-[11px] font-bold uppercase tracking-widest text-slate-500 transition-opacity duration-300", isCollapsed ? "opacity-0" : "opacity-100")}>
                        Main Menu
                    </div>
                    {menuItems.map((item) => (
                        <SidebarItem
                            key={item.to}
                            to={item.to}
                            icon={item.icon}
                            label={item.label}
                            collapsed={isCollapsed}
                            badgeCount={item.badgeCount}
                            onClick={() => setMobileOpen(false)}
                            active={
                                item.to === '/admin'
                                    ? location.pathname === '/admin' || location.pathname === '/admin/'
                                    : location.pathname === item.to || location.pathname.startsWith(item.to)
                            }
                        />
                    ))}
                </div>

                {/* Footer Section */}
                <div className="p-4 border-t border-slate-800/80 bg-[#070913]/40">
                    <Button
                        variant="ghost"
                        onClick={() => {
                            setMobileOpen(false);
                            setIsLogoutDialogOpen(true);
                        }}
                        className={cn(
                            "w-full justify-start gap-3 rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer transition-colors",
                            isCollapsed && "px-0 justify-center"
                        )}
                    >
                        <LogOut className="size-5" />
                        {!isCollapsed && <span className="font-semibold">Logout</span>}
                    </Button>
                </div>
            </aside>

            <Dialog open={isLogoutDialogOpen} onOpenChange={setIsLogoutDialogOpen}>
                <DialogContent className="bg-[#0e1322] border-slate-800 text-slate-100 sm:max-w-md rounded-2xl shadow-2xl">
                    <DialogHeader className="space-y-3 pt-2">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20">
                            <AlertTriangle className="size-6" />
                        </div>

                        <DialogTitle className="text-center text-lg font-bold text-white">
                            Confirm Logout
                        </DialogTitle>

                        <DialogDescription className="text-center text-slate-400 text-sm">
                            Are you sure you want to log out of the Admin Dashboard? You will need to log in again to manage the system.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="mt-4 flex flex-col-reverse sm:flex-row gap-2 bg-transparent border-t-0 p-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsLogoutDialogOpen(false)}
                            disabled={isLoggingOut}
                            className="w-full sm:w-1/2 border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:text-white rounded-xl"
                        >
                            Cancel
                        </Button>

                        <Button
                            type="button"
                            onClick={handleConfirmLogout}
                            disabled={isLoggingOut}
                            className="w-full sm:w-1/2 bg-rose-600 text-white hover:bg-rose-700 font-semibold rounded-xl shadow-[0_0_15px_rgba(225,29,72,0.3)] transition-all"
                        >
                            {isLoggingOut ? (
                                <>
                                    <Loader2 className="mr-2 size-4 animate-spin" />
                                    Logging out...
                                </>
                            ) : (
                                'Yes, Logout'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};