import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_SERVER_URL || 'http://localhost:8080';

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

export const getOrCreateGuestId = (): string => {
    let guestId = localStorage.getItem('chat_guest_id');
    if (!guestId) {
        const randomId = typeof crypto.randomUUID ===
            'function'
            ? crypto.randomUUID()
            : `${Date.now()}_${Math.random()
                .toString(36)
                .slice(2)}`;
        guestId = `guest_${randomId}`;
        localStorage.setItem('chat_guest_id', guestId);
    }
    return guestId;
};

interface SocketAuth {
    token?: string;
    guestId?: string;
}

interface ConnectSocketOptions {
    token?: string;
    guestId?: string;
    isAuthenticated?: boolean;
};

// Connect using a Token or Guest ID
export const connectSocket = (options: ConnectSocketOptions = {}): void => {
    const { token, guestId: customGuestId, isAuthenticated } = options;
    const resolvedGuestId = isAuthenticated || token ? undefined : customGuestId || getOrCreateGuestId();
    const nextAuth: SocketAuth = {
        token: token || undefined,
        guestId: resolvedGuestId,
    };
    const currentAuth = socket.auth as SocketAuth | undefined;
    const authUnchanged = currentAuth?.token === nextAuth.token && currentAuth?.guestId === nextAuth.guestId;
    if(socket.connected && authUnchanged) return;
    if (socket.connected) {
        socket.disconnect();
    }

    socket.auth = nextAuth;
    socket.connect();
};

export const disconnectSocket = (): void => {
    socket.auth = {};
    if(socket.connected) {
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
    if (reason === 'io server disconnect') {
        socket.connect();
    }
});