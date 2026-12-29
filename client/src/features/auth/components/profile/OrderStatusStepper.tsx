import { CheckCircle2, Clock, PackageCheck, Truck, XCircle } from "lucide-react";
import { format } from "date-fns";
import type { OrderStatus } from "@/types/order.types";

interface OrderStatusStepperProps {
    status: OrderStatus;
    cancellationReason?: string;
    deliveredAt?: string;
}

const STEPS: Array<{
    key: Exclude<OrderStatus, "Cancelled">;
    label: string;
    icon: typeof Clock;
}> = [
    { key: "Processing", label: "Processing", icon: Clock },
    { key: "Shipped", label: "Shipped", icon: Truck },
    { key: "Delivered", label: "Delivered", icon: PackageCheck },
];

const getStepIndex = (status: OrderStatus): number => {
    switch (status) {
        case "Processing":
            return 0;
        case "Shipped":
            return 1;
        case "Delivered":
            return 2;
        default:
            return -1;
    }
};

export const OrderStatusStepper = ({
    status,
    cancellationReason,
    deliveredAt,
}: OrderStatusStepperProps) => {
    if (status === "Cancelled") {
        return (
            <div className="rounded-xl bg-rose-500/8 border border-rose-500/20 px-4 py-3 flex items-start gap-3">
                <XCircle className="size-4.5 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                    <p className="font-semibold text-rose-300">Order Cancelled</p>
                    {cancellationReason && (
                        <p className="text-rose-200/80 mt-0.5">{cancellationReason}</p>
                    )}
                </div>
            </div>
        );
    }

    const activeIndex = getStepIndex(status);

    return (
        <div className="rounded-xl bg-[#0b1020]/80 border border-slate-800/70 px-4 py-3.5">
            <div className="grid grid-cols-3 gap-2 relative">
                {/* Connecting Track */}
                <div className="hidden sm:block absolute top-3.5 left-[16.66%] right-[16.66%] h-0.5 bg-slate-800">
                    <div
                        className="h-full bg-linear-to-r from-blue-500 to-emerald-400 transition-all duration-500"
                        style={{
                            width: activeIndex === 0 ? "0%" : activeIndex === 1 ? "50%" : "100%",
                        }}
                    />
                </div>

                {STEPS.map((step, idx) => {
                    const isCompleted = idx < activeIndex || (idx === 2 && activeIndex === 2);
                    const isCurrent = idx === activeIndex && activeIndex !== 2;
                    const Icon = isCompleted ? CheckCircle2 : step.icon;

                    return (
                        <div
                            key={step.key}
                            className="relative z-10 flex flex-col items-center text-center gap-1.5"
                        >
                            <div
                                className={`size-7 rounded-full flex items-center justify-center border transition-all ${
                                    isCompleted
                                        ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-400"
                                        : isCurrent
                                        ? "bg-blue-500/20 border-blue-400 text-blue-300 ring-4 ring-blue-500/10"
                                        : "bg-slate-900 border-slate-700 text-slate-500"
                                }`}
                            >
                                <Icon className="size-3.5" />
                            </div>
                            <span
                                className={`text-[11px] font-semibold ${
                                    isCompleted
                                        ? "text-emerald-300"
                                        : isCurrent
                                        ? "text-blue-300"
                                        : "text-slate-500"
                                }`}
                            >
                                {step.label}
                            </span>
                            {step.key === "Delivered" && status === "Delivered" && deliveredAt && (
                                <span className="text-[10px] text-slate-400">
                                    {format(new Date(deliveredAt), "MMM d, yyyy")}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
