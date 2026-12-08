import React, { useRef, useState } from "react";
import { loginUser, registerUser } from "@/services/authApi";

// Hàm nén & chuyển ảnh logo sang Base64 nhẹ (tối đa 200x200px) để lưu mượt vào API/Storage
function resizeLogoToBase64(file, maxSize = 200) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement("canvas");
                let { width, height } = img;
                if (width > maxSize || height > maxSize) {
                    if (width > height) {
                        height = Math.round((height * maxSize) / width);
                        width = maxSize;
                    } else {
                        width = Math.round((width * maxSize) / height);
                        height = maxSize;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                canvas.getContext("2d").drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/png", 0.85));
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

export function RecruiterLoginForm({ onSuccess, onSwitchToRegister }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const recruiter = await loginUser({ email, password }, "recruiter");
            onSuccess?.(recruiter);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 sm:p-10 max-w-lg mx-auto">
            <div className="mb-6">
                <span className="inline-block px-3 py-1 rounded-full bg-green-50 text-green-700 border border-green-200 text-xs font-bold uppercase">
                    Kênh Nhà Tuyển Dụng
                </span>
                <h2 className="text-2xl font-bold text-slate-900 mt-2">
                    Đăng Nhập Nhà Tuyển Dụng
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                    Sử dụng tài khoản doanh nghiệp để đăng tin tuyển dụng và phỏng vấn ứng viên.
                </p>
            </div>

            {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-600 font-medium">
                    ⚠️ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Email doanh nghiệp (*)
                    </label>
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="hr@congty.com"
                        className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Mật khẩu (*)
                    </label>
                    <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-green-700 hover:bg-green-800 text-white text-sm font-bold transition-colors cursor-pointer"
                >
                    {loading ? "Đang xác thực..." : "Đăng nhập Kênh Tuyển Dụng"}
                </button>
            </form>

            <p className="text-xs sm:text-sm text-center text-gray-600 mt-5">
                Doanh nghiệp chưa có tài khoản?{" "}
                <button
                    type="button"
                    onClick={onSwitchToRegister}
                    className="font-bold text-[#ea7c24] hover:underline cursor-pointer"
                >
                    Đăng ký Nhà tuyển dụng ngay
                </button>
            </p>
        </div>
    );
}

export function RecruiterRegisterForm({ onSuccess, onSwitchToLogin }) {
    const fileInputRef = useRef(null);

    const [form, setForm] = useState({
        fullName: "",
        companyName: "",
        companyLogo: "",
        phone: "",
        email: "",
        password: "",
        confirmPassword: ""
    });
    const [phoneError, setPhoneError] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Kiểm tra & chỉ cho phép nhập chữ số (0-9) vào ô số điện thoại
    const handlePhoneChange = (e) => {
        const rawValue = e.target.value;

        // Phát hiện nếu người dùng vừa gõ chữ hoặc ký tự không phải số
        if (/[^0-9]/.test(rawValue)) {
            setPhoneError("Số điện thoại chỉ được phép nhập số (0-9), không được nhập chữ.");
        } else {
            setPhoneError("");
        }

        // Lọc bỏ toàn bộ ký tự không phải số và giới hạn tối đa 11 chữ số
        const numericOnly = rawValue.replace(/\D/g, "").slice(0, 11);
        setForm((prev) => ({ ...prev, phone: numericOnly }));
    };

    const handleLogoSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setError("");

        if (!file.type.startsWith("image/")) {
            setError("Định dạng không hợp lệ. Vui lòng chọn file hình ảnh (PNG, JPG, WEBP).");
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setError("Dung lượng ảnh logo tối đa 2MB.");
            return;
        }

        try {
            const base64Logo = await resizeLogoToBase64(file);
            setForm((prev) => ({
                ...prev,
                companyLogo: base64Logo
            }));
        } catch {
            setError("Không thể xử lý ảnh logo. Vui lòng thử ảnh khác.");
        }
    };

    const handleRemoveLogo = () => {
        setForm((prev) => ({ ...prev, companyLogo: "" }));
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setPhoneError("");

        if (!form.companyLogo) {
            setError("Vui lòng tải lên Logo công ty.");
            return;
        }

        // Kiểm tra chặt chẽ số điện thoại: chỉ gồm 9-11 chữ số và bắt đầu bằng số 0
        if (!/^\d+$/.test(form.phone)) {
            const msg = "Số điện thoại không hợp lệ: chỉ được chứa chữ số, không được nhập chữ.";
            setPhoneError(msg);
            setError(msg);
            return;
        }
        if (!/^0\d{8,10}$/.test(form.phone)) {
            const msg = "Số điện thoại phải bắt đầu bằng số 0 và có từ 9 đến 11 chữ số.";
            setPhoneError(msg);
            setError(msg);
            return;
        }

        if (form.password.length < 6) {
            setError("Mật khẩu phải có ít nhất 6 ký tự.");
            return;
        }
        if (form.password !== form.confirmPassword) {
            setError("Mật khẩu xác nhận không khớp.");
            return;
        }

        setLoading(true);
        try {
            const newRecruiter = await registerUser(
                {
                    ...form,
                    logo: form.companyLogo
                },
                "recruiter"
            );
            onSuccess?.(newRecruiter);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 sm:p-10 max-w-xl mx-auto">
            <div className="mb-6">
                <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-[#ea7c24] border border-orange-200 text-xs font-bold uppercase">
                    Tài Khoản Doanh Nghiệp
                </span>
                <h2 className="text-2xl font-bold text-slate-900 mt-2">
                    Đăng Ký Tài Khoản Nhà Tuyển Dụng
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                    Tài khoản này dành riêng cho hoạt động đăng tin tuyển dụng và phỏng vấn ứng viên.
                </p>
            </div>

            {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-600 font-medium">
                    ⚠️ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Tải lên Logo Công ty ngay lúc Đăng ký */}
                <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Logo Công ty / Doanh nghiệp (*)
                    </label>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={handleLogoSelect}
                        className="hidden"
                    />

                    {form.companyLogo ? (
                        <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-green-200 bg-green-50/40">
                            <div className="flex items-center gap-3 min-w-0">
                                <img
                                    src={form.companyLogo}
                                    alt="Company Logo Preview"
                                    className="w-14 h-14 rounded-xl object-contain bg-white border border-gray-200 p-1 shrink-0"
                                />
                                <div className="min-w-0">
                                    <p className="text-sm font-bold text-slate-800 truncate">
                                        {form.companyName || "Logo doanh nghiệp"}
                                    </p>
                                    <p className="text-xs text-green-700 mt-0.5">
                                        ✓ Đã tải logo lên thành công
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:border-green-700 cursor-pointer"
                                >
                                    Đổi ảnh
                                </button>
                                <button
                                    type="button"
                                    onClick={handleRemoveLogo}
                                    className="px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                                >
                                    Xóa
                                </button>
                            </div>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full p-3.5 rounded-xl border-2 border-dashed border-gray-300 hover:border-green-700 hover:bg-green-50/30 flex items-center gap-3.5 text-left transition-colors cursor-pointer"
                        >
                            <div className="w-11 h-11 rounded-xl bg-green-50 text-green-700 flex items-center justify-center shrink-0">
                                <svg
                                    className="w-6 h-6"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                                    />
                                </svg>
                            </div>
                            <div>
                                <p className="text-xs sm:text-sm font-semibold text-gray-700">
                                    Nhấn để tải ảnh Logo công ty lên
                                </p>
                                <p className="text-[11px] text-gray-400 mt-0.5">
                                    Hỗ trợ PNG, JPG, WEBP • Tối đa 2MB
                                </p>
                            </div>
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                            Họ và tên người phụ trách (*)
                        </label>
                        <input
                            type="text"
                            required
                            value={form.fullName}
                            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                            placeholder="Nguyễn Văn A"
                            className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                            Số điện thoại liên hệ (*)
                        </label>
                        <input
                            type="tel"
                            inputMode="numeric"
                            required
                            value={form.phone}
                            onChange={handlePhoneChange}
                            placeholder="0901234567"
                            className={`w-full px-3.5 py-2.5 text-sm border rounded-xl focus:outline-none ${
                                phoneError
                                    ? "border-red-500 bg-red-50/30 focus:border-red-600"
                                    : "border-gray-300 focus:border-green-700"
                            }`}
                        />
                        {phoneError && (
                            <p className="text-[11px] text-red-600 font-medium mt-1">
                                {phoneError}
                            </p>
                        )}
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Tên Công ty / Doanh nghiệp (*)
                    </label>
                    <input
                        type="text"
                        required
                        value={form.companyName}
                        onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                        placeholder="Công ty TNHH Công nghệ JobVN"
                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Email doanh nghiệp (*)
                    </label>
                    <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="tuyendung@congty.com"
                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                            Mật khẩu (*)
                        </label>
                        <input
                            type="password"
                            required
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            placeholder="Tối thiểu 6 ký tự"
                            className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                            Xác nhận mật khẩu (*)
                        </label>
                        <input
                            type="password"
                            required
                            value={form.confirmPassword}
                            onChange={(e) =>
                                setForm({ ...form, confirmPassword: e.target.value })
                            }
                            placeholder="Nhập lại mật khẩu"
                            className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm font-bold transition-colors cursor-pointer"
                >
                    {loading ? "Đang tạo tài khoản..." : "Hoàn tất Đăng ký Nhà tuyển dụng"}
                </button>
            </form>

            <p className="text-xs sm:text-sm text-center text-gray-600 mt-5">
                Đã có tài khoản Nhà tuyển dụng?{" "}
                <button
                    type="button"
                    onClick={onSwitchToLogin}
                    className="font-bold text-green-700 hover:underline cursor-pointer"
                >
                    Đăng nhập ngay
                </button>
            </p>
        </div>
    );
}