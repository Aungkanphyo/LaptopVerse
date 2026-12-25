import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, LayoutDashboard, LogOut, User as UserIcon } from "lucide-react";
import type { IUser } from "@/types/auth.types";

interface UserMenuDropdownProps {
    user: IUser;
    onLogout: () => void;
    isLoggingOut?: boolean;
}

export const UserMenuDropdown = ({
    user,
    onLogout,
    isLoggingOut = false,
}: UserMenuDropdownProps) => {
    const [open, setOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const isAdminOrManager = user.role === "admin" || user.role === "manager";
    const firstName = user.fullName.split(" ")[0];

    useEffect(() => {
        if (!open) return;

        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    return (
        <div className="relative" ref={menuRef}>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="menu"
                className="flex items-center gap-2 p-1 pr-2 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 transition-colors cursor-pointer"
            >
                <div className="size-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-bold text-sm overflow-hidden shrink-0">
                    {user.avatar?.url ? (
                        <img
                            src={user.avatar.url}
                            alt={user.fullName}
                            className="size-full object-cover"
                        />
                    ) : (
                        user.fullName.charAt(0).toUpperCase()
                    )}
                </div>
                <span className="hidden 2xl:inline text-sm font-medium text-slate-200 max-w-24 truncate">
                    {firstName}
                </span>
                <ChevronDown
                    className={`size-4 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""
                        }`}
                />
            </button>

            {open && (
                <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#0e1322] border border-slate-800 shadow-2xl overflow-hidden z-50"
                >
                    {/* User Info Header */}
                    <div className="px-4 py-3 border-b border-slate-800/80 bg-slate-900/40">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-white truncate">
                                {user.fullName}
                            </p>
                            {isAdminOrManager && (
                                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30 shrink-0">
                                    {user.role}
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-slate-400 truncate mt-0.5">{user.email}</p>
                    </div>

                    {/* Menu Links */}
                    <div className="p-1.5 space-y-0.5">
                        {!isAdminOrManager ? (
                            <Link
                                to="/profile"
                                role="menuitem"
                                onClick={() => setOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-200 hover:bg-slate-800/80 hover:text-white transition-colors"
                            >
                                <UserIcon className="size-4 text-slate-400" />
                                <span>My Profile</span>
                            </Link>
                        ) : (
                            <Link
                                to="/admin/products"
                                role="menuitem"
                                onClick={() => setOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-200 hover:bg-slate-800/80 hover:text-white transition-colors"
                            >
                                <LayoutDashboard className="size-4 text-blue-400" />
                                <span>Admin Dashboard</span>
                            </Link>
                        )}
                    </div>

                    {/* Logout */}
                    <div className="p-1.5 border-t border-slate-800/80">
                        <button
                            type="button"
                            role="menuitem"
                            disabled={isLoggingOut}
                            onClick={() => {
                                setOpen(false);
                                onLogout();
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <LogOut className="size-4" />
                            <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};