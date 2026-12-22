import React, { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, Pencil, Reply, Send, X } from 'lucide-react';
import { useUploadChatImageMutation } from '@/features/chat/chatApiSlice';
import { socket } from '@/lib/socket';
import type { IChatMessage } from '@/types/chat.types';

interface ChatInputProps {
    conversationId: string;
    customerName: string;
    replyingTo: IChatMessage | null;
    editingMessage: IChatMessage | null;
    onCancelReply: () => void;
    onCancelEdit: () => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
    conversationId,
    customerName,
    replyingTo,
    editingMessage,
    onCancelReply,
    onCancelEdit
}) => {
    const [text, setText] = useState(() => editingMessage?.text || '');
    const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

    const inputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isTypingEmittedRef = useRef(false);

    const [uploadChatImage, { isLoading: isUploadingImage }] = useUploadChatImageMutation();
    const isEditing = Boolean(editingMessage);

    // Focus input when entering reply or edit mode
    useEffect(() => {
        if (replyingTo || editingMessage) {
            inputRef.current?.focus();
        }
    }, [replyingTo, editingMessage]);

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
        if (isEditing) return;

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

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            if (isEditing) onCancelEdit();
            else if (replyingTo) onCancelReply();
        }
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
        const trimmed = text.trim();

        if (isEditing && editingMessage) {
            if (!trimmed) return;
            if (trimmed !== editingMessage.text) {
                socket.emit('edit_message', {
                    conversationId,
                    messageId: editingMessage._id,
                    text: trimmed,
                });
            }
            onCancelEdit();
            return;
        }

        if (!trimmed && !selectedImageFile) return;
        const replyTargetId = replyingTo?._id;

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
                text: trimmed,
                imageUrl: uploadedImageUrl,
                ...(replyTargetId ? { replyTo: replyTargetId } : {}),
            });

            setText('');
            clearSelectedImage();
            onCancelReply();
            isTypingEmittedRef.current = false;
        } catch (error) {
            console.error('Failed to send message:', error);
        }
    };

    return (
        <>
            {/* Edit Mode Banner */}
            {isEditing && editingMessage && (
                <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 border-l-2 border-amber-400 pl-2.5">
                        <Pencil className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-amber-400">Editing message</p>
                            <p className="text-[11px] text-slate-400 truncate">{editingMessage.text}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onCancelEdit}
                        className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Reply Mode Banner */}
            {!isEditing && replyingTo && (
                <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 border-l-2 border-blue-500 pl-2.5">
                        <Reply className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-blue-400">
                                Replying to {replyingTo.sender === 'admin' ? 'yourself' : customerName}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                                {replyingTo.text || (replyingTo.imageUrl ? '📷 Image' : '')}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onCancelReply}
                        className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Image Preview Bar */}
            {!isEditing && imagePreviewUrl && (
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
                className="p-2.5 sm:p-3 border-t border-slate-800 bg-slate-900/80 flex items-center gap-1.5 sm:gap-2 shrink-0"
            >
                {!isEditing && (
                    <>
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
                            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition disabled:opacity-50 shrink-0 cursor-pointer"
                            title="Attach image"
                            aria-label="Attach image"
                        >
                            <ImagePlus className="w-4 h-4" />
                        </button>
                    </>
                )}

                <input
                    ref={inputRef}
                    type="text"
                    placeholder={isEditing ? 'Edit your message...' : 'Write a reply...'}
                    value={text}
                    onChange={(e) => handleTextChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="grow min-w-0 bg-slate-800 text-slate-100 text-xs px-3 py-2 rounded-xl border border-slate-700/60 focus:outline-none focus:border-blue-500"
                />

                <button
                    type="submit"
                    aria-label={isEditing ? 'Save message' : 'Send message'}
                    disabled={
                        isEditing
                            ? !text.trim()
                            : (!text.trim() && !selectedImageFile) || isUploadingImage
                    }
                    className={`disabled:opacity-50 text-white px-3 sm:px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap ${isEditing
                            ? 'bg-amber-600 hover:bg-amber-500'
                            : 'bg-blue-600 hover:bg-blue-500'
                        }`}
                >
                    {isUploadingImage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isEditing ? (
                        <Check className="w-3.5 h-3.5" />
                    ) : (
                        <Send className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">{isEditing ? 'Save' : 'Send'}</span>
                </button>
            </form>
        </>
    );
};