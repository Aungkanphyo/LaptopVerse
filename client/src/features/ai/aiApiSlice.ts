import type { ProductType } from '@/types/product.types';
import { apiSlice } from '../../app/services/apiSlice';

export interface AiRecommendedProduct {
    _id: string;
    name: string;
    price: number;
    productType: ProductType;
    imageUrl?: string;
    brandName?: string;
    categoryName?: string;
    stock: number;
}

export interface AiResponse {
    success: boolean;
    data: {
        answer: string;
        recommendedProducts?: AiRecommendedProduct[];
    };
}

export interface AiRequest {
    prompt: string;
}

export const aiApiSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        askAiAdvisor: builder.mutation<AiResponse, AiRequest>({
            query: (body) => ({
                url: '/ai/ask',
                method: 'POST',
                body,
            }),
        }),
    }),
});

export const { useAskAiAdvisorMutation } = aiApiSlice;