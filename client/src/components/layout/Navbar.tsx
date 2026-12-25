import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { GitCompare, Menu, ShoppingCart, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../hooks/redux.hooks";
import { useLogoutMutation } from "../../features/auth/authApiSlice";
import { logout } from "../../features/auth/authSlice";
import { AiAdvisorModal } from "@/features/ai/components/AiAdvisorModal";
import { BrandLogo } from "../common/BrandLogo";
import { LogoutConfirmDialog } from "../common/LogoutConfirmDialog";
import Search from "./Search";
import { UserMenuDropdown } from "./UserMenuDropdown";

interface NavItem {
    id: string;
    label: string;
    to: string;
    isHash?: boolean;
    isActive: (pathname: string, search: string, hash: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
    {
        id: "accessories",
        label: "Accessories",
        to: "/?productType=accessory#explore",
        isHash: true,
        isActive: (pathname, search) =>
            pathname === "/" && search.includes("productType=accessory"),
    },
    {
        id: "track-order",
        label: "Track Order",
        to: "/track-order",
        isActive: (pathname) => pathname === "/track-order",
    },
    {
        id: "buying-guides",
        label: "Buying Guides",
        to: "/#buying-guides",
        isHash: true,
        isActive: (pathname, _search, hash) =>
            pathname === "/buying-guides" || (pathname === "/" && hash === "#buying-guides"),
    },
    {
        id: "contact",
        label: "Contact",
        to: "/#contact",
        isHash: true,
        isActive: (pathname, _search, hash) => pathname === "/" && hash === "#contact",
    },
];

const Navbar = () => {
    const { user, isAuthenticated } = useAppSelector((state) => state.auth);
    const { cartItems } = useAppSelector((state) => state.cart);
    const { compareItems } = useAppSelector((state) => state.compare);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { pathname, search, hash } = useLocation();
    const [logoutUser, { isLoading: isLoggingOut }] = useLogoutMutation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);

    const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);

    // Transition smoothly from transparent header to frosted dark glass on scroll
    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 16);
        };

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Close mobile menu when route changes
    useEffect(() => {
        setMobileMenuOpen(false);
    }, [pathname, search, hash]);

    const handleConfirmLogout = async () => {
        try {
            await logoutUser({}).unwrap();
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            dispatch(logout());
            setIsLogoutDialogOpen(false);
            navigate("/login");
        }
    };

    const getDesktopLinkClass = (active: boolean) =>
        `relative py-1 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 ${active
            ? "text-white after:content-[''] after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:bg-linear-to-r after:from-transparent after:via-blue-400 after:to-transparent"
            : "text-slate-400 hover:text-slate-100"
        }`;

    const getMobileLinkClass = (active: boolean) =>
        `px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${active
            ? "bg-white/8 text-white"
            : "text-slate-300 hover:bg-white/5 hover:text-white"
        }`;

    return (
        <>
        <header
            className={`sticky top-0 z-50 border-b transition-all duration-300 ${isScrolled || mobileMenuOpen
                    ? "bg-[#0a0d18]/80 backdrop-blur-xl border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.35)]"
                    : "bg-transparent border-transparent"
                }`}
        >
            <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
                <div className="flex h-16 items-center justify-between gap-3 lg:gap-6">
                    {/* Brand Logo */}
                    <BrandLogo variant="full" />

                    {/* Desktop Navigation Links */}
                    <div className="hidden lg:flex items-center gap-5 xl:gap-7 shrink-0">
                        {NAV_ITEMS.map((item) => {
                            const active = item.isActive(pathname, search, hash);
                            return item.isHash ? (
                                <HashLink
                                    key={item.id}
                                    smooth
                                    to={item.to}
                                    className={getDesktopLinkClass(active)}
                                >
                                    {item.label}
                                </HashLink>
                            ) : (
                                <Link
                                    key={item.id}
                                    to={item.to}
                                    className={getDesktopLinkClass(active)}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </div>

                    {/* Right Utility & Action Controls */}
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <Search />
                        <AiAdvisorModal />

                        <span className="hidden sm:block h-4 w-px bg-white/10 mx-1" aria-hidden="true" />

                        {/* Compare Indicator */}
                        <div
                            className="relative flex items-center justify-center size-9 rounded-full text-slate-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                            title="Compare Laptops"
                            aria-label={`Compare laptops (${compareItems.length} selected)`}
                        >
                            <GitCompare className="size-4.5" />
                            {compareItems.length > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 bg-blue-500 text-white text-[10px] font-bold min-w-4 h-4 px-1 flex items-center justify-center rounded-full ring-2 ring-[#070913]">
                                    {compareItems.length}
                                </span>
                            )}
                        </div>

                        {/* Cart Link */}
                        <Link
                            to="/cart"
                            aria-label={`Shopping cart (${cartCount} items)`}
                            title="Cart"
                            className="relative flex items-center justify-center size-9 rounded-full text-slate-300 hover:text-white hover:bg-white/8 transition-colors"
                        >
                            <ShoppingCart className="size-4.5" />
                            {cartCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 bg-blue-500 text-white text-[10px] font-bold min-w-4 h-4 px-1 flex items-center justify-center rounded-full ring-2 ring-[#070913]">
                                    {cartCount}
                                </span>
                            )}
                        </Link>

                        {/* Auth Controls */}
                        {isAuthenticated && user ? (
                            <div className="ml-0.5">
                                <UserMenuDropdown
                                    user={user}
                                    onLogout={() => setIsLogoutDialogOpen(true)}
                                    isLoggingOut={isLoggingOut}
                                />
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                className="ml-0.5 inline-flex items-center justify-center h-9 px-3.5 rounded-full text-xs font-medium text-white bg-white/8 hover:bg-white/14 border border-white/12 transition-colors whitespace-nowrap"
                            >
                                Sign In
                            </Link>
                        )}

                        {/* Mobile Menu Button */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-label="Toggle navigation menu"
                            aria-expanded={mobileMenuOpen}
                            className="lg:hidden flex items-center justify-center size-9 rounded-full text-slate-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                        >
                            {mobileMenuOpen ? <X className="size-4.5" /> : <Menu className="size-4.5" />}
                        </button>
                    </div>
                </div>
            </nav>

            {/* Mobile / Tablet Navigation Drawer */}
            {mobileMenuOpen && (
                <div className="lg:hidden border-t border-white/8 bg-[#0a0d18]/95 backdrop-blur-2xl px-4 py-3">
                    <div className="max-w-7xl mx-auto flex flex-col gap-1">
                        {NAV_ITEMS.map((item) => {
                            const active = item.isActive(pathname, search, hash);
                            return item.isHash ? (
                                <HashLink
                                    key={item.id}
                                    smooth
                                    to={item.to}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={getMobileLinkClass(active)}
                                >
                                    {item.label}
                                </HashLink>
                            ) : (
                                <Link
                                    key={item.id}
                                    to={item.to}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={getMobileLinkClass(active)}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            )}
        </header>

        <LogoutConfirmDialog
            open={isLogoutDialogOpen}
            onOpenChange={setIsLogoutDialogOpen}
            onConfirm={handleConfirmLogout}
            isLoggingOut={isLoggingOut}
            description="Are you sure you want to log out of your account? You will need to log in again to access your profile and orders."
        />
        </>
    );
};

export default Navbar;
