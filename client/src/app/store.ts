import { configureStore } from "@reduxjs/toolkit";
import { apiSlice } from "./services/apiSlice";
import authReducer from '../features/auth/authSlice';
import cartReducer from '../features/cart/cartSlice';
import compareReducer from '../features/compare/compareSlice';
import { authListenerMiddleware } from "./middleware/authListenerMiddleware";

export const store = configureStore({
    reducer: {
        [apiSlice.reducerPath]: apiSlice.reducer,
        auth: authReducer,
        cart: cartReducer,
        compare: compareReducer,
    },
    middleware: (getDefaultMiddleware) => 
        getDefaultMiddleware()
            .prepend(authListenerMiddleware.middleware) // Add authListenerMiddleware before the default middleware
            .concat(apiSlice.middleware),
    devTools: process.env.NODE_ENV !== 'production',
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;