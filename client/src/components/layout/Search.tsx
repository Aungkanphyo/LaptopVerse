import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from "@/components/ui/input";
import { Headphones, Laptop, Loader2, SearchIcon } from 'lucide-react';
import { useGetProductsQuery } from '@/features/products/productApiSlice';
import { formatPrice } from '@/utils/formatCurrency';

const Search = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedTerm, setDebouncedTerm] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const navigate = useNavigate();
    const searchRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedTerm(searchTerm), 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchTerm(value);

        if (value.trim() === "") {
            navigate("/");
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && searchTerm.trim().length >= 2) {
            e.preventDefault();
            navigate(`/?keyword=${encodeURIComponent(searchTerm.trim())}#explore`);
            setIsOpen(false);
        }
    };

    const { data, isFetching } = useGetProductsQuery(
        { keyword: debouncedTerm, limit: 5 },
        { skip: debouncedTerm.length < 2 }
    );

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSelect = (productId: string) => {
        setIsOpen(false);
        setSearchTerm("");
        navigate(`/products/${productId}`);
    };

    return (
        <div className="relative w-full min-w-0" ref={searchRef}>
            <div className="relative w-full">
                <Input
                    type="text"
                    value={searchTerm}
                    placeholder="Search laptops & accessories..."
                    className="w-full h-10 sm:h-11 pl-10 pr-9 text-sm rounded-full bg-gray-100 text-slate-900 placeholder:text-slate-400 border-transparent focus:bg-white focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setIsOpen(true)}
                />
                <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 size-4 pointer-events-none" />
                {isFetching && (
                    <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 text-blue-500 animate-spin size-4" />
                )}
            </div>

            {/* Results Dropdown */}
            {isOpen && debouncedTerm.length >= 2 && (
                <div className="absolute top-full mt-2 w-full bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                    {data?.products.length ? (
                        <ul className="py-2">
                            {data.products.map((product) => {
                                const isAccessory = product.productType === 'accessory';
                                return (
                                    <li
                                        key={product._id}
                                        className="px-4 py-3 hover:bg-blue-50 cursor-pointer flex items-center gap-3 transition-colors"
                                        onClick={() => handleSelect(product._id)}
                                    >
                                        <div className="size-10 shrink-0 bg-gray-100 rounded flex items-center justify-center overflow-hidden">
                                            {product.images[0] ? (
                                                <img
                                                    src={product.images[0].url}
                                                    alt={product.name}
                                                    className="object-cover w-full h-full"
                                                />
                                            ) : isAccessory ? (
                                                <Headphones className="size-5 text-purple-400" />
                                            ) : (
                                                <Laptop className="size-5 text-gray-400" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-gray-900 line-clamp-1">
                                                {product.name}
                                            </p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <p className="text-xs text-blue-600 font-bold">
                                                    {formatPrice(product.price)}
                                                </p>
                                                <span
                                                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${isAccessory
                                                            ? 'bg-purple-100 text-purple-700'
                                                            : 'bg-blue-100 text-blue-700'
                                                        }`}
                                                >
                                                    {isAccessory ? 'Accessory' : 'Laptop'}
                                                </span>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                            <li
                                className="px-4 py-2 bg-gray-50 text-center text-xs text-gray-500 hover:text-blue-600 cursor-pointer"
                                onClick={() => {
                                    navigate(`/?keyword=${encodeURIComponent(debouncedTerm)}#explore`);
                                    setIsOpen(false);
                                }}
                            >
                                See all results for &quot;{debouncedTerm}&quot;
                            </li>
                        </ul>
                    ) : (
                        !isFetching && (
                            <div className="p-4 text-center text-sm text-gray-500">
                                No products found.
                            </div>
                        )
                    )}
                </div>
            )}
        </div>
    );
};

export default Search;