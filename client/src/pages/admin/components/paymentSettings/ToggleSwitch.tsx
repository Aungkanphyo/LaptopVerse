import { cn } from "@/lib/utils";

interface ToggleSwitchProps {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
    disabled?: boolean;
    size?: "sm" | "md";
}

export const ToggleSwitch = ({
    checked,
    onChange,
    label,
    disabled = false,
    size = "md",
}: ToggleSwitchProps) => {
    const isSmall = size === "sm";

    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={cn(
                "relative inline-flex shrink-0 items-center rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e1322] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
                isSmall ? "h-6 w-10" : "h-7 w-12",
                checked
                    ? "border-emerald-500/50 bg-emerald-500/25 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                    : "border-slate-700 bg-slate-800/80"
            )}
        >
            <span
                className={cn(
                    "pointer-events-none inline-block rounded-full shadow-sm transition-transform duration-200",
                    isSmall ? "size-4" : "size-5",
                    checked
                        ? cn(
                              "bg-emerald-400",
                              isSmall ? "translate-x-5" : "translate-x-6"
                          )
                        : "translate-x-0.5 bg-slate-400"
                )}
            />
        </button>
    );
};
