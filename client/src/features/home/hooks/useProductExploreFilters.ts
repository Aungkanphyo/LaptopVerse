import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { IProductQueryParams, ProductType } from '@/types/product.types';

export type TypeTab = 'all' | ProductType;
export type SortValue = '-createdAt' | 'price' | '-price' | '-ratings';

export const PRODUCTS_PER_PAGE = 8;
export const DEFAULT_SORT: SortValue = '-createdAt';

export const SORT_OPTIONS: { value: SortValue; label: string }[] = [
    { value: '-createdAt', label: 'Newest First' },
    { value: 'price', label: 'Price: Low to High' },
    { value: '-price', label: 'Price: High to Low' },
    { value: '-ratings', label: 'Top Rated' },
];

const VALID_SORTS = new Set<string>(SORT_OPTIONS.map((opt) => opt.value));

export const parseNonNegativeNumber = (raw: string | null): number | undefined => {
    if (raw === null || raw.trim() === '') return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
};

export const useProductExploreFilters = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [priceResetKey, setPriceResetKey] = useState(0);

    const keyword = searchParams.get('keyword') || undefined;
    const rawType = searchParams.get('productType');
    const productType: TypeTab =
        rawType === 'laptop' || rawType === 'accessory' ? rawType : 'all';
    const selectedCategory = searchParams.get('category') || undefined;
    const selectedBrand = searchParams.get('brand') || undefined;
    const minPrice = parseNonNegativeNumber(searchParams.get('minPrice'));
    const maxPrice = parseNonNegativeNumber(searchParams.get('maxPrice'));
    const rawSort = searchParams.get('sort');
    const sort: SortValue =
        rawSort && VALID_SORTS.has(rawSort) ? (rawSort as SortValue) : DEFAULT_SORT;
    const page = Math.max(1, Number(searchParams.get('page')) || 1);

    const hasActiveFilters = Boolean(
        selectedCategory ||
        selectedBrand ||
        keyword ||
        minPrice !== undefined ||
        maxPrice !== undefined ||
        sort !== DEFAULT_SORT
    );

    const queryParams: IProductQueryParams = {
        ...(keyword ? { keyword } : {}),
        ...(productType !== 'all' ? { productType } : {}),
        ...(selectedCategory ? { category: selectedCategory } : {}),
        ...(selectedBrand ? { brand: selectedBrand } : {}),
        ...(minPrice !== undefined ? { 'price[gte]': minPrice } : {}),
        ...(maxPrice !== undefined ? { 'price[lte]': maxPrice } : {}),
        ...(sort !== DEFAULT_SORT ? { sort } : {}),
        page,
        limit: PRODUCTS_PER_PAGE,
    };

    const updateParams = (mutate: (next: URLSearchParams) => void, resetPage = true) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            mutate(next);
            if (resetPage) {
                next.set('page', '1');
            }
            return next;
        });
    };

    const setProductType = (nextType: TypeTab) => {
        updateParams((next) => {
            if (nextType === 'all') next.delete('productType');
            else next.set('productType', nextType);
            next.delete('category');
        });
    };

    const setCategory = (categoryId?: string) => {
        updateParams((next) => {
            if (!categoryId) next.delete('category');
            else next.set('category', categoryId);
        });
    };

    const setBrand = (brandId: string) => {
        updateParams((next) => {
            if (!brandId) next.delete('brand');
            else next.set('brand', brandId);
        });
    };

    const setSort = (nextSort: string) => {
        updateParams((next) => {
            if (!nextSort || nextSort === DEFAULT_SORT) next.delete('sort');
            else next.set('sort', nextSort);
        });
    };

    const applyPriceRange = (nextMin?: number, nextMax?: number) => {
        updateParams((next) => {
            if (nextMin !== undefined) next.set('minPrice', String(nextMin));
            else next.delete('minPrice');

            if (nextMax !== undefined) next.set('maxPrice', String(nextMax));
            else next.delete('maxPrice');
        });
        setPriceResetKey((k) => k + 1);
    };

    const clearPriceRange = () => {
        updateParams((next) => {
            next.delete('minPrice');
            next.delete('maxPrice');
        });
        setPriceResetKey((k) => k + 1);
    };

    const clearKeyword = () => {
        updateParams((next) => {
            next.delete('keyword');
        });
    };

    const resetAllFilters = () => {
        updateParams((next) => {
            next.delete('category');
            next.delete('brand');
            next.delete('keyword');
            next.delete('minPrice');
            next.delete('maxPrice');
            next.delete('sort');
        });
        setPriceResetKey((k) => k + 1);
    };

    const setPage = (newPage: number) => {
        updateParams((next) => {
            next.set('page', String(newPage));
        }, false);
    };

    return {
        keyword,
        productType,
        selectedCategory,
        selectedBrand,
        minPrice,
        maxPrice,
        sort,
        page,
        priceResetKey,
        hasActiveFilters,
        queryParams,
        setProductType,
        setCategory,
        setBrand,
        setSort,
        applyPriceRange,
        clearPriceRange,
        clearKeyword,
        resetAllFilters,
        setPage,
    };
};