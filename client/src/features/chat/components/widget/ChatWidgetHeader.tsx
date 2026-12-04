import React from 'react';
import { Headset, X } from 'lucide-react';

interface ChatWidgetHeaderProps {
    isSupportOnline: boolean;
    isAuthenticated: boolean;
    onClose: () => void;
}

export const ChatWidgetHeader: React.FC<ChatWidgetHeaderProps> = ({
    isSupportOnline,
    isAuthenticated,
    onClose,
}) => {
    return (
        <div className="bg-slate-900/90 border-b border-slate-800 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="relative p-2 bg-blue-600/20 text-blue-400 rounded-lg">
                    <Headset className="w-5 h-5" />
                    <span
                        className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${isSupportOnline ? 'bg-emerald-500' : 'bg-slate-500'
                            }`}
                    />
                </div>
                <div>
                    <h3 className="font-semibold text-sm text-slate-100">LaptopVerse Support</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                        <span className={isSupportOnline ? 'text-emerald-400' : 'text-slate-400'}>
                            {isSupportOnline ? 'Online now' : 'Offline — leave a message'}
                        </span>
                        {!isAuthenticated && (
                            <span className="bg-slate-800 text-slate-400 text-[10px] px-1.5 py-0.5 rounded border border-slate-700">
                                Guest
                            </span>
                        )}
                    </p>
                </div>
            </div>

            <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                aria-label="Close chat"
            >
                <X className="w-5 h-5" />
            </button>
        </div>
    );
};