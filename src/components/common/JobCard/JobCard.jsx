import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { LanguageContext } from "@/components/layout/Header/Header";
import { getCurrentUser } from "@/services/authApi";
import { fetchAllJobsFromApi } from "@/services/jobApi";
import { ROUTES } from "@/constants";

const RANDOM_TOTAL = 10;
const JOBS_PER_PAGE = 4;

// Hàm xáo trộn mảng theo thuật toán Fisher-Yates và lấy ngẫu nhiên N phần tử
function getRandomItems(list, count = RANDOM_TOTAL) {
    if (!Array.isArray(list) || list.length === 0) return [];

    const shuffled = [...list];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const randomIndex = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[i]];
    }

    return shuffled.slice(0, count);
}

// ==========================================
// 1. COMPONENT THẺ CÔNG VIỆC
// ==========================================

export function JobCard({
    job,
    jobs,
    variant = "compact",
    isSaved = false,
    onToggleSave
}) {
    const navigate = useNavigate();
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    // State lưu danh sách 10 việc ngẫu nhiên và trang hiện tại (khi không truyền prop `job`)
    const [randomJobs, setRandomJobs] = useState([]);
    const [currentPage, setCurrentPage] = useState(0);
    const [loading, setLoading] = useState(!job && !jobs);
    const [imgError, setImgError] = useState(false);

    // ==========================================
    // 2. NỘI DUNG ĐA NGÔN NGỮ
    // ==========================================

    const t = {
        vi: {
            applyBtn: "Nộp đơn",
            urgent: "Gấp",
            verified: "Đã xác thực",
            saveLabel: "Lưu việc làm",
            loginRequired: "Vui lòng đăng nhập tài khoản để nộp đơn ứng tuyển!",
            emptyText: "Hiện chưa có dữ liệu việc làm nổi bật.",
            prevPage: "Trang trước",
            nextPage: "Trang sau",
            pageLabel: "Trang"
        },
        en: {
            applyBtn: "Apply",
            urgent: "Urgent",
            verified: "Verified",
            saveLabel: "Save job",
            loginRequired: "Please log in to apply for this job!",
            emptyText: "No featured jobs available at the moment.",
            prevPage: "Previous page",
            nextPage: "Next page",
            pageLabel: "Page"
        }
    }[language] || {
        applyBtn: "Nộp đơn",
        urgent: "Gấp",
        verified: "Đã xác thực",
        saveLabel: "Lưu việc làm",
        loginRequired: "Vui lòng đăng nhập tài khoản để nộp đơn ứng tuyển!",
        emptyText: "Hiện chưa có dữ liệu việc làm nổi bật.",
        prevPage: "Trang trước",
        nextPage: "Trang sau",
        pageLabel: "Trang"
    };

    // ==========================================
    // 2.1. LẤY NGẪU NHIÊN 10 MỤC KHI KHÔNG TRUYỀN `job`
    // ==========================================

    useEffect(() => {
        if (job) return;

        if (Array.isArray(jobs)) {
            setRandomJobs(getRandomItems(jobs, RANDOM_TOTAL));
            setCurrentPage(0);
            setLoading(false);
            return;
        }

        let isMounted = true;
        setLoading(true);

        fetchAllJobsFromApi()
            .then((data) => {
                if (!isMounted) return;
                const list = Array.isArray(data) ? data : [];
                setRandomJobs(getRandomItems(list, RANDOM_TOTAL));
                setCurrentPage(0);
            })
            .catch((err) => {
                console.error("Lỗi tải danh sách ngẫu nhiên:", err);
                if (isMounted) setRandomJobs([]);
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [job, jobs]);

    // Reset trạng thái lỗi ảnh khi đổi sang job khác
    useEffect(() => {
        setImgError(false);
    }, [job?.id, job?._id, job?.image, job?.logo, job?.companyLogo]);

    // Nếu không truyền `job`, hiển thị danh sách 10 việc ngẫu nhiên phân trang (4 việc/trang)
    if (!job) {
        if (loading) {
            return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Array.from({ length: JOBS_PER_PAGE }).map((_, idx) => (
                        <div
                            key={idx}
                            className="bg-white rounded-xl border border-gray-200 p-3.5 h-[104px] animate-pulse"
                        />
                    ))}
                </div>
            );
        }

        if (randomJobs.length === 0) {
            return (
                <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-sm text-gray-500">
                    {t.emptyText}
                </div>
            );
        }

        const totalPages = Math.max(1, Math.ceil(randomJobs.length / JOBS_PER_PAGE));
        const paginatedJobs = randomJobs.slice(
            currentPage * JOBS_PER_PAGE,
            (currentPage + 1) * JOBS_PER_PAGE
        );

        return (
            <div>
                {/* Lưới 4 việc làm mỗi trang (2 cột x 2 hàng) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {paginatedJobs.map((item) => {
                        const itemId = item.id ?? item._id;
                        return (
                            <JobCard
                                key={itemId}
                                job={item}
                                variant={variant}
                            />
                        );
                    })}
                </div>

                {/* Thanh điều hướng phân trang */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-3 mt-6">
                        <button
                            type="button"
                            onClick={() =>
                                setCurrentPage((prev) =>
                                    prev === 0 ? totalPages - 1 : prev - 1
                                )
                            }
                            aria-label={t.prevPage}
                            className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:border-[#ea7c24] hover:text-[#ea7c24] transition-colors cursor-pointer"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>

                        <div className="flex items-center gap-2">
                            {Array.from({ length: totalPages }).map((_, dotIndex) => (
                                <button
                                    key={dotIndex}
                                    type="button"
                                    onClick={() => setCurrentPage(dotIndex)}
                                    aria-label={`${t.pageLabel} ${dotIndex + 1}`}
                                    className={`w-2.5 h-2.5 rounded-full transition-colors cursor-pointer ${
                                        currentPage === dotIndex
                                            ? "bg-slate-600"
                                            : "bg-gray-300 hover:bg-gray-400"
                                    }`}
                                />
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setCurrentPage((prev) => (prev + 1) % totalPages)
                            }
                            aria-label={t.nextPage}
                            className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:border-[#ea7c24] hover:text-[#ea7c24] transition-colors cursor-pointer"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>
        );
    }

    // ==========================================
    // 3. THÔNG TIN & SỰ KIỆN CỦA TỪNG THẺ VIỆC LÀM
    // ==========================================

    const jobId = job.id ?? job._id;
    const rawImage = job.image || job.companyLogo || job.logo || "";
    const hasValidImage = Boolean(rawImage) && !imgError;

    const shortBadge =
        job.badgeText ||
        job.shortName ||
        (job.company || job.companyName || "JOB").slice(0, 3).toUpperCase();

    // Sử dụng trực tiếp mã màu hex `logoColor` từ API để không bị phụ thuộc class động Tailwind
    const badgeInlineStyle = hasValidImage
        ? { backgroundColor: "#ffffff" }
        : {
              backgroundColor: job.logoColor || "#16a34a",
              color: "#ffffff"
          };

    const handleCardClick = () => {
        if (jobId !== undefined && jobId !== null) {
            navigate(ROUTES.JOB_DETAIL.replace(":id", jobId));
        }
    };

    const handleApplyClick = (e) => {
        e.stopPropagation();
        if (jobId === undefined || jobId === null) return;

        const applyPath = ROUTES.JOB_APPLY.replace(":id", jobId);

        if (!getCurrentUser()) {
            navigate(ROUTES.LOGIN, {
                state: {
                    from: applyPath,
                    warningMessage: t.loginRequired
                }
            });
            return;
        }

        navigate(applyPath);
    };

    // ==========================================
    // 4. GIAO DIỆN CHI TIẾT (DETAILED)
    // ==========================================

    if (variant === "detailed") {
        return (
            <div
                onClick={handleCardClick}
                className="group bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:border-[#ea7c24] hover:shadow-md transition-all cursor-pointer"
            >
                <div
                    style={badgeInlineStyle}
                    className="relative w-full sm:w-[104px] h-24 rounded-lg shrink-0 border border-gray-100 flex items-center justify-center overflow-hidden select-none"
                >
                    {job.isUrgent && (
                        <span className="absolute top-1.5 left-1.5 z-10 inline-flex items-center gap-0.5 bg-white/95 text-[#e11d48] text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm border border-red-100">
                            <svg
                                className="w-2.5 h-2.5 text-[#ea7c24]"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                            >
                                <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
                            </svg>
                            {t.urgent}
                        </span>
                    )}

                    {hasValidImage ? (
                        <img
                            src={rawImage}
                            alt={job.company || job.companyName}
                            onError={() => setImgError(true)}
                            className="w-full h-full object-contain p-1.5"
                        />
                    ) : (
                        <span className="text-sm sm:text-base font-extrabold tracking-wide px-2 text-center leading-tight">
                            {shortBadge}
                        </span>
                    )}
                </div>

                <div className="flex-1 min-w-0 w-full">
                    <h3
                        title={job.title}
                        className="text-[15px] md:text-base font-bold text-slate-800 truncate group-hover:text-[#ea7c24] transition-colors"
                    >
                        {job.title}
                    </h3>

                    <div className="flex items-center gap-1.5 mt-1">
                        <p className="text-xs md:text-[13px] text-gray-500 truncate">
                            {job.company || job.companyName}
                        </p>

                        {job.verified && (
                            <span
                                title={t.verified}
                                className="w-3.5 h-3.5 rounded-full bg-amber-400 text-white flex items-center justify-center shrink-0"
                            >
                                <svg
                                    className="w-2.5 h-2.5"
                                    viewBox="0 0 20 20"
                                    fill="currentColor"
                                >
                                    <path
                                        fillRule="evenodd"
                                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                        clipRule="evenodd"
                                    />
                                </svg>
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs text-gray-600">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#ea7c24]">
                            <span>$</span>
                            <span>{job.salary}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 text-gray-600">
                            <svg
                                className="w-3.5 h-3.5 text-gray-400 shrink-0"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                            >
                                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
                            </svg>
                            <span>{job.location}</span>
                        </span>

                        {job.deadline && (
                            <span className="inline-flex items-center gap-1 text-gray-600">
                                <svg
                                    className="w-3.5 h-3.5 text-gray-400 shrink-0"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <rect x="3" y="4" width="18" height="18" rx="2" />
                                    <path d="M16 2v4M8 2v4M3 10h18" />
                                </svg>
                                <span>{job.deadline}</span>
                            </span>
                        )}
                    </div>

                    {Array.isArray(job.skills) && job.skills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                            {job.skills.map((skill, idx) => (
                                <span
                                    key={idx}
                                    className="px-2.5 py-0.5 text-[11px] text-gray-600 bg-gray-100 rounded-md"
                                >
                                    {skill}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto sm:self-stretch shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                    {onToggleSave && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleSave(jobId);
                            }}
                            aria-label={t.saveLabel}
                            className="p-1.5 text-[#ea7c24] hover:bg-orange-50 rounded-md transition-colors cursor-pointer"
                        >
                            <svg
                                className="w-5 h-5"
                                viewBox="0 0 24 24"
                                fill={isSaved ? "currentColor" : "none"}
                                stroke="currentColor"
                                strokeWidth="1.8"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                                />
                            </svg>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={handleApplyClick}
                        className="bg-[#ea7c24] hover:bg-[#d66a15] text-white text-xs md:text-[13px] font-medium px-4 py-1.5 rounded-md transition-colors cursor-pointer ml-auto sm:ml-0"
                    >
                        {t.applyBtn}
                    </button>
                </div>
            </div>
        );
    }

    // ==========================================
    // 5. GIAO DIỆN THU GỌN (COMPACT)
    // ==========================================

    return (
        <div
            onClick={handleCardClick}
            className="group bg-white rounded-xl border border-gray-200 p-3.5 flex items-center gap-3.5 hover:border-[#ea7c24] hover:shadow-md transition-all cursor-pointer"
        >
            <div
                style={badgeInlineStyle}
                className="w-[74px] h-[74px] rounded-lg shrink-0 border border-gray-100 flex flex-col items-center justify-center overflow-hidden select-none"
            >
                {hasValidImage ? (
                    <img
                        src={rawImage}
                        alt={job.company || job.companyName}
                        onError={() => setImgError(true)}
                        className="w-full h-full object-contain p-1"
                    />
                ) : (
                    <span className="text-[11px] font-extrabold tracking-tight px-1 text-center leading-tight">
                        {shortBadge}
                    </span>
                )}
            </div>

            <div className="flex-1 min-w-0">
                <h3
                    title={job.title}
                    className="text-[15px] font-bold text-slate-800 truncate group-hover:text-[#ea7c24] transition-colors"
                >
                    {job.title}
                </h3>

                <div className="flex items-center gap-1.5 mt-1">
                    <p
                        title={job.company || job.companyName}
                        className="text-xs text-gray-500 truncate group-hover:text-[#ea7c24]/90 transition-colors"
                    >
                        {job.company || job.companyName}
                    </p>

                    {job.verified && (
                        <span
                            title={t.verified}
                            className="w-3.5 h-3.5 rounded-full bg-amber-400 text-white flex items-center justify-center shrink-0"
                        >
                            <svg
                                className="w-2.5 h-2.5"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                            >
                                <path
                                    fillRule="evenodd"
                                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                    clipRule="evenodd"
                                />
                            </svg>
                        </span>
                    )}
                </div>

                <div className="flex items-center justify-between gap-2 mt-2.5">
                    <div className="flex items-center gap-3 text-xs text-gray-500 min-w-0 group-hover:text-[#ea7c24]/90 transition-colors">
                        <span className="flex items-center gap-1 truncate">
                            <svg
                                className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#ea7c24] shrink-0 transition-colors"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                            >
                                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
                            </svg>
                            <span className="truncate">{job.location}</span>
                        </span>

                        <span className="flex items-center gap-0.5 truncate">
                            <span className="font-semibold text-gray-400 group-hover:text-[#ea7c24] transition-colors">
                                $
                            </span>
                            <span className="truncate">{job.salary}</span>
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={handleApplyClick}
                        className="bg-[#ea7c24] hover:bg-[#d66a15] text-white text-xs font-medium px-3 py-1.5 rounded-md shrink-0 transition-colors cursor-pointer"
                    >
                        {t.applyBtn}
                    </button>
                </div>
            </div>
        </div>
    );
}