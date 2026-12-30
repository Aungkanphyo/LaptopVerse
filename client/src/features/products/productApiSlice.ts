
import { connectSocket, socket } from "@/lib/socket";
import { matchesStockStatusFilter } from "@/utils/stockHelpers";
import { apiSlice } from "../../app/services/apiSlice";
import type { RootState } from "../../app/store";
import type { IBrandItem, ICategoryItem, ICategoryQueryParams, IProductQueryParams, IProductResponse, IProductStats, IReviewResponse, ISingleProductResponse, ProductType } from "../../types/product.types";

interface StockUpdateEvent {
    products: Array<{ productId: string; newStock: number }>;
}

const subscribeToStockUpdates = (
    getState: () => unknown,
    handler: (data: StockUpdateEvent) => void
): (() => void) => {
    const { accessToken, isAuthenticated } = (getState() as RootState).auth;
    connectSocket({
        token: accessToken ?? undefined,
        isAuthenticated,
    });
    socket.on('stock:updated', handler);

    return () => {
        socket.off('stock:updated', handler);
    };
};

const getProductListTags = (result?: IProductResponse) =>
    result
        ? [
            ...result.products.map(({ _id }) => ({ type: 'Product' as const, id: _id })),
            { type: 'Product' as const, id: 'LIST' },
        ]
        : [{ type: 'Product' as const, id: 'LIST' }];

export const productApiSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        // Get In-Stock Products for Customers (Filter, Search, Pagination)
        getProducts: builder.query<IProductResponse, IProductQueryParams | void>({
            query: (params) => ({
                url: '/products',
                method: 'GET',
                params: params || {},
            }),
            providesTags: getProductListTags,

            async onCacheEntryAdded(
                _arg,
                { updateCachedData, cacheDataLoaded, cacheEntryRemoved, dispatch, getState }
            ) {
                let unsubscribe: (() => void) | undefined;

                const handleStockUpdate = (data: StockUpdateEvent) => {
                    let shouldInvalidateList = false;

                    updateCachedData((draft) => {
                        if (!draft?.products) return;

                        const outOfStockIds = new Set<string>();

                        data.products.forEach(({ productId, newStock }) => {
                            const targetId = String(productId);
                            const targetProduct = draft.products.find(
                                (p) => String(p._id) === targetId
                            );

                            if (targetProduct) {
                                if (newStock <= 0) {
                                    outOfStockIds.add(targetId);
                                    shouldInvalidateList = true;
                                } else {
                                    targetProduct.stock = newStock;
                                }
                            } else if (newStock > 0) {
                                // Item not in this cached page may have been restocked or cancelled back into stock
                                shouldInvalidateList = true;
                            }
                        });

                        if (outOfStockIds.size > 0) {
                            draft.products = draft.products.filter(
                                (p) => !outOfStockIds.has(String(p._id))
                            );
                            draft.count = draft.products.length;
                            draft.total = Math.max(0, (draft.total ?? 0) - outOfStockIds.size);
                            if (draft.limit) {
                                draft.totalPages = Math.ceil(draft.total / draft.limit);
                            }
                        }
                    });

                    if (shouldInvalidateList) {
                        dispatch(
                            productApiSlice.util.invalidateTags([{ type: 'Product', id: 'LIST' }])
                        );
                    }
                };

                try {
                    await cacheDataLoaded;
                    unsubscribe = subscribeToStockUpdates(getState, handleStockUpdate);
                } catch (err) {
                    console.error("Socket Cache Handler Error:", err);
                }

                await cacheEntryRemoved;
                unsubscribe?.();
            },
        }),

        // Get All Products for Admin/Manager (Includes Out-of-Stock)
        getAdminProducts: builder.query<IProductResponse, IProductQueryParams | void>({
            query: (params) => ({
                url: '/products/admin',
                method: 'GET',
                params: params || {},
            }),
            providesTags: getProductListTags,

            async onCacheEntryAdded(
                arg,
                { updateCachedData, cacheDataLoaded, cacheEntryRemoved, dispatch, getState }
            ) {
                let unsubscribe: (() => void) | undefined;

                const handleStockUpdate = (data: StockUpdateEvent) => {
                    const activeStockStatus = arg?.stockStatus;
                    let shouldInvalidateList = false;

                    updateCachedData((draft) => {
                        if (!draft?.products) return;

                        data.products.forEach(({ productId, newStock }) => {
                            const targetProduct = draft.products.find(
                                (p) => String(p._id) === String(productId)
                            );
                            if (targetProduct) {
                                targetProduct.stock = newStock;
                            }

                            if (activeStockStatus) {
                                const matchesFilter = matchesStockStatusFilter(
                                    newStock,
                                    activeStockStatus
                                );

                                if ((targetProduct && !matchesFilter) || (!targetProduct && matchesFilter)) {
                                    shouldInvalidateList = true;
                                }
                            }
                        });
                    });

                    dispatch(
                        productApiSlice.util.invalidateTags(
                            shouldInvalidateList
                                ? [
                                    { type: 'Product', id: 'STATS' },
                                    { type: 'Product', id: 'LIST' },
                                ]
                                : [{ type: 'Product', id: 'STATS' }]
                        )
                    );
                };

                try {
                    await cacheDataLoaded;
                    unsubscribe = subscribeToStockUpdates(getState, handleStockUpdate);
                } catch (err) {
                    console.error("Socket Admin Cache Handler Error:", err);
                }

                await cacheEntryRemoved;
                unsubscribe?.();
            },
        }),

        getSingleProduct: builder.query<ISingleProductResponse, string>({
            query: (id) => `/products/${id}`,
            providesTags: (_result, _error, id) => [{ type: 'Product', id }],
            async onCacheEntryAdded(
                id,
                { updateCachedData, cacheDataLoaded, cacheEntryRemoved, getState }
            ) {
                let unsubscribe: (() => void) | undefined;

                const handleStockUpdate = (data: StockUpdateEvent) => {
                    const matched = data.products.find(
                        (item) => String(item.productId) === String(id)
                    );
                    if (!matched) return;

                    updateCachedData((draft) => {
                        if (draft?.product) {
                            draft.product.stock = matched.newStock;
                        }
                    });
                };

                try {
                    await cacheDataLoaded;
                    unsubscribe = subscribeToStockUpdates(getState, handleStockUpdate);
                } catch (err) {
                    console.error('Socket Single Product Cache Handler Error:', err);
                }

                await cacheEntryRemoved;
                unsubscribe?.();
            },
        }),

        getAdminSingleProduct: builder.query<ISingleProductResponse, string>({
            query: (id) => `/products/admin/${id}`,
            providesTags: (_result, _error, id) => [{ type: 'Product', id }],
            async onCacheEntryAdded(
                id,
                { updateCachedData, cacheDataLoaded, cacheEntryRemoved, getState }
            ) {
                let unsubscribe: (() => void) | undefined;

                const handleStockUpdate = (data: StockUpdateEvent) => {
                    const matched = data.products.find(
                        (item) => String(item.productId) === String(id)
                    );
                    if (!matched) return;

                    updateCachedData((draft) => {
                        if (draft?.product) {
                            draft.product.stock = matched.newStock;
                        }
                    });
                };

                try {
                    await cacheDataLoaded;
                    unsubscribe = subscribeToStockUpdates(getState, handleStockUpdate);
                } catch (err) {
                    console.error('Socket Admin Single Product Cache Handler Error:', err);
                }

                await cacheEntryRemoved;
                unsubscribe?.();
            },
        }),

        createReview: builder.mutation<IReviewResponse, { rating: number; comment: string; productId: string }>({
            query: (body) => ({
                url: '/products/review',
                method: 'PUT',
                body,
            }),
            invalidatesTags: (_result, _error, { productId }) => [
                { type: 'Product', id: productId }
            ],
        }),

        getProductStats: builder.query<{ stats: IProductStats }, void>({
            query: () => '/products/admin/stats',
            providesTags: [{ type: 'Product', id: 'STATS' }],
        }),

        // Admin-related mutations (Create, Update, Delete)
        createProduct: builder.mutation<ISingleProductResponse, FormData>({
            query: (formData) => ({
                url: '/products/admin',
                method: 'POST',
                body: formData,
            }),
            invalidatesTags: [
                { type: 'Product', id: 'LIST' },
                { type: 'Product', id: 'STATS' }
            ],
        }),

        updateProduct: builder.mutation<ISingleProductResponse, { id: string; formData: FormData }>({
            query: ({ id, formData }) => ({
                url: `/products/admin/${id}`,
                method: 'PUT',
                body: formData,
            }),
            invalidatesTags: (_result, _error, { id }) => [
                { type: 'Product', id },
                { type: 'Product', id: 'LIST' },
                { type: 'Product', id: 'STATS' },
            ],
        }),

        deleteProduct: builder.mutation<{ message: string }, string>({
            query: (id) => ({
                url: `/products/admin/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: [
                { type: 'Product', id: 'LIST' },
                { type: 'Product', id: 'STATS' }
            ],
        }),

        // Categories Endpoints (Admin & Public)
        getPublicCategories: builder.query<{ categories: ICategoryItem[] }, ICategoryQueryParams | void>({
            query: (params) => ({
                url: '/categories',
                method: 'GET',
                params: params || {},
            }),
            providesTags: ['Category'],
        }),

        getCategories: builder.query<{ categories: ICategoryItem[] }, ICategoryQueryParams | void>({
            query: (params) => ({
                url: '/admin/categories',
                method: 'GET',
                params: params || {},
            }),
            providesTags: ['Category'],
        }),

        createCategory: builder.mutation<
            { category: ICategoryItem },
            { name: string; description?: string; productType: ProductType }
        >({
            query: (body) => ({
                url: '/admin/categories',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Category'],
        }),

        updateCategory: builder.mutation<
            { category: ICategoryItem },
            { id: string; name?: string; description?: string; productType?: ProductType }>({
                query: ({ id, ...body }) => ({
                    url: `/admin/categories/${id}`,
                    method: 'PUT',
                    body,
                }),
                invalidatesTags: ['Category'],
            }),

        toggleCategoryStatus: builder.mutation<{ category: ICategoryItem }, string>({
            query: (id) => ({
                url: `/admin/categories/${id}/toggle-status`,
                method: 'PATCH',
            }),
            invalidatesTags: ['Category'],
        }),

        // Brands Endpoints (Public & Admin)
        getPublicBrands: builder.query<{ brands: IBrandItem[] }, void>({
            query: () => '/brands',
            providesTags: ['Brand'],
        }),

        // Brands Endpoints
        getBrands: builder.query<{ brands: IBrandItem[] }, void>({
            query: () => '/admin/brands',
            providesTags: ['Brand'],
        }),

        createBrand: builder.mutation<{ brand: IBrandItem }, { name: string; description?: string }>({
            query: (body) => ({
                url: '/admin/brands',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Brand'],
        }),

        updateBrand: builder.mutation<{ brand: IBrandItem }, { id: string; name: string; description?: string }>({
            query: ({ id, ...body }) => ({
                url: `/admin/brands/${id}`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['Brand'],
        }),

        toggleBrandStatus: builder.mutation<{ brand: IBrandItem }, string>({
            query: (id) => ({
                url: `/admin/brands/${id}/toggle-status`,
                method: 'PATCH',
            }),
            invalidatesTags: ['Brand'],
        }),
    })
});

export const {
    useGetProductsQuery,
    useGetAdminProductsQuery,
    useGetProductStatsQuery,
    useGetSingleProductQuery,
    useGetAdminSingleProductQuery,
    useCreateReviewMutation,
    useCreateProductMutation,
    useUpdateProductMutation,
    useDeleteProductMutation,
    useGetPublicCategoriesQuery,
    useGetCategoriesQuery,
    useCreateCategoryMutation,
    useUpdateCategoryMutation,
    useToggleCategoryStatusMutation,
    useGetPublicBrandsQuery,
    useGetBrandsQuery,
    useCreateBrandMutation,
    useUpdateBrandMutation,
    useToggleBrandStatusMutation,
} = productApiSlice;