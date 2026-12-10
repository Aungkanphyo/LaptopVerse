import type { IProduct } from "@/types/product.types";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface CompareState {
    compareItems: IProduct[];
}

const getInitialCompareItems = (): IProduct[] => {
    try {
        const raw = localStorage.getItem('compareItems');
        if (!raw) return [];
        const parsed = JSON.parse(raw) as IProduct[];
        return Array.isArray(parsed)
            ? parsed.filter((item) => (item.productType || 'laptop') === 'laptop')
            : [];
    } catch {
        return [];
    }
};

const initialState: CompareState = {
    compareItems: getInitialCompareItems(),
};

const compareSlice = createSlice({
    name: 'compare',
    initialState,
    reducers: {
        addToCompare: (state, action: PayloadAction<IProduct>) => {
            if ((action.payload.productType || 'laptop') !== 'laptop') return;

            const exists = state.compareItems.some((item) => item._id === action.payload._id);
            if (!exists && state.compareItems.length < 2) {
                state.compareItems.push(action.payload);
                localStorage.setItem('compareItems', JSON.stringify(state.compareItems));
            }
        },
        removeFromCompare: (state, action: PayloadAction<string>) => {
            state.compareItems = state.compareItems.filter((item) => item._id !== action.payload);
            localStorage.setItem('compareItems', JSON.stringify(state.compareItems));
        },
        clearCompare: (state) => {
            state.compareItems = [];
            localStorage.removeItem('compareItems');
        },
    },
});

export const { addToCompare, removeFromCompare, clearCompare } = compareSlice.actions;
export default compareSlice.reducer;