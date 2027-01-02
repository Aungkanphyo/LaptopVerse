import { useMemo, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    ChevronDown,
    CreditCard,
    Download,
    FileSpreadsheet,
    Filter,
    Layers,
    Loader2,
    RotateCcw,
    ShieldCheck,
    Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useAppSelector } from "@/hooks/redux.hooks";
import { cn } from "@/lib/utils";
import type {
    PaymentMethodFilter,
    SettlementStatusFilter,
} from "@/types/order.types";
import type {
    OrderStatusFilter,
    PaymentStatusFilter,
} from "@/utils/orderHelpers";
import {
    detectDatePreset,
    formatDateRangeLabel,
    getPresetDateRange,
    toLocalEndOfDayIso,
    toLocalStartOfDayIso,
    type DatePreset,
} from "@/utils/dateFilter";

export type OrderExportScope = "all" | "confirmed";

interface ExportOrdersDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialStartDate?: string;
    initialEndDate?: string;
}

const SCOPE_OPTIONS: ReadonlyArray<{
    value: OrderExportScope;
    label: string;
    description: string;
    icon: typeof Layers;
}> = [
    {
        value: "all",
        label: "All Orders",
        description: "Includes all statuses & payment states",
        icon: Layers,
    },
    {
        value: "confirmed",
        label: "Confirmed Sales",
        description: "Confirmed payments, excludes cancelled",
        icon: ShieldCheck,
    },
];

const ORDER_STATUS_OPTIONS: ReadonlyArray<{
    value: OrderStatusFilter;
    label: string;
}> = [
    { value: "all", label: "All Statuses" },
    { value: "Processing", label: "Processing" },
    { value: "Shipped", label: "Shipped" },
    { value: "Delivered", label: "Delivered" },
    { value: "Cancelled", label: "Cancelled" },
];

const PAYMENT_STATUS_OPTIONS: ReadonlyArray<{
    value: PaymentStatusFilter;
    label: string;
}> = [
    { value: "all", label: "All Payment Statuses" },
    { value: "succeeded", label: "Confirmed / Paid" },
    { value: "pending", label: "Pending Approval" },
    { value: "failed", label: "Rejected / Failed" },
];

const PAYMENT_METHOD_OPTIONS: ReadonlyArray<{
    value: PaymentMethodFilter;
    label: string;
}> = [
    { value: "all", label: "All Methods" },
    { value: "online", label: "Online Transfer" },
    { value: "cod", label: "Cash on Delivery (COD)" },
];

const SETTLEMENT_STATUS_OPTIONS: ReadonlyArray<{
    value: SettlementStatusFilter;
    label: string;
}> = [
    { value: "all", label: "All Cash Statuses" },
    { value: "received", label: "Cash Received" },
    { value: "pending", label: "Pending COD" },
];

const DATE_PRESETS: ReadonlyArray<{
    value: Exclude<DatePreset, "custom">;
    label: string;
}> = [
    { value: "all", label: "All Time" },
    { value: "today", label: "Today" },
    { value: "7d", label: "Last 7 Days" },
    { value: "month", label: "This Month" },
];

const SELECT_BASE_CLASS =
    "h-10 w-full appearance-none rounded-xl border border-slate-800 bg-[#070913] pl-9 pr-8 text-xs font-medium text-slate-100 transition-colors hover:border-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer";

const ExportOrdersDialog = ({
    open,
    onOpenChange,
    initialStartDate = "",
    initialEndDate = "",
}: ExportOrdersDialogProps) => {
    const accessToken = useAppSelector((s) => s.auth.accessToken);

    const [scope, setScope] = useState<OrderExportScope>("all");
    const [status, setStatus] = useState<OrderStatusFilter>("all");
    const [paymentStatus, setPaymentStatus] = useState<PaymentStatusFilter>("all");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethodFilter>("all");
    const [settlementStatus, setSettlementStatus] = useState<SettlementStatusFilter>("all");
    const [startDate, setStartDate] = useState(initialStartDate);
    const [endDate, setEndDate] = useState(initialEndDate);
    const [isExporting, setIsExporting] = useState(false);

    const activeDatePreset = detectDatePreset(startDate, endDate);

    // Cash settlement status only makes sense for active, confirmed orders
    const isSettlementDisabled =
        status === "Cancelled" ||
        paymentStatus === "pending" ||
        paymentStatus === "failed";

    const isPaymentStatusLocked = scope === "confirmed";

    const hasCustomFilters =
        scope !== "all" ||
        status !== "all" ||
        paymentStatus !== "all" ||
        paymentMethod !== "all" ||
        settlementStatus !== "all" ||
        Boolean(startDate) ||
        Boolean(endDate);

    const handleScopeChange = (nextScope: OrderExportScope) => {
        setScope(nextScope);
        if (nextScope === "confirmed") {
            if (status === "Cancelled") {
                setStatus("all");
            }
            setPaymentStatus("succeeded");
        } else if (paymentStatus === "succeeded") {
            setPaymentStatus("all");
        }
    };

    const handleStatusChange = (nextStatus: OrderStatusFilter) => {
        setStatus(nextStatus);
        if (nextStatus === "Cancelled") {
            setSettlementStatus("all");
        }
    };

    const handlePaymentStatusChange = (nextPaymentStatus: PaymentStatusFilter) => {
        setPaymentStatus(nextPaymentStatus);
        if (nextPaymentStatus === "pending" || nextPaymentStatus === "failed") {
            setSettlementStatus("all");
        }
    };

    const handleDatePresetClick = (preset: Exclude<DatePreset, "custom">) => {
        const range = getPresetDateRange(preset);
        setStartDate(range.startDate);
        setEndDate(range.endDate);
    };

    const handleReset = () => {
        setScope("all");
        setStatus("all");
        setPaymentStatus("all");
        setPaymentMethod("all");
        setSettlementStatus("all");
        setStartDate("");
        setEndDate("");
    };

    const exportSummary = useMemo(() => {
        const parts: string[] = [
            scope === "confirmed" ? "Confirmed Sales" : "All Orders",
        ];

        if (status !== "all") {
            parts.push(`Status: ${status}`);
        } else if (scope === "confirmed") {
            parts.push("Active Statuses");
        }

        if (scope === "all" && paymentStatus !== "all") {
            const label =
                PAYMENT_STATUS_OPTIONS.find((opt) => opt.value === paymentStatus)?.label ??
                paymentStatus;
            parts.push(label);
        }

        if (paymentMethod !== "all") {
            parts.push(paymentMethod === "cod" ? "COD Only" : "Online Transfer");
        }

        if (settlementStatus !== "all") {
            parts.push(
                settlementStatus === "received" ? "Cash Received" : "Pending COD"
            );
        }

        const rangeLabel = formatDateRangeLabel(startDate, endDate);
        parts.push(rangeLabel ?? "All Time");

        return parts.join(" • ");
    }, [scope, status, paymentStatus, paymentMethod, settlementStatus, startDate, endDate]);

    const handleExport = async () => {
        if (startDate && endDate && startDate > endDate) {
            toast.error("Start date cannot be after end date");
            return;
        }

        try {
            setIsExporting(true);
            const baseUrl =
                import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1";
            const params = new URLSearchParams();

            params.set("scope", scope);
            if (status !== "all") params.set("status", status);
            if (scope === "all" && paymentStatus !== "all") {
                params.set("paymentStatus", paymentStatus);
            }
            if (paymentMethod !== "all") params.set("paymentMethod", paymentMethod);
            if (!isSettlementDisabled && settlementStatus !== "all") {
                params.set("settlementStatus", settlementStatus);
            }

            const startIso = startDate ? toLocalStartOfDayIso(startDate) : undefined;
            const endIso = endDate ? toLocalEndOfDayIso(endDate) : undefined;
            if (startIso) params.set("startDate", startIso);
            if (endIso) params.set("endDate", endIso);

            const url = `${baseUrl}/admin/analytics/export-orders?${params.toString()}`;

            const headers: Record<string, string> = {};
            if (accessToken) {
                headers.authorization = `Bearer ${accessToken}`;
            }

            const response = await fetch(url, {
                method: "GET",
                credentials: "include",
                headers,
            });

            if (!response.ok) {
                let errorMessage = "Failed to export order report";
                try {
                    const data = (await response.json()) as { message?: string };
                    if (data?.message) errorMessage = data.message;
                } catch {
                    // Response body was not JSON
                }
                throw new Error(errorMessage);
            }

            const blob = await response.blob();
            const downloadUrl = URL.createObjectURL(blob);
            try {
                const link = document.createElement("a");
                link.href = downloadUrl;
                const dateSuffix = new Date().toISOString().slice(0, 10);
                const statusSlug =
                    status === "all" ? "all-statuses" : status.toLowerCase();
                link.download = `order_report_${scope}_${statusSlug}_${dateSuffix}.xlsx`;
                document.body.appendChild(link);
                link.click();
                link.remove();
            } finally {
                URL.revokeObjectURL(downloadUrl);
            }

            toast.success("Order report exported successfully");
            onOpenChange(false);
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Failed to export order report";
            toast.error(message);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-[#0e1322] border-slate-800 text-slate-100 sm:max-w-lg rounded-2xl shadow-2xl">
                <DialogHeader>
                    <div className="flex items-start justify-between gap-3 pr-6">
                        <div>
                            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                                <FileSpreadsheet className="size-5 text-emerald-400" />
                                Export Orders (Excel)
                            </DialogTitle>
                            <DialogDescription className="text-slate-400 text-sm mt-1">
                                Filter orders by scope, delivery status, payment, and date range to download a formatted Excel (.xlsx) report.
                            </DialogDescription>
                        </div>
                        {hasCustomFilters && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleReset}
                                disabled={isExporting}
                                className="h-8 px-2.5 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg gap-1 shrink-0 cursor-pointer"
                            >
                                <RotateCcw className="size-3.5" />
                                Reset
                            </Button>
                        )}
                    </div>
                </DialogHeader>

                <div className="space-y-4 py-1">
                    {/* Report Scope Selector */}
                    <div className="space-y-2">
                        <Label className="text-xs font-semibold text-slate-300">
                            Report Scope
                        </Label>
                        <div
                            role="radiogroup"
                            aria-label="Export report scope"
                            className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                        >
                            {SCOPE_OPTIONS.map(({ value, label, description, icon: Icon }) => {
                                const isActive = scope === value;
                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        role="radio"
                                        aria-checked={isActive}
                                        disabled={isExporting}
                                        onClick={() => handleScopeChange(value)}
                                        className={cn(
                                            "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer",
                                            isActive
                                                ? "border-blue-500/70 bg-blue-500/10 text-white shadow-[0_0_12px_rgba(37,99,235,0.15)]"
                                                : "border-slate-800 bg-[#070913] text-slate-300 hover:border-slate-700 hover:text-white"
                                        )}
                                    >
                                        <Icon
                                            className={cn(
                                                "size-4 mt-0.5 shrink-0",
                                                isActive ? "text-blue-400" : "text-slate-500"
                                            )}
                                        />
                                        <div className="min-w-0">
                                            <div className="text-xs font-semibold leading-tight">
                                                {label}
                                            </div>
                                            <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                                                {description}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Status & Payment Filters */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Order Status */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="export-order-status"
                                className="text-xs font-semibold text-slate-300"
                            >
                                Order Status
                            </Label>
                            <div className="relative">
                                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                                <select
                                    id="export-order-status"
                                    value={status}
                                    disabled={isExporting}
                                    onChange={(e) =>
                                        handleStatusChange(e.target.value as OrderStatusFilter)
                                    }
                                    className={SELECT_BASE_CLASS}
                                >
                                    {ORDER_STATUS_OPTIONS.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                            disabled={
                                                scope === "confirmed" &&
                                                opt.value === "Cancelled"
                                            }
                                            className="bg-slate-950 text-slate-100"
                                        >
                                            {opt.label}
                                            {scope === "confirmed" && opt.value === "Cancelled"
                                                ? " (All Orders only)"
                                                : ""}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Payment Status */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="export-payment-status"
                                className="text-xs font-semibold text-slate-300"
                            >
                                Payment Status
                            </Label>
                            <div className="relative">
                                <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                                <select
                                    id="export-payment-status"
                                    value={isPaymentStatusLocked ? "succeeded" : paymentStatus}
                                    disabled={isExporting || isPaymentStatusLocked}
                                    onChange={(e) =>
                                        handlePaymentStatusChange(
                                            e.target.value as PaymentStatusFilter
                                        )
                                    }
                                    className={SELECT_BASE_CLASS}
                                >
                                    {PAYMENT_STATUS_OPTIONS.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                            className="bg-slate-950 text-slate-100"
                                        >
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Payment Method */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="export-payment-method"
                                className="text-xs font-semibold text-slate-300"
                            >
                                Payment Method
                            </Label>
                            <div className="relative">
                                <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                                <select
                                    id="export-payment-method"
                                    value={paymentMethod}
                                    disabled={isExporting}
                                    onChange={(e) =>
                                        setPaymentMethod(
                                            e.target.value as PaymentMethodFilter
                                        )
                                    }
                                    className={SELECT_BASE_CLASS}
                                >
                                    {PAYMENT_METHOD_OPTIONS.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                            className="bg-slate-950 text-slate-100"
                                        >
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Cash Settlement Status */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="export-settlement-status"
                                className="text-xs font-semibold text-slate-300"
                            >
                                Cash Settlement
                            </Label>
                            <div className="relative">
                                <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                                <select
                                    id="export-settlement-status"
                                    value={isSettlementDisabled ? "all" : settlementStatus}
                                    disabled={isExporting || isSettlementDisabled}
                                    onChange={(e) =>
                                        setSettlementStatus(
                                            e.target.value as SettlementStatusFilter
                                        )
                                    }
                                    className={SELECT_BASE_CLASS}
                                >
                                    {SETTLEMENT_STATUS_OPTIONS.map((opt) => (
                                        <option
                                            key={opt.value}
                                            value={opt.value}
                                            className="bg-slate-950 text-slate-100"
                                        >
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                            </div>
                        </div>
                    </div>

                    {/* Date Range Presets + Custom Date Inputs */}
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Label className="text-xs font-semibold text-slate-300">
                                Date Range (optional)
                            </Label>
                            <div className="inline-flex items-center gap-1 rounded-lg bg-[#070913] border border-slate-800 p-0.5">
                                {DATE_PRESETS.map((preset) => {
                                    const isActive = activeDatePreset === preset.value;
                                    return (
                                        <button
                                            key={preset.value}
                                            type="button"
                                            disabled={isExporting}
                                            onClick={() => handleDatePresetClick(preset.value)}
                                            className={cn(
                                                "px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer",
                                                isActive
                                                    ? "bg-blue-600 text-white"
                                                    : "text-slate-400 hover:text-white"
                                            )}
                                        >
                                            {preset.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label
                                    htmlFor="export-start-date"
                                    className="text-[11px] text-slate-400"
                                >
                                    From
                                </Label>
                                <Input
                                    id="export-start-date"
                                    type="date"
                                    value={startDate}
                                    disabled={isExporting}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="bg-[#070913] border-slate-800 text-slate-100 scheme-dark"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label
                                    htmlFor="export-end-date"
                                    className="text-[11px] text-slate-400"
                                >
                                    To
                                </Label>
                                <Input
                                    id="export-end-date"
                                    type="date"
                                    value={endDate}
                                    disabled={isExporting}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="bg-[#070913] border-slate-800 text-slate-100 scheme-dark"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Active Selection Summary */}
                    <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 px-3.5 py-2.5 text-xs text-slate-300">
                        <span className="font-semibold text-slate-400 mr-1.5">
                            Exporting:
                        </span>
                        <span>{exportSummary}</span>
                    </div>
                </div>

                <DialogFooter className="mt-2 flex flex-col-reverse sm:flex-row gap-2 bg-transparent border-t-0 p-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isExporting}
                        className="w-full sm:w-1/2 border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:text-white rounded-xl cursor-pointer"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleExport}
                        disabled={isExporting}
                        className="w-full sm:w-1/2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl cursor-pointer"
                    >
                        {isExporting ? (
                            <>
                                <Loader2 className="mr-2 size-4 animate-spin" />
                                Exporting...
                            </>
                        ) : (
                            <>
                                <Download className="mr-2 size-4" />
                                Download Excel
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default ExportOrdersDialog;
