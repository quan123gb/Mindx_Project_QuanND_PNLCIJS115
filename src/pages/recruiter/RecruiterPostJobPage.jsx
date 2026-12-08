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
    location: "TP. Hồ Chí Minh",
    industry: "Công nghệ thông tin",
    salary: "15 - 25 triệu",
    type: "Toàn thời gian",
    level: "Nhân viên",
    experience: "1 - 2 năm",
    deadline: "",
    isUrgent: false,
    skills: "",
    description: "",
    requirements: "",
    benefits: ""
};

// Chuyển chuỗi ngày YYYY-MM-DD sang DD/MM/YYYY để hiển thị đồng bộ trên trang Chi tiết việc làm
function formatDeadline(dateStr) {
    if (!dateStr) return "30/12/2026";
    if (dateStr.includes("/")) return dateStr;
    const [year, month, day] = dateStr.split("-");
    if (!year || !month || !day) return dateStr;
    return `${day}/${month}/${year}`;
}

// Chuyển nội dung nhiều dòng thành mảng từng gạch đầu dòng sạch sẽ
function parseLinesToArray(text) {
    if (!text || !text.trim()) return [];
    return text
        .split("\n")
        .map((line) => line.replace(/^[-•*+]\s*/, "").trim())
        .filter(Boolean);
}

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

    // State mở Modal cập nhật thông tin chi tiết Công ty
    const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
    const [companyInfoSaved, setCompanyInfoSaved] = useState(false);
    const [companyProfileForm, setCompanyProfileForm] = useState({
        companyName: "",
        companyTagline: "",
        companyIndustry: "Công nghệ thông tin",
        companySize: "50 - 150 nhân viên",
        companyWebsite: "",
        companyAddress: "",
        companyDescription: ""
    });

    // State lưu hồ sơ ứng viên đang mở xem CV trong Modal
    const [selectedCvApp, setSelectedCvApp] = useState(null);

    // State lưu hồ sơ ứng viên đang mở Modal Trả kết quả
    const [resultModalApp, setResultModalApp] = useState(null);
    const [resultStatus, setResultStatus] = useState("accepted");
    const [resultFeedback, setResultFeedback] = useState("");
    const [isSendingResult, setIsSendingResult] = useState(false);

    const [form, setForm] = useState(INITIAL_JOB_FORM);

    // Nạp thông tin chi tiết công ty đã lưu của nhà tuyển dụng hiện tại
    const loadCompanyDetails = (user) => {
        if (!user) return;
        const emailKey = (user.email || "default").trim().toLowerCase();
        let savedDetails = {};
        try {
            const raw = localStorage.getItem(`jobvn_company_profile_${emailKey}`);
            if (raw) savedDetails = JSON.parse(raw);
        } catch {
            savedDetails = {};
        }

        setCompanyProfileForm({
            companyName: savedDetails.companyName || user.companyName || "Doanh nghiệp JobVN",
            companyTagline: savedDetails.companyTagline || user.companyTagline || "",
            companyIndustry: savedDetails.companyIndustry || user.companyIndustry || "Công nghệ thông tin",
            companySize: savedDetails.companySize || user.companySize || "50 - 150 nhân viên",
            companyWebsite: savedDetails.companyWebsite || user.companyWebsite || "",
            companyAddress: savedDetails.companyAddress || user.companyAddress || "",
            companyDescription: savedDetails.companyDescription || user.companyDescription || ""
        });
    };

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
            loadCompanyDetails(currentRecruiter);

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
                setIsCompanyModalOpen(false);
            }
        };
        if (selectedCvApp || resultModalApp || isCompanyModalOpen) {
            window.addEventListener("keydown", handleKeyDown);
        }
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedCvApp, resultModalApp, isCompanyModalOpen]);

    const companyName =
        companyProfileForm.companyName ||
        recruiterUser?.companyName ||
        "Doanh nghiệp JobVN";
    const companyLogo = recruiterUser?.companyLogo || recruiterUser?.logo || "";

    const t = {
        vi: {
            badge: "QUẢN LÝ TIN TUYỂN DỤNG",
            pageTitle: "Đăng Tin Tuyển Dụng Mới",
            pageSubtitle:
                "Cập nhật thông tin chi tiết công ty và điền đầy đủ mô tả, yêu cầu, quyền lợi để thu hút ứng viên phù hợp.",
            companyProfileLabel: "Doanh nghiệp tuyển dụng",
            editCompanyBtn: "Cập nhật thông tin công ty",
            companySavedToast: "Đã lưu thông tin chi tiết công ty!",
            jobTitleLabel: "Chức danh tuyển dụng (*)",
            jobTitlePlaceholder: "VD: Chuyên Viên Kinh Doanh & Chăm Sóc Khách Hàng Bán Lẻ",
            locationLabel: "Địa điểm làm việc",
            industryLabel: "Lĩnh vực / Ngành nghề",
            salaryLabel: "Mức lương",
            typeLabel: "Hình thức làm việc",
            levelLabel: "Cấp bậc",
            experienceLabel: "Kinh nghiệm yêu cầu",
            deadlineLabel: "Hạn nộp hồ sơ",
            urgentLabel: "Đánh dấu Tuyển gấp",
            skillsLabel: "Kỹ năng chuyên môn (cách nhau bằng dấu phẩy)",
            skillsPlaceholder: "VD: Bán hàng, Chăm sóc khách hàng, Kỹ năng giao tiếp",
            descLabel: "Mô tả công việc (*)",
            descPlaceholder:
                "Nhập từng ý mô tả công việc (mỗi ý 1 dòng)...\nVD: Thực hiện các công việc chuyên môn cho vị trí ứng tuyển.\nPhối hợp chặt chẽ với các bộ phận liên quan để đảm bảo tiến độ.",
            reqLabel: "Yêu cầu ứng viên (*)",
            reqPlaceholder:
                "Nhập từng yêu cầu đối với ứng viên (mỗi ý 1 dòng)...\nVD: Có kiến thức hoặc kỹ năng chuyên môn liên quan.\nTinh thần trách nhiệm cao, chủ động trong công việc.",
            benefitsLabel: "Quyền lợi được hưởng (*)",
            benefitsPlaceholder:
                "Nhập các chế độ đãi ngộ, thưởng, bảo hiểm (mỗi ý 1 dòng)...\nVD: Thu nhập hấp dẫn, xét tăng lương định kỳ.\nĐầy đủ BHXH, BHYT theo quy định nhà nước.",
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
            statusPending: "Chờ phản hồi",
            companyModalTitle: "Cập nhật thông tin chi tiết Công ty",
            companyModalSub:
                "Thông tin này sẽ hiển thị đồng bộ trên trang Chi tiết việc làm và Hồ sơ công ty."
        },
        en: {
            badge: "JOB POSTING MANAGEMENT",
            pageTitle: "Post a New Job Opening",
            pageSubtitle:
                "Update your company profile and fill in job description, requirements, and benefits to attract top talent.",
            companyProfileLabel: "Hiring Company",
            editCompanyBtn: "Update Company Info",
            companySavedToast: "Company profile updated successfully!",
            jobTitleLabel: "Job Title (*)",
            jobTitlePlaceholder: "e.g. Retail Sales & Customer Care Specialist",
            locationLabel: "Location",
            industryLabel: "Industry",
            salaryLabel: "Salary Range",
            typeLabel: "Employment Type",
            levelLabel: "Job Level",
            experienceLabel: "Required Experience",
            deadlineLabel: "Application Deadline",
            urgentLabel: "Mark as Urgent Hiring",
            skillsLabel: "Required Skills (comma-separated)",
            skillsPlaceholder: "e.g. Sales, Customer Care, Communication",
            descLabel: "Job Description (*)",
            descPlaceholder: "Enter responsibilities (one bullet per line)...",
            reqLabel: "Candidate Requirements (*)",
            reqPlaceholder: "Enter candidate requirements (one bullet per line)...",
            benefitsLabel: "Benefits & Perks (*)",
            benefitsPlaceholder: "Enter compensation and benefits (one bullet per line)...",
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
            statusPending: "Pending",
            companyModalTitle: "Update Detailed Company Information",
            companyModalSub:
                "This information will appear on your Job Details and Company Profile pages."
        }
    }[language];

    // Lưu cập nhật thông tin chi tiết công ty
    const handleSaveCompanyProfile = (e) => {
        e.preventDefault();
        const currentRecruiter = getCurrentUser("recruiter") || recruiterUser;
        const emailKey = (currentRecruiter?.email || "default").trim().toLowerCase();

        try {
            localStorage.setItem(
                `jobvn_company_profile_${emailKey}`,
                JSON.stringify(companyProfileForm)
            );

            // Đồng bộ luôn vào thông tin tài khoản recruiter đang đăng nhập
            if (currentRecruiter) {
                const updatedUser = {
                    ...currentRecruiter,
                    ...companyProfileForm
                };
                sessionStorage.setItem("jobvn_recruiter_user", JSON.stringify(updatedUser));
                localStorage.setItem("jobvn_recruiter_user", JSON.stringify(updatedUser));
                setRecruiterUser(updatedUser);
            }

            // Đồng bộ vào danh sách công ty nếu có lưu trong localStorage
            const rawCompanies = localStorage.getItem("jobvn_custom_companies");
            const customCompanies = rawCompanies ? JSON.parse(rawCompanies) : [];
            const existingIdx = customCompanies.findIndex(
                (c) =>
                    (c.recruiterEmail || "").toLowerCase() === emailKey ||
                    (c.name || "").toLowerCase() === companyProfileForm.companyName.toLowerCase()
            );

            const companyRecord = {
                id: existingIdx >= 0 ? customCompanies[existingIdx].id : `comp_${Date.now()}`,
                name: companyProfileForm.companyName,
                tagline: companyProfileForm.companyTagline,
                industry: companyProfileForm.companyIndustry,
                size: companyProfileForm.companySize,
                website: companyProfileForm.companyWebsite,
                address: companyProfileForm.companyAddress,
                location: companyProfileForm.companyAddress || form.location,
                description: companyProfileForm.companyDescription,
                logo: companyLogo,
                recruiterEmail: currentRecruiter?.email || ""
            };

            if (existingIdx >= 0) {
                customCompanies[existingIdx] = { ...customCompanies[existingIdx], ...companyRecord };
            } else {
                customCompanies.unshift(companyRecord);
            }
            localStorage.setItem("jobvn_custom_companies", JSON.stringify(customCompanies));
            window.dispatchEvent(new Event("authChange"));
        } catch {
            // Bỏ qua nếu trình duyệt chặn storage
        }

        setIsCompanyModalOpen(false);
        setCompanyInfoSaved(true);
        setTimeout(() => setCompanyInfoSaved(false), 3500);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.title.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const currentRecruiter = getCurrentUser("recruiter") || recruiterUser;
            const resolvedCompanyName =
                companyProfileForm.companyName ||
                currentRecruiter?.companyName ||
                companyName;

            const descriptionList = parseLinesToArray(form.description);
            const requirementsList = parseLinesToArray(form.requirements);
            const benefitsList = parseLinesToArray(form.benefits);

            await createJobInApi({
                ...form,
                deadline: formatDeadline(form.deadline),
                description: form.description.trim(),
                descriptionList,
                requirements: form.requirements.trim(),
                requirementsList,
                benefits: form.benefits.trim(),
                benefitsList,
                companyName: resolvedCompanyName,
                company: resolvedCompanyName,
                companyLogo: currentRecruiter?.companyLogo || currentRecruiter?.logo || companyLogo,
                logo: currentRecruiter?.companyLogo || currentRecruiter?.logo || companyLogo,
                companyAddress: companyProfileForm.companyAddress,
                companyWebsite: companyProfileForm.companyWebsite,
                companySize: companyProfileForm.companySize,
                companyDescription: companyProfileForm.companyDescription,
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
            await deleteJobInApi(job);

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
                        {/* Cột trái: Form Đăng tin & Thông tin chi tiết */}
                        <form
                            onSubmit={handleSubmit}
                            className="lg:col-span-7 bg-white/95 backdrop-blur-xs rounded-2xl border border-gray-100 p-6 md:p-7 space-y-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
                        >
                            {/* Thẻ Công ty & Nút cập nhật thông tin chi tiết công ty */}
                            <div className="p-4 rounded-xl bg-green-50/70 border border-green-200 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3.5 min-w-0">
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
                                            <p className="text-xs text-gray-500 truncate">
                                                {companyProfileForm.companySize}
                                                {companyProfileForm.companyAddress
                                                    ? ` • ${companyProfileForm.companyAddress}`
                                                    : ""}
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setIsCompanyModalOpen(true)}
                                        className="px-3.5 py-2 rounded-xl bg-white hover:bg-green-700 text-green-800 hover:text-white border border-green-300 text-xs font-bold transition-colors cursor-pointer shrink-0"
                                    >
                                        ✏️ {t.editCompanyBtn}
                                    </button>
                                </div>

                                {companyProfileForm.companyDescription && (
                                    <p className="text-xs text-gray-600 bg-white/80 p-2.5 rounded-lg border border-green-100 line-clamp-2">
                                        {companyProfileForm.companyDescription}
                                    </p>
                                )}

                                {companyInfoSaved && (
                                    <p className="text-xs font-semibold text-green-700">
                                        ✓ {t.companySavedToast}
                                    </p>
                                )}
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
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <label className="block text-xs font-semibold text-gray-600">
                                        {t.jobTitleLabel}
                                    </label>
                                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.isUrgent}
                                            onChange={(e) =>
                                                setForm({ ...form, isUrgent: e.target.checked })
                                            }
                                            className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                                        />
                                        ⚡ {t.urgentLabel}
                                    </label>
                                </div>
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

                            {/* Thông tin chung (hiển thị bên cột phải trang Chi tiết việc làm) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                                        placeholder="VD: 10 - 15 triệu"
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                    />
                                </div>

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
                                        <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                                        <option value="Hà Nội">Hà Nội</option>
                                        <option value="Đà Nẵng">Đà Nẵng</option>
                                        <option value="Cần Thơ">Cần Thơ</option>
                                        <option value="Hải Phòng">Hải Phòng</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                        {t.levelLabel}
                                    </label>
                                    <select
                                        value={form.level}
                                        onChange={(e) =>
                                            setForm({ ...form, level: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                    >
                                        <option value="Nhân viên">Nhân viên</option>
                                        <option value="Chuyên viên">Chuyên viên</option>
                                        <option value="Trưởng nhóm / Leader">Trưởng nhóm / Leader</option>
                                        <option value="Quản lý / Trưởng phòng">Quản lý / Trưởng phòng</option>
                                        <option value="Thực tập sinh">Thực tập sinh</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                        {t.experienceLabel}
                                    </label>
                                    <select
                                        value={form.experience}
                                        onChange={(e) =>
                                            setForm({ ...form, experience: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                    >
                                        <option value="Chưa có kinh nghiệm">Chưa có kinh nghiệm</option>
                                        <option value="Dưới 1 năm">Dưới 1 năm</option>
                                        <option value="1 - 2 năm">1 - 2 năm</option>
                                        <option value="2 - 5 năm">2 - 5 năm</option>
                                        <option value="Trên 5 năm">Trên 5 năm</option>
                                    </select>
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

                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                        {t.deadlineLabel}
                                    </label>
                                    <input
                                        type="date"
                                        value={form.deadline}
                                        onChange={(e) =>
                                            setForm({ ...form, deadline: e.target.value })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            </div>

                            {/* 3 phần nội dung chi tiết công việc */}
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                    {t.descLabel}
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm({ ...form, description: e.target.value })
                                    }
                                    placeholder={t.descPlaceholder}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                    {t.reqLabel}
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    value={form.requirements}
                                    onChange={(e) =>
                                        setForm({ ...form, requirements: e.target.value })
                                    }
                                    placeholder={t.reqPlaceholder}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                    {t.benefitsLabel}
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    value={form.benefits}
                                    onChange={(e) =>
                                        setForm({ ...form, benefits: e.target.value })
                                    }
                                    placeholder={t.benefitsPlaceholder}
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

            {/* MODAL CẬP NHẬT THÔNG TIN CHI TIẾT CÔNG TY */}
            {isCompanyModalOpen && (
                <div
                    onClick={() => setIsCompanyModalOpen(false)}
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <form
                        onSubmit={handleSaveCompanyProfile}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl border border-gray-200 shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden"
                    >
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
                            <div>
                                <h3 className="text-base sm:text-lg font-bold text-green-900">
                                    {t.companyModalTitle}
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {t.companyModalSub}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCompanyModalOpen(false)}
                                className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center font-bold cursor-pointer shrink-0"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-6 space-y-4 overflow-y-auto">
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                    Tên Công ty / Doanh nghiệp (*)
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={companyProfileForm.companyName}
                                    onChange={(e) =>
                                        setCompanyProfileForm({
                                            ...companyProfileForm,
                                            companyName: e.target.value
                                        })
                                    }
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                    Khẩu hiệu / Lĩnh vực hoạt động ngắn gọn
                                </label>
                                <input
                                    type="text"
                                    value={companyProfileForm.companyTagline}
                                    onChange={(e) =>
                                        setCompanyProfileForm({
                                            ...companyProfileForm,
                                            companyTagline: e.target.value
                                        })
                                    }
                                    placeholder="VD: Giải pháp công nghệ & chuyển đổi số hàng đầu Việt Nam"
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                        Quy mô nhân sự
                                    </label>
                                    <select
                                        value={companyProfileForm.companySize}
                                        onChange={(e) =>
                                            setCompanyProfileForm({
                                                ...companyProfileForm,
                                                companySize: e.target.value
                                            })
                                        }
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                                    >
                                        <option value="10 - 50 nhân viên">10 - 50 nhân viên</option>
                                        <option value="50 - 150 nhân viên">50 - 150 nhân viên</option>
                                        <option value="150 - 500 nhân viên">150 - 500 nhân viên</option>
                                        <option value="Trên 500 nhân viên">Trên 500 nhân viên</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                        Website doanh nghiệp
                                    </label>
                                    <input
                                        type="text"
                                        value={companyProfileForm.companyWebsite}
                                        onChange={(e) =>
                                            setCompanyProfileForm({
                                                ...companyProfileForm,
                                                companyWebsite: e.target.value
                                            })
                                        }
                                        placeholder="https://congty.vn"
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                    Địa chỉ trụ sở chính
                                </label>
                                <input
                                    type="text"
                                    value={companyProfileForm.companyAddress}
                                    onChange={(e) =>
                                        setCompanyProfileForm({
                                            ...companyProfileForm,
                                            companyAddress: e.target.value
                                        })
                                    }
                                    placeholder="VD: Quận 1, TP. Hồ Chí Minh"
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                                    Giới thiệu chi tiết về Công ty
                                </label>
                                <textarea
                                    rows={4}
                                    value={companyProfileForm.companyDescription}
                                    onChange={(e) =>
                                        setCompanyProfileForm({
                                            ...companyProfileForm,
                                            companyDescription: e.target.value
                                        })
                                    }
                                    placeholder="Nhập lịch sử hình thành, môi trường làm việc, sản phẩm dịch vụ và văn hóa doanh nghiệp..."
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                                />
                            </div>
                        </div>

                        <div className="px-6 py-3.5 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setIsCompanyModalOpen(false)}
                                className="px-4 py-2 rounded-xl bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 text-xs sm:text-sm font-semibold cursor-pointer"
                            >
                                {t.closeBtn}
                            </button>
                            <button
                                type="submit"
                                className="px-4 py-2 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs sm:text-sm font-bold cursor-pointer"
                            >
                                Lưu thông tin công ty
                            </button>
                        </div>
                    </form>
                </div>
            )}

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