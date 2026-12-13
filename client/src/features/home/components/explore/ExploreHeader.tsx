import type { ElementType } from 'react';
import { Headphones, Laptop, LayoutGrid } from 'lucide-react';
import type { TypeTab } from '../../hooks/useProductExploreFilters';

interface ExploreHeaderProps {
    productType: TypeTab;
    onTypeChange: (nextType: TypeTab) => void;
}

const TYPE_TABS: { id: TypeTab; label: string; icon: ElementType }[] = [
    { id: 'all', label: 'All Products', icon: LayoutGrid },
    { id: 'laptop', label: 'Laptops', icon: Laptop },
    { id: 'accessory', label: 'Accessories', icon: Headphones },
];

const HEADER_COPY: Record<TypeTab, { title: string; subtitle: string }> = {
    all: {
        title: 'Explore Products',
        subtitle: 'Browse our complete collection of laptops and essential tech accessories.',
    },
    laptop: {
        title: 'Explore Laptops',
        subtitle: 'Filter laptops by brand, category, budget, or specs.',
    },
    accessory: {
        title: 'Explore Accessories',
        subtitle: 'Browse mice, keyboards, chargers, hubs, and bags to complete your setup.',
    },
};

export const ExploreHeader = ({ productType, onTypeChange }: ExploreHeaderProps) => {
    const { title, subtitle } = HEADER_COPY[productType];

    return (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
                <h2 className="text-2xl font-black text-white tracking-tight">{title}</h2>
                <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
            </div>

            <div className="inline-flex p-1 rounded-2xl bg-[#0e1322] border border-slate-800/90 w-fit">
                {TYPE_TABS.map(({ id, label, icon: Icon }) => {
                    const isActive = productType === id;
                    const activeStyle =
                        id === 'accessory'
                            ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(147,51,234,0.35)]'
                            : 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.35)]';

                    return (
                        <button
                            key={id}
                            type="button"
                            onClick={() => onTypeChange(id)}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${isActive ? activeStyle : 'text-slate-400 hover:text-white'
                                }`}
                        >
                            <Icon className="size-3.5" />
                            <span>{label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};