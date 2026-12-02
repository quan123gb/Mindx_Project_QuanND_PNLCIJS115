import React, { useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { LanguageContext } from "@/components/layout/Header/Header";
import { ROUTES } from "@/constants";
import { getCurrentUser, logoutUser } from "@/services/authApi";

export function RecruiterHeader({ onLogin, onRegister, onLogout }) {
    const navigate = useNavigate();
    const location = useLocation();
    const context = useContext(LanguageContext);

    const language = context?.language || "vi";
    const changeLanguage = context?.changeLanguage || context?.setLanguage || (() => {});

    const [toolMenuOpen, setToolMenuOpen] = useState(false);
    const [langMenuOpen, setLangMenuOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState(() => getCurrentUser("recruiter"));

    const langDropdownRef = useRef(null);
    const userDropdownRef = useRef(null);

    // Đồng bộ trạng thái đăng nhập của riêng Nhà tuyển dụng
    useEffect(() => {
        const syncUser = () => {
            setCurrentUser(getCurrentUser("recruiter"));
        };

        syncUser();
        window.addEventListener("storage", syncUser);
        window.addEventListener("authChange", syncUser);

        return () => {
            window.removeEventListener("storage", syncUser);
            window.removeEventListener("authChange", syncUser);
        };
    }, [location.pathname]);

    // Đóng dropdown ngôn ngữ & tài khoản khi nhấn ra ngoài
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (langDropdownRef.current && !langDropdownRef.current.contains(e.target)) {
                setLangMenuOpen(false);
            }
            if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
                setUserMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const t = {
        vi: {
            recruiterBadge: "Kênh Tuyển Dụng",
            postJob: "Đăng tin",
            tools: "Công cụ",
            onlineInterview: "Phỏng vấn trực tuyến",
            onlineInterviewDesc: "Tạo phòng video 1-1 & chấm điểm ứng viên",
            backToCandidate: "Trang Ứng viên",
            login: "Đăng nhập",
            register: "Đăng ký",
            logout: "Đăng xuất"
        },
        en: {
            recruiterBadge: "Employer Portal",
            postJob: "Post a Job",
            tools: "Tools",
            onlineInterview: "Live Video Interview",
            onlineInterviewDesc: "Create 1-on-1 interview rooms & scorecards",
            backToCandidate: "Candidate Site",
            login: "Login",
            register: "Register",
            logout: "Logout"
        }
    }[language];

    const isPostActive =
        location.pathname === ROUTES.RECRUITER_HOME ||
        location.pathname === ROUTES.RECRUITER_POST_JOB;

    const isInterviewActive = location.pathname === ROUTES.RECRUITER_INTERVIEW;

    const displayName =
        currentUser?.fullName ||
        currentUser?.companyName ||
        currentUser?.name ||
        currentUser?.email ||
        "";

    const handleLanguageChange = (lang) => {
        changeLanguage(lang);
        setLangMenuOpen(false);
    };

    const handleLoginClick = () => {
        setUserMenuOpen(false);
        if (onLogin) {
            onLogin();
        } else {
            navigate(ROUTES.RECRUITER_LOGIN);
        }
    };

    const handleRegisterClick = () => {
        setUserMenuOpen(false);
        if (onRegister) {
            onRegister();
        } else {
            navigate(ROUTES.RECRUITER_REGISTER);
        }
    };

    const handleLogoutClick = () => {
        logoutUser("recruiter");
        setCurrentUser(null);
        setUserMenuOpen(false);
        window.dispatchEvent(new Event("authChange"));
        onLogout?.();
        navigate(ROUTES.RECRUITER_LOGIN, { replace: true });
    };

    return (
        <header className="sticky top-0 z-40 w-full bg-white border-b border-gray-200 shadow-2xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-[76px] flex items-center justify-between gap-4">
                {/* Cụm bên trái: Logo JobVN + Menu Tuyển dụng */}
                <div className="flex items-center gap-6 md:gap-8">
                    <button
                        type="button"
                        onClick={() => navigate(ROUTES.RECRUITER_HOME)}
                        className="flex items-center gap-2.5 cursor-pointer shrink-0"
                    >
                        <img
                            src="/images/JobVN.png"
                            alt="JobVN Logo"
                            className="h-9 w-auto object-contain"
                        />
                        <span className="text-[22px] font-extrabold text-gray-600 tracking-tight">
                            JobVN
                        </span>
                        <span className="hidden md:inline-block px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-green-50 text-green-700 border border-green-200">
                            {t.recruiterBadge}
                        </span>
                    </button>

                    {/* Điều hướng: Đăng tin & Công cụ */}
                    <nav className="flex items-center gap-2 sm:gap-5">
                        {/* Mục 1: Đăng tin */}
                        <button
                            type="button"
                            onClick={() => navigate(ROUTES.RECRUITER_POST_JOB)}
                            className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                isPostActive
                                    ? "text-[#ea7c24] bg-orange-50"
                                    : "text-slate-700 hover:text-[#ea7c24]"
                            }`}
                        >
                            {t.postJob}
                        </button>

                        {/* Mục 2: Công cụ -> Phỏng vấn trực tuyến */}
                        <div
                            className="relative"
                            onMouseEnter={() => setToolMenuOpen(true)}
                            onMouseLeave={() => setToolMenuOpen(false)}
                        >
                            <button
                                type="button"
                                onClick={() => setToolMenuOpen((prev) => !prev)}
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                    isInterviewActive
                                        ? "text-[#ea7c24] bg-orange-50"
                                        : "text-slate-700 hover:text-[#ea7c24]"
                                }`}
                            >
                                <span>{t.tools}</span>
                                <span className="text-[10px]">▼</span>
                            </button>

                            {toolMenuOpen && (
                                <div className="absolute left-0 top-full pt-1.5 w-72 z-50">
                                    <div className="bg-white rounded-2xl border border-gray-200 shadow-xl p-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setToolMenuOpen(false);
                                                navigate(ROUTES.RECRUITER_INTERVIEW);
                                            }}
                                            className="w-full text-left p-3 rounded-xl hover:bg-orange-50/70 transition-colors cursor-pointer flex items-start gap-3"
                                        >
                                            <span className="text-xl mt-0.5">🎥</span>
                                            <div>
                                                <p className="text-xs sm:text-sm font-bold text-slate-900">
                                                    {t.onlineInterview}
                                                </p>
                                                <p className="text-[11px] text-gray-500 mt-0.5">
                                                    {t.onlineInterviewDesc}
                                                </p>
                                            </div>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </nav>
                </div>

                {/* Cụm bên phải: Dropdown Ngôn ngữ + Trang Ứng viên + Tài khoản Nhà tuyển dụng */}
                <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                    {/* DROPDOWN CHỌN NGÔN NGỮ (GIỐNG HEADER CHÍNH) */}
                    <div ref={langDropdownRef} className="relative mr-1">
                        <button
                            type="button"
                            onClick={() => setLangMenuOpen((prev) => !prev)}
                            aria-label="Chọn ngôn ngữ"
                            className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                        >
                            <span className="text-2xl leading-none">
                                {language === "vi" ? "VN" : "EN"}
                            </span>

                            <svg
                                className={`w-4 h-4 text-gray-600 transition-transform ${
                                    langMenuOpen ? "rotate-180" : ""
                                }`}
                                viewBox="0 0 20 20"
                                fill="none"
                            >
                                <path
                                    d="M5 7.5L10 12.5L15 7.5"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </button>

                        {langMenuOpen && (
                            <div className="absolute right-0 top-full mt-2 w-40 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-50 overflow-hidden">
                                <button
                                    type="button"
                                    onClick={() => handleLanguageChange("vi")}
                                    className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 hover:bg-orange-50 cursor-pointer ${
                                        language === "vi"
                                            ? "font-semibold text-orange-600 bg-orange-50/50"
                                            : "text-gray-700"
                                    }`}
                                >
                                    <span>VN</span>
                                    <span>Tiếng Việt</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleLanguageChange("en")}
                                    className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 hover:bg-orange-50 cursor-pointer ${
                                        language === "en"
                                            ? "font-semibold text-orange-600 bg-orange-50/50"
                                            : "text-gray-700"
                                    }`}
                                >
                                    <span>EN</span>
                                    <span>English</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Nút quay về trang Ứng viên */}
                    <button
                        type="button"
                        onClick={() => navigate(ROUTES.HOME)}
                        className="hidden sm:inline-flex items-center justify-center h-[42px] px-3.5 rounded-xl border border-green-700 text-green-700 hover:bg-green-50 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                        {t.backToCandidate}
                    </button>

                    {/* Khu vực Tài khoản Nhà tuyển dụng */}
                    {currentUser ? (
                        <div ref={userDropdownRef} className="relative">
                            <button
                                type="button"
                                onClick={() => setUserMenuOpen((prev) => !prev)}
                                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-green-200 bg-green-50/50 hover:border-green-500 transition-colors cursor-pointer"
                            >
                                <div className="w-8 h-8 rounded-full bg-green-700 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                    {displayName.charAt(0).toUpperCase() || "HR"}
                                </div>
                                <div className="hidden md:block text-left leading-tight">
                                    <p className="text-sm font-bold text-gray-800 max-w-[150px] truncate">
                                        {displayName}
                                    </p>
                                    {currentUser.companyName &&
                                        currentUser.companyName !== displayName && (
                                            <p className="text-[11px] text-green-700 font-medium max-w-[150px] truncate">
                                                {currentUser.companyName}
                                            </p>
                                        )}
                                </div>
                                <span className="text-[10px] text-gray-500">▼</span>
                            </button>

                            {userMenuOpen && (
                                <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                                    <div className="px-4 py-2.5 border-b border-gray-100">
                                        <p className="text-sm font-bold text-gray-800 truncate">
                                            {displayName}
                                        </p>
                                        {currentUser.companyName && (
                                            <p className="text-xs font-medium text-green-700 truncate mt-0.5">
                                                {currentUser.companyName}
                                            </p>
                                        )}
                                        {currentUser.email && (
                                            <p className="text-xs text-gray-500 truncate mt-0.5">
                                                {currentUser.email}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleLogoutClick}
                                        className="w-full text-left px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                                    >
                                        <span>{t.logout}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleLoginClick}
                                className="inline-flex items-center justify-center h-[42px] px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                            >
                                {t.login}
                            </button>

                            <button
                                type="button"
                                onClick={handleRegisterClick}
                                className="hidden md:inline-flex items-center justify-center h-[42px] px-4 rounded-xl border border-orange-500 text-orange-600 hover:bg-orange-50 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                            >
                                {t.register}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}