import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    CornerDownLeft,
    Headphones,
    Laptop,
    Loader2,
    Search as SearchIcon,
    X,
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { useGetProductsQuery } from '@/features/products/productApiSlice';
import { formatPrice } from '@/utils/formatCurrency';

const QUICK_SEARCH_TERMS = ['MacBook', 'Gaming Laptop', 'Wireless Mouse', 'Mechanical Keyboard'];

const isApplePlatform = () =>
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

const SHORTCUT_LABEL = isApplePlatform() ? '⌘K' : 'Ctrl K';

const Search = () => {
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedTerm, setDebouncedTerm] = useState('');
    const [activeIndex, setActiveIndex] = useState(-1);

    const navigate = useNavigate();
    const inputRef = useRef<HTMLInputElement>(null);

    // Debounce search query before hitting the API
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedTerm(searchTerm.trim()), 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Global ⌘K / Ctrl+K shortcut to toggle search modal
    useEffect(() => {
        const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setActiveIndex(-1);
                setOpen((prev) => !prev);
            }
        };

        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, []);

    // Focus input when dialog opens
    useEffect(() => {
        if (!open) return;
        const frame = requestAnimationFrame(() => inputRef.current?.focus());
        return () => cancelAnimationFrame(frame);
    }, [open]);

    const handleOpenChange = useCallback((nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) {
            setActiveIndex(-1);
        }
    }, []);

    const { data, isFetching } = useGetProductsQuery(
        { keyword: debouncedTerm, limit: 6 },
        { skip: !open || debouncedTerm.length < 2 }
    );

    const products = data?.products ?? [];
    const hasMinQuery = debouncedTerm.length >= 2;
    const isTypingQuery = searchTerm.trim().length >= 2 && searchTerm.trim() !== debouncedTerm;

    const resetAndClose = useCallback(() => {
        setOpen(false);
        setSearchTerm('');
        setDebouncedTerm('');
        setActiveIndex(-1);
    }, []);

    const handleSelectProduct = useCallback(
        (productId: string) => {
            resetAndClose();
            navigate(`/products/${productId}`);
        },
        [navigate, resetAndClose]
    );

    const handleViewAllResults = useCallback(
        (keyword: string) => {
            const trimmed = keyword.trim();
            if (trimmed.length < 2) return;
            resetAndClose();
            navigate(`/?keyword=${encodeURIComponent(trimmed)}#explore`);
        },
        [navigate, resetAndClose]
    );

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            if (products.length === 0) return;
            event.preventDefault();
            setActiveIndex((prev) => (prev + 1) % products.length);
            return;
        }

        if (event.key === 'ArrowUp') {
            if (products.length === 0) return;
            event.preventDefault();
            setActiveIndex((prev) => (prev <= 0 ? products.length - 1 : prev - 1));
            return;
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            if (activeIndex >= 0 && products[activeIndex]) {
                handleSelectProduct(products[activeIndex]._id);
            } else {
                handleViewAllResults(searchTerm);
            }
        }
    };

    return (
        <>
            {/* Compact Desktop / Tablet Search Trigger */}
            <button
                type="button"
                onClick={() => handleOpenChange(true)}
                aria-label="Search laptops and accessories"
                className="hidden sm:flex items-center justify-between gap-2 h-9 w-40 lg:w-48 xl:w-56 px-3 rounded-full bg-white/5 hover:bg-white/9 border border-white/10 hover:border-white/20 text-slate-400 hover:text-slate-200 transition-all cursor-pointer shrink-0 group"
            >
                <span className="flex items-center gap-2 min-w-0">
                    <SearchIcon className="size-3.5 text-slate-400 group-hover:text-slate-200 transition-colors shrink-0" />
                    <span className="text-xs font-medium truncate">Search…</span>
                </span>
                <kbd className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold tracking-tight text-slate-400 bg-white/6 border border-white/10 rounded-md leading-none shrink-0">
                    {SHORTCUT_LABEL}
                </kbd>
            </button>

            {/* Mobile Search Icon Trigger */}
            <button
                type="button"
                onClick={() => handleOpenChange(true)}
                aria-label="Search laptops and accessories"
                title="Search"
                className="sm:hidden flex items-center justify-center size-9 rounded-full text-slate-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer shrink-0"
            >
                <SearchIcon className="size-4.5" />
            </button>

            {/* Command Search Spotlight Modal */}
            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogContent
                    showCloseButton={false}
                    className="top-[12%] sm:top-[16%] translate-y-0 sm:max-w-xl w-[calc(100%-1.5rem)] p-0 gap-0 rounded-2xl bg-[#0c1120]/95 backdrop-blur-2xl border border-white/10 text-slate-100 shadow-[0_28px_80px_rgba(0,0,0,0.75)] overflow-hidden"
                >
                    <DialogTitle className="sr-only">Search LaptopVerse</DialogTitle>
                    <DialogDescription className="sr-only">
                        Search for laptops and accessories by name or keyword.
                    </DialogDescription>

                    {/* Search Input Bar */}
                    <div className="flex items-center gap-3 px-4 h-14 border-b border-white/8">
                        {isFetching || isTypingQuery ? (
                            <Loader2 className="size-4.5 text-blue-400 animate-spin shrink-0" />
                        ) : (
                            <SearchIcon className="size-4.5 text-slate-400 shrink-0" />
                        )}

                        <input
                            ref={inputRef}
                            type="text"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setActiveIndex(-1);
                            }}
                            onKeyDown={handleInputKeyDown}
                            placeholder="Search laptops, brands, or accessories..."
                            aria-label="Search products"
                            className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-slate-500 outline-none"
                        />

                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchTerm('');
                                    setDebouncedTerm('');
                                    setActiveIndex(-1);
                                    inputRef.current?.focus();
                                }}
                                aria-label="Clear search"
                                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                            >
                                <X className="size-4" />
                            </button>
                        )}

                        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white/6 border border-white/10 rounded-md leading-none shrink-0">
                            ESC
                        </kbd>
                    </div>

                    {/* Results / Suggestions Body */}
                    <div className="max-h-[60vh] overflow-y-auto">
                        {!hasMinQuery ? (
                            <div className="p-4 space-y-3">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1">
                                    Popular searches
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {QUICK_SEARCH_TERMS.map((term) => (
                                        <button
                                            key={term}
                                            type="button"
                                            onClick={() => {
                                                setSearchTerm(term);
                                                setDebouncedTerm(term);
                                                setActiveIndex(-1);
                                                inputRef.current?.focus();
                                            }}
                                            className="px-3 py-1.5 rounded-full text-xs font-medium text-slate-300 bg-white/5 hover:bg-white/10 border border-white/8 hover:border-white/20 transition-colors cursor-pointer"
                                        >
                                            {term}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : products.length > 0 ? (
                            <ul className="p-2 space-y-0.5" role="listbox">
                                {products.map((product, index) => {
                                    const isAccessory = product.productType === 'accessory';
                                    const isActive = index === activeIndex;

                                    return (
                                        <li
                                            key={product._id}
                                            role="option"
                                            aria-selected={isActive}
                                            onMouseEnter={() => setActiveIndex(index)}
                                            onClick={() => handleSelectProduct(product._id)}
                                            className={`px-3 py-2.5 rounded-xl flex items-center gap-3 cursor-pointer transition-colors ${isActive
                                                    ? 'bg-white/10 text-white'
                                                    : 'hover:bg-white/6 text-slate-200'
                                                }`}
                                        >
                                            <div className="size-10 shrink-0 rounded-lg bg-slate-900 border border-white/8 flex items-center justify-center overflow-hidden">
                                                {product.images[0] ? (
                                                    <img
                                                        src={product.images[0].url}
                                                        alt={product.name}
                                                        className="size-full object-cover"
                                                    />
                                                ) : isAccessory ? (
                                                    <Headphones className="size-4.5 text-purple-400" />
                                                ) : (
                                                    <Laptop className="size-4.5 text-slate-400" />
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium text-white truncate">
                                                    {product.name}
                                                </p>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className="text-xs font-semibold text-blue-400">
                                                        {formatPrice(product.price)}
                                                    </span>
                                                    <span
                                                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${isAccessory
                                                                ? 'bg-purple-500/10 text-purple-300 border-purple-500/25'
                                                                : 'bg-blue-500/10 text-blue-300 border-blue-500/25'
                                                            }`}
                                                    >
                                                        {isAccessory ? 'Accessory' : 'Laptop'}
                                                    </span>
                                                </div>
                                            </div>

                                            {isActive && (
                                                <CornerDownLeft className="size-3.5 text-slate-400 shrink-0" />
                                            )}
                                        </li>
                                    );
                                })}

                                <li className="pt-1 mt-1 border-t border-white/8">
                                    <button
                                        type="button"
                                        onClick={() => handleViewAllResults(debouncedTerm)}
                                        className="w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-blue-400 hover:bg-white/5 transition-colors flex items-center justify-between cursor-pointer"
                                    >
                                        <span className="truncate">
                                            See all results for &ldquo;{debouncedTerm}&rdquo;
                                        </span>
                                        <CornerDownLeft className="size-3.5 shrink-0" />
                                    </button>
                                </li>
                            </ul>
                        ) : (
                            !isFetching &&
                            !isTypingQuery && (
                                <div className="px-4 py-10 text-center">
                                    <p className="text-sm font-medium text-slate-300">
                                        No products found for &ldquo;{debouncedTerm}&rdquo;
                                    </p>
                                    <p className="text-xs text-slate-500 mt-1">
                                        Try searching by brand, model, or accessory type.
                                    </p>
                                </div>
                            )
                        )}
                    </div>

                    {/* Keyboard Hints Footer */}
                    <div className="hidden sm:flex items-center justify-between px-4 py-2.5 border-t border-white/8 bg-white/2 text-[11px] text-slate-500">
                        <div className="flex items-center gap-4">
                            <span className="inline-flex items-center gap-1.5">
                                <kbd className="px-1 py-0.5 rounded bg-white/6 border border-white/10 text-[10px] text-slate-400">
                                    ↑↓
                                </kbd>
                                Navigate
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <kbd className="px-1 py-0.5 rounded bg-white/6 border border-white/10 text-[10px] text-slate-400">
                                    ↵
                                </kbd>
                                Open
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <kbd className="px-1.5 py-0.5 rounded bg-white/6 border border-white/10 text-[10px] text-slate-400">
                                    Esc
                                </kbd>
                                Close
                            </span>
                        </div>
                        <span>LaptopVerse Search</span>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default Search;
