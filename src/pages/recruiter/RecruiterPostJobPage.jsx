import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { RecruiterHeader } from "@/components/layout/RecruiterHeader";
import { Footer } from "@/components/layout/Footer/Footer";
import { LanguageContext } from "@/components/layout/Header/Header";
import { ROUTES } from "@/constants";
import { getCurrentUser } from "@/services/authApi";
import {
    createJobInApi,
    deleteJobInApi,
    getRecruiterJobsByUser,
    syncRecruiterJobsFromServer
} from "@/services/jobApi";
import {
    getApplicationsForRecruiterFromApi,
    deleteApplicationsByJobId,
    deleteApplicationById,
    respondToApplicationInApi
} from "@/services/applicationApi";

const INITIAL_JOB_FORM = {
    title: "",
    location: "Hà Nội",
    industry: "Công nghệ thông tin",
    salary: "15 - 25 triệu",
    type: "Toàn thời gian",
    experience: "1 - 2 năm",
    skills: "",
    description: ""
};

export function RecruiterPostJobPage() {
    const navigate = useNavigate();
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    const [recruiterUser, setRecruiterUser] = useState(() =>
        getCurrentUser("recruiter")
    );
    const [postedJobs, setPostedJobs] = useState(() =>
        getRecruiterJobsByUser(getCurrentUser("recruiter"))
    );
    const [applications, setApplications] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deletingJobId, setDeletingJobId] = useState(null);
    const [successNotice, setSuccessNotice] = useState(false);

    // State lưu hồ sơ ứng viên đang mở xem CV trong Modal
    const [selectedCvApp, setSelectedCvApp] = useState(null);

    // State lưu hồ sơ ứng viên đang mở Modal Trả kết quả
    const [resultModalApp, setResultModalApp] = useState(null);
    const [resultStatus, setResultStatus] = useState("accepted");
    const [resultFeedback, setResultFeedback] = useState("");
    const [isSendingResult, setIsSendingResult] = useState(false);

    const [form, setForm] = useState(INITIAL_JOB_FORM);

    useEffect(() => {
        let lastRecruiterEmail = (getCurrentUser("recruiter")?.email || "").trim().toLowerCase();

        const syncAll = async () => {
            const currentRecruiter = getCurrentUser("recruiter");
            const currentEmail = (currentRecruiter?.email || "").trim().toLowerCase();

            if (currentEmail !== lastRecruiterEmail) {
                lastRecruiterEmail = currentEmail;
                setForm(INITIAL_JOB_FORM);
                setSuccessNotice(false);
                setSelectedCvApp(null);
                setResultModalApp(null);
            }

            setRecruiterUser(currentRecruiter);

            if (!currentRecruiter) {
                setPostedJobs([]);
                setApplications([]);
                return;
            }

            const localJobs = getRecruiterJobsByUser(currentRecruiter);
            setPostedJobs(localJobs);

            const [syncedJobs, serverApps] = await Promise.all([
                syncRecruiterJobsFromServer(currentRecruiter),
                getApplicationsForRecruiterFromApi(currentRecruiter)
            ]);

            setPostedJobs(syncedJobs);
            setApplications(serverApps);
        };

        syncAll();
        window.addEventListener("authChange", syncAll);
        window.addEventListener("applicationsUpdated", syncAll);
        window.addEventListener("jobsUpdated", syncAll);
        window.addEventListener("storage", syncAll);

        return () => {
            window.removeEventListener("authChange", syncAll);
            window.removeEventListener("applicationsUpdated", syncAll);
            window.removeEventListener("jobsUpdated", syncAll);
            window.removeEventListener("storage", syncAll);
        };
    }, []);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                setSelectedCvApp(null);
                setResultModalApp(null);
            }
        };
        if (selectedCvApp || resultModalApp) {
            window.addEventListener("keydown", handleKeyDown);
        }
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedCvApp, resultModalApp]);

    const companyName = recruiterUser?.companyName || "Doanh nghiệp JobVN";
    const companyLogo = recruiterUser?.companyLogo || recruiterUser?.logo || "";

    const t = {
        vi: {
            badge: "QUẢN LÝ TIN TUYỂN DỤNG",
            pageTitle: "Đăng Tin Tuyển Dụng Mới",
            pageSubtitle:
                "Tên công ty và logo được tự động gắn từ tài khoản doanh nghiệp của bạn. Bạn chỉ cần điền thông tin công việc.",
            companyProfileLabel: "Doanh nghiệp tuyển dụng (tự động từ tài khoản đăng ký)",
            jobTitleLabel: "Chức danh tuyển dụng (*)",
            jobTitlePlaceholder: "VD: Lập trình viên Frontend ReactJS",
            locationLabel: "Khu vực làm việc",
            industryLabel: "Lĩnh vực / Ngành nghề",
            salaryLabel: "Mức lương",
            typeLabel: "Hình thức làm việc",
            skillsLabel: "Kỹ năng yêu cầu (cách nhau bằng dấu phẩy)",
            skillsPlaceholder: "VD: ReactJS, Tailwind CSS, Git",
            descLabel: "Mô tả công việc & Quyền lợi",
            descPlaceholder: "Nhập mô tả chi tiết công việc, yêu cầu kinh nghiệm và phúc lợi...",
            submitBtn: "Đăng tin tuyển dụng",
            submittingBtn: "Đang lưu vào hệ thống...",
            successMsg: "Đăng tin thành công! Tin đã được đưa lên trang Tìm việc làm.",
            viewOnJobsPage: "Xem trên trang Tìm việc làm →",
            listTitle: "Tin tuyển dụng đã đăng",
            emptyList: "Chưa có tin tuyển dụng nào được tạo.",
            candidatesTitle: "Thông tin ứng viên nộp đơn",
            emptyCandidates: "Chưa có ứng viên nào nộp đơn vào công ty của bạn.",
            appliedFor: "Vị trí ứng tuyển:",
            viewCvBtn: "Xem CV",
            sendResultBtn: "Trả kết quả",
            inviteInterviewBtn: "Phỏng vấn 🎥",
            deleteBtn: "Xóa",
            deletingBtn: "Đang xóa...",
            confirmDelete: "Bạn có chắc muốn xóa tin tuyển dụng này khỏi hệ thống?",
            confirmDeleteApp: "Bạn có chắc muốn xóa vĩnh viễn hồ sơ ứng viên này khỏi hệ thống?",
            cvModalTitle: "Hồ sơ / CV ứng viên",
            noCvImage: "Ứng viên này chưa đính kèm hình ảnh CV.",
            downloadCvBtn: "Tải ảnh CV",
            closeBtn: "Đóng",
            resultModalTitle: "Trả kết quả ứng tuyển",
            resultDecisionLabel: "Quyết định tuyển dụng:",
            acceptOption: "Chấp nhận / Mời nhận việc",
            rejectOption: "Từ chối hồ sơ",
            feedbackLabel: "Lời nhắn gửi đến ứng viên:",
            feedbackPlaceholder:
                "VD: Chúc mừng bạn đã vượt qua vòng xét duyệt hồ sơ! Bộ phận nhân sự sẽ liên hệ lịch nhận việc...",
            confirmSendResultBtn: "Gửi thông báo kết quả",
            sendingResultBtn: "Đang gửi kết quả...",
            statusAccepted: "Đã chấp nhận",
            statusRejected: "Đã từ chối",
            statusPending: "Chờ phản hồi"
        },
        en: {
            badge: "JOB POSTING MANAGEMENT",
            pageTitle: "Post a New Job Opening",
            pageSubtitle:
                "Company name and logo are automatically attached from your registered account. Just fill in the job details.",
            companyProfileLabel: "Hiring Company (from registered account)",
            jobTitleLabel: "Job Title (*)",
            jobTitlePlaceholder: "e.g. Frontend ReactJS Developer",
            locationLabel: "Location",
            industryLabel: "Industry",
            salaryLabel: "Salary Range",
            typeLabel: "Employment Type",
            skillsLabel: "Required Skills (comma-separated)",
            skillsPlaceholder: "e.g. ReactJS, Tailwind CSS, Git",
            descLabel: "Job Description & Benefits",
            descPlaceholder: "Enter responsibilities, requirements, and benefits...",
            submitBtn: "Publish Job Post",
            submittingBtn: "Saving to API...",
            successMsg: "Published successfully! Your job is now live on the Jobs page.",
            viewOnJobsPage: "View on Find Jobs Page →",
            listTitle: "Your Published Jobs",
            emptyList: "No job posts created yet.",
            candidatesTitle: "Candidate Applications",
            emptyCandidates: "No candidates have applied to your jobs yet.",
            appliedFor: "Applied for:",
            viewCvBtn: "View CV",
            sendResultBtn: "Send Result",
            inviteInterviewBtn: "Interview 🎥",
            deleteBtn: "Delete",
            deletingBtn: "Deleting...",
            confirmDelete: "Are you sure you want to delete this job posting?",
            confirmDeleteApp: "Are you sure you want to permanently delete this candidate application?",
            cvModalTitle: "Candidate CV / Resume",
            noCvImage: "This candidate did not attach a CV image.",
            downloadCvBtn: "Download CV",
            closeBtn: "Close",
            resultModalTitle: "Send Application Result",
            resultDecisionLabel: "Hiring Decision:",
            acceptOption: "Accept / Offer",
            rejectOption: "Reject Application",
            feedbackLabel: "Message to Candidate:",
            feedbackPlaceholder: "Enter your message or next steps for the candidate...",
            confirmSendResultBtn: "Send Result Notification",
            sendingResultBtn: "Sending...",
            statusAccepted: "Accepted",
            statusRejected: "Rejected",
            statusPending: "Pending"
        }
    }[language];

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.title.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const currentRecruiter = getCurrentUser("recruiter") || recruiterUser;
            await createJobInApi({
                ...form,
                companyName: currentRecruiter?.companyName || companyName,
                company: currentRecruiter?.companyName || companyName,
                companyLogo: currentRecruiter?.companyLogo || currentRecruiter?.logo || companyLogo,
                logo: currentRecruiter?.companyLogo || currentRecruiter?.logo || companyLogo,
                recruiterEmail: currentRecruiter?.email || ""
            });

            setPostedJobs(getRecruiterJobsByUser(currentRecruiter));
            setForm(INITIAL_JOB_FORM);
            setSuccessNotice(true);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteJob = async (job) => {
        const targetKey = String(job._id || job.id);
        if (deletingJobId === targetKey) return;
        if (!window.confirm(t.confirmDelete)) return;

        setDeletingJobId(targetKey);
        try {
            // Truyền cả object job để xóa chính xác _id trên MindX Mockup Server
            await deleteJobInApi(job);

            // Xóa các đơn ứng tuyển liên quan theo cả _id, id và clientId
            const idsToClean = new Set(
                [job._id, job.id, job.clientId].filter(Boolean).map(String)
            );
            for (const jId of idsToClean) {
                await deleteApplicationsByJobId(jId);
            }

            const currentRecruiter = getCurrentUser("recruiter") || recruiterUser;
            setPostedJobs(getRecruiterJobsByUser(currentRecruiter));
            const remainingApps = await getApplicationsForRecruiterFromApi(currentRecruiter);
            setApplications(remainingApps);
        } catch (err) {
            alert(err.message || "Không thể xóa tin tuyển dụng lúc này, vui lòng thử lại!");
        } finally {
            setDeletingJobId(null);
        }
    };

    // Xóa vĩnh viễn 1 hồ sơ ứng viên khỏi API MindX sau khi đã trả kết quả
    const handleDeleteApplication = async (app) => {
        if (!window.confirm(t.confirmDeleteApp)) return;

        const targetId = app._id || app.id;
        try {
            await deleteApplicationById(targetId);
            setApplications((prev) =>
                prev.filter((item) => String(item._id || item.id) !== String(targetId))
            );
            if (selectedCvApp && String(selectedCvApp._id || selectedCvApp.id) === String(targetId)) {
                setSelectedCvApp(null);
            }
        } catch (err) {
            alert(err.message || "Không thể xóa hồ sơ lúc này, vui lòng thử lại!");
        }
    };

    const openResultModal = (app) => {
        setResultModalApp(app);
        setResultStatus(app.status === "rejected" ? "rejected" : "accepted");
        setResultFeedback(
            app.recruiterFeedback ||
                (language === "vi"
                    ? `Chúc mừng ${app.candidateName}! Hồ sơ ứng tuyển vị trí "${app.jobTitle}" tại ${companyName} của bạn đã được chấp nhận.`
                    : `Congratulations ${app.candidateName}! Your application for "${app.jobTitle}" at ${companyName} has been accepted.`)
        );
    };

    const handleSendApplicationResult = async (e) => {
        e.preventDefault();
        if (!resultModalApp || isSendingResult) return;

        setIsSendingResult(true);
        try {
            await respondToApplicationInApi(resultModalApp, {
                status: resultStatus,
                feedback: resultFeedback
            });

            const currentRecruiter = getCurrentUser("recruiter") || recruiterUser;
            const refreshedApps = await getApplicationsForRecruiterFromApi(currentRecruiter);
            setApplications(refreshedApps);
            setResultModalApp(null);
        } catch (err) {
            alert(err.message || "Không thể gửi kết quả lúc này, vui lòng thử lại!");
        } finally {
            setIsSendingResult(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col">
            <RecruiterHeader />

            <main className="relative w-full flex-1 pt-10 pb-20 overflow-hidden">
                <img
                    src="/images/main.png"
                    alt="Recruiter Background"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-white/55 backdrop-blur-[1px]" />

                <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
                    {/* Banner */}
                    <div className="bg-white/95 backdrop-blur-xs rounded-2xl border border-gray-100 p-6 md:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
                        <span className="inline-block px-3 py-1 text-xs font-bold tracking-wider uppercase rounded-full bg-orange-50 text-[#ea7c24] border border-orange-200">
                            {t.badge}
                        </span>
                        <h1 className="text-2xl md:text-3xl font-bold text-green-900 mt-3">
                            {t.pageTitle}
                        </h1>
                        <p className="text-sm md:text-base text-gray-600 mt-2">
                            {t.pageSubtitle}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Cột trái: Form Đăng tin */}
                        <form
                            onSubmit={handleSubmit}
                            className="lg:col-span-7 bg-white/95 backdrop-blur-xs rounded-2xl border border-gray-100 p-6 md:p-7 space-y-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
                        >
                            {/* Thẻ Công ty & Logo */}
                            <div className="p-3.5 rounded-xl bg-green-50/70 border border-green-200 flex items-center gap-3.5">
                                {companyLogo ? (
                                    <img
                                        src={companyLogo}
                                        alt={companyName}
                                        className="w-12 h-12 rounded-xl object-contain bg-white border border-gray-200 p-1 shrink-0"
                                    />
                                ) : (
                                    <div className="w-12 h-12 rounded-xl bg-green-700 text-white font-bold text-lg flex items-center justify-center shrink-0">
                                        {companyName.charAt(0).toUpperCase()}
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-green-700">
                                        {t.companyProfileLabel}
                                    </p>
                                    <p className="text-base font-bold text-slate-900 truncate">
                                        {companyName}
                                    </p>
                                    {recruiterUser?.email && (
                                        <p className="text-xs text-gray-500 truncate">
                                            {recruiterUser.fullName} • {recruiterUser.email}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {successNotice && (
                                <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs sm:text-sm font-semibold text-green-700">
                                        ✓ {t.successMsg}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => navigate(ROUTES.JOBS)}
                                        className="text-xs font-bold text-[#ea7c24] hover:underline cursor-pointer"
                                    >
                                        {t.viewOnJobsPage}
                                    </button>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                    {t.jobTitleLabel}
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.title}
                                    onChange={(e) =>
                                        setForm({ ...form, title: e.target.value })
                                    }
                                    placeholder={t.jobTitlePlaceholder}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                        {t.locationLabel}
                                    </label>
                                    <select
                                        value={form.location}
                                        onChange={(e) =>
                                            setForm({ ...form, location: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                    >
                                        <option value="Hà Nội">Hà Nội</option>
                                        <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                                        <option value="Đà Nẵng">Đà Nẵng</option>
                                        <option value="Cần Thơ">Cần Thơ</option>
                                        <option value="Hải Phòng">Hải Phòng</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                        {t.industryLabel}
                                    </label>
                                    <select
                                        value={form.industry}
                                        onChange={(e) =>
                                            setForm({ ...form, industry: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                    >
                                        <option value="Công nghệ thông tin">Công nghệ thông tin</option>
                                        <option value="Kinh doanh / Bán hàng">Kinh doanh / Bán hàng</option>
                                        <option value="Marketing / Truyền thông">Marketing / Truyền thông</option>
                                        <option value="Kế toán / Tài chính">Kế toán / Tài chính</option>
                                        <option value="Nhân sự / Hành chính">Nhân sự / Hành chính</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                        {t.salaryLabel}
                                    </label>
                                    <input
                                        type="text"
                                        value={form.salary}
                                        onChange={(e) =>
                                            setForm({ ...form, salary: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                        {t.typeLabel}
                                    </label>
                                    <select
                                        value={form.type}
                                        onChange={(e) =>
                                            setForm({ ...form, type: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                    >
                                        <option value="Toàn thời gian">Toàn thời gian</option>
                                        <option value="Bán thời gian">Bán thời gian</option>
                                        <option value="Thực tập">Thực tập</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                    {t.skillsLabel}
                                </label>
                                <input
                                    type="text"
                                    value={form.skills}
                                    onChange={(e) =>
                                        setForm({ ...form, skills: e.target.value })
                                    }
                                    placeholder={t.skillsPlaceholder}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                    {t.descLabel}
                                </label>
                                <textarea
                                    rows={4}
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm({ ...form, description: e.target.value })
                                    }
                                    placeholder={t.descPlaceholder}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full py-3 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
                            >
                                {isSubmitting ? t.submittingBtn : t.submitBtn}
                            </button>
                        </form>

                        {/* Cột phải: Thông tin Ứng viên nộp đơn + Tin tuyển dụng đã đăng */}
                        <div className="lg:col-span-5 space-y-6">
                            {/* KHỐI 1: THÔNG TIN ỨNG VIÊN NỘP ĐƠN */}
                            <div className="bg-white/95 backdrop-blur-xs rounded-2xl border border-orange-200 p-6 space-y-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
                                <div className="flex items-center justify-between gap-2">
                                    <h2 className="text-base font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                                        {t.candidatesTitle} ({applications.length})
                                    </h2>
                                    {applications.length > 0 && (
                                        <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-orange-100 text-[#ea7c24]">
                                            Mới
                                        </span>
                                    )}
                                </div>

                                {applications.length === 0 ? (
                                    <p className="text-xs text-gray-500 py-5 text-center">
                                        {t.emptyCandidates}
                                    </p>
                                ) : (
                                    <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                                        {applications.map((app) => {
                                            const hasResponded =
                                                app.status === "accepted" ||
                                                app.status === "rejected";

                                            return (
                                                <div
                                                    key={app._id || app.id}
                                                    className="p-4 rounded-xl bg-orange-50/40 border border-orange-200/80 space-y-2.5"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-2">
                                                                <p className="text-sm font-bold text-slate-900 truncate">
                                                                    {app.candidateName}
                                                                </p>
                                                                {app.status === "accepted" && (
                                                                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-green-100 text-green-700 shrink-0">
                                                                        ✓ {t.statusAccepted}
                                                                    </span>
                                                                )}
                                                                {app.status === "rejected" && (
                                                                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-100 text-red-600 shrink-0">
                                                                        ✕ {t.statusRejected}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-gray-600 truncate">
                                                                {app.candidateEmail}
                                                                {app.candidatePhone
                                                                    ? ` • ${app.candidatePhone}`
                                                                    : ""}
                                                            </p>
                                                        </div>

                                                        <div className="flex items-center gap-2 shrink-0">
                                                            <span className="text-[11px] text-gray-400">
                                                                {new Date(
                                                                    app.appliedAt
                                                                ).toLocaleDateString("vi-VN")}
                                                            </span>
                                                            {hasResponded && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleDeleteApplication(app)
                                                                    }
                                                                    className="text-xs font-semibold text-red-500 hover:underline cursor-pointer"
                                                                >
                                                                    {t.deleteBtn}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <p className="text-xs font-semibold text-green-800 bg-white px-2.5 py-1.5 rounded-lg border border-gray-200">
                                                        {t.appliedFor}{" "}
                                                        <span className="text-[#ea7c24]">
                                                            {app.jobTitle}
                                                        </span>
                                                    </p>

                                                    {app.coverLetter && (
                                                        <p className="text-xs text-gray-600 line-clamp-2 italic">
                                                            "{app.coverLetter}"
                                                        </p>
                                                    )}

                                                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedCvApp(app)}
                                                            className="px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-[11px] font-semibold text-gray-700 hover:border-[#ea7c24] hover:text-[#ea7c24] transition-colors cursor-pointer"
                                                        >
                                                            {t.viewCvBtn}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openResultModal(app)}
                                                            className="px-2.5 py-1.5 rounded-lg bg-green-700 hover:bg-green-800 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                                                        >
                                                            {t.sendResultBtn}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                navigate(ROUTES.RECRUITER_INTERVIEW, {
                                                                    state: { candidate: app }
                                                                })
                                                            }
                                                            className="px-2.5 py-1.5 rounded-lg bg-[#ea7c24] hover:bg-[#d66a15] text-white text-[11px] font-semibold cursor-pointer"
                                                        >
                                                            {t.inviteInterviewBtn}
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* KHỐI 2: TIN TUYỂN DỤNG ĐÃ ĐĂNG */}
                            <div className="bg-white/95 backdrop-blur-xs rounded-2xl border border-gray-100 p-6 space-y-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
                                <div className="flex items-center justify-between gap-2">
                                    <h2 className="text-base font-bold text-slate-800 border-l-4 border-green-700 pl-3">
                                        {t.listTitle} ({postedJobs.length})
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={() => navigate(ROUTES.JOBS)}
                                        className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
                                    >
                                        {t.viewOnJobsPage}
                                    </button>
                                </div>

                                {postedJobs.length === 0 ? (
                                    <p className="text-xs text-gray-500 py-6 text-center">
                                        {t.emptyList}
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {postedJobs.map((job) => {
                                            const logoSrc =
                                                job.companyLogo || job.logo || companyLogo;
                                            const jobKey = String(job._id || job.id);
                                            const isDeletingThis = deletingJobId === jobKey;

                                            return (
                                                <div
                                                    key={jobKey}
                                                    className="p-4 rounded-xl bg-gray-50/90 border border-gray-200 space-y-2"
                                                >
                                                    <div className="flex justify-between items-start gap-3">
                                                        <div className="flex items-start gap-3 min-w-0">
                                                            {logoSrc ? (
                                                                <img
                                                                    src={logoSrc}
                                                                    alt={job.companyName}
                                                                    className="w-11 h-11 rounded-lg object-contain bg-white border border-gray-200 p-1 shrink-0"
                                                                />
                                                            ) : (
                                                                <div className="w-11 h-11 rounded-lg bg-orange-100 text-[#ea7c24] font-bold text-sm flex items-center justify-center shrink-0">
                                                                    {(job.companyName || companyName)
                                                                        .charAt(0)
                                                                        .toUpperCase()}
                                                                </div>
                                                            )}

                                                            <div className="min-w-0">
                                                                <h3 className="text-sm font-bold text-slate-900 truncate">
                                                                    {job.title}
                                                                </h3>
                                                                <p className="text-xs text-gray-600 truncate">
                                                                    {job.companyName || companyName} •{" "}
                                                                    {job.location}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            disabled={isDeletingThis}
                                                            onClick={() => handleDeleteJob(job)}
                                                            className="text-xs text-red-500 hover:underline disabled:opacity-50 cursor-pointer shrink-0"
                                                        >
                                                            {isDeletingThis
                                                                ? t.deletingBtn
                                                                : t.deleteBtn}
                                                        </button>
                                                    </div>

                                                    <div className="flex items-center justify-between pt-2 border-t border-gray-200/70">
                                                        <span className="text-xs font-semibold text-green-700">
                                                            {job.salary}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                navigate(ROUTES.RECRUITER_INTERVIEW)
                                                            }
                                                            className="px-3 py-1.5 rounded-lg bg-[#ea7c24] hover:bg-[#d66a15] text-white text-[11px] font-semibold cursor-pointer"
                                                        >
                                                            {t.inviteInterviewBtn}
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* MODAL TRẢ KẾT QUẢ ỨNG TUYỂN CHO ỨNG VIÊN */}
            {resultModalApp && (
                <div
                    onClick={() => setResultModalApp(null)}
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <form
                        onSubmit={handleSendApplicationResult}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl border border-gray-200 shadow-2xl max-w-lg w-full overflow-hidden"
                    >
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-base sm:text-lg font-bold text-green-900">
                                    {t.resultModalTitle}
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {resultModalApp.candidateName} ({resultModalApp.candidateEmail}) •{" "}
                                    <span className="font-semibold text-[#ea7c24]">
                                        {resultModalApp.jobTitle}
                                    </span>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setResultModalApp(null)}
                                className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center font-bold cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-2">
                                    {t.resultDecisionLabel}
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setResultStatus("accepted");
                                            setResultFeedback(
                                                language === "vi"
                                                    ? `Chúc mừng ${resultModalApp.candidateName}! Hồ sơ ứng tuyển vị trí "${resultModalApp.jobTitle}" tại ${companyName} của bạn đã được chấp nhận.`
                                                    : `Congratulations ${resultModalApp.candidateName}! Your application for "${resultModalApp.jobTitle}" at ${companyName} has been accepted.`
                                            );
                                        }}
                                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                                            resultStatus === "accepted"
                                                ? "bg-green-50 border-green-600 text-green-800"
                                                : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50"
                                        }`}
                                    >
                                        ✓ {t.acceptOption}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setResultStatus("rejected");
                                            setResultFeedback(
                                                language === "vi"
                                                    ? `Cảm ơn ${resultModalApp.candidateName} đã quan tâm đến vị trí "${resultModalApp.jobTitle}" tại ${companyName}. Rất tiếc hồ sơ của bạn chưa phù hợp ở thời điểm hiện tại.`
                                                    : `Thank you ${resultModalApp.candidateName} for applying to "${resultModalApp.jobTitle}" at ${companyName}. Unfortunately, we are moving forward with other candidates.`
                                            );
                                        }}
                                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                                            resultStatus === "rejected"
                                                ? "bg-red-50 border-red-500 text-red-700"
                                                : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50"
                                        }`}
                                    >
                                        ✕ {t.rejectOption}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                    {t.feedbackLabel}
                                </label>
                                <textarea
                                    rows={4}
                                    required
                                    value={resultFeedback}
                                    onChange={(e) => setResultFeedback(e.target.value)}
                                    placeholder={t.feedbackPlaceholder}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                                />
                            </div>
                        </div>

                        <div className="px-6 py-3.5 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setResultModalApp(null)}
                                className="px-4 py-2 rounded-xl bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 text-xs sm:text-sm font-semibold cursor-pointer"
                            >
                                {t.closeBtn}
                            </button>
                            <button
                                type="submit"
                                disabled={isSendingResult}
                                className="px-4 py-2 rounded-xl bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer"
                            >
                                {isSendingResult ? t.sendingResultBtn : t.confirmSendResultBtn}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* MODAL HIỂN THỊ HÌNH ẢNH CV CỦA ỨNG VIÊN */}
            {selectedCvApp && (
                <div
                    onClick={() => setSelectedCvApp(null)}
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl border border-gray-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
                    >
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                                    {t.cvModalTitle}: {selectedCvApp.candidateName}
                                </h3>
                                <p className="text-xs text-gray-500 truncate mt-0.5">
                                    {selectedCvApp.candidateEmail}
                                    {selectedCvApp.candidatePhone
                                        ? ` • ${selectedCvApp.candidatePhone}`
                                        : ""}{" "}
                                    • <span className="text-[#ea7c24] font-semibold">{selectedCvApp.jobTitle}</span>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedCvApp(null)}
                                className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center font-bold cursor-pointer shrink-0"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 bg-gray-50 space-y-4">
                            {selectedCvApp.coverLetter && (
                                <div className="p-3.5 rounded-xl bg-white border border-gray-200 text-xs sm:text-sm text-gray-700">
                                    <span className="font-semibold text-slate-900">
                                        Thư giới thiệu:{" "}
                                    </span>
                                    {selectedCvApp.coverLetter}
                                </div>
                            )}

                            {selectedCvApp.cvLink ? (
                                <div className="bg-white p-3 rounded-xl border border-gray-200 flex items-center justify-center">
                                    <img
                                        src={selectedCvApp.cvLink}
                                        alt={`CV ${selectedCvApp.candidateName}`}
                                        className="max-h-[60vh] w-auto object-contain rounded-lg"
                                    />
                                </div>
                            ) : (
                                <div className="py-12 text-center text-sm text-gray-500 bg-white rounded-xl border border-dashed border-gray-300">
                                    {t.noCvImage}
                                </div>
                            )}
                        </div>

                        <div className="px-6 py-3.5 border-t border-gray-100 bg-white flex items-center justify-end gap-2.5">
                            {selectedCvApp.cvLink && (
                                <a
                                    href={selectedCvApp.cvLink}
                                    download={`CV_${selectedCvApp.candidateName.replace(/\s+/g, "_")}.jpg`}
                                    className="px-4 py-2 rounded-xl border border-gray-300 hover:border-[#ea7c24] text-xs sm:text-sm font-semibold text-gray-700 transition-colors"
                                >
                                    {t.downloadCvBtn}
                                </a>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    const candidate = selectedCvApp;
                                    setSelectedCvApp(null);
                                    navigate(ROUTES.RECRUITER_INTERVIEW, {
                                        state: { candidate }
                                    });
                                }}
                                className="px-4 py-2 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                            >
                                {t.inviteInterviewBtn}
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedCvApp(null)}
                                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                            >
                                {t.closeBtn}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}