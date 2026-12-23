import { useState, useRef, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Sparkles, Send, Loader2, Bot, User } from 'lucide-react';
import {
    useAskAiAdvisorMutation,
    type AiRecommendedProduct,
} from '../aiApiSlice';
import { AiRecommendationCard } from './AiRecommendationCard';

interface Message {
    id: string;
    sender: 'user' | 'ai';
    text: string;
    recommendedProducts?: AiRecommendedProduct[];
}

const QUICK_PROMPTS = [
    'Best laptop for coding & productivity',
    'Recommend a wireless mouse and keyboard',
    'Laptop + accessories bundle for work',
];

let messageCounter = 1;
const createMessageId = () => `msg-${++messageCounter}`;

export const AiAdvisorModal = () => {
    const [open, setOpen] = useState(false);
    const [prompt, setPrompt] = useState('');
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            sender: 'ai',
            text: 'Hello! I am your LaptopVerse AI Advisor. Ask me for laptops, accessories (mice, keyboards, hubs, bags), or a complete setup — e.g. "Gaming laptop under $1200" or "Wireless mouse for MacBook Air".',
        },
    ]);

    const [askAi, { isLoading }] = useAskAiAdvisorMutation();
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (open) {
            scrollToBottom();
        }
    }, [messages, open]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(
                textareaRef.current.scrollHeight,
                140
            )}px`;
        }
    }, [prompt]);

    const sendPrompt = async (textToSend: string) => {
        const trimmed = textToSend.trim();
        if (!trimmed || isLoading) return;

        const userMsg: Message = {
            id: createMessageId(),
            sender: 'user',
            text: trimmed,
        };

        setMessages((prev) => [...prev, userMsg]);
        setPrompt('');

        try {
            const res = await askAi({ prompt: trimmed }).unwrap();
            const aiMsg: Message = {
                id: createMessageId(),
                sender: 'ai',
                text: res.data.answer,
                recommendedProducts: res.data.recommendedProducts || [],
            };
            setMessages((prev) => [...prev, aiMsg]);
        } catch {
            const errorMsg: Message = {
                id: createMessageId(),
                sender: 'ai',
                text: 'Sorry, I failed to process your request. Please try again.',
            };
            setMessages((prev) => [...prev, errorMsg]);
        }
    };

    const handleSend = () => {
        void sendPrompt(prompt);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    title="Ask AI Advisor"
                    aria-label="Ask AI Advisor"
                    className="group flex items-center justify-center gap-1.5 h-9 px-2.5 md:px-3.5 rounded-full bg-indigo-500/12 hover:bg-indigo-500/20 border border-indigo-400/35 hover:border-indigo-400/60 text-indigo-200 hover:text-white text-xs font-semibold shadow-[0_0_16px_rgba(99,102,241,0.16)] hover:shadow-[0_0_22px_rgba(99,102,241,0.28)] transition-all duration-200 cursor-pointer shrink-0"
                >
                    <Sparkles className="size-3.5 text-indigo-300 group-hover:text-indigo-200 transition-colors shrink-0" />
                    <span className="hidden md:inline whitespace-nowrap">Ask AI</span>
                </button>
            </DialogTrigger>

            <DialogContent className="w-[calc(100%-2rem)] sm:max-w-137.5 max-h-[85vh] flex flex-col bg-[#0f172a] border-slate-800 text-white p-4 sm:p-6 rounded-2xl shadow-2xl">
                <DialogHeader className="border-b border-slate-800 pb-4 shrink-0">
                    <DialogTitle className="flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-white">
                        <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                            <Sparkles className="size-5" />
                        </div>
                        LaptopVerse AI Advisor
                    </DialogTitle>
                </DialogHeader>

                {/* Message Container */}
                <div className="flex-1 min-h-48 max-h-96 overflow-y-auto space-y-4 py-4 pr-1 scrollbar-thin scrollbar-thumb-slate-700">
                    {messages.map((m) => (
                        <div
                            key={m.id}
                            className={`flex gap-3 text-sm ${m.sender === 'user' ? 'justify-end' : 'justify-start'
                                }`}
                        >
                            {m.sender === 'ai' && (
                                <div className="size-8 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shrink-0">
                                    <Bot className="size-4 text-indigo-400" />
                                </div>
                            )}

                            <div className="max-w-[82%] space-y-2.5">
                                <div
                                    className={`p-3.5 rounded-2xl leading-relaxed whitespace-pre-line ${m.sender === 'user'
                                            ? 'bg-blue-600 text-white rounded-tr-none'
                                            : 'bg-slate-800/90 text-slate-200 border border-slate-700/60 rounded-tl-none'
                                        }`}
                                >
                                    {m.text}
                                </div>

                                {m.sender === 'ai' &&
                                    m.recommendedProducts &&
                                    m.recommendedProducts.length > 0 && (
                                        <div className="space-y-2">
                                            {m.recommendedProducts.map((product) => (
                                                <AiRecommendationCard
                                                    key={product._id}
                                                    product={product}
                                                    onSelect={() => setOpen(false)}
                                                />
                                            ))}
                                        </div>
                                    )}
                            </div>

                            {m.sender === 'user' && (
                                <div className="size-8 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center shrink-0">
                                    <User className="size-4 text-blue-400" />
                                </div>
                            )}
                        </div>
                    ))}

                    {messages.length === 1 && !isLoading && (
                        <div className="pl-11 flex flex-wrap gap-2 pt-1">
                            {QUICK_PROMPTS.map((suggestion) => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => void sendPrompt(suggestion)}
                                    className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-800/80 hover:bg-indigo-600/20 text-slate-300 hover:text-indigo-200 border border-slate-700 hover:border-indigo-500/50 transition-colors cursor-pointer text-left"
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    )}

                    {isLoading && (
                        <div className="flex gap-3 text-sm justify-start">
                            <div className="size-8 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shrink-0">
                                <Bot className="size-4 text-indigo-400" />
                            </div>
                            <div className="p-3.5 rounded-2xl bg-slate-800/90 text-slate-400 border border-slate-700/60 rounded-tl-none flex items-center gap-2">
                                <Loader2 className="size-4 animate-spin text-indigo-400" />
                                <span>Finding the best laptops &amp; accessories for you...</span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Bar */}
                <div className="flex gap-2 pt-3 border-t border-slate-800 items-end shrink-0">
                    <textarea
                        ref={textareaRef}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Ask about laptops, mice, keyboards, or setups..."
                        rows={1}
                        className="flex-1 bg-slate-900/80 border border-slate-700 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm sm:text-base p-3 resize-none overflow-y-auto max-h-35 min-h-12 scrollbar-thin scrollbar-thumb-slate-700"
                    />
                    <Button
                        onClick={handleSend}
                        disabled={isLoading || !prompt.trim()}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 sm:px-5 h-12 shrink-0 rounded-xl cursor-pointer"
                    >
                        {isLoading ? (
                            <Loader2 className="size-5 animate-spin" />
                        ) : (
                            <Send className="size-5" />
                        )}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};