import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router";
import { LanguageContext } from "@/components/layout/Header/Header";
import { getAllUsers, registerUser } from "@/services/authApi";
import { ROUTES } from "@/constants";

export function RegisterPage({ onRegister, onSwitchToLogin }) {
    const navigate = useNavigate();

    // Lấy ngôn ngữ từ Header
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    // Nội dung tiếng Việt và tiếng Anh
    const translations = {
        vi: {
            badge: "THÀNH VIÊN JOBVN",
            slogan: "Bắt đầu hành trình nghề nghiệp",
            slogan2: "của bạn ngay hôm nay!",
            description: "Tạo tài khoản ứng viên để ứng tuyển nhanh, lưu việc làm và phỏng vấn trực tuyến.",
            title: "Tạo tài khoản",
            welcome: "Tham gia cộng đồng JobVN ngay!",
            fullName: "Họ và tên",
            fullNamePlaceholder: "Nhập họ và tên",
            email: "Email",
            emailPlaceholder: "example@gmail.com",
            phone: "Số điện thoại",
            phonePlaceholder: "Nhập số điện thoại (10 - 11 số)",
            password: "Mật khẩu",
            passwordPlaceholder: "Ít nhất 8 ký tự",
            confirmPassword: "Xác nhận mật khẩu",
            confirmPasswordPlaceholder: "Nhập lại mật khẩu",
            show: "Hiện",
            hide: "Ẩn",
            agree: "Tôi đồng ý với",
            terms: "điều khoản sử dụng",
            privacy: "và chính sách bảo mật của JobVN.",
            register: "Đăng ký tài khoản",
            registering: "Đang lưu tài khoản...",
            haveAccount: "Bạn đã có tài khoản?",
            login: "Đăng nhập",
            backHome: "← Quay về Trang chủ",

            fullNameRequired: "Vui lòng nhập họ và tên!",
            emailRequired: "Vui lòng nhập email!",
            emailInvalid: "Email không đúng định dạng (ví dụ: example@gmail.com)!",
            emailDuplicate: "Email này đã được đăng ký! Vui lòng dùng email khác.",
            phoneRequired: "Vui lòng nhập số điện thoại!",
            phoneOnlyNumber: "Số điện thoại chỉ được nhập chữ số (0-9)!",
            phoneInvalid: "Số điện thoại phải có 10 hoặc 11 chữ số!",
            phoneDuplicate: "Số điện thoại này đã được đăng ký! Vui lòng dùng số khác.",
            passwordRequired: "Vui lòng nhập mật khẩu!",
            passwordInvalid: "Mật khẩu phải có ít nhất 8 ký tự!",
            confirmPasswordRequired: "Vui lòng nhập lại mật khẩu xác nhận!",
            passwordMismatch: "Mật khẩu xác nhận không khớp!",
            termsRequired: "Vui lòng đồng ý với điều khoản sử dụng!",
            registerSuccess: "Đăng ký tài khoản thành công! Vui lòng đăng nhập.",
            registerFailed: "Đăng ký thất bại. Vui lòng thử lại!"
        },

        en: {
            badge: "JOBVN MEMBER",
            slogan: "Start your career journey",
            slogan2: "today!",
            description: "Create a candidate account to apply fast, save jobs, and join online interviews.",
            title: "Create an account",
            welcome: "Join the JobVN community today!",
            fullName: "Full name",
            fullNamePlaceholder: "Enter your full name",
            email: "Email",
            emailPlaceholder: "example@gmail.com",
            phone: "Phone number",
            phonePlaceholder: "Enter phone number (10 - 11 digits)",
            password: "Password",
            passwordPlaceholder: "At least 8 characters",
            confirmPassword: "Confirm password",
            confirmPasswordPlaceholder: "Re-enter your password",
            show: "Show",
            hide: "Hide",
            agree: "I agree to the",
            terms: "Terms of Service",
            privacy: "and Privacy Policy of JobVN.",
            register: "Create account",
            registering: "Creating account...",
            haveAccount: "Already have an account?",
            login: "Login",
            backHome: "← Back to Home",

            fullNameRequired: "Please enter your full name!",
            emailRequired: "Please enter your email!",
            emailInvalid: "Invalid email format (e.g., example@gmail.com)!",
            emailDuplicate: "This email is already registered! Please use another email.",
            phoneRequired: "Please enter your phone number!",
            phoneOnlyNumber: "Phone number must contain digits only (0-9)!",
            phoneInvalid: "Phone number must contain 10 or 11 digits!",
            phoneDuplicate: "This phone number is already registered!",
            passwordRequired: "Please enter your password!",
            passwordInvalid: "Password must contain at least 8 characters!",
            confirmPasswordRequired: "Please confirm your password!",
            passwordMismatch: "Passwords do not match!",
            termsRequired: "Please agree to the Terms of Service!",
            registerSuccess: "Account created successfully! Please log in.",
            registerFailed: "Registration failed. Please try again!"
        }
    };

    const t = translations[language] || translations.vi;

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [existingUsers, setExistingUsers] = useState([]);

    const [touched, setTouched] = useState({
        fullName: false,
        email: false,
        phone: false,
        password: false,
        confirmPassword: false,
        agreeTerms: false
    });

    const [phoneLetterWarning, setPhoneLetterWarning] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [agreeTerms, setAgreeTerms] = useState(false);
    const [loading, setLoading] = useState(false);
    const [submitError, setSubmitError] = useState("");

    useEffect(() => {
        getAllUsers()
            .then((users) => setExistingUsers(Array.isArray(users) ? users : []))
            .catch(() => setExistingUsers([]));
    }, []);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9]{10,11}$/;

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    const isDuplicateEmail =
        cleanEmail !== "" &&
        existingUsers.some((u) => u.email?.trim().toLowerCase() === cleanEmail);

    const isDuplicatePhone =
        cleanPhone !== "" &&
        existingUsers.some((u) => u.phone?.replace(/\D/g, "").trim() === cleanPhone);

    const getFieldErrors = () => {
        const errors = {};

        if (!fullName.trim()) {
            errors.fullName = t.fullNameRequired;
        }

        if (!cleanEmail) {
            errors.email = t.emailRequired;
        } else if (!emailRegex.test(cleanEmail)) {
            errors.email = t.emailInvalid;
        } else if (isDuplicateEmail) {
            errors.email = t.emailDuplicate;
        }

        if (!cleanPhone) {
            errors.phone = t.phoneRequired;
        } else if (!phoneRegex.test(cleanPhone)) {
            errors.phone = t.phoneInvalid;
        } else if (isDuplicatePhone) {
            errors.phone = t.phoneDuplicate;
        }

        if (!password) {
            errors.password = t.passwordRequired;
        } else if (password.length < 8) {
            errors.password = t.passwordInvalid;
        }

        if (!confirmPassword) {
            errors.confirmPassword = t.confirmPasswordRequired;
        } else if (password !== confirmPassword) {
            errors.confirmPassword = t.passwordMismatch;
        }

        if (!agreeTerms) {
            errors.agreeTerms = t.termsRequired;
        }

        return errors;
    };

    const fieldErrors = getFieldErrors();
    const isFormValid = Object.keys(fieldErrors).length === 0;

    const handlePhoneChange = (e) => {
        const rawValue = e.target.value;
        const onlyDigits = rawValue.replace(/\D/g, "");

        if (rawValue !== onlyDigits) {
            setPhoneLetterWarning(t.phoneOnlyNumber);
        } else {
            setPhoneLetterWarning("");
        }

        setPhone(onlyDigits);
        setTouched((prev) => ({ ...prev, phone: true }));
        if (submitError) setSubmitError("");
    };

    const handleRegister = async (e) => {
        e.preventDefault();

        setTouched({
            fullName: true,
            email: true,
            phone: true,
            password: true,
            confirmPassword: true,
            agreeTerms: true
        });

        if (!isFormValid || loading) {
            return;
        }

        try {
            setLoading(true);
            setSubmitError("");

            const createdUser = await registerUser({
                fullName: fullName.trim(),
                email: cleanEmail,
                phone: cleanPhone,
                password
            });

            if (onRegister) {
                onRegister(createdUser);
            }

            if (onSwitchToLogin) {
                onSwitchToLogin();
            } else {
                navigate(ROUTES.LOGIN, {
                    state: {
                        registeredEmail: cleanEmail,
                        successMessage: t.registerSuccess
                    }
                });
            }
        } catch (err) {
            setSubmitError(err.message || t.registerFailed);
            getAllUsers()
                .then((users) => setExistingUsers(Array.isArray(users) ? users : []))
                .catch(() => {});
        } finally {
            setLoading(false);
        }
    };

    const handleGoToLogin = () => {
        if (onSwitchToLogin) {
            onSwitchToLogin();
        } else {
            navigate(ROUTES.LOGIN);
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
                {/* BÊN TRÁI: GIỚI THIỆU WEBSITE + LOGO ĐỒNG BỘ TỪ HEADER */}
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
                        <span>Miễn phí trọn đời cho Ứng viên • Kết nối trực tiếp HR</span>
                    </div>
                </div>

                {/* BÊN PHẢI: FORM ĐĂNG KÝ */}
                <div className="p-8 md:p-10">
                    <div className="flex items-center justify-between md:justify-end mb-3">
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

                    <div className="text-center mb-6">
                        <h2 className="text-2xl md:text-3xl font-bold text-green-900">
                            {t.title}
                        </h2>

                        <p className="text-sm text-gray-500 mt-1.5">
                            {t.welcome}
                        </p>
                    </div>

                    <form onSubmit={handleRegister} noValidate>
                        {/* HỌ VÀ TÊN */}
                        <div className="mb-3.5">
                            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                {t.fullName}
                            </label>

                            <input
                                type="text"
                                placeholder={t.fullNamePlaceholder}
                                value={fullName}
                                onChange={(e) => {
                                    setFullName(e.target.value);
                                    setTouched((prev) => ({ ...prev, fullName: true }));
                                    if (submitError) setSubmitError("");
                                }}
                                onBlur={() => setTouched((prev) => ({ ...prev, fullName: true }))}
                                className={`w-full border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 transition-colors ${
                                    touched.fullName && fieldErrors.fullName
                                        ? "border-red-500 focus:ring-red-200"
                                        : "border-gray-300 focus:ring-green-700/20 focus:border-green-700"
                                }`}
                            />

                            {touched.fullName && fieldErrors.fullName && (
                                <p className="text-red-500 text-xs mt-1 font-medium">
                                    {fieldErrors.fullName}
                                </p>
                            )}
                        </div>

                        {/* EMAIL */}
                        <div className="mb-3.5">
                            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                {t.email}
                            </label>

                            <input
                                type="email"
                                placeholder={t.emailPlaceholder}
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    setTouched((prev) => ({ ...prev, email: true }));
                                    if (submitError) setSubmitError("");
                                }}
                                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                                className={`w-full border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 transition-colors ${
                                    touched.email && fieldErrors.email
                                        ? "border-red-500 focus:ring-red-200"
                                        : "border-gray-300 focus:ring-green-700/20 focus:border-green-700"
                                }`}
                            />

                            {touched.email && fieldErrors.email && (
                                <p className="text-red-500 text-xs mt-1 font-medium">
                                    {fieldErrors.email}
                                </p>
                            )}
                        </div>

                        {/* SỐ ĐIỆN THOẠI (CHỈ NHẬP SỐ) */}
                        <div className="mb-3.5">
                            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                {t.phone}
                            </label>

                            <input
                                type="tel"
                                inputMode="numeric"
                                maxLength={11}
                                placeholder={t.phonePlaceholder}
                                value={phone}
                                onChange={handlePhoneChange}
                                onBlur={() => {
                                    setTouched((prev) => ({ ...prev, phone: true }));
                                    setPhoneLetterWarning("");
                                }}
                                className={`w-full border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 transition-colors ${
                                    (touched.phone && fieldErrors.phone) || phoneLetterWarning
                                        ? "border-red-500 focus:ring-red-200"
                                        : "border-gray-300 focus:ring-green-700/20 focus:border-green-700"
                                }`}
                            />

                            {phoneLetterWarning ? (
                                <p className="text-red-500 text-xs mt-1 font-medium">
                                    {phoneLetterWarning}
                                </p>
                            ) : (
                                touched.phone &&
                                fieldErrors.phone && (
                                    <p className="text-red-500 text-xs mt-1 font-medium">
                                        {fieldErrors.phone}
                                    </p>
                                )
                            )}
                        </div>

                        {/* MẬT KHẨU */}
                        <div className="mb-3.5">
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
                                        setTouched((prev) => ({ ...prev, password: true }));
                                        if (submitError) setSubmitError("");
                                    }}
                                    onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                                    className={`w-full border rounded-xl px-4 py-2.5 pr-16 text-sm outline-none focus:ring-2 transition-colors ${
                                        touched.password && fieldErrors.password
                                            ? "border-red-500 focus:ring-red-200"
                                            : "border-gray-300 focus:ring-green-700/20 focus:border-green-700"
                                    }`}
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-green-700 hover:text-[#ea7c24] cursor-pointer"
                                >
                                    {showPassword ? t.hide : t.show}
                                </button>
                            </div>

                            {touched.password && fieldErrors.password && (
                                <p className="text-red-500 text-xs mt-1 font-medium">
                                    {fieldErrors.password}
                                </p>
                            )}
                        </div>

                        {/* XÁC NHẬN MẬT KHẨU */}
                        <div className="mb-4">
                            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                {t.confirmPassword}
                            </label>

                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder={t.confirmPasswordPlaceholder}
                                value={confirmPassword}
                                onChange={(e) => {
                                    setConfirmPassword(e.target.value);
                                    setTouched((prev) => ({ ...prev, confirmPassword: true }));
                                    if (submitError) setSubmitError("");
                                }}
                                onBlur={() =>
                                    setTouched((prev) => ({ ...prev, confirmPassword: true }))
                                }
                                className={`w-full border rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 transition-colors ${
                                    touched.confirmPassword && fieldErrors.confirmPassword
                                        ? "border-red-500 focus:ring-red-200"
                                        : "border-gray-300 focus:ring-green-700/20 focus:border-green-700"
                                }`}
                            />

                            {touched.confirmPassword && fieldErrors.confirmPassword && (
                                <p className="text-red-500 text-xs mt-1 font-medium">
                                    {fieldErrors.confirmPassword}
                                </p>
                            )}
                        </div>

                        {/* ĐIỀU KHOẢN */}
                        <div className="mb-5">
                            <label className="flex items-start gap-2 text-xs sm:text-sm text-gray-600 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={agreeTerms}
                                    onChange={(e) => {
                                        setAgreeTerms(e.target.checked);
                                        setTouched((prev) => ({ ...prev, agreeTerms: true }));
                                        if (submitError) setSubmitError("");
                                    }}
                                    className="mt-0.5 accent-green-700 cursor-pointer"
                                />

                                <span>
                                    {t.agree}
                                    <span className="text-green-700 font-semibold">
                                        {" "}{t.terms}
                                    </span>
                                    {" "}{t.privacy}
                                </span>
                            </label>

                            {touched.agreeTerms && fieldErrors.agreeTerms && (
                                <p className="text-red-500 text-xs mt-1 font-medium">
                                    {fieldErrors.agreeTerms}
                                </p>
                            )}
                        </div>

                        {/* THÔNG BÁO LỖI TỪ SERVER */}
                        {submitError && (
                            <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-4 text-xs sm:text-sm font-medium">
                                ⚠️ {submitError}
                            </div>
                        )}

                        {/* NÚT ĐĂNG KÝ */}
                        <button
                            type="submit"
                            disabled={!isFormValid || loading}
                            className={`w-full py-3 rounded-xl text-sm font-bold text-white transition-colors ${
                                !isFormValid || loading
                                    ? "bg-[#ea7c24]/60 opacity-60 cursor-not-allowed"
                                    : "bg-[#ea7c24] hover:bg-[#d66a15] cursor-pointer shadow-xs"
                            }`}
                        >
                            {loading ? t.registering : t.register}
                        </button>
                    </form>

                    {/* CHUYỂN SANG ĐĂNG NHẬP */}
                    <div className="text-center mt-5 text-gray-600 text-xs sm:text-sm">
                        {t.haveAccount}
                        <button
                            type="button"
                            onClick={handleGoToLogin}
                            className="text-green-700 font-bold ml-1.5 hover:text-[#ea7c24] hover:underline cursor-pointer"
                        >
                            {t.login}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
