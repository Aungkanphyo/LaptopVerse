import { io, Socket } from 'socket.io-client';

const SOCKET_URL =
    import.meta.env.VITE_SOCKET_URL ||
    import.meta.env.VITE_SERVER_URL ||
    'http://localhost:8080';

const GUEST_ID_KEY = 'chat_guest_id';
const GUEST_TOKEN_KEY = 'chat_guest_token';

// Global socket instance
export const socket: Socket = io(SOCKET_URL, {
    autoConnect: false,
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
});

export const getStoredGuestId = (): string | undefined => {
    try {
        return localStorage.getItem(GUEST_ID_KEY) || undefined;
    } catch {
        return undefined;
    }
};

export const getStoredGuestToken = (): string | undefined => {
    try {
        return localStorage.getItem(GUEST_TOKEN_KEY) || undefined;
    } catch {
        return undefined;
    }
};

export const saveGuestSession = (guestId: string, guestToken: string): void => {
    try {
        localStorage.setItem(GUEST_ID_KEY, guestId);
        localStorage.setItem(GUEST_TOKEN_KEY, guestToken);
    } catch {
        // Ignore storage errors (e.g., private browsing mode)
    }
};

export const clearGuestSession = (): void => {
    try {
        localStorage.removeItem(GUEST_ID_KEY);
        localStorage.removeItem(GUEST_TOKEN_KEY);
    } catch {
        // Ignore storage errors
    }
};

interface SocketAuth {
    token?: string;
    guestToken?: string;
}

interface ConnectSocketOptions {
    token?: string;
    guestToken?: string;
    isAuthenticated?: boolean;
}

let manuallyDisconnected = false;

/**
 * Connects (or upgrades) the shared Socket.IO connection:
 * - Authenticated users/admins pass their JWT access token (or rely on HttpOnly cookie).
 * - Guests with an active chat session pass their server-signed `guestToken`.
 * - Anonymous storefront visitors connect with empty auth to receive public stock updates only.
 */
export const connectSocket = (options: ConnectSocketOptions = {}): void => {
    const { token, guestToken: customGuestToken, isAuthenticated } = options;
    const resolvedGuestToken =
        isAuthenticated || token ? undefined : customGuestToken ?? getStoredGuestToken();

    const nextAuth: SocketAuth = {
        ...(token ? { token } : {}),
        ...(resolvedGuestToken ? { guestToken: resolvedGuestToken } : {}),
    };

    const currentAuth = socket.auth as SocketAuth | undefined;
    const authUnchanged =
        currentAuth?.token === nextAuth.token &&
        currentAuth?.guestToken === nextAuth.guestToken;

    if (socket.connected && authUnchanged) return;
    if (socket.connected) {
        manuallyDisconnected = true;
        socket.disconnect();
    }

    manuallyDisconnected = false;
    socket.auth = nextAuth;
    socket.connect();
};

export const disconnectSocket = (): void => {
    manuallyDisconnected = true;
    socket.auth = {};
    if (socket.connected) {
        socket.disconnect();
    }
};

socket.on('connect', () => {
    console.log('✅ [Socket.io Client] Connected to server with ID:', socket.id);
});

socket.on('connect_error', (error) => {
    console.error('❌ [Socket.io Client] Connection Error:', error.message);
});

socket.on('disconnect', (reason) => {
    console.warn('⚠️ [Socket.io Client] Disconnected. Reason:', reason);
    if (reason === 'io server disconnect' && !manuallyDisconnected) {
        socket.connect();
    }
});
