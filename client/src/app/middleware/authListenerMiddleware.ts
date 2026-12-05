import { createListenerMiddleware } from '@reduxjs/toolkit';
import { logout, setCredentials } from '@/features/auth/authSlice';
import { apiSlice } from '../services/apiSlice';
import { connectSocket, disconnectSocket, socket } from '@/lib/socket';

export const authListenerMiddleware = createListenerMiddleware();

// Consolidate manual logout (from Navbar, Profile, and AdminSidebar) and 401 auto-logout into a single location
authListenerMiddleware.startListening({
  actionCreator: logout,
  effect: async (_action, listenerApi) => {
    disconnectSocket();
    listenerApi.dispatch(apiSlice.util.resetApiState());
  },
});

// The existing socket connection will be upgraded upon login or when a new token is obtained via silent refresh
authListenerMiddleware.startListening({
  actionCreator: setCredentials,
  effect: async (action) => {
    if (socket.connected) {
      connectSocket({
        token: action.payload.accessToken,
        isAuthenticated: true,
      });
    }
  },
});