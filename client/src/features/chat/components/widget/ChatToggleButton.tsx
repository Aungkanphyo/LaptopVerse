import React from 'react';
import { MessageSquare, X } from 'lucide-react';

interface ChatToggleButtonProps {
    isOpen: boolean;
    unreadCount: number;
    isSupportOnline: boolean;
    onToggle: () => void;
}

export const ChatToggleButton: React.FC<ChatToggleButtonProps> = ({
    isOpen,
    unreadCount,
    isSupportOnline,
    onToggle,
}) => {
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-label={isOpen ? 'Close support chat' : 'Open support chat'}
            className="relative group p-4 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-full shadow-lg shadow-blue-500/25 transition-all duration-300 hover:scale-105 active:scale-95 flex items-center justify-center cursor-pointer"
        >
            {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}

            {!isOpen && unreadCount > 0 ? (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center border-2 border-[#0d111d]">
                    {unreadCount > 99 ? '99+' : unreadCount}
                </span>
            ) : (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    {isSupportOnline && (
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    )}
                    <span
                        className={`relative inline-flex rounded-full h-3 w-3 ${isSupportOnline ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                    />
                </span>
            )}
        </button>
    );
};