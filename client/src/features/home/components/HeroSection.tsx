import { useSearchParams } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw, Bot, Laptop, Headphones } from 'lucide-react';
import type { ProductType } from '@/types/product.types';

const HeroSection = () => {
    const [, setSearchParams] = useSearchParams();

    const handleBrowseType = (type: ProductType) => {
        setSearchParams((prev) => {
            prev.set('productType', type);
            prev.delete('category');
            prev.set('page', '1');
            return prev;
        });

        document.getElementById('explore')?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <section id="ai-matchmaker" className="relative pt-12 pb-16 px-4 sm:px-6 lg:px-8 text-center overflow-hidden">
            {/* Background Glow Effect */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-150 h-87.5 bg-indigo-600/10 blur-[120px] rounded-full pointer-events-none" />

            <div className="max-w-4xl mx-auto space-y-6 relative z-10">
                {/* Main Headline */}
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight">
                    Find the Perfect Laptop <br />
                    <span className="bg-linear-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
                        &amp; Essential Accessories
                    </span>
                </h1>

                {/* Subtitle */}
                <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
                    From high-performance laptops to precision mice, keyboards, hubs, and bags — describe your needs to our AI Advisor or explore by category.
                </p>

                <div className="flex flex-wrap justify-center items-center gap-3.5 pt-2">
                    <button
                        type="button"
                        onClick={() => handleBrowseType('laptop')}
                        className="px-7 py-3.5 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-[0_0_25px_rgba(79,70,229,0.4)] hover:shadow-[0_0_30px_rgba(79,70,229,0.6)] transition-all inline-flex items-center gap-2 cursor-pointer"
                    >
                        <Laptop className="size-4" />
                        Browse Laptops
                    </button>

                    <button
                        type="button"
                        onClick={() => handleBrowseType('accessory')}
                        className="px-7 py-3.5 rounded-xl bg-[#0e1322] hover:bg-slate-800/90 text-slate-100 border border-purple-500/40 hover:border-purple-400/70 font-semibold text-sm shadow-[0_0_20px_rgba(147,51,234,0.15)] transition-all inline-flex items-center gap-2 cursor-pointer"
                    >
                        <Headphones className="size-4 text-purple-400" />
                        Shop Accessories
                    </button>
                </div>

                {/* Feature Cards Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-10">
                    <div className="p-4 rounded-2xl bg-[#0e1322]/80 border border-slate-800/80 backdrop-blur-md flex items-center gap-3 text-left">
                        <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 shrink-0">
                            <ShieldCheck className="size-5" />
                        </div>
                        <div>
                            <h4 className="text-xs font-bold text-white">100% Genuine</h4>
                            <p className="text-[11px] text-slate-400">Official Brand Warranty</p>
                        </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#0e1322]/80 border border-slate-800/80 backdrop-blur-md flex items-center gap-3 text-left">
                        <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0">
                            <Truck className="size-5" />
                        </div>
                        <div>
                            <h4 className="text-xs font-bold text-white">Express Delivery</h4>
                            <p className="text-[11px] text-slate-400">Safe &amp; Insured Shipping</p>
                        </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#0e1322]/80 border border-slate-800/80 backdrop-blur-md flex items-center gap-3 text-left">
                        <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 shrink-0">
                            <RotateCcw className="size-5" />
                        </div>
                        <div>
                            <h4 className="text-xs font-bold text-white">Easy Returns</h4>
                            <p className="text-[11px] text-slate-400">30-Day Hassle-Free</p>
                        </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#0e1322]/80 border border-slate-800/80 backdrop-blur-md flex items-center gap-3 text-left">
                        <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 shrink-0">
                            <Bot className="size-5" />
                        </div>
                        <div>
                            <h4 className="text-xs font-bold text-white">AI Tech Support</h4>
                            <p className="text-[11px] text-slate-400">Instant Specs Advice</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default HeroSection;