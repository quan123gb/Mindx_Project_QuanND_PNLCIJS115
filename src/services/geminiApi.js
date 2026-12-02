const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
// Dùng trực tiếp 1 model ổn định, không lặp nhiều request gây trễ
const GEMINI_MODEL = "gemini-3.8-flash";

/**
 * Gửi tin nhắn dạng Streaming (chữ hiện ra ngay lập tức khi AI đang gõ)
 * @param {Array} chatHistory - Mảng tin nhắn [{ role: "user" | "bot", text: "..." }]
 * @param {string} language - "vi" | "en"
 * @param {function} onChunk - Callback nhận từng đoạn chữ mới để cập nhật UI ngay
 */
export async function askGeminiAssistantStream(chatHistory, language = "vi", onChunk) {
    if (!GEMINI_API_KEY) {
        throw new Error(
            language === "vi"
                ? "Chưa cấu hình VITE_GEMINI_API_KEY trong file .env"
                : "Missing VITE_GEMINI_API_KEY in .env file"
        );
    }

    // Dùng streamGenerateContent?alt=sse để nhận dữ liệu tức thì
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:streamGenerateContent?alt=sse&key=${GEMINI_API_KEY}`;

    const systemPrompt =
        language === "vi"
            ? "Bạn là Trợ lý AI của nền tảng tuyển dụng JobVN. Trả lời ngắn gọn, súc tích, thân thiện bằng tiếng Việt về viết CV, tìm việc làm và phỏng vấn."
            : "You are JobVN's AI Career Assistant. Reply concisely and practically in English about CVs, job search, and interviews.";

    // Chỉ giữ tối đa 6 tin nhắn gần nhất để payload nhẹ và gửi nhanh hơn
    const recentHistory = chatHistory.slice(-6).map((msg) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.text }]
    }));

    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: recentHistory,
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 500,
                // Tắt thinking budget để phản hồi câu hỏi ngắn dưới 1 giây
                thinkingConfig: {
                    thinkingBudget: 0
                }
            }
        })
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || "Lỗi kết nối Gemini API");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let fullText = "";

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
            if (line.startsWith("data: ")) {
                const jsonStr = line.slice(6).trim();
                if (!jsonStr || jsonStr === "[DONE]") continue;
                try {
                    const parsed = JSON.parse(jsonStr);
                    const partText = parsed?.candidates?.[0]?.content?.parts?.[0]?.text || "";
                    if (partText) {
                        fullText += partText;
                        if (onChunk) onChunk(fullText);
                    }
                } catch {
                    // Bỏ qua mảnh JSON chưa hoàn chỉnh giữa các gói tin
                }
            }
        }
    }

    return fullText.trim();
}