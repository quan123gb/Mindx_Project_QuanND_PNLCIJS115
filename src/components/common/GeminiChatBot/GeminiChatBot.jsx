import React, { useState, useContext, useRef, useEffect } from "react";
import { LanguageContext } from "@/components/layout/Header/Header";
import {
    askGeminiAssistantStream,
    INITIAL_QUICK_QUESTIONS,
    SUPPORT_ZALO_LINK,
    SUPPORT_ZALO_PHONE
} from "@/services/geminiApi";

export function GeminiChatBot() {
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [showZaloButton, setShowZaloButton] = useState(false);

    // Danh sách câu hỏi gợi ý thay đổi nối tiếp theo từng bước hội thoại
    const [suggestedQuestions, setSuggestedQuestions] = useState(
        INITIAL_QUICK_QUESTIONS[language] || INITIAL_QUICK_QUESTIONS.vi
    );

    const [messages, setMessages] = useState([
        {
            role: "bot",
            text:
                language === "vi"
                    ? "Xin chào! Tôi là Trợ lý JobVN. Bạn hãy chọn một chủ đề bên dưới hoặc nhập câu hỏi cần tư vấn nhé:"
                    : "Hello! I'm JobVN Assistant. Pick a topic below or type your question:"
        }
    ]);

    const messagesEndRef = useRef(null);

    // Cập nhật câu hỏi gợi ý khi đổi ngôn ngữ VN / EN
    useEffect(() => {
        setSuggestedQuestions(
            INITIAL_QUICK_QUESTIONS[language] || INITIAL_QUICK_QUESTIONS.vi
        );
    }, [language]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isTyping]);

    const handleSendMessage = async (questionText) => {
        const textToSend = (questionText ?? input).trim();
        if (!textToSend || isTyping) return;

        const updatedHistory = [...messages, { role: "user", text: textToSend }];
        // Thêm tin nhắn bot rỗng để hứng dữ liệu streaming
        setMessages([...updatedHistory, { role: "bot", text: "" }]);
        setInput("");
        setIsTyping(true);

        try {
            const result = await askGeminiAssistantStream(
                updatedHistory,
                language,
                (streamedText) => {
                    setMessages((prev) => {
                        const copy = [...prev];
                        copy[copy.length - 1] = { role: "bot", text: streamedText };
                        return copy;
                    });
                }
            );

            // Cập nhật danh sách câu hỏi nối tiếp tiếp theo
            if (Array.isArray(result?.nextQuestions)) {
                setSuggestedQuestions(result.nextQuestions);
            }

            // Nếu người dùng hỏi câu ngoài kịch bản -> bật nút kết nối Zalo 0123456789
            setShowZaloButton(Boolean(result?.isCustomQuestion));
        } finally {
            setIsTyping(false);
        }
    };

    return (
        <div className="fixed bottom-5 right-5 z-50">
            {/* Cửa sổ Chat */}
            {isOpen && (
                <div className="mb-3 w-[340px] sm:w-[380px] rounded-2xl bg-white border border-gray-200 shadow-2xl overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-[#14532d] to-[#166534] px-4 py-3 text-white flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-[#ea7c24] flex items-center justify-center font-bold text-sm">
                                AI
                            </div>
                            <div>
                                <p className="text-sm font-bold leading-tight">
                                    {language === "vi" ? "Trợ lý Tư vấn JobVN" : "JobVN Career Assistant"}
                                </p>
                                <p className="text-[11px] text-green-200">
                                    {language === "vi" ? "Hỗ trợ nhanh 24/7" : "Instant Support 24/7"}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="text-white/80 hover:text-white text-lg font-bold px-1.5 cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    {/* Nội dung tin nhắn */}
                    <div className="p-3.5 h-72 overflow-y-auto bg-[#f7f3eb]/60 space-y-3 text-xs sm:text-sm">
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex ${
                                    msg.role === "user" ? "justify-end" : "justify-start"
                                }`}
                            >
                                <div
                                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line leading-relaxed ${
                                        msg.role === "user"
                                            ? "bg-[#ea7c24] text-white rounded-br-xs"
                                            : "bg-white text-slate-800 border border-gray-200 rounded-bl-xs shadow-2xs"
                                    }`}
                                >
                                    {msg.text || "..."}
                                </div>
                            </div>
                        ))}

                        {/* Nút bấm mở thẳng Zalo 0123456789 khi người dùng hỏi câu hỏi khác */}
                        {showZaloButton && !isTyping && (
                            <div className="flex justify-start">
                                <a
                                    href={SUPPORT_ZALO_LINK}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors"
                                >
                                    <span>💬</span>
                                    <span>
                                        {language === "vi"
                                            ? `Chat Zalo Tư Vấn Viên (${SUPPORT_ZALO_PHONE})`
                                            : `Chat on Zalo (${SUPPORT_ZALO_PHONE})`}
                                    </span>
                                </a>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Các nút câu hỏi mặc định / câu hỏi nối tiếp */}
                    {suggestedQuestions.length > 0 && !isTyping && (
                        <div className="px-3 py-2 bg-white border-t border-gray-100 flex flex-wrap gap-1.5">
                            {suggestedQuestions.map((q, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => handleSendMessage(q)}
                                    className="text-[11px] px-2.5 py-1 rounded-full bg-orange-50 hover:bg-[#ea7c24] text-[#ea7c24] hover:text-white border border-orange-200 transition-colors cursor-pointer text-left"
                                >
                                    {q}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Ô nhập câu hỏi tự do */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleSendMessage();
                        }}
                        className="p-2.5 bg-white border-t border-gray-200 flex items-center gap-2"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={
                                language === "vi"
                                    ? "Nhập câu hỏi khác của bạn..."
                                    : "Ask another question..."
                            }
                            className="flex-1 text-xs sm:text-sm px-3 py-2 rounded-xl border border-gray-300 focus:outline-none focus:border-[#ea7c24]"
                        />
                        <button
                            type="submit"
                            disabled={isTyping || !input.trim()}
                            className="px-3.5 py-2 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                        >
                            {language === "vi" ? "Gửi" : "Send"}
                        </button>
                    </form>
                </div>
            )}

            {/* Nút tròn mở Chatbot ở góc màn hình */}
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="w-13 h-13 rounded-full bg-[#ea7c24] hover:bg-[#d66a15] text-white shadow-lg flex items-center justify-center text-xl font-bold transition-transform hover:scale-105 cursor-pointer ml-auto"
                aria-label="Mở trợ lý tư vấn"
            >
                💬
            </button>
        </div>
    );
}