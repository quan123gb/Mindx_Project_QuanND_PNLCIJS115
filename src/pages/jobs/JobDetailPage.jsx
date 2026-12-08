import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { JobCard } from "@/components/common/JobCard";
import { Header, LanguageContext } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { getJobById, fetchAllJobsFromApi } from "@/services/jobApi";
import { getCurrentUser } from "@/services/authApi";
import { ROUTES } from "@/constants";

function toBulletList(rawList, rawText) {
    if (Array.isArray(rawList) && rawList.length > 0) {
        return rawList.filter(Boolean);
    }
    if (typeof rawText === "string" && rawText.trim()) {
        return rawText
            .split("\n")
            .map((line) => line.replace(/^[-•*+]\s*/, "").trim())
            .filter(Boolean);
    }
    return [];
}

export function JobDetailPage({ onLogin, onRegister }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    const [job, setJob] = useState(null);
    const [relatedJobs, setRelatedJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSaved, setIsSaved] = useState(false);

    const t = {
        vi: {
            notFound: "Không tìm thấy thông tin việc làm này.",
            backToJobs: "Quay lại danh sách việc làm",
            applyNow: "Nộp đơn ngay",
            saveJob: "Lưu tin",
            savedJob: "Đã lưu",
            salary: "Mức lương",
            location: "Địa điểm",
            experience: "Kinh nghiệm",
            deadline: "Hạn nộp hồ sơ",
            jobDescTitle: "Mô tả công việc",
            reqTitle: "Yêu cầu ứng viên",
            benefitTitle: "Quyền lợi được hưởng",
            generalInfoTitle: "Thông tin chung",
            positionLabel: "Cấp bậc",
            workModeLabel: "Hình thức làm việc",
            skillsLabel: "Kỹ năng chuyên môn",
            relatedTitle: "Việc làm liên quan",
            viewCompany: "Xem trang công ty",
            loginRequired: "Vui lòng đăng nhập tài khoản để nộp đơn ứng tuyển!"
        },
        en: {
            notFound: "Job posting not found.",
            backToJobs: "Back to job list",
            applyNow: "Apply Now",
            saveJob: "Save job",
            savedJob: "Saved",
            salary: "Salary",
            location: "Location",
            experience: "Experience",
            deadline: "Deadline",
            jobDescTitle: "Job Description",
            reqTitle: "Requirements",
            benefitTitle: "Benefits",
            generalInfoTitle: "General Information",
            positionLabel: "Position Level",
            workModeLabel: "Work Mode",
            skillsLabel: "Required Skills",
            relatedTitle: "Related Jobs",
            viewCompany: "View company profile",
            loginRequired: "Please log in to apply for this job!"
        }
    }[language];

    useEffect(() => {
        let isMounted = true;
        setLoading(true);

        Promise.all([getJobById(id), fetchAllJobsFromApi()])
            .then(([jobDetail, allJobs]) => {
                if (!isMounted) return;
                setJob(jobDetail);

                if (jobDetail) {
                    const currentId = jobDetail.id ?? jobDetail._id;
                    const related = allJobs
                        .filter((item) => String(item.id ?? item._id) !== String(currentId))
                        .slice(0, 3);
                    setRelatedJobs(related);
                }
                setLoading(false);
            })
            .catch(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [id]);

    const handleApplyNow = () => {
        const currentId = job?.id ?? job?._id ?? id;
        const applyPath = ROUTES.JOB_APPLY.replace(":id", currentId);

        if (!getCurrentUser("candidate") && !getCurrentUser()) {
            navigate(ROUTES.LOGIN, {
                state: {
                    from: applyPath,
                    warningMessage: t.loginRequired
                }
            });
            return;
        }

        navigate(applyPath, { state: { job } });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-[#f8fafc]">
                <Header onLogin={onLogin} onRegister={onRegister} />
                <main className="flex-1 py-12">
                    <div className="container mx-auto px-4 max-w-6xl space-y-6">
                        <div className="h-48 bg-white rounded-2xl border border-gray-100 animate-pulse" />
                        <div className="h-80 bg-white rounded-2xl border border-gray-100 animate-pulse" />
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    if (!job) {
        return (
            <div className="min-h-screen flex flex-col bg-[#f8fafc]">
                <Header onLogin={onLogin} onRegister={onRegister} />
                <main className="flex-1 min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
                    <p className="text-lg font-semibold text-slate-700">{t.notFound}</p>
                    <button
                        type="button"
                        onClick={() => navigate(ROUTES.JOBS)}
                        className="mt-4 px-5 py-2.5 bg-[#ea7c24] text-white text-sm font-medium rounded-lg hover:bg-[#d66a15] transition-colors cursor-pointer"
                    >
                        {t.backToJobs}
                    </button>
                </main>
                <Footer />
            </div>
        );
    }

    const displayCompanyName = job.company || job.companyName || "Doanh nghiệp JobVN";
    const displayLogo = job.companyLogo || job.image || job.logo || "";
    const thumbStyle = job.thumbnailBg || "bg-orange-50 text-[#ea7c24]";
    const shortBadge =
        job.badgeText || displayCompanyName.slice(0, 3).toUpperCase() || "JOB";

    // Tạo đường dẫn liên kết tới trang công ty (dùng companyId nếu có, hoặc fallback bằng slug tên công ty)
    const companyRouteKey =
        job.companyId !== undefined && job.companyId !== null && String(job.companyId).trim() !== ""
            ? String(job.companyId)
            : `job_comp_${encodeURIComponent(displayCompanyName.trim().toLowerCase())}`;
    const companyDetailUrl = `${ROUTES.COMPANY_DETAIL.replace(
        ":id",
        companyRouteKey
    )}?name=${encodeURIComponent(displayCompanyName)}`;

    const normalizedSkills = Array.isArray(job.skills)
        ? job.skills
        : typeof job.skills === "string" && job.skills.trim()
          ? job.skills.split(",").map((s) => s.trim()).filter(Boolean)
          : [];

    const descriptionBullets = toBulletList(job.descriptionList, job.description);
    const requirementBullets = toBulletList(job.requirementsList, job.requirements);
    const benefitBullets = toBulletList(job.benefitsList, job.benefits);

    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
            <Header onLogin={onLogin} onRegister={onRegister} />

            <main className="flex-1 pt-6 pb-16">
                <div className="container mx-auto px-4 max-w-6xl space-y-6">
                    {/* KHỐI 1: HEADER THÔNG TIN TỔNG QUAN CÔNG VIỆC */}
                    <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-xs">
                        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                            <Link
                                to={companyDetailUrl}
                                className={`w-24 h-24 rounded-2xl border border-gray-100 flex items-center justify-center shrink-0 overflow-hidden ${thumbStyle}`}
                            >
                                {displayLogo ? (
                                    <img
                                        src={displayLogo}
                                        alt={displayCompanyName}
                                        className="w-full h-full object-contain bg-white p-1.5"
                                    />
                                ) : (
                                    <span className="text-xl font-extrabold tracking-wider px-2 text-center">
                                        {shortBadge}
                                    </span>
                                )}
                            </Link>

                            <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    {job.isUrgent && (
                                        <span className="px-2.5 py-0.5 text-xs font-bold bg-red-50 text-red-600 rounded-md border border-red-100">
                                            Tuyển gấp
                                        </span>
                                    )}
                                    <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                                        {job.title}
                                    </h1>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 mt-2">
                                    <Link
                                        to={companyDetailUrl}
                                        className="text-sm md:text-base font-medium text-gray-700 hover:text-[#ea7c24] transition-colors"
                                    >
                                        {displayCompanyName}
                                    </Link>

                                    {(job.verified || job.isVerified) && (
                                        <span className="w-4 h-4 rounded-full bg-amber-400 text-white flex items-center justify-center shrink-0">
                                            <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor">
                                                <path
                                                    fillRule="evenodd"
                                                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                                    clipRule="evenodd"
                                                />
                                            </svg>
                                        </span>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-gray-100">
                                    <div>
                                        <p className="text-xs text-gray-500">{t.salary}</p>
                                        <p className="text-sm font-bold text-[#ea7c24] mt-0.5">
                                            {job.salary}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">{t.location}</p>
                                        <p className="text-sm font-semibold text-slate-800 mt-0.5">
                                            {job.location}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">{t.experience}</p>
                                        <p className="text-sm font-semibold text-slate-800 mt-0.5">
                                            {job.experience || "Không yêu cầu"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">{t.deadline}</p>
                                        <p className="text-sm font-semibold text-slate-800 mt-0.5">
                                            {job.deadline || "Đang tuyển"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex sm:flex-row md:flex-col gap-3 w-full md:w-auto shrink-0">
                                <button
                                    type="button"
                                    onClick={handleApplyNow}
                                    className="flex-1 bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm font-semibold px-6 py-3 rounded-xl transition-colors cursor-pointer"
                                >
                                    {t.applyNow}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setIsSaved((prev) => !prev)}
                                    className={`flex-1 border text-sm font-medium px-6 py-2.5 rounded-xl transition-colors cursor-pointer ${
                                        isSaved
                                            ? "border-[#ea7c24] bg-orange-50 text-[#ea7c24]"
                                            : "border-gray-200 text-slate-700 hover:border-[#ea7c24] hover:text-[#ea7c24]"
                                    }`}
                                >
                                    {isSaved ? t.savedJob : t.saveJob}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* KHỐI 2: NỘI DUNG CHI TIẾT + THÔNG TIN CHUNG */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 p-6 md:p-8 space-y-6">
                            {/* MÔ TẢ CÔNG VIỆC */}
                            <div>
                                <h2 className="text-lg font-bold text-slate-900 border-l-4 border-[#ea7c24] pl-3">
                                    {t.jobDescTitle}
                                </h2>
                                {descriptionBullets.length > 0 ? (
                                    <ul className="mt-3 space-y-2 text-sm text-gray-700 list-disc pl-5 leading-relaxed">
                                        {descriptionBullets.map((item, idx) => (
                                            <li key={idx}>{item}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <ul className="mt-3 space-y-2 text-sm text-gray-700 list-disc pl-5 leading-relaxed">
                                        <li>
                                            Thực hiện các công việc chuyên môn cho vị trí{" "}
                                            <strong>{job.title}</strong> tại{" "}
                                            <strong>{displayCompanyName}</strong>.
                                        </li>
                                        <li>
                                            Phối hợp chặt chẽ với các bộ phận liên quan để đảm bảo tiến độ và chất lượng công việc.
                                        </li>
                                        <li>
                                            Báo cáo kết quả công việc định kỳ cho quản lý trực tiếp.
                                        </li>
                                    </ul>
                                )}
                            </div>

                            {/* YÊU CẦU ỨNG VIÊN */}
                            <div>
                                <h2 className="text-lg font-bold text-slate-900 border-l-4 border-[#ea7c24] pl-3">
                                    {t.reqTitle}
                                </h2>
                                {requirementBullets.length > 0 ? (
                                    <ul className="mt-3 space-y-2 text-sm text-gray-700 list-disc pl-5 leading-relaxed">
                                        {requirementBullets.map((item, idx) => (
                                            <li key={idx}>{item}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <ul className="mt-3 space-y-2 text-sm text-gray-700 list-disc pl-5 leading-relaxed">
                                        <li>
                                            Kinh nghiệm: <strong>{job.experience || "Không yêu cầu"}</strong>.
                                        </li>
                                        {normalizedSkills.length > 0 && (
                                            <li>
                                                Có kiến thức hoặc kỹ năng về:{" "}
                                                <strong>{normalizedSkills.join(", ")}</strong>.
                                            </li>
                                        )}
                                        <li>
                                            Tinh thần trách nhiệm cao, chủ động trong công việc và có khả năng làm việc nhóm tốt.
                                        </li>
                                    </ul>
                                )}
                            </div>

                            {/* QUYỀN LỢI ĐƯỢC HƯỞNG */}
                            <div>
                                <h2 className="text-lg font-bold text-slate-900 border-l-4 border-[#ea7c24] pl-3">
                                    {t.benefitTitle}
                                </h2>
                                {benefitBullets.length > 0 ? (
                                    <ul className="mt-3 space-y-2 text-sm text-gray-700 list-disc pl-5 leading-relaxed">
                                        {benefitBullets.map((item, idx) => (
                                            <li key={idx}>{item}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <ul className="mt-3 space-y-2 text-sm text-gray-700 list-disc pl-5 leading-relaxed">
                                        <li>
                                            Mức thu nhập hấp dẫn: <strong>{job.salary}</strong> (xét tăng lương định kỳ theo năng lực).
                                        </li>
                                        <li>
                                            Được đóng đầy đủ BHXH, BHYT, BHTN theo quy định của Nhà nước.
                                        </li>
                                        <li>
                                            Môi trường làm việc chuyên nghiệp, năng động, cơ hội thăng tiến rõ ràng.
                                        </li>
                                    </ul>
                                )}
                            </div>
                        </div>

                        <aside className="lg:col-span-4 space-y-6">
                            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                                <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-gray-100">
                                    {t.generalInfoTitle}
                                </h2>

                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">{t.positionLabel}:</span>
                                        <span className="font-semibold text-slate-800">
                                            {job.level || job.position || "Nhân viên"}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">{t.workModeLabel}:</span>
                                        <span className="font-semibold text-slate-800">
                                            {job.workMode || job.type || "Toàn thời gian"}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">{t.experience}:</span>
                                        <span className="font-semibold text-slate-800">
                                            {job.experience || "Không yêu cầu"}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">{t.location}:</span>
                                        <span className="font-semibold text-slate-800">
                                            {job.location}
                                        </span>
                                    </div>
                                </div>

                                {normalizedSkills.length > 0 && (
                                    <div className="pt-3 border-t border-gray-100">
                                        <p className="text-xs font-semibold text-gray-500 mb-2.5">
                                            {t.skillsLabel}
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {normalizedSkills.map((skill, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2.5 py-1 text-xs bg-orange-50 text-[#ea7c24] font-medium rounded-md"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="pt-3 border-t border-gray-100">
                                    <Link
                                        to={companyDetailUrl}
                                        className="block w-full text-center py-2 text-xs font-semibold text-[#ea7c24] border border-[#ea7c24] rounded-lg hover:bg-orange-50 transition-colors"
                                    >
                                        {t.viewCompany}
                                    </Link>
                                </div>
                            </div>
                        </aside>
                    </div>

                    {/* KHỐI 3: DANH SÁCH VIỆC LÀM LIÊN QUAN */}
                    {relatedJobs.length > 0 && (
                        <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8">
                            <h2 className="text-lg md:text-xl font-bold text-slate-800 mb-5">
                                {t.relatedTitle}
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {relatedJobs.map((item) => (
                                    <JobCard
                                        key={item.id ?? item._id}
                                        job={item}
                                    />
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    );
}