import { Card, CardContent } from '@/components/ui/card';
import { Package, AlertTriangle, Laptop, Headphones } from 'lucide-react';

export interface ProductStats {
    totalProducts?: number;
    inStock?: number;
    laptopCount?: number;
    accessoryCount?: number;
    outOfStock?: number;
}

interface ProductStatsGridProps {
    stats?: ProductStats;
}

const ProductStatsGrid = ({ stats }: ProductStatsGridProps) => {
    const statItems = [
        {
            label: 'Total Products',
            value: stats?.totalProducts || 0,
            subtext: `${stats?.inStock || 0} in stock`,
            icon: Package,
            color: 'text-blue-400',
            bg: 'bg-blue-500/10 border-blue-500/20',
        },
        {
            label: 'Laptops',
            value: stats?.laptopCount || 0,
            subtext: 'Main devices',
            icon: Laptop,
            color: 'text-indigo-400',
            bg: 'bg-indigo-500/10 border-indigo-500/20',
        },
        {
            label: 'Accessories',
            value: stats?.accessoryCount || 0,
            subtext: 'Peripherals & gear',
            icon: Headphones,
            color: 'text-purple-400',
            bg: 'bg-purple-500/10 border-purple-500/20',
        },
        {
            label: 'Out of Stock',
            value: stats?.outOfStock || 0,
            subtext: 'Needs restock',
            icon: AlertTriangle,
            color: 'text-rose-400',
            bg: 'bg-rose-500/10 border-rose-500/20',
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {statItems.map((stat) => (
                <Card
                    key={stat.label}
                    className="border border-slate-800/80 bg-[#0e1322] shadow-xl overflow-hidden rounded-2xl"
                >
                    <CardContent className="p-6">
                        <div className="flex items-center gap-4">
                            <div
                                className={`size-12 rounded-2xl ${stat.bg} border flex items-center justify-center`}
                            >
                                <stat.icon className={`size-6 ${stat.color}`} />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                    {stat.label}
                                </p>
                                <h3 className="text-2xl font-black text-white mt-0.5">
                                    {stat.value}
                                </h3>
                                <p className="text-[11px] text-slate-500 font-medium">
                                    {stat.subtext}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
};

export default ProductStatsGrid;