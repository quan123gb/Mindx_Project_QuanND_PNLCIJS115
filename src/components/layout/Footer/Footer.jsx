import React, { useContext } from "react";
import { LanguageContext } from "@/components/layout/Header/Header";

export function Footer() {
    // Lấy ngôn ngữ đang được chọn từ LanguageContext
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    // Nội dung tiếng Việt và tiếng Anh
    const translations = {
        vi: {
            slogan: "Cùng bạn kiến tạo tương lai",
            contact: "Liên hệ",
            phone: "0123 456 789",
            email: "info@jobvn.com",
            address: "123 Nguyễn Văn Cừ, Hà Nội",
            facebook: "Facebook",
            youtube: "YouTube",
            linkedin: "LinkedIn",
            website: "Website",
        },
        en: {
            slogan: "Building the future together",
            contact: "Contact Us",
            phone: "0123 456 789",
            email: "info@jobvn.com",
            address: "123 Nguyen Van Cu Street, Hanoi",
            facebook: "Facebook",
            youtube: "YouTube",
            linkedin: "LinkedIn",
            website: "Website",
        }
    };

    // Lấy nội dung theo ngôn ngữ hiện tại
    const t = translations[language] || translations.vi;

    return (
        <footer className="relative w-full overflow-hidden bg-[#063e1f] text-white">
            {/* Ảnh nền Footer */}
            <img
                src="/images/footer.png"
                alt="Footer Background"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
            />

            {/* Nội dung chính */}
            <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 pt-14 pb-10">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10">
                    {/* Cột 1: Logo & Slogan */}
                    <div className="flex items-center gap-4">
                        {/* Icon hai chiếc lá */}
                        <svg
                            className="w-14 h-14 shrink-0"
                            viewBox="0 0 48 48"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                d="M24 38C24 26 15 19 6 19C6 29 13 36 24 38Z"
                                fill="#4ADE80"
                            />
                            <path
                                d="M24 38C24 23 33 13 43 12C43 25 35 35 24 38Z"
                                fill="#22C55E"
                            />
                            <path
                                d="M24 43V26"
                                stroke="#86EFAC"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                            />
                        </svg>

                        <div>
                            <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                                JobVN
                            </h2>

                            <p className="text-sm text-gray-200 mt-1">
                                {t.slogan}
                            </p>
                        </div>
                    </div>

                    {/* Đường kẻ dọc 1 */}
                    <div className="hidden lg:block w-px h-28 bg-white/30" />

                    {/* Cột thông tin Liên hệ */}
                    <div>
                        <h3 className="text-base md:text-lg font-bold text-white mb-3.5">
                            {t.contact}
                        </h3>

                        <ul className="space-y-2.5 text-sm md:text-[15px] text-gray-200">
                            {/* Điện thoại */}
                            <li className="flex items-center gap-3">
                                <svg
                                    className="w-4 h-4 text-green-400 shrink-0"
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                >
                                    <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.07 21 3 13.93 3 5a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z" />
                                </svg>

                                <a href="tel:0123456789" className="hover:text-green-400 transition-colors">
                                    {t.phone}
                                </a>
                            </li>

                            {/* Email */}
                            <li className="flex items-center gap-3">
                                <svg
                                    className="w-4 h-4 text-green-400 shrink-0"
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                >
                                    <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                                </svg>

                                <a href="mailto:info@ourcompany.com" className="hover:text-green-400 transition-colors">
                                    {t.email}
                                </a>
                            </li>

                            {/* Địa chỉ */}
                            <li className="flex items-center gap-3">
                                <svg
                                    className="w-4 h-4 text-green-400 shrink-0"
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                >
                                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
                                </svg>

                                <span>{t.address}</span>
                            </li>
                        </ul>
                    </div>

                    {/* Đường kẻ dọc 2 */}
                    <div className="hidden lg:block w-px h-28 bg-white/30" />

                    {/* Các icon mạng xã hội */}
                    <div className="flex items-center gap-4">
                        {/* Facebook */}
                        <a
                            href="https://facebook.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label={t.facebook}
                            className="w-10 h-10 rounded-full bg-white text-[#063e1f] flex items-center justify-center hover:bg-green-400 hover:text-white transition-colors"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                            </svg>
                        </a>

                        {/* YouTube */}
                        <a
                            href="https://youtube.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label={t.youtube}
                            className="w-10 h-10 rounded-full bg-white text-[#063e1f] flex items-center justify-center hover:bg-green-400 hover:text-white transition-colors"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M21.58 7.19a2.75 2.75 0 00-1.94-1.95C17.93 4.8 12 4.8 12 4.8s-5.93 0-7.64.44a2.75 2.75 0 00-1.94 1.95C2 8.9 2 12 2 12s0 3.1.42 4.81a2.75 2.75 0 001.94 1.95c1.71.44 7.64.44 7.64.44s5.93 0 7.64-.44a2.75 2.75 0 001.94-1.95C22 15.1 22 12 22 12s0-3.1-.42-4.81zM10 15V9l5.2 3-5.2 3z" />
                            </svg>
                        </a>

                        {/* LinkedIn */}
                        <a
                            href="https://linkedin.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label={t.linkedin}
                            className="w-10 h-10 rounded-full bg-white text-[#063e1f] flex items-center justify-center hover:bg-green-400 hover:text-white transition-colors"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M6.94 5a2 2 0 11-4-.002 2 2 0 014 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
                            </svg>
                        </a>

                        {/* Website */}
                        <a
                            href="https://ourcompany.com"
                            target="_blank"
                            rel="noreferrer"
                            aria-label={t.website}
                            className="w-10 h-10 rounded-full bg-white text-[#063e1f] flex items-center justify-center hover:bg-green-400 hover:text-white transition-colors"
                        >
                            <svg
                                className="w-5 h-5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <circle cx="12" cy="12" r="9" />
                                <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14.5 14.5 0 000 18 14.5 14.5 0 000-18z" />
                            </svg>
                        </a>
                    </div>
                </div>
            </div>

          
        </footer>
    );
}