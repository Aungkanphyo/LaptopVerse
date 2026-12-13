import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { GitCompare, Headphones, Menu, PackageCheck, ShoppingCart, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../hooks/redux.hooks";
import { useLogoutMutation } from "../../features/auth/authApiSlice";
import { logout } from "../../features/auth/authSlice";
import { AiAdvisorModal } from "@/features/ai/components/AiAdvisorModal";
import Search from "./Search";
import { UserMenuDropdown } from "./UserMenuDropdown";

const Navbar = () => {
    const { user, isAuthenticated } = useAppSelector((state) => state.auth);
    const { cartItems } = useAppSelector((state) => state.cart);
    const { compareItems } = useAppSelector((state) => state.compare);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const [logoutUser, { isLoading: isLoggingOut }] = useLogoutMutation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);

    const handleLogout = async () => {
        try {
            await logoutUser({}).unwrap();
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            dispatch(logout());
            navigate("/login");
        }
    };

    return (
        <nav className="bg-[#0a0d18]/90 backdrop-blur-xl border-b border-slate-800/80 sticky top-0 z-50 transition-all">
            <div className="max-w-360 mx-auto px-3 sm:px-6 lg:px-8">
                <div className="flex justify-between h-18 sm:h-20 items-center gap-2 sm:gap-4 lg:gap-6">
                    {/* Brand Logo */}
                    <Link to="/" className="flex items-center gap-2 shrink-0">
                        <div className="size-9 sm:size-10 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white text-sm sm:text-base shadow-[0_0_15px_rgba(37,99,235,0.5)]">
                            LV
                        </div>
                        <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                            Laptop<span className="text-blue-500">Verse</span>
                        </span>
                    </Link>

                    {/* Desktop Navigation Links */}
                    <div className="hidden xl:flex items-center gap-5 2xl:gap-7 shrink-0">
                        <HashLink
                            smooth
                            to="/?productType=accessory#explore"
                            className="text-sm font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap flex items-center gap-1.5"
                        >
                            <Headphones className="w-4 h-4 text-purple-400" />
                            Accessories
                        </HashLink>
                        <Link
                            to="/track-order"
                            className="text-sm font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap flex items-center gap-1.5"
                        >
                            <PackageCheck className="w-4 h-4 text-blue-400" />
                            Track Order
                        </Link>
                        <HashLink
                            smooth
                            to="/#buying-guides"
                            className="text-sm font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap"
                        >
                            Buying Guides
                        </HashLink>
                        <HashLink
                            smooth
                            to="/#contact"
                            className="text-sm font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap"
                        >
                            Contact Us
                        </HashLink>
                    </div>

                    {/* Search Input Container (min-w-0 allows shrinking cleanly on zoom) */}
                    <div className="hidden sm:block flex-1 min-w-0 max-w-md">
                        <Search />
                    </div>

                    {/* Right Menu Action Buttons */}
                    <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                        <AiAdvisorModal />

                        {/* Compare Icon */}
                        <div
                            className="relative p-2 hover:bg-slate-800/60 rounded-full transition-colors group cursor-pointer border border-transparent hover:border-slate-700"
                            title="Compare Laptops"
                        >
                            <GitCompare className="size-5 sm:size-6 text-slate-300 group-hover:text-blue-400 transition-colors" />
                            {compareItems.length > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 bg-blue-600 text-white text-[10px] font-bold size-4.5 flex items-center justify-center rounded-full shadow-md">
                                    {compareItems.length}
                                </span>
                            )}
                        </div>

                        {/* Cart Icon */}
                        <Link
                            to="/cart"
                            className="relative p-2 hover:bg-slate-800/60 rounded-full transition-colors group border border-transparent hover:border-slate-700"
                        >
                            <ShoppingCart className="size-5 sm:size-6 text-slate-300 group-hover:text-blue-400 transition-colors" />
                            {cartCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 bg-blue-600 text-white text-[10px] font-bold size-4.5 flex items-center justify-center rounded-full shadow-md">
                                    {cartCount}
                                </span>
                            )}
                        </Link>

                        {/* Auth Controls */}
                        {isAuthenticated && user ? (
                            <UserMenuDropdown
                                user={user}
                                onLogout={handleLogout}
                                isLoggingOut={isLoggingOut}
                            />
                        ) : (
                            <Link
                                to="/login"
                                className="text-xs sm:text-sm font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-slate-700 transition-all whitespace-nowrap"
                            >
                                Sign In
                            </Link>
                        )}

                        {/* Responsive Menu Button (visible below xl / when zoomed in) */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-label="Toggle navigation menu"
                            className="xl:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
                        >
                            {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Collapsible Drawer for Zoomed / Tablet / Mobile Views */}
            {mobileMenuOpen && (
                <div className="xl:hidden border-t border-slate-800/80 bg-[#0a0d18] px-4 py-4 space-y-3">
                    <div className="sm:hidden">
                        <Search />
                    </div>

                    <div className="flex flex-col space-y-1">
                        <HashLink
                            smooth
                            to="/?productType=accessory#explore"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-slate-800/70 hover:text-white transition-colors"
                        >
                            <Headphones className="w-4 h-4 text-purple-400" />
                            Accessories
                        </HashLink>
                        <Link
                            to="/track-order"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-slate-800/70 hover:text-white transition-colors"
                        >
                            <PackageCheck className="w-4 h-4 text-blue-400" />
                            Track Order
                        </Link>
                        <HashLink
                            smooth
                            to="/#buying-guides"
                            onClick={() => setMobileMenuOpen(false)}
                            className="px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-slate-800/70 hover:text-white transition-colors"
                        >
                            Buying Guides
                        </HashLink>
                        <HashLink
                            smooth
                            to="/#contact"
                            onClick={() => setMobileMenuOpen(false)}
                            className="px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:bg-slate-800/70 hover:text-white transition-colors"
                        >
                            Contact Us
                        </HashLink>
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;