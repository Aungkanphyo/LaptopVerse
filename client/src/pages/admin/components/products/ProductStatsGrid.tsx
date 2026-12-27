import type { LucideIcon } from 'lucide-react';
import { Package, AlertTriangle, Laptop, Headphones } from 'lucide-react';
import type { IProductStats } from '@/types/product.types';
import { cn } from '@/lib/utils';

export type ProductStatCardId = 'total' | 'laptop' | 'accessory' | 'out_of_stock';

interface ProductStatsGridProps {
    stats?: IProductStats;
    activeCard: ProductStatCardId | null;
    onSelectCard: (cardId: ProductStatCardId) => void;
}

interface StatCardConfig {
    id: ProductStatCardId;
    label: string;
    value: number;
    subtext: string;
    icon: LucideIcon;
    iconColor: string;
    iconBg: string;
    activeSurface: string;
    hoverSurface: string;
    badgeClass: string;
}

const ProductStatsGrid = ({
    stats,
    activeCard,
    onSelectCard,
}: ProductStatsGridProps) => {
    const outOfStockCount = stats?.outOfStock ?? 0;
    const isOutOfStockActive = activeCard === 'out_of_stock';

    const outOfStockSubtext = isOutOfStockActive
        ? 'Showing out of stock · Click to reset'
        : outOfStockCount > 0
          ? 'Needs restock · Click to view'
          : 'All products in stock';

    const statItems: StatCardConfig[] = [
        {
            id: 'total',
            label: 'Total Products',
            value: stats?.totalProducts ?? 0,
            subtext: `${stats?.inStock ?? 0} in stock`,
            icon: Package,
            iconColor: 'text-blue-400',
            iconBg: 'bg-blue-500/10 border-blue-500/20',
            activeSurface:
                'border-blue-500/60 ring-1 ring-blue-500/30 bg-linear-to-br from-blue-500/12 via-[#0e1322] to-[#0e1322]',
            hoverSurface: 'hover:border-blue-500/40 hover:bg-[#12182b]',
            badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
        },
        {
            id: 'laptop',
            label: 'Laptops',
            value: stats?.laptopCount ?? 0,
            subtext: 'Main devices',
            icon: Laptop,
            iconColor: 'text-indigo-400',
            iconBg: 'bg-indigo-500/10 border-indigo-500/20',
            activeSurface:
                'border-indigo-500/60 ring-1 ring-indigo-500/30 bg-linear-to-br from-indigo-500/12 via-[#0e1322] to-[#0e1322]',
            hoverSurface: 'hover:border-indigo-500/40 hover:bg-[#12182b]',
            badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
        },
        {
            id: 'accessory',
            label: 'Accessories',
            value: stats?.accessoryCount ?? 0,
            subtext: 'Peripherals & gear',
            icon: Headphones,
            iconColor: 'text-purple-400',
            iconBg: 'bg-purple-500/10 border-purple-500/20',
            activeSurface:
                'border-purple-500/60 ring-1 ring-purple-500/30 bg-linear-to-br from-purple-500/12 via-[#0e1322] to-[#0e1322]',
            hoverSurface: 'hover:border-purple-500/40 hover:bg-[#12182b]',
            badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
        },
        {
            id: 'out_of_stock',
            label: 'Out of Stock',
            value: outOfStockCount,
            subtext: outOfStockSubtext,
            icon: AlertTriangle,
            iconColor: 'text-rose-400',
            iconBg: 'bg-rose-500/10 border-rose-500/20',
            activeSurface:
                'border-rose-500/60 ring-1 ring-rose-500/30 bg-linear-to-br from-rose-500/15 via-[#0e1322] to-[#0e1322]',
            hoverSurface: 'hover:border-rose-500/50 hover:bg-[#161224]',
            badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {statItems.map((stat) => {
                const isActive = activeCard === stat.id;
                const Icon = stat.icon;

                return (
                    <button
                        key={stat.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onSelectCard(stat.id)}
                        className={cn(
                            'group w-full text-left rounded-2xl border bg-[#0e1322] p-6 shadow-xl overflow-hidden transition-all duration-200 cursor-pointer',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070913]',
                            isActive
                                ? stat.activeSurface
                                : cn('border-slate-800/80', stat.hoverSurface)
                        )}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-4 min-w-0">
                                <div
                                    className={cn(
                                        'size-12 shrink-0 rounded-2xl border flex items-center justify-center transition-transform duration-200 group-hover:scale-105',
                                        stat.iconBg
                                    )}
                                >
                                    <Icon className={cn('size-6', stat.iconColor)} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider truncate">
                                        {stat.label}
                                    </p>
                                    <h3 className="text-2xl font-black text-white mt-0.5 tabular-nums">
                                        {stat.value.toLocaleString()}
                                    </h3>
                                    <p className="text-[11px] text-slate-400 font-medium mt-0.5 truncate">
                                        {stat.subtext}
                                    </p>
                                </div>
                            </div>

                            {isActive && (
                                <span
                                    className={cn(
                                        'shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border',
                                        stat.badgeClass
                                    )}
                                >
                                    Active
                                </span>
                            )}
                        </div>
                    </button>
                );
            })}
        </div>
    );
};

export default ProductStatsGrid;
