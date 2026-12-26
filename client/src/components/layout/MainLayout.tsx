import { Outlet, useLocation } from "react-router-dom"
import Navbar from "./Navbar"
import { useAppDispatch, useAppSelector } from "@/hooks/redux.hooks";
import { useEffect } from "react";
import { initializeCart } from "@/features/cart/cartSlice";
import { useAuthBootstrap } from "@/hooks/useAuthBootstrap";
import CompareBar from "@/features/compare/components/CompareBar";
import FloatingChatWidget from "@/features/chat/components/FloatingChatWidget";
import OAuthHandler from "../common/OAuthHandler";

const HIDE_NAVBAR_ROUTES = ["/login", "/register", "/verify-email"];
const MainLayout = () => {
    const dispatch = useAppDispatch();
    const { user, isAuthenticated } = useAppSelector((state) => state.auth);
    const { pathname } = useLocation();
    const shouldHideNavbar = HIDE_NAVBAR_ROUTES.includes(pathname);

    useAuthBootstrap();

    useEffect(() => {
        if (isAuthenticated && user) {
            dispatch(initializeCart(user._id));
        } else {
            dispatch(initializeCart(undefined));
        }
    }, [isAuthenticated, user, dispatch]);
    return (
        <div className="min-h-screen flex flex-col bg-[#070913] text-slate-100 font-sans antialiased selection:bg-blue-600 selection:text-white"> 
            <OAuthHandler />
            {!shouldHideNavbar && <Navbar />}
            <main className="grow">
                <Outlet />
            </main>
            <CompareBar />

            <FloatingChatWidget />

            <footer className="bg-[#0a0d18] border-t border-slate-800/80 py-8 text-center text-xs font-medium text-slate-500">
                <div className="max-w-7xl mx-auto px-4 space-y-1">
                    <p>&copy; {new Date().getFullYear()} ApexNode Technologies. All rights reserved.</p>
                    <p className="text-[11px] text-slate-600">
                        LaptopVerse is a product of <span className="text-slate-400 font-semibold">ApexNode</span>.
                    </p>
                </div>
            </footer>
        </div>
    );
};

export default MainLayout
