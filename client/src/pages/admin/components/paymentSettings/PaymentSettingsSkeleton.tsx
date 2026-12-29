import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const PaymentSettingsSkeleton = () => {
    return (
        <div className="space-y-8">
            {/* Header skeleton */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                    <Skeleton className="h-9 w-64 bg-slate-800" />
                    <Skeleton className="h-4 w-96 max-w-full bg-slate-800/70" />
                </div>
                <Skeleton className="h-12 w-56 rounded-2xl bg-slate-800" />
            </div>

            {/* Stats strip skeleton */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, idx) => (
                    <Card
                        key={idx}
                        className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0"
                    >
                        <CardContent className="p-5 flex items-center gap-4">
                            <Skeleton className="size-11 rounded-xl bg-slate-800" />
                            <div className="space-y-2 flex-1">
                                <Skeleton className="h-3 w-24 bg-slate-800" />
                                <Skeleton className="h-6 w-28 bg-slate-800" />
                                <Skeleton className="h-2.5 w-32 bg-slate-800/70" />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* 2-Column split skeleton */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-7 space-y-6">
                    <Card className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0">
                        <CardContent className="p-6 space-y-4">
                            <Skeleton className="h-5 w-44 bg-slate-800" />
                            <Skeleton className="h-28 w-full rounded-xl bg-slate-800/70" />
                        </CardContent>
                    </Card>

                    <Card className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0">
                        <CardContent className="p-6 space-y-4">
                            <div className="flex justify-between items-center">
                                <Skeleton className="h-5 w-40 bg-slate-800" />
                                <Skeleton className="h-9 w-32 rounded-xl bg-slate-800" />
                            </div>
                            <Skeleton className="h-24 w-full rounded-xl bg-slate-800/70" />
                            <Skeleton className="h-24 w-full rounded-xl bg-slate-800/70" />
                        </CardContent>
                    </Card>
                </div>

                <div className="xl:col-span-5">
                    <Card className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0">
                        <CardContent className="p-6 space-y-4">
                            <Skeleton className="h-5 w-44 bg-slate-800" />
                            <Skeleton className="h-72 w-full rounded-xl bg-slate-800/70" />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
};
