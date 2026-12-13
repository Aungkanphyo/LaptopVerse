import React from 'react';
import { Card } from '@/components/ui/card';
import { Headphones, Laptop } from 'lucide-react';
import type { ProductType } from '@/types/product.types';

interface ProductTypeSelectorProps {
    productType: ProductType;
    onChange: (nextType: ProductType) => void;
}

export const ProductTypeSelector: React.FC<ProductTypeSelectorProps> = ({
    productType,
    onChange,
}) => {
    const isLaptop = productType === 'laptop';

    return (
        <Card className="bg-slate-900/80 border border-slate-800 shadow-sm p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h3 className="text-base font-bold text-white tracking-tight">
                        Product Type
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Choose whether this listing is a Laptop or an Accessory.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:w-80">
                    <button
                        type="button"
                        onClick={() => onChange('laptop')}
                        className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${isLaptop
                                ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-[0_0_15px_rgba(37,99,235,0.2)]'
                                : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:text-white hover:border-slate-600'
                            }`}
                    >
                        <Laptop className="size-4" />
                        Laptop
                    </button>

                    <button
                        type="button"
                        onClick={() => onChange('accessory')}
                        className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${!isLaptop
                                ? 'bg-purple-600/20 border-purple-500 text-purple-300 shadow-[0_0_15px_rgba(147,51,234,0.2)]'
                                : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:text-white hover:border-slate-600'
                            }`}
                    >
                        <Headphones className="size-4" />
                        Accessory
                    </button>
                </div>
            </div>
        </Card>
    );
};