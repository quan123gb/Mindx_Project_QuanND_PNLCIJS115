import React, { useContext, useEffect, useRef, useState } from "react";
import { LanguageContext } from "@/components/layout/Header/Header";
import { askGeminiAssistantStream } from "@/services/geminiApi";

const CHAT_CACHE_PREFIX = "jobvn_ai_reply_";
const MAX_HISTORY_MESSAGES = 6;

// ==========================================
// 1. KHO CÂU TRẢ LỜI CÓ SẴN (TRẢ LỜI TỨC THÌ)
// ==========================================
const CANNED_QA = {
    vi: [
        {
            keywords: ["mục tiêu nghề nghiệp", "muc tieu nghe nghiep", "cv summary"],
            answer:
                "Để viết **Mục tiêu nghề nghiệp** ấn tượng trong CV, bạn nên gói gọn trong 3–4 dòng theo công thức:\n\n" +
                "1. **Vị trí & kinh nghiệm hiện tại:** Nêu rõ chức danh mong muốn và thế mạnh cốt lõi.\n" +
                "2. **Giá trị mang lại:** Kỹ năng/công cụ giúp giải quyết công việc cho công ty.\n" +
                "3. **Định hướng 1–2 năm tới:** Mục tiêu phát triển gắn liền với doanh nghiệp.\n\n" +
                "💡 *Ví dụ (Fresher IT):* \"Lập trình viên Frontend nắm vững ReactJS, Tailwind CSS và RESTful API. Mong muốn đóng góp xây dựng giao diện tối ưu trải nghiệm người dùng tại công ty và phát triển thành Middle Frontend Developer trong 2 năm tới.\""
        },
        {
            keywords: ["điểm mạnh", "điểm yếu", "diem manh", "diem yeu", "strengths"],
            answer:
                "Mẹo trả lời câu hỏi **Điểm mạnh / Điểm yếu** khi phỏng vấn:\n\n" +
                "✅ **Điểm mạnh:** Chọn 2 kỹ năng sát với JD nhất và kèm **dẫn chứng thực tế** (VD: *\"Em có khả năng tự học nhanh và làm việc nhóm tốt, từng hoàn thành đồ án web tuyển dụng đúng hạn 3 tuần cùng nhóm 4 người\"*).\n\n" +
                "⚡ **Điểm yếu:** Chọn một điểm yếu không chí mạng và nêu **cách bạn đang khắc phục** (VD: *\"Trước đây em hơi cầu toàn nên hay mất nhiều thời gian cho chi tiết nhỏ; hiện tại em đã khắc phục bằng cách lập checklist ưu tiên công việc theo từng mốc thời gian\"*)."
        },
        {
            keywords: ["fresher it", "kỹ năng cần có", "ky nang can co", "junior developer"],
            answer:
                "Bộ kỹ năng quan trọng giúp **Fresher IT** dễ trúng tuyển:\n\n" +
                "1. **Nền tảng chuyên môn vững:** Thành thạo ít nhất 1 ngôn ngữ/framework (VD: ReactJS/NodeJS, Java Spring Boot hoặc .NET) và hiểu rõ OOP, cấu trúc dữ liệu, REST API.\n" +
                "2. **Công cụ thực tế:** Sử dụng thành thạo Git/GitHub, biết đọc tài liệu tiếng Anh và debug cơ bản.\n" +
                "3. **Sản phẩm cá nhân (Portfolio):** Có 2–3 dự án thực tế đưa lên GitHub kèm link demo chạy thật để nhà tuyển dụng kiểm chứng năng lực."
        },
        {
            keywords: ["tạo cv", "tao cv", "mẫu cv", "mau cv", "viết cv"],
            answer:
                "Bạn có thể tạo CV chuyên nghiệp ngay trên **JobVN** chỉ với 3 bước:\n\n" +
                "1. Trên thanh menu, chọn **Công cụ $\\rightarrow$ Tạo CV**.\n" +
                "2. Điền thông tin cá nhân, học vấn, kinh nghiệm, kỹ năng và chọn mẫu thiết kế phù hợp.\n" +
                "3. Xem trước bản CV hoàn chỉnh và tải xuống hoặc dùng để ứng tuyển trực tiếp vào các vị trí đang mở trên JobVN."
        },
        {
            keywords: ["ứng tuyển", "ung tuyen", "tìm việc", "tim viec", "nộp hồ sơ"],
            answer:
                "Để tìm việc và ứng tuyển nhanh trên **JobVN**:\n\n" +
                "1. Nhập **chức danh / kỹ năng** và chọn **khu vực** ngay tại thanh tìm kiếm trang chủ (hoặc vào mục **Việc làm**).\n" +
                "2. Bấm vào tin tuyển dụng phù hợp để xem chi tiết mô tả công việc, mức lương và phúc lợi.\n" +
                "3. Nhấn nút **Ứng tuyển ngay** để gửi hồ sơ trực tiếp đến Nhà tuyển dụng."
        },
        {
            keywords: ["lương thử việc", "luong thu viec", "thử việc bao lâu"],
            answer:
                "Theo Bộ luật Lao động Việt Nam hiện hành:\n\n" +
                "• **Mức lương thử việc:** Ít nhất bằng **85%** mức lương chính thức của công việc đó.\n" +
                "• **Thời gian thử việc:** Tối đa **60 ngày** đối với công việc yêu cầu trình độ cao đẳng trở lên, và tối đa **30 ngày** đối với trình độ trung cấp hoặc công nhân kỹ thuật."
        }
    ],
    en: [
        {
            keywords: ["cv summary", "objective", "career summary"],
            answer:
                "To write a strong **CV Summary**, keep it to 3–4 concise lines:\n\n" +
                "1. **Role & Core Strengths:** State your target title and key technical/soft skills.\n" +
                "2. **Value Proposition:** Highlight measurable achievements or projects.\n" +
                "3. **Career Goal:** Align your 1–2 year growth plan with the company's needs.\n\n" +
                "💡 *Example:* \"Frontend Developer skilled in ReactJS, Tailwind CSS, and REST APIs, passionate about building fast, user-centric web apps and growing into a Middle Frontend role.\""
        },
        {
            keywords: ["strengths", "weaknesses", "strength", "weakness"],
            answer:
                "How to answer **Strengths & Weaknesses** effectively:\n\n" +
                "✅ **Strengths:** Pick 2 skills directly relevant to the job description and back them up with a concrete example or result.\n\n" +
                "⚡ **Weaknesses:** Share a genuine, non-critical area for improvement and focus on the **concrete steps you're taking to improve it** (e.g., using time-blocking to overcome over-focusing on minor details)."
        },
        {
            keywords: ["junior developer", "essential skills", "fresher it"],
            answer:
                "Essential skills to stand out as a **Junior Developer**:\n\n" +
                "1. **Solid Core Fundamentals:** Proficiency in one main stack (e.g., React/Node.js, Java, or .NET), clean code practices, and RESTful APIs.\n" +
                "2. **Developer Workflow:** Practical experience with Git/GitHub, debugging, and reading technical documentation.\n" +
                "3. **Live Portfolio:** 2–3 deployed projects on GitHub that demonstrate real problem-solving ability."
        }
    ]
};

function findCannedAnswer(question, language) {
    const normalized = question.trim().toLowerCase();
    if (!normalized) return null;

    const list = CANNED_QA[language] || CANNED_QA.vi;
    for (const item of list) {
        if (item.keywords.some((kw) => normalized.includes(kw))) {
            return item.answer;
        }
    }
    return null;
}

function getCachedReply(question, language) {
    try {
        const key = `${CHAT_CACHE_PREFIX}${language}_${question.trim().toLowerCase()}`;
        return sessionStorage.getItem(key);
    } catch {
        return null;
    }
}

function setCachedReply(question, language, reply) {
    try {
        if (!reply || reply.startsWith("⚠️")) return;
        const key = `${CHAT_CACHE_PREFIX}${language}_${question.trim().toLowerCase()}`;
        sessionStorage.setItem(key, reply);
    } catch {
        // Bỏ qua nếu sessionStorage đầy
    }
}

export function GeminiChatBot() {
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isStreaming, setIsStreaming] = useState(false);

    const t = {
        vi: {
            botName: "Trợ lý nghề nghiệp AI",
            status: "Kết nối Gemini • Sẵn sàng hỗ trợ",
            welcome:
                "Xin chào! Mình là trợ lý AI của JobVN. Bạn có thể chọn nhanh gợi ý bên dưới hoặc nhập bất kỳ câu hỏi nào về CV, phỏng vấn và việc làm!",
            placeholder: "Nhập câu hỏi bất kỳ của bạn...",
            sendBtn: "Gửi",
            stopBtn: "Dừng",
            typing: "Đang phản hồi...",
            clearBtn: "Làm mới",
            quickPrompts: [
                "Cách viết mục tiêu nghề nghiệp trong CV?",
                "Mẹo trả lời câu hỏi điểm mạnh / điểm yếu",
                "Kỹ năng cần có cho Fresher IT"
            ]
        },
        en: {
            botName: "AI Career Assistant",
            status: "Powered by Gemini • Online",
            welcome:
                "Hello! I'm JobVN's AI assistant. Pick a quick topic below or ask me anything about CVs, interviews, or job hunting!",
            placeholder: "Ask anything about jobs or CVs...",
            sendBtn: "Send",
            stopBtn: "Stop",
            typing: "Responding...",
            clearBtn: "Reset",
            quickPrompts: [
                "How to write a strong CV summary?",
                "Tips for answering strengths & weaknesses",
                "Essential skills for Junior Developers"
            ]
        }
    }[language];

    const [messages, setMessages] = useState([
        { id: "welcome", role: "bot", text: t.welcome }
    ]);

    const messagesEndRef = useRef(null);
    const abortFlagRef = useRef(false);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: isStreaming ? "auto" : "smooth"
        });
    }, [messages, isLoading, isOpen, isStreaming]);

    useEffect(() => {
        setMessages((prev) => {
            if (prev.length === 1 && prev[0].id === "welcome") {
                return [{ id: "welcome", role: "bot", text: t.welcome }];
            }
            return prev;
        });
    }, [language, t.welcome]);

    const handleStopStreaming = () => {
        abortFlagRef.current = true;
        setIsLoading(false);
        setIsStreaming(false);
    };

    const handleSendMessage = async (customText) => {
        const textToSend = (typeof customText === "string" ? customText : input).trim();
        if (!textToSend || isLoading || isStreaming) return;

        const userMsg = {
            id: Date.now().toString(),
            role: "user",
            text: textToSend
        };

        const botMsgId = (Date.now() + 1).toString();
        const updatedHistory = [...messages, userMsg];

        setMessages(updatedHistory);
        if (typeof customText !== "string") {
            setInput("");
        }

        // BƯỚC 1: Ưu tiên trả lời tức thì từ Kho câu trả lời có sẵn (0ms, không tốn quota API)
        const cannedAnswer = findCannedAnswer(textToSend, language);
        if (cannedAnswer) {
            setMessages((prev) => [
                ...prev,
                { id: botMsgId, role: "bot", text: cannedAnswer }
            ]);
            return;
        }

        // BƯỚC 2: Kiểm tra Cache sessionStorage nếu câu hỏi này đã từng được hỏi trước đó
        const cachedReply = getCachedReply(textToSend, language);
        if (cachedReply) {
            setMessages((prev) => [
                ...prev,
                { id: botMsgId, role: "bot", text: cachedReply }
            ]);
            return;
        }

        // BƯỚC 3: Câu hỏi tự do mới -> Gọi Gemini API Streaming (tự động fallback model)
        abortFlagRef.current = false;
        setIsLoading(true);

        try {
            const apiHistory = updatedHistory
                .filter((m) => m.id !== "welcome")
                .slice(-MAX_HISTORY_MESSAGES);

            let isFirstChunk = true;
            let finalReply = "";

            await askGeminiAssistantStream(apiHistory, language, (partialText) => {
                if (abortFlagRef.current) return;
                finalReply = partialText;

                if (isFirstChunk) {
                    isFirstChunk = false;
                    setIsLoading(false);
                    setIsStreaming(true);
                    setMessages((prev) => [
                        ...prev,
                        { id: botMsgId, role: "bot", text: partialText }
                    ]);
                } else {
                    setMessages((prev) =>
                        prev.map((m) =>
                            m.id === botMsgId ? { ...m, text: partialText } : m
                        )
                    );
                }
            });

            if (!abortFlagRef.current && finalReply) {
                setCachedReply(textToSend, language, finalReply);
            }
        } catch (error) {
            if (!abortFlagRef.current) {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: botMsgId,
                        role: "bot",
                        text: `⚠️ ${error.message}`
                    }
                ]);
            }
        } finally {
            setIsLoading(false);
            setIsStreaming(false);
        }
    };

    const handleResetChat = () => {
        abortFlagRef.current = true;
        setIsLoading(false);
        setIsStreaming(false);
        setMessages([{ id: "welcome", role: "bot", text: t.welcome }]);
    };

    return (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
            {/* Cửa sổ khung chat */}
            {isOpen && (
                <div className="mb-3 w-[340px] sm:w-[390px] h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
                    {/* Header khung chat */}
                    <div className="bg-gradient-to-r from-[#ea7c24] to-[#d66a15] px-4 py-3.5 text-white flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-lg">
                                ✨
                            </div>
                            <div>
                                <h3 className="text-sm font-bold leading-tight">
                                    {t.botName}
                                </h3>
                                <p className="text-[11px] text-orange-100 flex items-center gap-1.5 mt-0.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-300 inline-block" />
                                    {t.status}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={handleResetChat}
                                title={t.clearBtn}
                                className="px-2 py-1 text-[11px] rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
                            >
                                {t.clearBtn}
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-sm font-bold cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>
                    </div>

                    {/* Danh sách tin nhắn */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f8fafc]">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex ${
                                    msg.role === "user" ? "justify-end" : "justify-start"
                                }`}
                            >
                                <div
                                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs md:text-[13px] leading-relaxed whitespace-pre-line shadow-2xs ${
                                        msg.role === "user"
                                            ? "bg-[#ea7c24] text-white rounded-br-sm"
                                            : "bg-white text-slate-800 border border-gray-200 rounded-bl-sm"
                                    }`}
                                >
                                    {msg.text}
                                </div>
                            </div>
                        ))}

                        {/* Gợi ý câu hỏi nhanh ở đầu cuộc trò chuyện */}
                        {messages.length === 1 && !isLoading && (
                            <div className="pt-1 space-y-1.5">
                                {t.quickPrompts.map((prompt, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => handleSendMessage(prompt)}
                                        className="block w-full text-left px-3 py-2 rounded-xl bg-white border border-orange-200 hover:bg-orange-50 text-xs text-slate-700 transition-colors cursor-pointer"
                                    >
                                        💡 {prompt}
                                    </button>
                                ))}
                            </div>
                        )}

                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="px-3.5 py-2 rounded-2xl bg-white border border-gray-200 text-xs text-gray-500 animate-pulse">
                                    ✨ {t.typing}
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Ô nhập tin nhắn */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (isLoading || isStreaming) {
                                handleStopStreaming();
                            } else {
                                handleSendMessage();
                            }
                        }}
                        className="p-3 bg-white border-t border-gray-100 flex items-center gap-2"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={t.placeholder}
                            disabled={isLoading || isStreaming}
                            className="flex-1 px-3.5 py-2 text-xs md:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24] disabled:bg-gray-50"
                        />
                        {isLoading || isStreaming ? (
                            <button
                                type="button"
                                onClick={handleStopStreaming}
                                className="px-4 py-2 rounded-xl bg-gray-600 hover:bg-gray-700 text-white text-xs md:text-sm font-semibold transition-colors cursor-pointer"
                            >
                                {t.stopBtn}
                            </button>
                        ) : (
                            <button
                                type="submit"
                                disabled={!input.trim()}
                                className="px-4 py-2 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] disabled:opacity-50 text-white text-xs md:text-sm font-semibold transition-colors cursor-pointer"
                            >
                                {t.sendBtn}
                            </button>
                        )}
                    </form>
                </div>
            )}

            {/* Nút tròn mở/đóng Chatbot */}
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="w-14 h-14 rounded-full bg-gradient-to-r from-[#ea7c24] to-[#d66a15] hover:scale-105 active:scale-95 text-white shadow-lg flex items-center justify-center text-2xl transition-transform cursor-pointer"
                aria-label="Open AI Career Chatbot"
            >
                {isOpen ? "✕" : "🤖"}
            </button>
        </div>
    );
}