
import React, { useContext, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { Header, LanguageContext } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { getJobById } from "@/services/jobApi";
import { getCurrentUser } from "@/services/authApi";
import { submitJobApplication } from "@/services/applicationApi";
import { ROUTES } from "@/constants";

// ==========================================
// 1. KHAI BÁO CÁC ĐỊNH DẠNG ẢNH ĐƯỢC PHÉP TẢI LÊN
// ==========================================

const ALLOWED_IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp"];
const MAX_FILE_SIZE_MB = 5;

// Kiểm tra định dạng ảnh dựa trên phần mở rộng của file
const isAllowedImage = (file) => {
    const extension = file.name.split(".").pop().toLowerCase();
    return ALLOWED_IMAGE_EXTENSIONS.includes(extension);
};

// Hàm nén & chuyển ảnh CV sang Base64 để lưu trữ và hiển thị được bên phía Nhà tuyển dụng
function resizeCvToBase64(file, maxWidth = 900) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            const img = new Image();

            img.onload = () => {
                const canvas = document.createElement("canvas");
                let { width, height } = img;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;

                canvas.getContext("2d").drawImage(img, 0, 0, width, height);

                resolve(canvas.toDataURL("image/jpeg", 0.8));
            };

            img.onerror = reject;
            img.src = e.target.result;
        };

        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// ==========================================
// 2. COMPONENT TRANG NỘP HỒ SƠ ỨNG TUYỂN
// ==========================================

export function JobApplyPage({ onLogin, onRegister }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const fileInputRef = useRef(null);

    // ==========================================
    // 3. LẤY NGÔN NGỮ HIỆN TẠI
    // ==========================================

    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    // ==========================================
    // 4. LẤY THÔNG TIN NGƯỜI DÙNG ĐANG ĐĂNG NHẬP
    // ==========================================

    const currentUser = getCurrentUser("candidate") || getCurrentUser();

    // ==========================================
    // 5. KHAI BÁO STATE QUẢN LÝ THÔNG TIN CÔNG VIỆC
    // ==========================================

    const [job, setJob] = useState(location.state?.job || null);
    const [loadingJob, setLoadingJob] = useState(!location.state?.job);

    // ==========================================
    // 6. KHAI BÁO STATE QUẢN LÝ THÔNG TIN ỨNG VIÊN
    // ==========================================

    const [fullName, setFullName] = useState(currentUser?.fullName || "");
    const [email, setEmail] = useState(currentUser?.email || "");
    const [phone, setPhone] = useState(currentUser?.phone || "");
    const [coverLetter, setCoverLetter] = useState("");

    // ==========================================
    // 7. KHAI BÁO STATE XỬ LÝ TẢI ẢNH CV / HỒ SƠ
    // ==========================================

    const [cvFile, setCvFile] = useState(null);
    const [cvPreview, setCvPreview] = useState("");
    const [fileError, setFileError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    // ==========================================
    // 8. KHAI BÁO NỘI DUNG ĐA NGÔN NGỮ
    // ==========================================

    const t = {
        vi: {
            loginRequired: "Vui lòng đăng nhập tài khoản để mở trang nộp đơn ứng tuyển!",
            notFound: "Không tìm thấy thông tin việc làm này.",
            pageTitle: "Nộp hồ sơ ứng tuyển",
            applyingFor: "Vị trí ứng tuyển",
            fullName: "Họ và tên *",
            email: "Email liên hệ *",
            phone: "Số điện thoại *",
            uploadLabel: "Tải ảnh CV / Hồ sơ ứng tuyển (PNG, JPG, JPEG, WEBP) *",
            uploadHint: "Nhấn để chọn ảnh hoặc kéo thả ảnh vào đây (Tối đa 5MB)",
            changeImage: "Đổi ảnh khác",
            removeImage: "Xóa ảnh",
            coverLetterLabel: "Thư giới thiệu ngắn (Không bắt buộc)",
            coverLetterPlaceholder: "Giới thiệu ngắn gọn về kinh nghiệm, kỹ năng của bạn...",
            cancel: "Quay lại",
            submit: "Gửi hồ sơ ứng tuyển",
            submitting: "Đang gửi hồ sơ...",
            invalidFileType: "Chỉ chấp nhận tệp hình ảnh định dạng PNG, JPG, JPEG hoặc WEBP!",
            invalidFileSize: "Dung lượng ảnh vượt quá 5MB. Vui lòng chọn ảnh nhẹ hơn!",
            missingImage: "Vui lòng tải lên hình ảnh CV / hồ sơ của bạn!",
            successTitle: "Nộp hồ sơ thành công!",
            successDesc: "Hồ sơ của bạn đã được gửi tới nhà tuyển dụng. Chúng tôi sẽ liên hệ sớm nhất.",
            backToJobs: "Xem các việc làm khác"
        },
        en: {
            loginRequired: "Please log in to access the job application page!",
            notFound: "Job posting not found.",
            pageTitle: "Job Application",
            applyingFor: "Applying for",
            fullName: "Full Name *",
            email: "Contact Email *",
            phone: "Phone Number *",
            uploadLabel: "Upload CV / Resume Image (PNG, JPG, JPEG, WEBP) *",
            uploadHint: "Click to select an image or drag and drop here (Max 5MB)",
            changeImage: "Change image",
            removeImage: "Remove",
            coverLetterLabel: "Cover Letter (Optional)",
            coverLetterPlaceholder: "Briefly introduce your experience and skills...",
            cancel: "Back",
            submit: "Submit Application",
            submitting: "Submitting...",
            invalidFileType: "Only PNG, JPG, JPEG, or WEBP image files are allowed!",
            invalidFileSize: "Image size exceeds 5MB. Please choose a smaller file!",
            missingImage: "Please upload your CV / resume image!",
            successTitle: "Application Submitted!",
            successDesc: "Your application has been sent to the employer. They will contact you soon.",
            backToJobs: "Browse more jobs"
        }
    }[language];

    // ==========================================
    // 9. TẢI THÔNG TIN CÔNG VIỆC TỪ API
    // ==========================================

    useEffect(() => {
        if (!currentUser) return;

        let isMounted = true;
        setLoadingJob(true);

        getJobById(id)
            .then((data) => {
                if (isMounted && data) setJob(data);
            })
            .catch(() => {
                if (isMounted && !location.state?.job) setJob(null);
            })
            .finally(() => {
                if (isMounted) setLoadingJob(false);
            });

        return () => {
            isMounted = false;
        };
    }, [id]);

    // ==========================================
    // 10. GIẢI PHÓNG BỘ NHỚ URL XEM TRƯỚC ẢNH
    // ==========================================

    useEffect(() => {
        return () => {
            if (cvPreview && cvPreview.startsWith("blob:")) {
                URL.revokeObjectURL(cvPreview);
            }
        };
    }, [cvPreview]);

    // ==========================================
    // 11. KIỂM TRA ĐĂNG NHẬP
    // ==========================================

    if (!currentUser) {
        return (
            <Navigate
                to={ROUTES.LOGIN}
                state={{
                    from: location.pathname,
                    warningMessage: t.loginRequired
                }}
                replace
            />
        );
    }

    // ==========================================
    // 12. HÀM KIỂM TRA VÀ XỬ LÝ FILE ẢNH
    // ==========================================

    const handleFileSelect = (file) => {
        if (!file) return;

        // Kiểm tra định dạng ảnh dựa trên phần mở rộng
        if (!isAllowedImage(file)) {
            setFileError(t.invalidFileType);
            return;
        }

        // Kiểm tra dung lượng ảnh
        if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
            setFileError(t.invalidFileSize);
            return;
        }

        // Giải phóng URL ảnh cũ
        if (cvPreview && cvPreview.startsWith("blob:")) {
            URL.revokeObjectURL(cvPreview);
        }

        setFileError("");
        setCvFile(file);
        setCvPreview(URL.createObjectURL(file));
    };

    const handleInputFileChange = (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        handleFileSelect(file);
    };

    const handleDropFile = (e) => {
        e.preventDefault();
        handleFileSelect(e.dataTransfer.files?.[0]);
    };

    const handleRemoveImage = () => {
        if (cvPreview && cvPreview.startsWith("blob:")) {
            URL.revokeObjectURL(cvPreview);
        }

        setCvFile(null);
        setCvPreview("");

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }

        setFileError("");
    };

    // ==========================================
    // 13. HÀM XỬ LÝ KHI GỬI HỒ SƠ ỨNG TUYỂN
    // ==========================================

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!cvFile) {
            setFileError(t.missingImage);
            return;
        }

        setFileError("");
        setIsSubmitting(true);

        try {
            // Chuyển ảnh CV sang Base64 để Nhà tuyển dụng xem được ảnh hồ sơ
            let cvBase64 = "";

            try {
                cvBase64 = await resizeCvToBase64(cvFile);
            } catch {
                cvBase64 = "";
            }

            // Lưu đơn ứng tuyển vào hệ thống và thông báo ngay cho Nhà tuyển dụng
            submitJobApplication({
                jobId: job?.id ?? job?._id ?? id,
                jobTitle: job?.title || "Vị trí tuyển dụng",
                companyName: job?.companyName || job?.company || "",
                recruiterEmail: job?.recruiterEmail || "",
                candidateName: fullName.trim() || currentUser?.fullName || "Ứng viên JobVN",
                candidateEmail: email.trim() || currentUser?.email || "",
                candidatePhone: phone.trim() || currentUser?.phone || "",
                cvLink: cvBase64,
                coverLetter: coverLetter.trim()
            });

            setSubmitted(true);
        } finally {
            setIsSubmitting(false);
        }
    };

    // ==========================================
    // 14. GIAO DIỆN CHÍNH CỦA TRANG ỨNG TUYỂN
    // ==========================================

    const displayCompanyName = job?.companyName || job?.company || "";

    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
            <Header onLogin={onLogin} onRegister={onRegister} />

            <main className="flex-1 pb-16">
                <div className="container mx-auto px-4 max-w-3xl mt-8">
                    {!loadingJob && !job ? (
                        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center space-y-4">
                            <p className="text-base font-semibold text-slate-700">
                                {t.notFound}
                            </p>

                            <button
                                type="button"
                                onClick={() => navigate(ROUTES.JOBS)}
                                className="px-5 py-2.5 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm font-semibold transition-colors cursor-pointer"
                            >
                                {t.backToJobs}
                            </button>
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-xs">
                            {/* Thông tin công việc ứng tuyển */}
                            <div className="pb-6 border-b border-gray-100">
                                <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                                    {t.pageTitle}
                                </h1>

                                {loadingJob ? (
                                    <div className="h-14 mt-3 bg-gray-100 rounded-xl animate-pulse" />
                                ) : (
                                    job && (
                                        <div className="mt-3 p-4 rounded-xl bg-orange-50/70 border border-orange-100">
                                            <p className="text-xs text-gray-500">
                                                {t.applyingFor}:
                                            </p>

                                            <p className="text-base font-bold text-[#ea7c24] mt-0.5">
                                                {job.title}
                                            </p>

                                            <p className="text-xs font-medium text-gray-700 mt-0.5">
                                                {displayCompanyName} • {job.location}
                                            </p>
                                        </div>
                                    )
                                )}
                            </div>

                            {submitted ? (
                                <div className="py-10 text-center space-y-4">
                                    <div className="w-16 h-16 mx-auto rounded-full bg-green-100 text-green-600 flex items-center justify-center text-3xl font-bold">
                                        ✓
                                    </div>

                                    <h2 className="text-xl font-bold text-slate-800">
                                        {t.successTitle}
                                    </h2>

                                    <p className="text-sm text-gray-600 max-w-md mx-auto">
                                        {t.successDesc}
                                    </p>

                                    {cvPreview && (
                                        <div className="max-w-xs mx-auto mt-4 p-2 border border-gray-200 rounded-xl bg-gray-50">
                                            <img
                                                src={cvPreview}
                                                alt="CV đã nộp"
                                                className="max-h-48 mx-auto rounded-lg object-contain"
                                            />

                                            <p className="text-xs text-gray-500 mt-1.5 truncate">
                                                {cvFile?.name}
                                            </p>
                                        </div>
                                    )}

                                    <div className="pt-4">
                                        <button
                                            type="button"
                                            onClick={() => navigate(ROUTES.JOBS)}
                                            className="px-6 py-2.5 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm font-semibold transition-colors cursor-pointer"
                                        >
                                            {t.backToJobs}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                                    {/* Họ và tên */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            {t.fullName}
                                        </label>

                                        <input
                                            type="text"
                                            required
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                        />
                                    </div>

                                    {/* Email & Số điện thoại */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                                {t.email}
                                            </label>

                                            <input
                                                type="email"
                                                required
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                                {t.phone}
                                            </label>

                                            <input
                                                type="tel"
                                                required
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>
                                    </div>

                                    {/* Khu vực tải ảnh CV / Hồ sơ */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            {t.uploadLabel}
                                        </label>

                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept=".png,.jpg,.jpeg,.webp,image/*"
                                            onChange={handleInputFileChange}
                                            className="hidden"
                                        />

                                        {!cvPreview ? (
                                            <div
                                                onClick={() => fileInputRef.current?.click()}
                                                onDragOver={(e) => e.preventDefault()}
                                                onDrop={handleDropFile}
                                                className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors cursor-pointer ${
                                                    fileError
                                                        ? "border-red-400 bg-red-50/40"
                                                        : "border-gray-300 hover:border-[#ea7c24] hover:bg-orange-50/30"
                                                }`}
                                            >
                                                <div className="w-12 h-12 mx-auto rounded-full bg-orange-100 text-[#ea7c24] flex items-center justify-center mb-3">
                                                    <svg
                                                        className="w-6 h-6"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                                                        />
                                                    </svg>
                                                </div>

                                                <p className="text-sm font-medium text-gray-700">
                                                    {t.uploadHint}
                                                </p>

                                                <p className="text-xs text-gray-400 mt-1">
                                                    PNG, JPG, JPEG, WEBP
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50">
                                                <img
                                                    src={cvPreview}
                                                    alt="Xem trước ảnh CV"
                                                    className="max-h-72 mx-auto rounded-xl object-contain bg-white border border-gray-100"
                                                />

                                                <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-gray-200">
                                                    <span className="text-xs font-medium text-gray-600 truncate">
                                                        {cvFile?.name}
                                                    </span>

                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                fileInputRef.current?.click()
                                                            }
                                                            className="px-3 py-1.5 text-xs font-semibold text-[#ea7c24] border border-[#ea7c24] rounded-lg hover:bg-orange-50 cursor-pointer"
                                                        >
                                                            {t.changeImage}
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={handleRemoveImage}
                                                            className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                                                        >
                                                            {t.removeImage}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {fileError && (
                                            <p className="text-red-500 text-xs font-medium mt-1.5">
                                                {fileError}
                                            </p>
                                        )}
                                    </div>

                                    {/* Thư giới thiệu */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            {t.coverLetterLabel}
                                        </label>

                                        <textarea
                                            rows={4}
                                            value={coverLetter}
                                            onChange={(e) => setCoverLetter(e.target.value)}
                                            placeholder={t.coverLetterPlaceholder}
                                            className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                        />
                                    </div>

                                    {/* Nút hành động */}
                                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                                        <button
                                            type="button"
                                            onClick={() => navigate(-1)}
                                            className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold transition-colors cursor-pointer"
                                        >
                                            {t.cancel}
                                        </button>

                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="px-6 py-2.5 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                                        >
                                            {isSubmitting ? t.submitting : t.submit}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    );
}
