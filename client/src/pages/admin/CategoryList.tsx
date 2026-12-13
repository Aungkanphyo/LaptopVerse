import { useState, useMemo } from 'react';
import {
    useGetCategoriesQuery,
    useToggleCategoryStatusMutation,
} from '@/features/products/productApiSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    Edit,
    Plus,
    Search,
    Tags,
    CheckCircle2,
    Power,
    Loader2,
    Laptop,
    Headphones,
} from 'lucide-react';
import { toast } from 'sonner';
import { AddCategoryModal } from '@/features/products/components/AddCategoryModal';
import { EditCategoryModal } from '@/features/products/components/EditCategoryModal';
import type { ICategoryItem, ProductType } from '@/types/product.types';

type TypeFilter = 'all' | ProductType;

const CategoryList = () => {
    const [keyword, setKeyword] = useState('');
    const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<ICategoryItem | null>(null);
    const [togglingId, setTogglingId] = useState<string | null>(null);

    const { data, isLoading, isFetching } = useGetCategoriesQuery();
    const [toggleStatus] = useToggleCategoryStatusMutation();

    const categories = useMemo(() => data?.categories || [], [data?.categories]);

    const filteredCategories = useMemo(() => {
        const query = keyword.trim().toLowerCase();
        return categories.filter((c) => {
            const catType: ProductType = c.productType || 'laptop';
            const matchesType = typeFilter === 'all' || catType === typeFilter;
            const matchesQuery = !query || c.name?.toLowerCase().includes(query);
            return matchesType && matchesQuery;
        });
    }, [categories, keyword, typeFilter]);

    const laptopCount = useMemo(
        () => categories.filter((c) => (c.productType || 'laptop') === 'laptop').length,
        [categories]
    );

    const accessoryCount = useMemo(
        () => categories.filter((c) => c.productType === 'accessory').length,
        [categories]
    );

    const stats = useMemo(
        () => [
            {
                label: 'Total Categories',
                value: categories.length,
                icon: Tags,
                color: 'text-blue-400',
                bg: 'bg-blue-500/10',
            },
            {
                label: 'Laptop Categories',
                value: laptopCount,
                icon: Laptop,
                color: 'text-indigo-400',
                bg: 'bg-indigo-500/10',
            },
            {
                label: 'Accessory Categories',
                value: accessoryCount,
                icon: Headphones,
                color: 'text-purple-400',
                bg: 'bg-purple-500/10',
            },
            {
                label: 'Active',
                value: categories.filter((c) => c.isActive).length,
                icon: CheckCircle2,
                color: 'text-emerald-400',
                bg: 'bg-emerald-500/10',
            },
        ],
        [categories, laptopCount, accessoryCount]
    );

    const handleToggle = async (id: string) => {
        try {
            setTogglingId(id);
            const res = await toggleStatus(id).unwrap();
            toast.success(`Category ${res.category.isActive ? 'activated' : 'deactivated'} successfully`);
        } catch (error: unknown) {
            const err = error as { data?: { message?: string } };
            toast.error(err?.data?.message || 'Failed to update status');
        } finally {
            setTogglingId(null);
        }
    };

    const filterTabs: { id: TypeFilter; label: string; count: number }[] = [
        { id: 'all', label: 'All', count: categories.length },
        { id: 'laptop', label: 'Laptops', count: laptopCount },
        { id: 'accessory', label: 'Accessories', count: accessoryCount },
    ];

    return (
        <div className="space-y-8">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">Categories</h1>
                    <p className="text-slate-400 mt-1">
                        Organize laptops and accessories into active catalog categories.
                    </p>
                </div>
                <Button
                    onClick={() => setIsAddOpen(true)}
                    className="rounded-full px-6 bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                >
                    <Plus className="size-4 mr-2" />
                    Add New Category
                </Button>
            </div>

            {/* Stats Cards Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                {stats.map((stat, idx) => (
                    <Card key={idx} className="border border-slate-800 shadow-sm bg-slate-900/80 overflow-hidden">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                                <div className={`size-12 rounded-2xl ${stat.bg} flex items-center justify-center`}>
                                    <stat.icon className={`size-6 ${stat.color}`} />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-slate-400">{stat.label}</p>
                                    <h3 className="text-2xl font-bold text-white">{stat.value}</h3>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Main Table Card */}
            <Card className="border border-slate-800 shadow-sm overflow-hidden bg-slate-900/80">
                <div className="p-6 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                        <div className="relative max-w-sm w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                            <Input
                                placeholder="Search categories..."
                                className="pl-9 rounded-full bg-slate-800/60 border-slate-700 text-white placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-blue-500"
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                            />
                        </div>

                        {/* Type Filter Tabs */}
                        <div className="inline-flex p-1 rounded-full bg-slate-800/70 border border-slate-700/80 w-fit">
                            {filterTabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setTypeFilter(tab.id)}
                                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${typeFilter === tab.id
                                            ? 'bg-blue-600 text-white shadow-sm'
                                            : 'text-slate-400 hover:text-white'
                                        }`}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={`text-[10px] px-1.5 py-0.5 rounded-full ${typeFilter === tab.id
                                                ? 'bg-white/20 text-white'
                                                : 'bg-slate-700/80 text-slate-300'
                                            }`}
                                    >
                                        {tab.count}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="text-sm text-slate-400">
                        Showing {filteredCategories.length} of {categories.length} categories
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-800/40 text-xs uppercase tracking-wider text-slate-400 font-semibold border-b border-slate-800">
                            <tr>
                                <th className="px-6 py-4">Category Name</th>
                                <th className="px-6 py-4">Type</th>
                                <th className="px-6 py-4">Description</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {isLoading || isFetching ? (
                                Array.from({ length: 4 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td className="px-6 py-4"><div className="h-4 bg-slate-800 rounded w-32" /></td>
                                        <td className="px-6 py-4"><div className="h-5 bg-slate-800 rounded w-24" /></td>
                                        <td className="px-6 py-4"><div className="h-4 bg-slate-800 rounded w-48" /></td>
                                        <td className="px-6 py-4"><div className="h-4 bg-slate-800 rounded w-20" /></td>
                                        <td className="px-6 py-4 text-right"><div className="h-8 bg-slate-800 rounded w-20 ml-auto" /></td>
                                    </tr>
                                ))
                            ) : filteredCategories.length > 0 ? (
                                filteredCategories.map((category) => {
                                    const isAccessory = category.productType === 'accessory';
                                    return (
                                        <tr key={category._id} className="hover:bg-slate-800/50 transition-colors group">
                                            <td className="px-6 py-4 font-semibold text-white">{category.name}</td>
                                            <td className="px-6 py-4">
                                                {isAccessory ? (
                                                    <Badge className="bg-purple-500/10 text-purple-300 border border-purple-500/30 shadow-none gap-1.5">
                                                        <Headphones className="size-3" />
                                                        Accessory
                                                    </Badge>
                                                ) : (
                                                    <Badge className="bg-blue-500/10 text-blue-300 border border-blue-500/30 shadow-none gap-1.5">
                                                        <Laptop className="size-3" />
                                                        Laptop
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-400 max-w-md truncate">
                                                {category.description || '-'}
                                            </td>
                                            <td className="px-6 py-4">
                                                {category.isActive ? (
                                                    <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-none hover:bg-emerald-500/20">
                                                        Active
                                                    </Badge>
                                                ) : (
                                                    <Badge className="bg-rose-500/10 text-rose-400 border border-rose-500/20 shadow-none hover:bg-rose-500/20">
                                                        Inactive
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => setEditingCategory(category)}
                                                        className="rounded-full text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                                                        title="Edit Category"
                                                    >
                                                        <Edit className="size-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleToggle(category._id)}
                                                        disabled={togglingId === category._id}
                                                        className={`rounded-full cursor-pointer ${category.isActive
                                                                ? 'text-slate-400 hover:bg-rose-500/10 hover:text-rose-400'
                                                                : 'text-slate-400 hover:bg-emerald-500/10 hover:text-emerald-400'
                                                            }`}
                                                        title={category.isActive ? 'Deactivate Category' : 'Activate Category'}
                                                    >
                                                        {togglingId === category._id ? (
                                                            <Loader2 className="size-4 animate-spin text-slate-400" />
                                                        ) : (
                                                            <Power className="size-4" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={5} className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="size-16 rounded-full bg-slate-800/50 flex items-center justify-center">
                                                <Tags className="size-8 text-slate-500" />
                                            </div>
                                            <div className="text-slate-400 font-medium">No categories found</div>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            <AddCategoryModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
            <EditCategoryModal
                isOpen={!!editingCategory}
                category={editingCategory}
                onClose={() => setEditingCategory(null)}
            />
        </div>
    );
};

export default CategoryList;