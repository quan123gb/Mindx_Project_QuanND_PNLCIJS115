import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { Header, LanguageContext } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { JobCard } from "@/components/common/JobCard";
import { fetchAllJobsFromApi, filterJobsList } from "@/services/jobApi";
import { ROUTES } from "@/constants";

const ITEMS_PER_PAGE = 10;
const SAVED_JOBS_STORAGE_KEY = "jobvn_saved_jobs";

const LOCATIONS = [
    { value: "", labelVi: "Tất cả khu vực", labelEn: "All locations" },
    { value: "ha-noi", labelVi: "Hà Nội", labelEn: "Ha Noi" },
    { value: "tp-ho-chi-minh", labelVi: "TP. Hồ Chí Minh", labelEn: "Ho Chi Minh City" },
    { value: "da-nang", labelVi: "Đà Nẵng", labelEn: "Da Nang" },
    { value: "hai-phong", labelVi: "Hải Phòng", labelEn: "Hai Phong" },
    { value: "can-tho", labelVi: "Cần Thơ", labelEn: "Can Tho" },
    { value: "binh-duong", labelVi: "Bình Dương", labelEn: "Binh Duong" },
    { value: "dong-nai", labelVi: "Đồng Nai", labelEn: "Dong Nai" },
    { value: "long-an", labelVi: "Long An", labelEn: "Long An" }
];

const FILTER_OPTIONS = {
    workModes: ["Toàn thời gian", "Hybrid"],
    experiences: [
        "Không yêu cầu",
        "Kn 1 - 2 năm",
        "Kn 2 - 5 năm",
        "Kn 5 - 10 Năm",
        "Trên 10 Năm"
    ],
    salaryRanges: [
        "Dưới 5 triệu",
        "5 triệu - 10 triệu",
        "10 triệu - 20 triệu",
        "Trên 20 triệu"
    ],
    postedTimes: [
        "Việc làm mới",
        "15 - 44 ngày qua",
        "45 - 89 ngày qua",
        "Hơn 90 ngày qua",
        "Việc hết hạn"
    ],
    positions: [
        "Thực tập sinh",
        "Nhân viên",
        "Giám Sát",
        "Quản Lý",
        "Giám đốc"
    ]
};

export function JobPage({ onLogin, onRegister }) {
    const navigate = useNavigate();
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";
    const [searchParams, setSearchParams] = useSearchParams();
    const searchBoxRef = useRef(null);
    const jobListTopRef = useRef(null);

    // DỮ LIỆU GỐC TỪ API
    const [allJobs, setAllJobs] = useState([]);
    const [loading, setLoading] = useState(true);

    // STATE BỘ LỌC TỰ ĐỘNG
    const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
    const [location, setLocation] = useState(searchParams.get("location") || "");
    const [companyId, setCompanyId] = useState(searchParams.get("companyId") || "");
    const [showSuggestions, setShowSuggestions] = useState(false);

    const [workModes, setWorkModes] = useState([]);
    const [experiences, setExperiences] = useState([]);
    const [salaryRanges, setSalaryRanges] = useState([]);
    const [postedTimes, setPostedTimes] = useState([]);
    const [positions, setPositions] = useState([]);

    // STATE PHÂN TRANG & LƯU TIN
    const [currentPage, setCurrentPage] = useState(1);
    const [activeTab, setActiveTab] = useState("all"); // "all" | "saved"
    const [savedJobIds, setSavedJobIds] = useState(() => {
        try {
            const raw = localStorage.getItem(SAVED_JOBS_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed.map(String) : [];
        } catch {
            return [];
        }
    });

    const translations = {
        vi: {
            searchPlaceholder: "Tìm việc theo từ khóa, công ty, kỹ năng...",
            suggestionHeader: "Gợi ý việc làm phù hợp",
            viewAllSuggestions: "Xem tất cả kết quả bên dưới",
            headerPrefix: "Tìm việc làm: JobVN có",
            headerSuffix: "tin tuyển dụng việc làm",
            savedHeaderPrefix: "Bạn đã lưu",
            savedHeaderSuffix: "tin tuyển dụng",
            allJobsTab: "Tất cả việc làm",
            savedJobsTab: "Tin đã lưu",
            savedBoxTitle: "Tin đã lưu",
            savedEmptyHint: "Chưa có tin nào được lưu. Nhấn nút lưu ở mỗi việc làm để xem lại tại đây.",
            savedTabEmpty: "Bạn chưa lưu tin tuyển dụng nào.",
            browseJobsBtn: "Khám phá việc làm",
            clearSavedBtn: "Xóa tất cả tin đã lưu",
            viewAllSavedBtn: "Xem tất cả tin đã lưu",
            unsaveTooltip: "Bỏ lưu tin",
            filteringCompany: "Đang lọc theo công ty:",
            clearAll: "Xóa tất cả",
            wfhTitle: "Việc làm tại nhà",
            filterTitle: "Bộ Lọc Tìm Kiếm",
            clearFilter: "Xóa lọc",
            expTitle: "Kinh nghiệm",
            salaryTitle: "Mức lương",
            timeTitle: "Thời gian",
            positionTitle: "Vị trí Tuyển dụng",
            emptyText: "Không tìm thấy việc làm phù hợp với điều kiện lọc hiện tại.",
            prevPage: "<<",
            nextPage: ">>"
        },
        en: {
            searchPlaceholder: "Search by job title, company, skills...",
            suggestionHeader: "Suggested matching jobs",
            viewAllSuggestions: "View all results below",
            headerPrefix: "Job Search: JobVN has",
            headerSuffix: "job openings",
            savedHeaderPrefix: "You have saved",
            savedHeaderSuffix: "jobs",
            allJobsTab: "All jobs",
            savedJobsTab: "Saved jobs",
            savedBoxTitle: "Saved Jobs",
            savedEmptyHint: "No saved jobs yet. Click save on any job card to bookmark it here.",
            savedTabEmpty: "You haven't saved any jobs yet.",
            browseJobsBtn: "Browse jobs",
            clearSavedBtn: "Clear all saved",
            viewAllSavedBtn: "View all saved jobs",
            unsaveTooltip: "Unsave job",
            filteringCompany: "Filtering by company:",
            clearAll: "Clear all",
            wfhTitle: "Work from home",
            filterTitle: "Search Filter",
            clearFilter: "Clear filter",
            expTitle: "Experience",
            salaryTitle: "Salary",
            timeTitle: "Posted time",
            positionTitle: "Position level",
            emptyText: "No jobs match your selected filters.",
            prevPage: "Prev",
            nextPage: "Next"
        }
    };

    const t = translations[language] || translations.vi;

    // 1. TẢI DỮ LIỆU TỪ API & TỰ ĐỘNG CẬP NHẬT KHI CÓ TIN MỚI
    useEffect(() => {
        let isMounted = true;

        const loadJobs = (showSkeleton = false) => {
            if (showSkeleton) setLoading(true);
            fetchAllJobsFromApi().then((data) => {
                if (isMounted) {
                    setAllJobs(data);
                    setLoading(false);
                }
            });
        };

        loadJobs(true);

        const handleJobsSync = () => loadJobs(false);
        window.addEventListener("jobsUpdated", handleJobsSync);
        window.addEventListener("storage", handleJobsSync);

        return () => {
            isMounted = false;
            window.removeEventListener("jobsUpdated", handleJobsSync);
            window.removeEventListener("storage", handleJobsSync);
        };
    }, []);

    // 2. LƯU DANH SÁCH ID TIN ĐÃ LƯU VÀO LOCALSTORAGE
    useEffect(() => {
        try {
            localStorage.setItem(SAVED_JOBS_STORAGE_KEY, JSON.stringify(savedJobIds));
        } catch (err) {
            console.error("Lỗi lưu danh sách việc làm:", err);
        }
    }, [savedJobIds]);

    // 3. ĐỒNG BỘ KHI URL THAY ĐỔI TỪ BÊN NGOÀI
    useEffect(() => {
        const urlKeyword = searchParams.get("keyword") || "";
        const urlLocation = searchParams.get("location") || "";
        const urlCompanyId = searchParams.get("companyId") || "";
        setKeyword(urlKeyword);
        setLocation(urlLocation);
        setCompanyId(urlCompanyId);
    }, [searchParams]);

    // 4. ĐÓNG POPUP GỢI Ý KHI CLICK RA NGOÀI Ô TÌM KIẾM
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // 5. DANH SÁCH TIN ĐÃ LƯU
    const savedJobs = useMemo(() => {
        if (!savedJobIds.length) return [];
        const jobMap = new Map(
            allJobs.map((job) => [String(job.id ?? job._id), job])
        );
        return savedJobIds.map((id) => jobMap.get(String(id))).filter(Boolean);
    }, [allJobs, savedJobIds]);

    // 6. TỰ ĐỘNG LỌC DANH SÁCH VIỆC LÀM
    const filteredJobs = useMemo(() => {
        const baseFiltered = filterJobsList(allJobs, {
            keyword,
            location,
            workModes,
            experiences,
            salaryRanges,
            postedTimes,
            positions
        });

        if (!companyId) return baseFiltered;

        return baseFiltered.filter(
            (job) => String(job.companyId) === String(companyId)
        );
    }, [
        allJobs,
        companyId,
        keyword,
        location,
        workModes,
        experiences,
        salaryRanges,
        postedTimes,
        positions
    ]);

    const activeJobsList = activeTab === "saved" ? savedJobs : filteredJobs;

    // ĐƯA VỀ TRANG 1 KHI ĐIỀU KIỆN LỌC HOẶC TAB THAY ĐỔI
    useEffect(() => {
        setCurrentPage(1);
    }, [
        activeTab,
        companyId,
        keyword,
        location,
        workModes,
        experiences,
        salaryRanges,
        postedTimes,
        positions
    ]);

    // TÍNH TOÁN PHÂN TRANG (10 CÔNG VIỆC / TRANG)
    const totalPages = Math.ceil(activeJobsList.length / ITEMS_PER_PAGE);
    const safeCurrentPage = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));

    const displayedJobs = useMemo(() => {
        const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
        return activeJobsList.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [activeJobsList, safeCurrentPage]);

    const pageNumbers = useMemo(() => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, idx) => idx + 1);
        }

        if (safeCurrentPage <= 3) {
            return [1, 2, 3, 4, "...", totalPages];
        }

        if (safeCurrentPage >= totalPages - 2) {
            return [1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
        }

        return [
            1,
            "...",
            safeCurrentPage - 1,
            safeCurrentPage,
            safeCurrentPage + 1,
            "...",
            totalPages
        ];
    }, [totalPages, safeCurrentPage]);

    const handlePageChange = (page) => {
        if (page < 1 || page > totalPages || page === safeCurrentPage) return;
        setCurrentPage(page);
        if (jobListTopRef.current) {
            jobListTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    const selectedCompanyName = useMemo(() => {
        if (!companyId) return "";
        const found = allJobs.find(
            (job) => String(job.companyId) === String(companyId)
        );
        return found?.company || found?.companyName || "";
    }, [allJobs, companyId]);

    const suggestedJobs = useMemo(() => {
        if (!keyword.trim()) return [];
        return filteredJobs.slice(0, 5);
    }, [filteredJobs, keyword]);

    const syncUrlParams = (nextKeyword, nextLocation, nextCompanyId = companyId) => {
        const params = {};
        if (nextCompanyId) params.companyId = nextCompanyId;
        if (nextKeyword.trim()) params.keyword = nextKeyword;
        if (nextLocation) params.location = nextLocation;
        setSearchParams(params, { replace: true });
    };

    const handleKeywordChange = (e) => {
        const nextKeyword = e.target.value;
        setKeyword(nextKeyword);
        setActiveTab("all");
        setShowSuggestions(nextKeyword.trim().length > 0);
        syncUrlParams(nextKeyword, location);
    };

    const handleLocationChange = (e) => {
        const nextLocation = e.target.value;
        setLocation(nextLocation);
        setActiveTab("all");
        syncUrlParams(keyword, nextLocation);
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        setShowSuggestions(false);
        setActiveTab("all");
        syncUrlParams(keyword, location);
    };

    const toggleArrayValue = (value, list, setList) => {
        setActiveTab("all");
        if (list.includes(value)) {
            setList(list.filter((item) => item !== value));
        } else {
            setList([...list, value]);
        }
    };

    const handleClearSidebarFilters = () => {
        setWorkModes([]);
        setExperiences([]);
        setSalaryRanges([]);
        setPostedTimes([]);
        setPositions([]);
    };

    const handleClearCompanyFilter = () => {
        setCompanyId("");
        syncUrlParams(keyword, location, "");
    };

    const handleClearAll = () => {
        setKeyword("");
        setLocation("");
        setCompanyId("");
        setActiveTab("all");
        setShowSuggestions(false);
        setSearchParams({}, { replace: true });
        handleClearSidebarFilters();
    };

    const toggleSaveJob = (id) => {
        const strId = String(id);
        setSavedJobIds((prev) =>
            prev.includes(strId) ? prev.filter((item) => item !== strId) : [strId, ...prev]
        );
    };

    const handleClearAllSavedJobs = () => {
        setSavedJobIds([]);
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
            <Header onLogin={onLogin} onRegister={onRegister} />

            <main className="flex-1 pb-16">
                {/* THANH TÌM KIẾM TỰ ĐỘNG + GỢI Ý VIỆC LÀM */}
                <div className="bg-gradient-to-r from-[#e8f7ee] via-[#f2fbf5] to-[#e6f5ec] border-b border-green-100 py-8">
                    <div className="container mx-auto px-4 lg:px-6 max-w-7xl">
                        <form
                            onSubmit={handleFormSubmit}
                            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full max-w-4xl mx-auto"
                        >
                            <div ref={searchBoxRef} className="relative flex-1">
                                <div className="relative flex items-center">
                                    <svg
                                        className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                    >
                                        <circle cx="11" cy="11" r="8" />
                                        <path d="M21 21l-4.35-4.35" />
                                    </svg>

                                    <input
                                        type="text"
                                        value={keyword}
                                        onChange={handleKeywordChange}
                                        onFocus={() => {
                                            if (keyword.trim()) setShowSuggestions(true);
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === "Escape") setShowSuggestions(false);
                                        }}
                                        placeholder={t.searchPlaceholder}
                                        className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-9 py-3 text-sm text-slate-800 placeholder:text-gray-400 focus:outline-none focus:border-[#1e7e34] shadow-2xs"
                                    />

                                    {keyword && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setKeyword("");
                                                setShowSuggestions(false);
                                                syncUrlParams("", location);
                                            }}
                                            aria-label="Xóa từ khóa"
                                            className="absolute right-3 text-gray-400 hover:text-gray-600 text-base leading-none cursor-pointer"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>

                                {showSuggestions && suggestedJobs.length > 0 && (
                                    <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-gray-200 shadow-xl z-40 overflow-hidden">
                                        <div className="px-3.5 py-2 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                                            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                                {t.suggestionHeader} ({filteredJobs.length})
                                            </span>
                                        </div>

                                        <ul className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                                            {suggestedJobs.map((job) => {
                                                const jobId = job.id ?? job._id;
                                                const compName = job.company || job.companyName || "JobVN";
                                                const compLogo = job.companyLogo || job.image || job.logo;
                                                const badge =
                                                    job.badgeText ||
                                                    compName.slice(0, 3).toUpperCase() ||
                                                    "JOB";

                                                return (
                                                    <li key={jobId}>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setShowSuggestions(false);
                                                                navigate(
                                                                    ROUTES.JOB_DETAIL.replace(
                                                                        ":id",
                                                                        jobId
                                                                    )
                                                                );
                                                            }}
                                                            className="w-full text-left px-3.5 py-2.5 hover:bg-orange-50/70 transition-colors flex items-center gap-3 group cursor-pointer"
                                                        >
                                                            <div
                                                                className={`w-9 h-9 rounded-lg shrink-0 border border-gray-100 flex items-center justify-center text-[11px] font-bold overflow-hidden ${
                                                                    job.thumbnailBg ||
                                                                    "bg-orange-50 text-[#ea7c24]"
                                                                }`}
                                                            >
                                                                {compLogo ? (
                                                                    <img
                                                                        src={compLogo}
                                                                        alt={compName}
                                                                        className="w-full h-full object-contain bg-white"
                                                                    />
                                                                ) : (
                                                                    badge
                                                                )}
                                                            </div>

                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-[#ea7c24] transition-colors">
                                                                    {job.title}
                                                                </p>
                                                                <p className="text-xs text-gray-500 truncate mt-0.5">
                                                                    {compName} •{" "}
                                                                    <span className="text-slate-600">
                                                                        {job.location}
                                                                    </span>{" "}
                                                                    •{" "}
                                                                    <span className="text-[#ea7c24] font-medium">
                                                                        {job.salary}
                                                                    </span>
                                                                </p>
                                                            </div>
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ul>

                                        {filteredJobs.length > 5 && (
                                            <button
                                                type="button"
                                                onClick={() => setShowSuggestions(false)}
                                                className="w-full py-2 text-xs font-semibold text-center text-[#ea7c24] bg-orange-50/50 hover:bg-orange-50 border-t border-gray-100 transition-colors cursor-pointer"
                                            >
                                                {t.viewAllSuggestions} ({filteredJobs.length})
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            <select
                                value={location}
                                onChange={handleLocationChange}
                                aria-label="Chọn khu vực"
                                className="sm:w-60 bg-white border border-gray-200 rounded-lg px-4 py-3 text-sm text-slate-700 focus:outline-none focus:border-[#1e7e34] cursor-pointer shadow-2xs"
                            >
                                {LOCATIONS.map((loc) => (
                                    <option key={loc.value} value={loc.value}>
                                        {language === "en" ? loc.labelEn : loc.labelVi}
                                    </option>
                                ))}
                            </select>
                        </form>
                    </div>
                </div>

                {/* KHU VỰC NỘI DUNG CHÍNH */}
                <div
                    ref={jobListTopRef}
                    className="container mx-auto px-4 lg:px-6 max-w-7xl mt-7 scroll-mt-4"
                >
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* CỘT TRÁI (8 CỘT): DANH SÁCH VIỆC LÀM */}
                        <div className="lg:col-span-8">
                            {companyId && activeTab === "all" && (
                                <div className="mb-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-xs md:text-sm text-slate-700">
                                    <span>{t.filteringCompany}</span>
                                    <span className="font-bold text-[#ea7c24]">
                                        {selectedCompanyName || `#${companyId}`}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleClearCompanyFilter}
                                        aria-label="Xóa lọc công ty"
                                        className="ml-1 text-gray-500 hover:text-red-600 font-bold cursor-pointer"
                                    >
                                        ×
                                    </button>
                                </div>
                            )}

                            {/* THANH TIÊU ĐỀ + CHUYỂN TAB TẤT CẢ / TIN ĐÃ LƯU */}
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                {activeTab === "saved" ? (
                                    <p className="text-sm md:text-[15px] text-slate-700">
                                        <span className="font-semibold text-slate-900">
                                            {t.savedHeaderPrefix}
                                        </span>{" "}
                                        <span className="font-bold text-[#ea7c24]">
                                            {savedJobs.length.toLocaleString("vi-VN")}
                                        </span>{" "}
                                        {t.savedHeaderSuffix}
                                    </p>
                                ) : (
                                    <p className="text-sm md:text-[15px] text-slate-700">
                                        <span className="font-semibold text-slate-900">
                                            {t.headerPrefix}
                                        </span>{" "}
                                        <span className="font-bold text-[#ea7c24]">
                                            {filteredJobs.length.toLocaleString("vi-VN")}
                                        </span>{" "}
                                        {t.headerSuffix}
                                    </p>
                                )}

                                <div className="inline-flex items-center rounded-xl bg-white p-1 border border-gray-200 shadow-2xs">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab("all")}
                                        className={`px-3.5 py-1.5 text-xs md:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                                            activeTab === "all"
                                                ? "bg-[#ea7c24] text-white"
                                                : "text-slate-600 hover:text-[#ea7c24]"
                                        }`}
                                    >
                                        {t.allJobsTab} ({filteredJobs.length})
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab("saved")}
                                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs md:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                                            activeTab === "saved"
                                                ? "bg-[#ea7c24] text-white"
                                                : "text-slate-600 hover:text-[#ea7c24]"
                                        }`}
                                    >
                                        <svg
                                            className="w-3.5 h-3.5"
                                            viewBox="0 0 24 24"
                                            fill="currentColor"
                                        >
                                            <path d="M6 2a2 2 0 00-2 2v18l8-4 8 4V4a2 2 0 00-2-2H6z" />
                                        </svg>
                                        <span>
                                            {t.savedJobsTab} ({savedJobs.length})
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {loading ? (
                                <div className="space-y-4">
                                    {[1, 2, 3, 4].map((skeleton) => (
                                        <div
                                            key={skeleton}
                                            className="bg-white rounded-xl border border-gray-200 p-4 h-32 animate-pulse"
                                        />
                                    ))}
                                </div>
                            ) : displayedJobs.length === 0 ? (
                                <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
                                    <p className="text-gray-500 text-sm">
                                        {activeTab === "saved" ? t.savedTabEmpty : t.emptyText}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={
                                            activeTab === "saved"
                                                ? () => setActiveTab("all")
                                                : handleClearAll
                                        }
                                        className="mt-4 px-4 py-2 bg-[#ea7c24] text-white text-sm font-medium rounded-lg hover:bg-[#d66a15] transition-colors cursor-pointer"
                                    >
                                        {activeTab === "saved" ? t.browseJobsBtn : t.clearAll}
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="space-y-3.5">
                                        {displayedJobs.map((job) => {
                                            const jobId = job.id ?? job._id;
                                            return (
                                                <JobCard
                                                    key={jobId}
                                                    job={job}
                                                    variant="detailed"
                                                    isSaved={savedJobIds.includes(String(jobId))}
                                                    onToggleSave={toggleSaveJob}
                                                />
                                            );
                                        })}
                                    </div>

                                    {totalPages > 1 && (
                                        <nav
                                            aria-label="Phân trang danh sách việc làm"
                                            className="mt-8 flex flex-wrap items-center justify-center gap-2"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => handlePageChange(safeCurrentPage - 1)}
                                                disabled={safeCurrentPage === 1}
                                                className="px-3.5 py-2 text-xs md:text-sm font-medium rounded-lg border border-gray-200 bg-white text-slate-700 hover:border-[#ea7c24] hover:text-[#ea7c24] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
                                            >
                                                {t.prevPage}
                                            </button>

                                            {pageNumbers.map((item, idx) =>
                                                item === "..." ? (
                                                    <span
                                                        key={`ellipsis-${idx}`}
                                                        className="px-2 py-1 text-sm text-gray-400 select-none"
                                                    >
                                                        ...
                                                    </span>
                                                ) : (
                                                    <button
                                                        key={item}
                                                        type="button"
                                                        onClick={() => handlePageChange(item)}
                                                        aria-current={
                                                            safeCurrentPage === item
                                                                ? "page"
                                                                : undefined
                                                        }
                                                        className={`min-w-9 h-9 px-3 text-xs md:text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                                                            safeCurrentPage === item
                                                                ? "bg-[#ea7c24] border-[#ea7c24] text-white shadow-2xs"
                                                                : "bg-white border-gray-200 text-slate-700 hover:border-[#ea7c24] hover:text-[#ea7c24]"
                                                        }`}
                                                    >
                                                        {item}
                                                    </button>
                                                )
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => handlePageChange(safeCurrentPage + 1)}
                                                disabled={safeCurrentPage === totalPages}
                                                className="px-3.5 py-2 text-xs md:text-sm font-medium rounded-lg border border-gray-200 bg-white text-slate-700 hover:border-[#ea7c24] hover:text-[#ea7c24] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
                                            >
                                                {t.nextPage}
                                            </button>
                                        </nav>
                                    )}
                                </>
                            )}
                        </div>

                        {/* CỘT PHẢI (4 CỘT): MỤC LƯU TIN & SIDEBAR BỘ LỌC TÌM KIẾM */}
                        <aside className="lg:col-span-4 space-y-5">
                            <div className="bg-white rounded-xl border border-orange-200 p-5 shadow-xs">
                                <div className="flex items-center justify-between pb-3.5 border-b border-gray-100">
                                    <div className="flex items-center gap-2.5">
                                        <span className="w-7 h-7 rounded-lg bg-[#ea7c24] text-white flex items-center justify-center shrink-0">
                                            <svg
                                                className="w-4 h-4"
                                                viewBox="0 0 24 24"
                                                fill="currentColor"
                                            >
                                                <path d="M6 2a2 2 0 00-2 2v18l8-4 8 4V4a2 2 0 00-2-2H6z" />
                                            </svg>
                                        </span>
                                        <h2 className="text-[15px] font-bold text-slate-800">
                                            {t.savedBoxTitle} ({savedJobs.length})
                                        </h2>
                                    </div>

                                    {savedJobs.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleClearAllSavedJobs}
                                            className="text-xs text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                                        >
                                            {t.clearSavedBtn}
                                        </button>
                                    )}
                                </div>

                                {savedJobs.length === 0 ? (
                                    <p className="pt-3.5 text-xs text-gray-500 leading-relaxed">
                                        {t.savedEmptyHint}
                                    </p>
                                ) : (
                                    <div className="pt-3 space-y-2.5">
                                        <ul className="divide-y divide-gray-100 max-h-64 overflow-y-auto pr-1">
                                            {savedJobs.map((job) => {
                                                const jobId = job.id ?? job._id;
                                                return (
                                                    <li
                                                        key={jobId}
                                                        className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2.5 group"
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                navigate(
                                                                    ROUTES.JOB_DETAIL.replace(
                                                                        ":id",
                                                                        jobId
                                                                    )
                                                                )
                                                            }
                                                            className="flex-1 min-w-0 text-left cursor-pointer"
                                                        >
                                                            <p className="text-xs md:text-[13px] font-semibold text-slate-800 line-clamp-1 group-hover:text-[#ea7c24] transition-colors">
                                                                {job.title}
                                                            </p>
                                                            <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                                                {job.company || job.companyName}
                                                            </p>
                                                            <p className="text-[11px] font-semibold text-[#ea7c24] mt-0.5">
                                                                {job.salary}
                                                            </p>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => toggleSaveJob(jobId)}
                                                            title={t.unsaveTooltip}
                                                            aria-label={t.unsaveTooltip}
                                                            className="w-6 h-6 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                                                        >
                                                            ×
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ul>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("saved");
                                                jobListTopRef.current?.scrollIntoView({
                                                    behavior: "smooth",
                                                    block: "start"
                                                });
                                            }}
                                            className="w-full py-2 text-xs font-semibold text-center text-[#ea7c24] bg-orange-50 hover:bg-orange-100/80 rounded-lg transition-colors cursor-pointer"
                                        >
                                            {t.viewAllSavedBtn} ({savedJobs.length})
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Khung 1: Việc làm tại nhà */}
                            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs">
                                <div className="flex items-center gap-2.5 pb-3.5 border-b border-gray-100">
                                    <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                                        <svg
                                            className="w-4 h-4"
                                            viewBox="0 0 24 24"
                                            fill="currentColor"
                                        >
                                            <path d="M12 3L2 12h3v8h6v-6h2v6h6v-8h3L12 3z" />
                                        </svg>
                                    </span>
                                    <h2 className="text-[15px] font-bold text-slate-800">
                                        {t.wfhTitle}
                                    </h2>
                                </div>

                                <div className="grid grid-cols-2 gap-3 pt-4">
                                    {FILTER_OPTIONS.workModes.map((mode) => (
                                        <label
                                            key={mode}
                                            className="flex items-center gap-2 text-xs md:text-[13px] text-gray-600 cursor-pointer select-none hover:text-slate-900"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={workModes.includes(mode)}
                                                onChange={() =>
                                                    toggleArrayValue(mode, workModes, setWorkModes)
                                                }
                                                className="w-4 h-4 rounded border-gray-300 accent-[#ea7c24] cursor-pointer"
                                            />
                                            <span>{mode}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Khung 2: Bộ Lọc Tìm Kiếm */}
                            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs">
                                <div className="flex items-center justify-between pb-3.5 border-b border-gray-100">
                                    <h2 className="text-[15px] font-bold text-slate-800">
                                        {t.filterTitle}
                                    </h2>

                                    <button
                                        type="button"
                                        onClick={handleClearSidebarFilters}
                                        className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-[#ea7c24] transition-colors cursor-pointer"
                                    >
                                        <span>{t.clearFilter}</span>
                                    </button>
                                </div>

                                {/* Nhóm 1: Kinh nghiệm */}
                                <div className="py-4 border-b border-gray-100">
                                    <h3 className="text-xs md:text-[13px] font-bold text-slate-800 mb-3">
                                        {t.expTitle}
                                    </h3>
                                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-3">
                                        {FILTER_OPTIONS.experiences.map((exp) => (
                                            <label
                                                key={exp}
                                                className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none hover:text-slate-900"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={experiences.includes(exp)}
                                                    onChange={() =>
                                                        toggleArrayValue(
                                                            exp,
                                                            experiences,
                                                            setExperiences
                                                        )
                                                    }
                                                    className="w-4 h-4 rounded border-gray-300 accent-[#ea7c24] cursor-pointer"
                                                />
                                                <span>{exp}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                {/* Nhóm 2: Mức lương */}
                                <div className="py-4 border-b border-gray-100">
                                    <h3 className="text-xs md:text-[13px] font-bold text-slate-800 mb-3">
                                        {t.salaryTitle}
                                    </h3>
                                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-3">
                                        {FILTER_OPTIONS.salaryRanges.map((sal) => (
                                            <label
                                                key={sal}
                                                className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none hover:text-slate-900"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={salaryRanges.includes(sal)}
                                                    onChange={() =>
                                                        toggleArrayValue(
                                                            sal,
                                                            salaryRanges,
                                                            setSalaryRanges
                                                        )
                                                    }
                                                    className="w-4 h-4 rounded border-gray-300 accent-[#ea7c24] cursor-pointer"
                                                />
                                                <span>{sal}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                {/* Nhóm 3: Thời gian */}
                                <div className="py-4 border-b border-gray-100">
                                    <h3 className="text-xs md:text-[13px] font-bold text-slate-800 mb-3">
                                        {t.timeTitle}
                                    </h3>
                                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-3">
                                        {FILTER_OPTIONS.postedTimes.map((time) => (
                                            <label
                                                key={time}
                                                className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none hover:text-slate-900"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={postedTimes.includes(time)}
                                                    onChange={() =>
                                                        toggleArrayValue(
                                                            time,
                                                            postedTimes,
                                                            setPostedTimes
                                                        )
                                                    }
                                                    className="w-4 h-4 rounded border-gray-300 accent-[#ea7c24] cursor-pointer"
                                                />
                                                <span>{time}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                {/* Nhóm 4: Vị trí Tuyển dụng */}
                                <div className="pt-4">
                                    <h3 className="text-xs md:text-[13px] font-bold text-slate-800 mb-3">
                                        {t.positionTitle}
                                    </h3>
                                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-3">
                                        {FILTER_OPTIONS.positions.map((pos) => (
                                            <label
                                                key={pos}
                                                className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none hover:text-slate-900"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={positions.includes(pos)}
                                                    onChange={() =>
                                                        toggleArrayValue(
                                                            pos,
                                                            positions,
                                                            setPositions
                                                        )
                                                    }
                                                    className="w-4 h-4 rounded border-gray-300 accent-[#ea7c24] cursor-pointer"
                                                />
                                                <span>{pos}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </aside>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}