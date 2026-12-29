import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { FileText } from "lucide-react";
import { MAX_INSTRUCTIONS_LENGTH } from "./paymentSettings.utils";

interface InstructionsCardProps {
    value: string;
    onChange: (value: string) => void;
}

export const InstructionsCard = ({ value, onChange }: InstructionsCardProps) => {
    const length = value.length;
    const isEmpty = value.trim().length === 0;
    const isNearLimit = length > MAX_INSTRUCTIONS_LENGTH * 0.85;
    const isOverLimit = length > MAX_INSTRUCTIONS_LENGTH;

    return (
        <Card className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0 shadow-lg">
            <CardContent className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <div className="size-10 shrink-0 rounded-xl border border-slate-700/80 bg-slate-800/60 text-slate-300 flex items-center justify-center">
                            <FileText className="size-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-base font-bold text-white tracking-tight">
                                    Customer Instructions
                                </h2>
                                <span className="rounded-md border border-slate-700/80 bg-slate-800/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                    Checkout Notice
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Shown above your payment accounts during checkout. Keep it concise and clear.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <Textarea
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        rows={4}
                        maxLength={MAX_INSTRUCTIONS_LENGTH + 50}
                        placeholder="Example: Transfer the exact order total to any account below, then upload your transaction slip to complete your order."
                        className={cn(
                            "min-h-28 resize-y rounded-xl border bg-[#070913] px-4 py-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus-visible:ring-1",
                            isEmpty || isOverLimit
                                ? "border-rose-500/60 focus-visible:ring-rose-500/40"
                                : "border-slate-800 focus-visible:border-blue-500/60 focus-visible:ring-blue-500/30"
                        )}
                    />

                    <div className="flex items-center justify-between text-xs">
                        {isEmpty ? (
                            <span className="text-rose-400 font-medium">
                                Instructions are required so customers know how to transfer.
                            </span>
                        ) : (
                            <span className="text-slate-500">
                                Updates appear immediately in the live checkout preview.
                            </span>
                        )}

                        <span
                            className={cn(
                                "font-mono tabular-nums",
                                isOverLimit
                                    ? "text-rose-400 font-semibold"
                                    : isNearLimit
                                      ? "text-amber-400"
                                      : "text-slate-500"
                            )}
                        >
                            {length} / {MAX_INSTRUCTIONS_LENGTH}
                        </span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
