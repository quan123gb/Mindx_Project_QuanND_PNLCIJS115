import React, { useState, useContext, useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { LanguageContext } from "@/components/layout/Header/Header";
import { loginUser } from "@/services/authApi";
import { ROUTES } from "@/constants";

const REMEMBER_EMAIL_KEY = "jobvn_remember_email";

export function LoginPage({ onLogin, onSwitchToRegister }) {
    const navigate = useNavigate();
    const location = useLocation();

    // Lấy ngôn ngữ từ Header
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    // Nội dung tiếng Việt và tiếng Anh
    const translations = {
        vi: {
            badge: "CỔNG VIỆC LÀM JOBVN",
            slogan: "Tìm công việc phù hợp,",
            slogan2: "Xây dựng tương lai của bạn!",
            description: "Kết nối ứng viên với hàng nghìn cơ hội việc làm hấp dẫn trên toàn quốc.",
            title: "Đăng nhập",
            welcome: "Chào mừng bạn quay trở lại JobVN!",
            email: "Email",
            emailPlaceholder: "Nhập email của bạn",
            password: "Mật khẩu",
            passwordPlaceholder: "Nhập mật khẩu",
            show: "Hiện",
            hide: "Ẩn",
            remember: "Ghi nhớ đăng nhập",
            forgot: "Quên mật khẩu?",
            login: "Đăng nhập",
            loggingIn: "Đang kiểm tra tài khoản...",
            noAccount: "Bạn chưa có tài khoản?",
            register: "Đăng ký ngay",
            backHome: "← Quay về Trang chủ",
            emailRequired: "Vui lòng nhập email",
            emailInvalid: "Email không hợp lệ",
            passwordRequired: "Vui lòng nhập mật khẩu!",
            loginFailed: "Email hoặc mật khẩu không chính xác!"
        },

        en: {
            badge: "JOBVN CAREER PORTAL",
            slogan: "Find the right job,",
            slogan2: "Build your future!",
            description: "Connect with thousands of exciting job opportunities nationwide.",
            title: "Login",
            welcome: "Welcome back to JobVN!",
            email: "Email",
            emailPlaceholder: "Enter your email",
            password: "Password",
            passwordPlaceholder: "Enter your password",
            show: "Show",
            hide: "Hide",
            remember: "Remember me",
            forgot: "Forgot password?",
            login: "Login",
            loggingIn: "Signing in...",
            noAccount: "Don't have an account?",
            register: "Register now",
            backHome: "← Back to Home",
            emailRequired: "Please enter your email",
            emailInvalid: "Invalid email address",
            passwordRequired: "Please enter your password!",
            loginFailed: "Incorrect email or password!"
        }
    };

    const t = translations[language] || translations.vi;

    // Nhận email vừa đăng ký hoặc email đã ghi nhớ trước đó
    const registeredEmail = location.state?.registeredEmail || "";
    const successMessage = location.state?.successMessage || "";
    const warningMessage = location.state?.warningMessage || "";
    const savedRememberEmail = localStorage.getItem(REMEMBER_EMAIL_KEY) || "";

    const [email, setEmail] = useState(registeredEmail || savedRememberEmail);
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(Boolean(savedRememberEmail));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (registeredEmail) {
            setEmail(registeredEmail);
        }
    }, [registeredEmail]);

    const handleLogin = async (e) => {
        e.preventDefault();

        if (!email.trim()) {
            setError(t.emailRequired);
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
            setError(t.emailInvalid);
            return;
        }

        if (!password.trim()) {
            setError(t.passwordRequired);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const loggedInUser = await loginUser({
                email: email.trim(),
                password
            });

            if (rememberMe) {
                localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim().toLowerCase());
            } else {
                localStorage.removeItem(REMEMBER_EMAIL_KEY);
            }

            if (onLogin) {
                onLogin(loggedInUser);
            }
            navigate(location.state?.from || ROUTES.HOME);
        } catch (err) {
            setError(err.message || t.loginFailed);
        } finally {
            setLoading(false);
        }
    };

    const handleGoToRegister = () => {
        if (onSwitchToRegister) {
            onSwitchToRegister();
        } else {
            navigate(ROUTES.REGISTER);
        }
    };

    return (
        <div className="relative min-h-screen flex items-center justify-center px-4 py-10 overflow-hidden">
            {/* Hình nền đồng bộ với toàn bộ website */}
            <img
                src="/images/main.png"
                alt="JobVN Background"
                className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-white/65 backdrop-blur-[2px]" />

            <div className="relative z-10 w-full max-w-5xl bg-white/95 backdrop-blur-xs rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.08)] border border-gray-100 overflow-hidden grid md:grid-cols-2">
                {/* Bên trái: Giới thiệu website + Logo đồng bộ từ Header */}
                <div className="hidden md:flex flex-col justify-between bg-gradient-to-br from-green-900 via-green-800 to-emerald-700 text-white p-12 relative overflow-hidden">
                    <button
                        type="button"
                        onClick={() => navigate(ROUTES.HOME)}
                        className="inline-flex items-center gap-2.5 w-fit px-3.5 py-2 rounded-xl bg-white shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
                    >
                        <img
                            src="/images/JobVN.png"
                            alt="JobVN"
                            className="h-9 w-auto"
                        />
                        <span className="text-[23px] font-extrabold text-gray-600 tracking-tight">
                            JobVN
                        </span>
                    </button>

                    <div className="my-auto py-8">
                        <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold tracking-wider uppercase text-emerald-100 mb-4">
                            {t.badge}
                        </span>

                        <h1 className="text-3xl font-bold leading-snug">
                            {t.slogan}
                            <br />
                            <span className="text-orange-300">{t.slogan2}</span>
                        </h1>

                        <p className="text-emerald-100/90 text-sm leading-relaxed mt-4">
                            {t.description}
                        </p>
                    </div>

                    <div className="pt-6 border-t border-white/15 flex items-center gap-3 text-xs text-emerald-100">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#f97316]" />
                        <span>Tìm việc nhanh • Phỏng vấn trực tuyến • Tạo CV chuẩn</span>
                    </div>
                </div>

                {/* Bên phải: Form đăng nhập */}
                <div className="p-8 md:p-11">
                    <div className="flex items-center justify-between md:justify-end mb-4">
                        {/* Logo hiển thị trên màn hình nhỏ (khi cột trái ẩn) */}
                        <button
                            type="button"
                            onClick={() => navigate(ROUTES.HOME)}
                            className="flex md:hidden items-center gap-2 cursor-pointer"
                        >
                            <img
                                src="/images/JobVN.png"
                                alt="JobVN"
                                className="h-8 w-auto"
                            />
                            <span className="text-xl font-extrabold text-gray-600 tracking-tight">
                                JobVN
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate(ROUTES.HOME)}
                            className="text-xs font-semibold text-gray-500 hover:text-[#ea7c24] transition-colors cursor-pointer"
                        >
                            {t.backHome}
                        </button>
                    </div>

                    <div className="text-center mb-7">
                        <h2 className="text-2xl md:text-3xl font-bold text-green-900">
                            {t.title}
                        </h2>

                        <p className="text-sm text-gray-500 mt-1.5">
                            {t.welcome}
                        </p>
                    </div>

                    {/* Thông báo đăng ký thành công */}
                    {successMessage && !error && (
                        <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-xl mb-5 text-xs sm:text-sm font-medium">
                            ✓ {successMessage}
                        </div>
                    )}

                    {/* Cảnh báo yêu cầu đăng nhập nếu chuyển hướng từ trang ứng tuyển */}
                    {warningMessage && !error && !successMessage && (
                        <div className="bg-orange-50 border border-orange-200 text-[#ea7c24] p-3 rounded-xl mb-5 text-xs sm:text-sm font-medium">
                            ⚠️ {warningMessage}
                        </div>
                    )}

                    <form onSubmit={handleLogin}>
                        {/* Email */}
                        <div className="mb-4">
                            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                {t.email}
                            </label>

                            <input
                                type="email"
                                placeholder={t.emailPlaceholder}
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (error) setError("");
                                }}
                                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-green-700/20 focus:border-green-700 transition-colors"
                            />
                        </div>

                        {/* Mật khẩu */}
                        <div className="mb-4">
                            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                {t.password}
                            </label>

                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    placeholder={t.passwordPlaceholder}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        if (error) setError("");
                                    }}
                                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 pr-16 text-sm outline-none focus:ring-2 focus:ring-green-700/20 focus:border-green-700 transition-colors"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-green-700 hover:text-[#ea7c24] cursor-pointer"
                                >
                                    {showPassword ? t.hide : t.show}
                                </button>
                            </div>
                        </div>

                        {/* Ghi nhớ và quên mật khẩu */}
                        <div className="flex items-center justify-between mb-6 text-xs sm:text-sm">
                            <label className="flex items-center gap-2 text-gray-600 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="w-4 h-4 accent-green-700 rounded cursor-pointer"
                                />
                                {t.remember}
                            </label>

                            <button
                                type="button"
                                className="text-green-700 font-medium hover:text-[#ea7c24] hover:underline cursor-pointer"
                            >
                                {t.forgot}
                            </button>
                        </div>

                        {/* Thông báo lỗi */}
                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-5 text-xs sm:text-sm font-medium">
                                ⚠️ {error}
                            </div>
                        )}

                        {/* Nút đăng nhập (Màu cam thương hiệu JobVN) */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[#ea7c24] hover:bg-[#d66a15] text-white py-3 rounded-xl text-sm font-bold disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
                        >
                            {loading ? t.loggingIn : t.login}
                        </button>
                    </form>

                    {/* Chuyển sang đăng ký */}
                    <div className="text-center mt-6 text-gray-600 text-xs sm:text-sm">
                        {t.noAccount}
                        <button
                            type="button"
                            onClick={handleGoToRegister}
                            className="text-green-700 font-bold ml-1.5 hover:text-[#ea7c24] hover:underline cursor-pointer"
                        >
                            {t.register}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}