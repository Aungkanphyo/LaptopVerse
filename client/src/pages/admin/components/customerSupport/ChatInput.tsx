import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Send, X } from 'lucide-react';
import { useUploadChatImageMutation } from '@/features/chat/chatApiSlice';
import { socket } from '@/lib/socket';

interface ChatInputProps {
    conversationId: string;
}

export const ChatInput: React.FC<ChatInputProps> = ({ conversationId }) => {
    const [text, setText] = useState('');
    const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isTypingEmittedRef = useRef(false);

    const [uploadChatImage, { isLoading: isUploadingImage }] = useUploadChatImageMutation();

    // Revoke object URL when preview changes or unmounts
    useEffect(() => {
        return () => {
            if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
        };
    }, [imagePreviewUrl]);

    // Stop typing indicator if Admin stop typing
    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            if (isTypingEmittedRef.current) {
                socket.emit('typing', { conversationId, isTyping: false });
                isTypingEmittedRef.current = false;
            }
        };
    }, [conversationId]);

    const handleTextChange = (value: string) => {
        setText(value);

        if (value.trim() && !isTypingEmittedRef.current) {
            socket.emit('typing', { conversationId, isTyping: true });
            isTypingEmittedRef.current = true;
        }

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            if (isTypingEmittedRef.current) {
                socket.emit('typing', { conversationId, isTyping: false });
                isTypingEmittedRef.current = false;
            }
        }, 2000);
    };

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Please select an image file.');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('Image must be smaller than 5MB.');
            return;
        }

        setSelectedImageFile(file);
        setImagePreviewUrl(URL.createObjectURL(file));
        e.target.value = '';
    };

    const clearSelectedImage = () => {
        setSelectedImageFile(null);
        setImagePreviewUrl(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!text.trim() && !selectedImageFile) return;

        try {
            let uploadedImageUrl: string | undefined;

            if (selectedImageFile) {
                const formData = new FormData();
                formData.append('image', selectedImageFile);
                const res = await uploadChatImage(formData).unwrap();
                uploadedImageUrl = res.imageUrl;
            }

            socket.emit('send_message', {
                conversationId,
                text: text.trim(),
                imageUrl: uploadedImageUrl,
            });

            setText('');
            clearSelectedImage();
            isTypingEmittedRef.current = false;
        } catch (error) {
            console.error('Failed to send message:', error);
        }
    };

    return (
        <>
            {imagePreviewUrl && (
                <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex items-center gap-3">
                    <div className="relative">
                        <img
                            src={imagePreviewUrl}
                            alt="Preview"
                            className="h-14 w-14 object-cover rounded-lg border border-slate-700"
                        />
                        <button
                            type="button"
                            onClick={clearSelectedImage}
                            className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white rounded-full p-0.5 hover:bg-rose-500"
                        >
                            <X className="w-3 h-3" />
                        </button>
                    </div>
                    <span className="text-xs text-slate-400 truncate">{selectedImageFile?.name}</span>
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="p-3 border-t border-slate-800 bg-slate-900/80 flex items-center gap-2"
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingImage}
                    className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition disabled:opacity-50"
                    title="Attach image"
                >
                    <ImagePlus className="w-4 h-4" />
                </button>

                <input
                    type="text"
                    placeholder="Write a reply..."
                    value={text}
                    onChange={(e) => handleTextChange(e.target.value)}
                    className="grow bg-slate-800 text-slate-100 text-xs px-3 py-2 rounded-xl border border-slate-700/60 focus:outline-none focus:border-blue-500"
                />

                <button
                    type="submit"
                    disabled={(!text.trim() && !selectedImageFile) || isUploadingImage}
                    className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5"
                >
                    {isUploadingImage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                        <Send className="w-3.5 h-3.5" />
                    )}
                    Send
                </button>
            </form>
        </>
    );
};