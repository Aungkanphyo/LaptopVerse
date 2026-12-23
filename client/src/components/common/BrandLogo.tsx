import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
    variant?: "full" | "compact" | "icon";
    to?: string;
    className?: string;
}

export const BrandLogo = ({
    variant = "full",
    to = "/",
    className,
}: BrandLogoProps) => {
    if (variant === "icon") {
        return (
            <Link
                to={to}
                aria-label="LaptopVerse by ApexNode"
                className={cn("inline-flex items-center justify-center shrink-0", className)}
            >
                <img
                    src="/apexnode-icon.svg"
                    alt="ApexNode"
                    width={28}
                    height={28}
                    className="size-7 object-contain"
                />
            </Link>
        );
    }

    if (variant === "compact") {
        return (
            <Link
                to={to}
                aria-label="LaptopVerse by ApexNode"
                className={cn("inline-flex items-center gap-2.5 shrink-0 group", className)}
            >
                <img
                    src="/apexnode-icon.svg"
                    alt="ApexNode"
                    width={28}
                    height={28}
                    className="size-7 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
                />
                <div className="flex flex-col leading-none">
                    <span className="text-[15px] font-bold tracking-tight text-white">
                        Laptop<span className="text-blue-400">Verse</span>
                    </span>
                    <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-slate-500 mt-1">
                        by ApexNode
                    </span>
                </div>
            </Link>
        );
    }

    return (
        <Link
            to={to}
            aria-label="LaptopVerse by ApexNode"
            className={cn("inline-flex items-center gap-2.5 shrink-0 group", className)}
        >
            {/* Full ApexNode lockup on tablet/desktop */}
            <img
                src="/ApexNode.svg"
                alt="ApexNode Technologies"
                width={105}
                height={28}
                className="hidden sm:block h-7 w-auto object-contain shrink-0 opacity-95 group-hover:opacity-100 transition-opacity"
            />

            {/* Square icon mark on narrow mobile screens */}
            <img
                src="/apexnode-icon.svg"
                alt="ApexNode"
                width={28}
                height={28}
                className="sm:hidden size-7 object-contain shrink-0"
            />

            <span
                className="hidden sm:block h-5 w-px bg-white/15 shrink-0"
                aria-hidden="true"
            />

            <span className="text-[15px] sm:text-[16px] font-bold tracking-tight text-white whitespace-nowrap">
                Laptop<span className="text-blue-400">Verse</span>
            </span>
        </Link>
    );
};
