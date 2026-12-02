import React, { useState, createContext, useContext, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { ROUTES } from "@/constants";
import { getCurrentUser, logoutUser } from "@/services/authApi";
import {
    getCandidateNotificationsFromApi,
    markNotificationsAsRead
} from "@/services/applicationApi";
import { JobMegaMenu } from "./JobMegaMenu";
import { CompanyMegaMenu } from "./CompanyMegaMenu";

// ==========================================
// 1. TẠO LANGUAGE CONTEXT
// ==========================================

export const LanguageContext = createContext({
    language: "vi",
    changeLanguage: () => {}
});

// ==========================================
// 2. COMPONENT LANGUAGE PROVIDER
// ==========================================

export function LanguageProvider({ children }) {
    const [language, setLanguage] = useState("vi");

    const changeLanguage = (lang) => {
        setLanguage(lang);
    };

    return (
        <LanguageContext.Provider value={{ language, changeLanguage }}>
            {children}
        </LanguageContext.Provider>
    );
}

// ==========================================
// 3. COMPONENT HEADER
// ==========================================

export function Header({ onLogin, onRegister, onLogout }) {
    const navigate = useNavigate();
    const location = useLocation();
    const context = useContext(LanguageContext);

    const language = context?.language || "vi";
    const changeLanguage = context?.changeLanguage || (() => {});

    // ==========================================
    // 4. KHAI BÁO STATE CỦA HEADER
    // ==========================================

    const [openMenu, setOpenMenu] = useState(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState(() => getCurrentUser());

    // State thông báo kết quả ứng tuyển cho người nộp đơn
    const [notifications, setNotifications] = useState([]);
    const [notificationModalOpen, setNotificationModalOpen] = useState(false);

    // ==========================================
    // 5. KHAI BÁO REF CHO CÁC DROPDOWN
    // ==========================================

    const langDropdownRef = useRef(null);
    const userDropdownRef = useRef(null);

    // ==========================================
    // 6. ĐỒNG BỘ TRẠNG THÁI ĐĂNG NHẬP & THÔNG BÁO
    // ==========================================

    useEffect(() => {
        const syncUserAndNotifications = async () => {
            const user = getCurrentUser();
            setCurrentUser(user);

            if (user?.email) {
                const list = await getCandidateNotificationsFromApi(user);
                setNotifications(list);
            } else {
                setNotifications([]);
            }
        };

        syncUserAndNotifications();

        window.addEventListener("storage", syncUserAndNotifications);
        window.addEventListener("authChange", syncUserAndNotifications);
        window.addEventListener("applicationsUpdated", syncUserAndNotifications);
        window.addEventListener("notificationsRead", syncUserAndNotifications);

        return () => {
            window.removeEventListener("storage", syncUserAndNotifications);
            window.removeEventListener("authChange", syncUserAndNotifications);
            window.removeEventListener("applicationsUpdated", syncUserAndNotifications);
            window.removeEventListener("notificationsRead", syncUserAndNotifications);
        };
    }, [location.pathname]);

    // ==========================================
    // 7. ĐÓNG DROPDOWN KHI NHẤN RA BÊN NGOÀI
    // ==========================================

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (langDropdownRef.current && !langDropdownRef.current.contains(e.target)) {
                setOpenMenu((prev) => (prev === "language" ? null : prev));
            }

            if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
                setOpenMenu((prev) => (prev === "user" ? null : prev));
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    // ==========================================
    // 8. KHAI BÁO NỘI DUNG THEO NGÔN NGỮ
    // ==========================================

    const translations = {
        vi: {
            jobs: "Việc làm",
            handbook: "Cẩm nang",
            companies: "Công ty",
            tools: "Công cụ",

            handbookItems: [
                { label: "Cách tìm việc phù hợp", route: ROUTES.FIND_SUITABLE_JOB }
            ],

            toolItems: [
                { label: "Tạo CV", route: ROUTES.CREATE_CV },
                { label: "Phỏng vấn trực tuyến", route: ROUTES.ONLINE_INTERVIEW },
                { label: "Thông báo", action: "notifications" }
            ],

            jobsByLocation: "Tìm việc làm theo khu vực",
            companiesByLocation: "Tìm công ty theo khu vực",
            companiesByIndustry: "Tìm công ty theo lĩnh vực",
            recruiter: "Nhà tuyển dụng",
            login: "Đăng nhập",
            register: "Đăng ký",
            viewProfile: "Xem hồ sơ",
            logout: "Đăng xuất",
            notifModalTitle: "Thông báo kết quả ứng tuyển",
            notifLoginRequired: "Vui lòng đăng nhập tài khoản ứng viên để xem thông báo kết quả.",
            notifEmpty: "Bạn chưa có thông báo kết quả nào từ Nhà tuyển dụng.",
            notifAccepted: "Được chấp nhận",
            notifRejected: "Chưa phù hợp",
            closeBtn: "Đóng"
        },

        en: {
            jobs: "Jobs",
            handbook: "Career Guide",
            companies: "Companies",
            tools: "Tools",

            handbookItems: [
                { label: "How to Find the Right Job", route: ROUTES.FIND_SUITABLE_JOB }
            ],

            toolItems: [
                { label: "Create CV", route: ROUTES.CREATE_CV },
                { label: "Online Interview", route: ROUTES.ONLINE_INTERVIEW },
                { label: "Notifications", action: "notifications" }
            ],

            jobsByLocation: "Jobs by Location",
            companiesByLocation: "Companies by Location",
            companiesByIndustry: "Companies by Industry",
            recruiter: "For Employers",
            login: "Login",
            register: "Register",
            viewProfile: "View Profile",
            logout: "Logout",
            notifModalTitle: "Application Result Notifications",
            notifLoginRequired: "Please log in with your candidate account to view notifications.",
            notifEmpty: "No application result notifications yet.",
            notifAccepted: "Accepted",
            notifRejected: "Not Selected",
            closeBtn: "Close"
        }
    };

    const t = translations[language] || translations.vi;

    // ==========================================
    // 9. KHAI BÁO DANH SÁCH MENU CHÍNH
    // ==========================================

    const menus = [
        {
            id: "jobs",
            title: t.jobs,
            route: ROUTES.JOBS,
            megaMenuType: "job"
        },
        {
            id: "companies",
            title: t.companies,
            route: ROUTES.COMPANIES,
            megaMenuType: "company"
        },
        {
            id: "handbook",
            title: t.handbook,
            route: null,
            items: t.handbookItems
        },
        {
            id: "tools",
            title: t.tools,
            route: null,
            items: t.toolItems,
            badgeCount: unreadCount
        }
    ];

    // ==========================================
    // 10. XỬ LÝ ĐÓNG/MỞ MENU & ĐIỀU HƯỚNG
    // ==========================================

    const toggleMenu = (menuId) => {
        setOpenMenu((prev) => (prev === menuId ? null : menuId));
    };

    const handleOpenNotifications = async () => {
        setOpenMenu(null);
        setMobileMenuOpen(false);
        setNotificationModalOpen(true);

        const user = getCurrentUser();
        if (user?.email) {
            const latest = await getCandidateNotificationsFromApi(user);
            setNotifications(latest);
            if (latest.length > 0) {
                markNotificationsAsRead(latest);
            }
        }
    };

    const handleNavigate = (path) => {
        setOpenMenu(null);
        setMobileMenuOpen(false);
        if (path) {
            navigate(path);
        }
    };

    const handleToolItemClick = (item) => {
        if (item.action === "notifications") {
            handleOpenNotifications();
        } else {
            handleNavigate(item.route);
        }
    };

    const handleMenuClick = (menu) => {
        if (menu.route) {
            handleNavigate(menu.route);
        } else {
            toggleMenu(menu.id);
        }
    };

    const handleLanguageChange = (lang) => {
        changeLanguage(lang);
        setOpenMenu(null);
    };

    const handleRecruiterClick = () => {
        logoutUser("recruiter");
        setOpenMenu(null);
        setMobileMenuOpen(false);

        navigate(ROUTES.RECRUITER_LOGIN, {
            state: {
                from: ROUTES.RECRUITER_HOME,
                message:
                    language === "vi"
                        ? "Vui lòng đăng nhập tài khoản Nhà tuyển dụng (hoặc đăng ký tài khoản doanh nghiệp mới)."
                        : "Please log in with an Employer account (or register a new Employer account)."
            }
        });
    };

    const handleLoginClick = () => {
        setOpenMenu(null);
        setMobileMenuOpen(false);
        if (onLogin) {
            onLogin();
        } else {
            navigate(ROUTES.LOGIN);
        }
    };

    const handleRegisterClick = () => {
        setOpenMenu(null);
        setMobileMenuOpen(false);
        if (onRegister) {
            onRegister();
        } else {
            navigate(ROUTES.REGISTER);
        }
    };

    const handleViewProfile = () => {
        setOpenMenu(null);
        setMobileMenuOpen(false);
        navigate(ROUTES.PROFILE || "/ho-so");
    };

    const handleLogoutClick = () => {
        logoutUser();
        setCurrentUser(null);
        setNotifications([]);
        setOpenMenu(null);
        setMobileMenuOpen(false);
        window.dispatchEvent(new Event("authChange"));
        onLogout?.();
        navigate(ROUTES.HOME);
    };

    const displayName =
        currentUser?.fullName || currentUser?.name || currentUser?.email || "";

    // ==========================================
    // 11. GIAO DIỆN HEADER
    // ==========================================

    return (
        <>
            <header className="w-full bg-white border-b border-gray-200 shadow-xs sticky top-0 z-40">
                <div className="max-w-[1440px] mx-auto min-h-[82px] px-4 sm:px-6 flex items-center justify-between gap-6">

                    {/* 11.1. LOGO WEBSITE */}
                    <button
                        type="button"
                        onClick={() => handleNavigate(ROUTES.HOME)}
                        className="flex items-center gap-2.5 shrink-0 cursor-pointer"
                    >
                        <img src="/images/JobVN.png" alt="JobVN" className="h-9 w-auto" />
                        <span className="text-[23px] font-extrabold text-gray-600 tracking-tight">
                            JobVN
                        </span>
                    </button>

                    {/* 11.2. MENU CHÍNH TRÊN DESKTOP */}
                    <nav className="hidden lg:flex items-center gap-9">
                        {menus.map((menu) => {
                            const isOpen = openMenu === menu.id;

                            return (
                                <div
                                    key={menu.id}
                                    onMouseEnter={() => setOpenMenu(menu.id)}
                                    onMouseLeave={() => setOpenMenu(null)}
                                    className="relative py-2"
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleMenuClick(menu)}
                                        className={`flex items-center gap-1.5 text-[16px] font-medium transition-colors cursor-pointer ${
                                            isOpen
                                                ? "text-orange-500"
                                                : "text-gray-800 hover:text-orange-500"
                                        }`}
                                    >
                                        <span>{menu.title}</span>

                                        {menu.badgeCount > 0 && (
                                            <span className="px-1.5 py-0.5 text-[10px] font-extrabold leading-none rounded-full bg-red-500 text-white">
                                                {menu.badgeCount}
                                            </span>
                                        )}

                                        <svg
                                            className={`w-4 h-4 transition-transform duration-200 ${
                                                isOpen ? "rotate-180 text-orange-500" : "text-gray-500"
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

                                    {isOpen && menu.megaMenuType === "job" && (
                                        <JobMegaMenu onClose={() => setOpenMenu(null)} />
                                    )}

                                    {isOpen && menu.megaMenuType === "company" && (
                                        <CompanyMegaMenu onClose={() => setOpenMenu(null)} />
                                    )}

                                    {isOpen && !menu.megaMenuType && menu.items && (
                                        <div className="absolute top-full left-0 pt-2 w-64 z-50">
                                            <div className="bg-white rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.1)] border border-gray-100 py-2 overflow-hidden">
                                                {menu.items.map((item) => (
                                                    <button
                                                        key={item.label}
                                                        type="button"
                                                        onClick={() => handleToolItemClick(item)}
                                                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-600 transition-colors flex items-center justify-between cursor-pointer"
                                                    >
                                                        <span>{item.label}</span>
                                                        {item.action === "notifications" && unreadCount > 0 && (
                                                            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-red-500 text-white">
                                                                {unreadCount}
                                                            </span>
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </nav>

                    {/* 11.3. CÁC NÚT BÊN PHẢI HEADER */}
                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                        {/* DROPDOWN CHỌN NGÔN NGỮ */}
                        <div ref={langDropdownRef} className="relative mr-1">
                            <button
                                type="button"
                                onClick={() => toggleMenu("language")}
                                aria-label="Chọn ngôn ngữ"
                                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                            >
                                <span className="text-2xl leading-none">
                                    {language === "vi" ? "VN" : "EN"}
                                </span>

                                <svg
                                    className={`w-4 h-4 text-gray-600 transition-transform ${
                                        openMenu === "language" ? "rotate-180" : ""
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

                            {openMenu === "language" && (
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

                        {/* NÚT NHÀ TUYỂN DỤNG */}
                        <button
                            type="button"
                            onClick={handleRecruiterClick}
                            className="hidden sm:inline-flex items-center justify-center h-[46px] px-4 rounded-xl border border-green-700 text-green-700 text-sm font-semibold hover:bg-green-50 transition-colors cursor-pointer"
                        >
                            {t.recruiter}
                        </button>

                        {/* KHU VỰC TÀI KHOẢN */}
                        {currentUser ? (
                            <div ref={userDropdownRef} className="relative hidden sm:block">
                                <button
                                    type="button"
                                    onClick={() => toggleMenu("user")}
                                    className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-gray-200 hover:border-orange-400 hover:bg-orange-50/40 transition-colors cursor-pointer"
                                >
                                    <div className="w-9 h-9 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center overflow-hidden shrink-0">
                                        {currentUser.avatar ? (
                                            <img
                                                src={currentUser.avatar}
                                                alt={displayName}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <svg
                                                className="w-5 h-5"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                                                />
                                            </svg>
                                        )}
                                    </div>

                                    <span className="text-sm font-semibold text-gray-800 max-w-[160px] truncate">
                                        {displayName}
                                    </span>

                                    <svg
                                        className={`w-4 h-4 text-gray-500 transition-transform ${
                                            openMenu === "user" ? "rotate-180 text-orange-500" : ""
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

                                {openMenu === "user" && (
                                    <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.12)] border border-gray-100 py-2 z-50 overflow-hidden">
                                        <div className="px-4 py-2.5 border-b border-gray-100">
                                            <p className="text-sm font-bold text-gray-800 truncate">
                                                {displayName}
                                            </p>
                                            {currentUser.email && (
                                                <p className="text-xs text-gray-500 truncate mt-0.5">
                                                    {currentUser.email}
                                                </p>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleViewProfile}
                                            className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-600 flex items-center gap-2.5 transition-colors cursor-pointer"
                                        >
                                            <svg
                                                className="w-4 h-4"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                                                />
                                            </svg>
                                            <span>{t.viewProfile}</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleLogoutClick}
                                            className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                                        >
                                            <svg
                                                className="w-4 h-4"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"
                                                />
                                            </svg>
                                            <span>{t.logout}</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={handleLoginClick}
                                    className="hidden sm:inline-flex items-center justify-center h-[46px] px-5 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
                                >
                                    {t.login}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleRegisterClick}
                                    className="hidden sm:inline-flex items-center justify-center h-[46px] px-5 rounded-xl border border-orange-500 text-orange-600 text-sm font-semibold hover:bg-orange-50 transition-colors cursor-pointer"
                                >
                                    {t.register}
                                </button>
                            </>
                        )}

                        {/* NÚT MỞ MENU MOBILE */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-label="Mở menu"
                            className="lg:hidden relative p-2.5 rounded-lg text-gray-700 hover:bg-gray-100 cursor-pointer"
                        >
                            {unreadCount > 0 && (
                                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-red-500" />
                            )}
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                {mobileMenuOpen ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                ) : (
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                {/* 12. MENU DÀNH CHO THIẾT BỊ DI ĐỘNG */}
                {mobileMenuOpen && (
                    <div className="lg:hidden bg-white border-t border-gray-100 px-4 pt-3 pb-5 space-y-2 shadow-lg">
                        <button
                            type="button"
                            onClick={() => handleNavigate(ROUTES.JOBS)}
                            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-orange-50 hover:text-orange-600"
                        >
                            {t.jobs}
                        </button>

                        <button
                            type="button"
                            onClick={() => handleNavigate(ROUTES.COMPANIES)}
                            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-orange-50 hover:text-orange-600"
                        >
                            {t.companies}
                        </button>

                        <button
                            type="button"
                            onClick={() => handleNavigate(ROUTES.CREATE_CV)}
                            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-orange-50 hover:text-orange-600"
                        >
                            Tạo CV
                        </button>

                        <button
                            type="button"
                            onClick={() => handleNavigate(ROUTES.ONLINE_INTERVIEW)}
                            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-orange-50 hover:text-orange-600"
                        >
                            Phỏng vấn trực tuyến
                        </button>

                        <button
                            type="button"
                            onClick={handleOpenNotifications}
                            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-orange-50 hover:text-orange-600 flex items-center justify-between"
                        >
                            <span>{language === "vi" ? "Thông báo" : "Notifications"}</span>
                            {unreadCount > 0 && (
                                <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-red-500 text-white">
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleRecruiterClick}
                            className="block w-full text-center py-2.5 rounded-xl border border-green-700 text-green-700 text-sm font-semibold hover:bg-green-50"
                        >
                            {t.recruiter}
                        </button>

                        {currentUser ? (
                            <div className="pt-3 border-t border-gray-100 space-y-2">
                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={handleViewProfile}
                                        className="flex-1 py-2.5 rounded-xl border border-orange-500 text-orange-600 text-sm font-semibold hover:bg-orange-50"
                                    >
                                        {t.viewProfile}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleLogoutClick}
                                        className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600"
                                    >
                                        {t.logout}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="pt-3 border-t border-gray-100 flex gap-3">
                                <button
                                    type="button"
                                    onClick={handleLoginClick}
                                    className="flex-1 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600"
                                >
                                    {t.login}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleRegisterClick}
                                    className="flex-1 py-2.5 rounded-xl border border-orange-500 text-orange-600 text-sm font-semibold hover:bg-orange-50"
                                >
                                    {t.register}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </header>

            {/* MODAL HIỂN THỊ THÔNG BÁO KẾT QUẢ ỨNG TUYỂN CHO NGƯỜI NỘP ĐƠN */}
            {notificationModalOpen && (
                <div
                    onClick={() => setNotificationModalOpen(false)}
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl border border-gray-200 shadow-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden"
                    >
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h3 className="text-base sm:text-lg font-bold text-green-900">
                                🔔 {t.notifModalTitle}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setNotificationModalOpen(false)}
                                className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center font-bold cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 bg-gray-50 space-y-3">
                            {!currentUser ? (
                                <p className="text-sm text-gray-600 text-center py-8 bg-white rounded-xl border border-gray-200">
                                    {t.notifLoginRequired}
                                </p>
                            ) : notifications.length === 0 ? (
                                <p className="text-sm text-gray-500 text-center py-8 bg-white rounded-xl border border-gray-200">
                                    {t.notifEmpty}
                                </p>
                            ) : (
                                notifications.map((item) => {
                                    const isAccepted = item.status === "accepted";
                                    return (
                                        <div
                                            key={item.id}
                                            className={`p-4 rounded-xl border bg-white space-y-2 ${
                                                isAccepted
                                                    ? "border-green-200"
                                                    : "border-red-200"
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <p className="text-sm font-bold text-slate-900">
                                                        {item.jobTitle}
                                                    </p>
                                                    <p className="text-xs font-semibold text-gray-600">
                                                        {item.companyName}
                                                    </p>
                                                </div>
                                                <span
                                                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                                                        isAccepted
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-red-100 text-red-600"
                                                    }`}
                                                >
                                                    {isAccepted
                                                        ? `✓ ${t.notifAccepted}`
                                                        : `✕ ${t.notifRejected}`}
                                                </span>
                                            </div>

                                            {item.recruiterFeedback && (
                                                <p className="text-xs sm:text-sm text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-100">
                                                    {item.recruiterFeedback}
                                                </p>
                                            )}

                                            {item.respondedAt && (
                                                <p className="text-[11px] text-gray-400 text-right">
                                                    {new Date(item.respondedAt).toLocaleString("vi-VN")}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="px-6 py-3.5 border-t border-gray-100 bg-white flex justify-end">
                            <button
                                type="button"
                                onClick={() => setNotificationModalOpen(false)}
                                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs sm:text-sm font-semibold cursor-pointer"
                            >
                                {t.closeBtn}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}