import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Edit, Headphones, Laptop, Loader2, Power } from 'lucide-react';
import { format } from 'date-fns';
import type { ICategoryItem } from '@/types/product.types';

interface CategoryTableRowProps {
    category: ICategoryItem;
    isToggling: boolean;
    onEdit: (category: ICategoryItem) => void;
    onToggleStatus: (id: string) => void;
}

export const CategoryTableRow = ({
    category,
    isToggling,
    onEdit,
    onToggleStatus,
}: CategoryTableRowProps) => {
    const isAccessory = category.productType === 'accessory';
    const createdAt = category.createdAt ? new Date(category.createdAt) : null;

    return (
        <tr className="hover:bg-slate-800/30 transition-colors">
            {/* Category Name */}
            <td className="px-6 py-4 whitespace-nowrap">
                <p className="text-sm font-bold text-white">{category.name}</p>
                {createdAt && !Number.isNaN(createdAt.getTime()) && (
                    <p className="text-[11px] text-slate-500">
                        Added {format(createdAt, 'MMM dd, yyyy')}
                    </p>
                )}
            </td>

            {/* Type */}
            <td className="px-6 py-4 whitespace-nowrap">
                {isAccessory ? (
                    <Badge className="bg-purple-500/10 text-purple-300 border border-purple-500/30 text-[11px] gap-1.5 shadow-none">
                        <Headphones className="size-3" />
                        Accessory
                    </Badge>
                ) : (
                    <Badge className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 text-[11px] gap-1.5 shadow-none">
                        <Laptop className="size-3" />
                        Laptop
                    </Badge>
                )}
            </td>

            {/* Description */}
            <td className="px-6 py-4">
                <p className="text-sm text-slate-300 max-w-md truncate">
                    {category.description || <span className="text-slate-500">—</span>}
                </p>
            </td>

            {/* Status */}
            <td className="px-6 py-4 whitespace-nowrap">
                {category.isActive ? (
                    <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] gap-1.5 shadow-none">
                        <span className="size-1.5 rounded-full bg-emerald-400" />
                        Active
                    </Badge>
                ) : (
                    <Badge className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[11px] gap-1.5 shadow-none">
                        <span className="size-1.5 rounded-full bg-rose-400" />
                        Inactive
                    </Badge>
                )}
            </td>

            {/* Actions */}
            <td className="px-6 py-4 text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onEdit(category)}
                        className="h-8 px-3 rounded-xl border-slate-700 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white text-xs cursor-pointer"
                    >
                        <Edit className="size-3.5 mr-1.5" />
                        Edit
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onToggleStatus(category._id)}
                        disabled={isToggling}
                        className={`h-8 px-3 rounded-xl text-xs cursor-pointer ${
                            category.isActive
                                ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200'
                                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 hover:text-emerald-200'
                        }`}
                    >
                        {isToggling ? (
                            <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                        ) : (
                            <Power className="size-3.5 mr-1.5" />
                        )}
                        {category.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                </div>
            </td>
        </tr>
    );
};

export const CategoryTableSkeleton = ({ rows = 6 }: { rows?: number }) => (
    <>
        {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
                <td className="px-6 py-4">
                    <div className="space-y-1.5">
                        <Skeleton className="h-4 w-28 bg-slate-800" />
                        <Skeleton className="h-3 w-20 bg-slate-800/70" />
                    </div>
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-6 w-24 rounded-full bg-slate-800" />
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-4 w-56 bg-slate-800" />
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-6 w-20 rounded-full bg-slate-800" />
                </td>
                <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-2">
                        <Skeleton className="h-8 w-16 rounded-xl bg-slate-800" />
                        <Skeleton className="h-8 w-24 rounded-xl bg-slate-800" />
                    </div>
                </td>
            </tr>
        ))}
    </>
);
