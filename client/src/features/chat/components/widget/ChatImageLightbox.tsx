import React from 'react';
import { X } from 'lucide-react';

interface ChatImageLightboxProps {
    imageUrl: string | null;
    onClose: () => void;
}

export const ChatImageLightbox: React.FC<ChatImageLightboxProps> = ({ imageUrl, onClose }) => {
    if (!imageUrl) return null;

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4"
        >
            <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 text-white bg-slate-900/80 p-2 rounded-full hover:bg-slate-800 cursor-pointer"
                aria-label="Close image preview"
            >
                <X className="w-5 h-5" />
            </button>
            <img
                src={imageUrl}
                alt="Full view"
                onClick={(e) => e.stopPropagation()}
                className="max-w-full max-h-[85vh] rounded-xl object-contain"
            />
        </div>
    );
};