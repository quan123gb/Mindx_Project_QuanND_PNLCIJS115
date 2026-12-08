const GEMINI_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY || "").trim();

export const SUPPORT_ZALO_PHONE = "0123456789";
export const SUPPORT_ZALO_LINK = `https://zalo.me/${SUPPORT_ZALO_PHONE}`;
const ESCALATE_TOKEN = "[NEED_CONSULTANT]";

let cachedWorkingModels = null;

export const INITIAL_QUICK_QUESTIONS = {
    vi: [
        "Cách tạo CV chuẩn trên JobVN?",
        "Làm sao để nộp đơn ứng tuyển?",
        "Mẹo trả lời phỏng vấn ghi điểm?",
        "Cách đăng tin cho Nhà tuyển dụng?"
    ],
    en: [
        "How to create a CV on JobVN?",
        "How do I apply for a job?",
        "Top interview tips to stand out?",
        "How to post jobs as a Recruiter?"
    ]
};

// Kịch bản trả lời nhanh + các câu hỏi gợi ý nối tiếp nhau
const PRESET_QA_FLOW = {
    vi: {
        "cách tạo cv chuẩn trên jobvn?": {
            answer:
                "Để tạo CV chuyên nghiệp trên **JobVN**, bạn chỉ cần làm theo 3 bước:\n" +
                "1. Vào mục **Công cụ ➔ Tạo CV Online** trên thanh menu.\n" +
                "2. Chọn mẫu thiết kế phù hợp và điền thông tin học vấn, kỹ năng, kinh nghiệm.\n" +
                "3. Nhấn **Xuất ảnh / Lưu CV** để dùng nộp đơn trực tiếp.",
            nextQuestions: [
                "CV nên viết dài bao nhiêu trang?",
                "Kỹ năng nào nên đưa vào CV IT?",
                "Làm sao để nộp đơn ứng tuyển?"
            ]
        },
        "cv nên viết dài bao nhiêu trang?": {
            answer:
                "Với sinh viên mới ra trường hoặc dưới 3 năm kinh nghiệm, độ dài lý tưởng nhất là **1 trang A4** súc tích. Nếu bạn có trên 5 năm kinh nghiệm nhiều dự án, có thể trình bày gọn trong **2 trang**.",
            nextQuestions: [
                "Kỹ năng nào nên đưa vào CV IT?",
                "Mẹo trả lời phỏng vấn ghi điểm?"
            ]
        },
        "kỹ năng nào nên đưa vào cv it?": {
            answer:
                "Bạn nên chia thành 2 nhóm rõ ràng:\n" +
                "• **Chuyên môn (Hard Skills):** Ngôn ngữ lập trình, Framework (ReactJS, NodeJS...), Git, RESTful API, Database.\n" +
                "• **Kỹ năng mềm:** Làm việc nhóm Agile/Scrum, đọc hiểu tài liệu tiếng Anh, giải quyết vấn đề.",
            nextQuestions: [
                "Làm sao để nộp đơn ứng tuyển?",
                "Mẹo trả lời phỏng vấn ghi điểm?"
            ]
        },
        "làm sao để nộp đơn ứng tuyển?": {
            answer:
                "Quy trình ứng tuyển trên **JobVN** rất nhanh gọn:\n" +
                "1. Đăng nhập tài khoản **Ứng viên**.\n" +
                "2. Chọn việc làm ưng ý tại trang **Tìm việc làm** và bấm **Ứng tuyển ngay**.\n" +
                "3. Tải ảnh CV lên, viết thư giới thiệu ngắn và bấm **Gửi hồ sơ**.",
            nextQuestions: [
                "Theo dõi kết quả ứng tuyển ở đâu?",
                "Mẹo trả lời phỏng vấn ghi điểm?"
            ]
        },
        "theo dõi kết quả ứng tuyển ở đâu?": {
            answer:
                "Sau khi nộp đơn, bạn vào mục **Việc làm của tôi / Hồ sơ đã nộp** hoặc kiểm tra biểu tượng **Thông báo (Chuông)** trên Header. Khi Nhà tuyển dụng duyệt hoặc mời phỏng vấn, hệ thống sẽ cập nhật ngay lập tức.",
            nextQuestions: [
                "Mẹo trả lời phỏng vấn ghi điểm?",
                "Cách tạo CV chuẩn trên JobVN?"
            ]
        },
        "mẹo trả lời phỏng vấn ghi điểm?": {
            answer:
                "3 bí quyết giúp bạn tự tin chinh phục nhà tuyển dụng:\n" +
                "• **Tìm hiểu kỹ công ty:** Xem trước sản phẩm, văn hóa và mô tả công việc (JD).\n" +
                "• **Áp dụng công thức STAR:** Trình bày kinh nghiệm theo *Tình huống - Nhiệm vụ - Hành động - Kết quả*.\n" +
                "• **Chuẩn bị câu hỏi ngược lại:** Hỏi về lộ trình phát triển hoặc quy trình làm việc của team.",
            nextQuestions: [
                "Cách hỏi mức lương khéo léo?",
                "Làm sao để nộp đơn ứng tuyển?"
            ]
        },
        "cách hỏi mức lương khéo léo?": {
            answer:
                "Hãy đưa ra một **khoảng lương kỳ vọng** (ví dụ: 12 – 15 triệu) dựa trên năng lực và mặt bằng thị trường, đồng thời nhấn mạnh bạn sẵn sàng trao đổi linh hoạt theo chế độ đãi ngộ và cơ hội học hỏi tại công ty.",
            nextQuestions: [
                "Cách tạo CV chuẩn trên JobVN?",
                "Làm sao để nộp đơn ứng tuyển?"
            ]
        },
        "cách đăng tin cho nhà tuyển dụng?": {
            answer:
                "Dành cho doanh nghiệp tuyển dụng:\n" +
                "1. Đăng ký / Đăng nhập bằng vai trò **Nhà tuyển dụng**.\n" +
                "2. Vào **Kênh Tuyển Dụng ➔ Đăng tin**.\n" +
                "3. Điền chức danh, mức lương, mô tả và bấm **Đăng tin tuyển dụng** — tin sẽ hiển thị ngay cho ứng viên.",
            nextQuestions: [
                "Cách xem CV và trả kết quả ứng viên?",
                "Cách tạo CV chuẩn trên JobVN?"
            ]
        },
        "cách xem cv và trả kết quả ứng viên?": {
            answer:
                "Tại trang **Quản lý tin tuyển dụng**, cột **Thông tin ứng viên nộp đơn** sẽ hiển thị toàn bộ hồ sơ. Bạn có thể bấm **Xem CV** để xem chi tiết, **Trả kết quả** (Chấp nhận/Từ chối) hoặc **Phỏng vấn** trực tuyến.",
            nextQuestions: [
                "Cách đăng tin cho Nhà tuyển dụng?",
                "Làm sao để nộp đơn ứng tuyển?"
            ]
        }
    },
    en: {
        "how to create a cv on jobvn?": {
            answer:
                "To create a professional CV on **JobVN**:\n" +
                "1. Open **Tools ➔ Create CV Online** from the top menu.\n" +
                "2. Pick a template and fill in your education, skills, and experience.\n" +
                "3. Click **Export / Save CV** to use it for job applications.",
            nextQuestions: [
                "How long should my CV be?",
                "How do I apply for a job?"
            ]
        },
        "how long should my cv be?": {
            answer:
                "For fresh graduates or candidates with under 3 years of experience, a concise **1-page CV** works best. Senior candidates with 5+ years of experience can use **2 pages**.",
            nextQuestions: [
                "How do I apply for a job?",
                "Top interview tips to stand out?"
            ]
        },
        "how do i apply for a job?": {
            answer:
                "Applying on **JobVN** takes just 3 steps:\n" +
                "1. Log in with your **Candidate** account.\n" +
                "2. Browse **Find Jobs** and click **Apply Now** on any job.\n" +
                "3. Upload your CV image, add a short cover letter, and submit.",
            nextQuestions: [
                "Where can I track my application status?",
                "Top interview tips to stand out?"
            ]
        },
        "where can i track my application status?": {
            answer:
                "You can check your **Applied Jobs** page or click the **Notification Bell** in the header for real-time updates from recruiters.",
            nextQuestions: [
                "Top interview tips to stand out?",
                "How to create a CV on JobVN?"
            ]
        },
        "top interview tips to stand out?": {
            answer:
                "3 key tips for interview success:\n" +
                "• **Research the company** and review the job requirements beforehand.\n" +
                "• **Use the STAR method** (Situation, Task, Action, Result) to explain achievements.\n" +
                "• **Ask thoughtful questions** about team workflow and growth opportunities.",
            nextQuestions: [
                "How to post jobs as a Recruiter?",
                "How to create a CV on JobVN?"
            ]
        },
        "how to post jobs as a recruiter?": {
            answer:
                "1. Log in as a **Recruiter**.\n" +
                "2. Go to **Recruiter Portal ➔ Post a Job**.\n" +
                "3. Fill in the job title, salary, and description, then click **Publish Job Post**.",
            nextQuestions: [
                "How to create a CV on JobVN?",
                "How do I apply for a job?"
            ]
        }
    }
};

// Tự động hỏi Google danh sách model mà API Key hiện tại được phép dùng
async function discoverAvailableModels() {
    if (cachedWorkingModels && cachedWorkingModels.length > 0) {
        return cachedWorkingModels;
    }

    const fallbackList = [
        "gemini-2.5-flash",
        "gemini-2.5-pro",
        "gemini-2.0-flash",
        "gemini-flash-latest"
    ];

    try {
        const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
                GEMINI_API_KEY
            )}`
        );
        if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(errJson?.error?.message || `HTTP ${res.status}`);
        }

        const data = await res.json();
        const models = Array.isArray(data?.models) ? data.models : [];

        // Chỉ giữ các model hỗ trợ generateContent và thuộc họ gemini (bỏ embedding/imagen/veo/tts)
        const supportedNames = models
            .filter(
                (m) =>
                    Array.isArray(m.supportedGenerationMethods) &&
                    m.supportedGenerationMethods.includes("generateContent") &&
                    m.name?.includes("gemini") &&
                    !m.name?.includes("embedding") &&
                    !m.name?.includes("image") &&
                    !m.name?.includes("tts") &&
                    !m.name?.includes("robotics")
            )
            .map((m) => m.name.replace(/^models\//, ""));

        if (supportedNames.length > 0) {
            // Ưu tiên model flash lên đầu để tốc độ phản hồi nhanh nhất
            supportedNames.sort((a, b) => {
                const aFlash = a.includes("flash") ? 0 : 1;
                const bFlash = b.includes("flash") ? 0 : 1;
                return aFlash - bFlash;
            });
            cachedWorkingModels = supportedNames;
            return supportedNames;
        }
    } catch (err) {
        console.warn("Không lấy được danh sách model tự động:", err.message);
        throw err; // Ném lỗi ra nếu API Key không hợp lệ để báo rõ
    }

    return fallbackList;
}

// Hiệu ứng gõ chữ mượt mà ra giao diện
async function streamTextToUI(text, onChunk) {
    if (!onChunk) return text;
    const words = text.split(" ");
    let current = "";
    for (let i = 0; i < words.length; i++) {
        current += (i === 0 ? "" : " ") + words[i];
        onChunk(current);
        await new Promise((r) => setTimeout(r, 12));
    }
    return text;
}

// Gọi Streaming SSE
async function tryStreamGenerate(modelName, payload, onChunk) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent?alt=sse&key=${encodeURIComponent(
        GEMINI_API_KEY
    )}`;

    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `HTTP ${response.status}`);
    }

    if (!response.body) {
        throw new Error("Trình duyệt không hỗ trợ ReadableStream");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let rawFullText = "";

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
                        rawFullText += partText;
                        const cleanStreamingText = rawFullText
                            .replace(ESCALATE_TOKEN, "")
                            .trim();
                        if (onChunk) onChunk(cleanStreamingText);
                    }
                } catch {
                    // Bỏ qua mảnh JSON chưa hoàn chỉnh
                }
            }
        }
    }

    if (!rawFullText.trim()) {
        throw new Error("Stream rỗng");
    }

    return rawFullText;
}

// Gọi JSON chuẩn (generateContent)
async function tryStandardGenerate(modelName, payload, onChunk) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
        GEMINI_API_KEY
    )}`;

    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawFullText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    if (!rawFullText.trim()) {
        throw new Error("Phản hồi từ Gemini rỗng");
    }

    const cleanText = rawFullText.replace(ESCALATE_TOKEN, "").trim();
    await streamTextToUI(cleanText, onChunk);
    return rawFullText;
}

export async function askGeminiAssistantStream(chatHistory, language = "vi", onChunk) {
    const lastUserMsg = [...chatHistory].reverse().find((m) => m.role === "user");
    const rawQuestion = (lastUserMsg?.text || "").trim();
    const normalizedKey = rawQuestion.toLowerCase();

    const langDict = PRESET_QA_FLOW[language] || PRESET_QA_FLOW.vi;
    const matchedPreset = langDict[normalizedKey];

    // 1. Câu hỏi mặc định -> Trả lời nhanh + gợi ý câu hỏi nối tiếp
    if (matchedPreset) {
        await streamTextToUI(matchedPreset.answer, onChunk);
        return {
            text: matchedPreset.answer,
            nextQuestions: matchedPreset.nextQuestions || INITIAL_QUICK_QUESTIONS[language],
            needConsultant: false
        };
    }

    const zaloContactFooter =
        language === "vi"
            ? `\n\n📞 Vấn đề này cần được tư vấn chuyên sâu trực tiếp. Bạn vui lòng liên hệ **Nhân viên tư vấn JobVN** qua Zalo: **[${SUPPORT_ZALO_PHONE}](${SUPPORT_ZALO_LINK})** để được hỗ trợ rõ hơn nhé!`
            : `\n\n📞 This topic requires specialized support. Please connect directly with a **JobVN Consultant** via Zalo: **[${SUPPORT_ZALO_PHONE}](${SUPPORT_ZALO_LINK})** for further assistance!`;

    if (!GEMINI_API_KEY) {
        const missingKeyMsg =
            language === "vi"
                ? "⚠️ Chưa cấu hình `VITE_GEMINI_API_KEY` trong file `.env` hoặc Vercel Environment Variables."
                : "⚠️ Missing `VITE_GEMINI_API_KEY` in `.env` or Vercel Environment Variables.";
        await streamTextToUI(missingKeyMsg, onChunk);
        return {
            text: missingKeyMsg,
            nextQuestions: INITIAL_QUICK_QUESTIONS[language],
            needConsultant: false
        };
    }

    const systemPrompt =
        language === "vi"
            ? `Bạn là Trợ lý AI thông minh của nền tảng tuyển dụng JobVN.
- Hãy vận dụng kiến thức chuyên môn của bạn về viết CV, định hướng nghề nghiệp, kỹ năng chuyên ngành, lương thưởng, phỏng vấn và kiến thức chung để trả lời rõ ràng, hữu ích, súc tích bằng tiếng Việt.
- KHÔNG chèn số điện thoại hay Zalo cho các câu hỏi kiến thức thông thường.
- CHỈ KHI người dùng hỏi các vấn đề quá chuyên sâu, tranh chấp/khiếu nại tài khoản, kiểm tra dữ liệu hồ sơ thực tế trên hệ thống, tư vấn hợp đồng đặc thù hoặc yêu cầu gặp nhân viên thật tư vấn, hãy trả lời ngắn gọn và kết thúc bằng chuỗi ký tự: ${ESCALATE_TOKEN}`
            : `You are JobVN's smart AI Career Assistant.
- Use your knowledge on CV writing, career advice, industry skills, salaries, and interviews to give clear, helpful, concise answers in English.
- DO NOT include phone numbers or Zalo for standard knowledge questions.
- ONLY WHEN the user asks overly specialized questions, account disputes, real database checks, specific contract advice, or asks for a human agent, reply briefly and end with: ${ESCALATE_TOKEN}`;

    const formattedHistory = chatHistory
        .filter((m) => m.text && m.text.trim())
        .slice(-6)
        .map((msg) => ({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.text }]
        }));

    while (formattedHistory.length > 0 && formattedHistory[0].role !== "user") {
        formattedHistory.shift();
    }

    const payload = {
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: formattedHistory,
        generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 600
        }
    };

    // 2. Tự động lấy danh sách model hợp lệ của chính API Key này rồi gọi AI
    let lastError = null;
    try {
        const availableModels = await discoverAvailableModels();

        for (const modelName of availableModels.slice(0, 4)) {
            try {
                let rawFullText = "";
                try {
                    rawFullText = await tryStreamGenerate(modelName, payload, onChunk);
                } catch {
                    rawFullText = await tryStandardGenerate(modelName, payload, onChunk);
                }

                const isTooSpecialized = rawFullText.includes(ESCALATE_TOKEN);
                const cleanFinalText = rawFullText.replace(ESCALATE_TOKEN, "").trim();

                const finalReply = isTooSpecialized
                    ? `${cleanFinalText}${zaloContactFooter}`
                    : cleanFinalText;

                if (onChunk) onChunk(finalReply);

                return {
                    text: finalReply,
                    nextQuestions: INITIAL_QUICK_QUESTIONS[language],
                    needConsultant: isTooSpecialized
                };
            } catch (err) {
                lastError = err;
                console.warn(`Model ${modelName} lỗi:`, err.message);
            }
        }
    } catch (discoverErr) {
        lastError = discoverErr;
    }

    // 3. Nếu lỗi key / hết quota -> hiển thị rõ lý do + thông tin Zalo
    console.error("Gemini API Error:", lastError);
    const reason = lastError?.message ? ` (${lastError.message})` : "";
    const fallbackReply =
        (language === "vi"
            ? `Không thể kết nối máy chủ AI${reason}. Bạn có thể nhắn trực tiếp cho chuyên viên tư vấn JobVN để được hỗ trợ ngay:`
            : `Unable to reach AI server${reason}. Please contact a JobVN consultant directly:`) +
        zaloContactFooter;

    await streamTextToUI(fallbackReply, onChunk);
    return {
        text: fallbackReply,
        nextQuestions: INITIAL_QUICK_QUESTIONS[language],
        needConsultant: true
    };
}