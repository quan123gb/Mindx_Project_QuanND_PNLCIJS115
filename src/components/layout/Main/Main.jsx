import React, { useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router";

// Import các component được sử dụng trong trang chủ
import { JobSearch } from "@/components/common/JobSearch";
import { CompanyCard } from "@/components/common/CompanyCard";
import { JobCard } from "@/components/common/JobCard";

// Import LanguageContext để lấy ngôn ngữ hiện tại (Tiếng Việt hoặc Tiếng Anh)
import { LanguageContext } from "@/components/layout/Header/Header";

// Import các hàm gọi API lấy danh sách công ty và việc làm
import { getAllCompanies } from "@/services/companyApi";
import { getAllJobs } from "@/services/jobApi";

// Import các đường dẫn trang trong ứng dụng
import { ROUTES } from "@/constants";

// ==========================================
// 1. COMPONENT MAIN - TRANG CHỦ
// ==========================================

export function Main() {
    // useNavigate dùng để chuyển hướng sang trang khác
    const navigate = useNavigate();

    // ==========================================
    // 2. LẤY NGÔN NGỮ TỪ CONTEXT
    // ==========================================

    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    // ==========================================
    // 3. KHAI BÁO STATE
    // ==========================================

    // State lưu thông tin thống kê trên trang chủ
    const [stats, setStats] = useState({
        companies: 0, // Tổng số công ty
        jobs: 0       // Tổng số việc làm
    });

    // ==========================================
    // 4. LẤY DỮ LIỆU THỐNG KÊ TỪ API & TỰ ĐỘNG CẬP NHẬT
    // ==========================================

    useEffect(() => {
        let isMounted = true;

        const fetchStats = () => {
            Promise.allSettled([getAllCompanies(), getAllJobs()])
                .then(([companiesRes, jobsRes]) => {
                    if (!isMounted) return;

                    const companiesData =
                        companiesRes.status === "fulfilled" && Array.isArray(companiesRes.value)
                            ? companiesRes.value
                            : [];

                    const jobsData =
                        jobsRes.status === "fulfilled" && Array.isArray(jobsRes.value)
                            ? jobsRes.value
                            : [];

                    // Tính số việc làm thực tế theo từng công ty (bao gồm cả tin mới đăng)
                    const normalizedCompanies = companiesData.map((company) => {
                        const compId = company.id ?? company._id;
                        const compName = company.name?.trim().toLowerCase();

                        const matchedJobsCount = jobsData.filter(
                            (job) =>
                                (compId !== undefined &&
                                    job.companyId !== undefined &&
                                    String(job.companyId) === String(compId)) ||
                                (compName &&
                                    (job.company || job.companyName)?.trim().toLowerCase() ===
                                        compName)
                        ).length;

                        const apiJobCount = Number(company.jobCount) || 0;

                        return {
                            ...company,
                            jobCount: Math.max(apiJobCount, matchedJobsCount)
                        };
                    });

                    // Đếm thêm các công ty mới xuất hiện từ tin Nhà tuyển dụng vừa đăng (nếu chưa có trong danh sách công ty gốc)
                    const knownCompanyNames = new Set(
                        normalizedCompanies
                            .map((c) => c.name?.trim().toLowerCase())
                            .filter(Boolean)
                    );

                    const extraRecruiterCompanies = new Set();
                    jobsData.forEach((job) => {
                        const rawName = (job.companyName || job.company || "").trim().toLowerCase();
                        if (rawName && !knownCompanyNames.has(rawName)) {
                            extraRecruiterCompanies.add(rawName);
                        }
                    });

                    const totalCompanies =
                        normalizedCompanies.length + extraRecruiterCompanies.size;

                    const sumCompanyJobs = normalizedCompanies.reduce(
                        (sum, company) => sum + (Number(company.jobCount) || 0),
                        0
                    );

                    // Luôn lấy tổng thực tế lớn nhất để phản ánh ngay tin tuyển dụng mới thêm
                    const totalJobs = Math.max(jobsData.length, sumCompanyJobs);

                    setStats({
                        companies: totalCompanies,
                        jobs: totalJobs
                    });
                })
                .catch((err) => {
                    console.error("Lỗi tải dữ liệu trang chủ:", err);
                });
        };

        fetchStats();

        // Lắng nghe sự kiện khi Nhà tuyển dụng đăng/xóa tin tuyển dụng
        window.addEventListener("jobsUpdated", fetchStats);
        window.addEventListener("companiesUpdated", fetchStats);
        window.addEventListener("storage", fetchStats);

        return () => {
            isMounted = false;
            window.removeEventListener("jobsUpdated", fetchStats);
            window.removeEventListener("companiesUpdated", fetchStats);
            window.removeEventListener("storage", fetchStats);
        };
    }, []);

    // ==========================================
    // 5. KHAI BÁO NỘI DUNG ĐA NGÔN NGỮ
    // ==========================================

    const translations = {
        vi: {
            title: "Chào mừng đến với JobVN",
            description:
                "JobVN là trang web tuyển dụng và tìm kiếm việc làm theo khu vực và theo lĩnh vực.",
            statsTitle: "Website của chúng tôi có",
            companies: "Công ty",
            jobs: "Việc làm",
            featuredJobsTitle: "Việc làm nổi bật",
            featuredCompaniesTitle: "Công ty nổi bật",
            viewAll: "Xem tất cả"
        },
        en: {
            title: "Welcome to JobVN",
            description:
                "JobVN is a recruitment and job search website that helps you find jobs by location and industry.",
            statsTitle: "Our website has",
            companies: "Companies",
            jobs: "Jobs",
            featuredJobsTitle: "Featured Jobs",
            featuredCompaniesTitle: "Featured Companies",
            viewAll: "View all"
        }
    };

    const t = translations[language] || translations.vi;

    // ==========================================
    // 6. XỬ LÝ TÌM KIẾM VIỆC LÀM
    // ==========================================

    const handleSearch = (data) => {
        const params = new URLSearchParams();
        if (data.keyword) params.set("keyword", data.keyword);
        if (data.location) params.set("location", data.location);

        const queryString = params.toString();
        navigate(queryString ? `${ROUTES.JOBS}?${queryString}` : ROUTES.JOBS);
    };

    // ==========================================
    // 7. GIAO DIỆN TRANG CHỦ
    // ==========================================

    return (
        <main className="relative w-full min-h-[1500px] overflow-hidden">

            {/* ==========================================
                7.1. HÌNH NỀN TRANG CHỦ
            ========================================== */}

            <img
                src="/images/main.png"
                alt="Main Background"
                className="absolute inset-0 w-full h-full object-cover object-center"
            />

            {/* ==========================================
                7.2. NỘI DUNG CHÍNH
            ========================================== */}

            <div className="relative z-10 container mx-auto px-6 py-24">

                <div className="max-w-2xl">
                    <h1 className="text-4xl md:text-5xl font-bold text-green-900 leading-tight">
                        {t.title}
                    </h1>

                    <p className="mt-6 text-lg text-gray-700 leading-relaxed">
                        {t.description}
                    </p>

                    <div className="mt-10 w-full">
                        <JobSearch onSearch={handleSearch} />
                    </div>
                </div>

                {/* ==========================================
                    7.3. KHUNG THỐNG KÊ
                ========================================== */}

                <div className="mt-24 bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.06)] border border-gray-100 px-8 py-7 lg:px-12 lg:py-8">
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
                        <h2 className="text-2xl md:text-[26px] font-bold text-slate-800 shrink-0">
                            {t.statsTitle}
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 lg:gap-0 w-full lg:w-auto lg:flex-1 lg:max-w-xl">

                            {/* 1. THỐNG KÊ CÔNG TY */}
                            <div className="flex items-center gap-4 lg:justify-center lg:border-r lg:border-gray-200 lg:px-6">
                                <div className="w-14 h-14 rounded-xl bg-green-700 flex items-center justify-center text-white shrink-0">
                                    <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z" />
                                    </svg>
                                </div>

                                <div>
                                    <div className="text-2xl md:text-[26px] font-bold text-slate-800 leading-tight">
                                        {stats.companies}
                                    </div>
                                    <div className="text-sm text-gray-600 mt-0.5">
                                        {t.companies}
                                    </div>
                                </div>
                            </div>

                            {/* 2. THỐNG KÊ VIỆC LÀM */}
                            <div className="flex items-center gap-4 lg:justify-center lg:pl-6">
                                <div className="w-14 h-14 rounded-xl bg-[#f97316] flex items-center justify-center text-white shrink-0">
                                    <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z" />
                                    </svg>
                                </div>

                                <div>
                                    <div className="text-2xl md:text-[26px] font-bold text-slate-800 leading-tight">
                                        {stats.jobs}
                                    </div>
                                    <div className="text-sm text-gray-600 mt-0.5">
                                        {t.jobs}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ==========================================
                    7.4. KHUNG VIỆC LÀM NỔI BẬT (10 VIỆC NGẪU NHIÊN)
                ========================================== */}

                <section className="mt-14 bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.05)] border border-gray-100 p-6 md:p-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl md:text-2xl font-bold text-slate-800">
                            {t.featuredJobsTitle}
                        </h2>

                        <button
                            type="button"
                            onClick={() => navigate(ROUTES.JOBS)}
                            className="text-sm font-medium text-[#ea7c24] hover:underline cursor-pointer"
                        >
                            {t.viewAll}
                        </button>
                    </div>

                    {/* Gọi trực tiếp JobCard để hiển thị 10 việc làm ngẫu nhiên (4 việc/trang) */}
                    <JobCard />
                </section>

                {/* ==========================================
                    7.5. KHUNG TOP 10 CÔNG TY NỔI BẬT
                ========================================== */}

                <section className="mt-14 bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.05)] border border-gray-100 p-6 md:p-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl md:text-2xl font-bold text-slate-800">
                            {t.featuredCompaniesTitle}
                        </h2>

                        <button
                            type="button"
                            onClick={() => navigate(ROUTES.COMPANIES)}
                            className="text-sm font-medium text-[#ea7c24] hover:underline cursor-pointer"
                        >
                            {t.viewAll}
                        </button>
                    </div>

                    {/* Gọi trực tiếp CompanyCard để hiển thị Top 10 công ty (4 công ty/trang) */}
                    <CompanyCard />
                </section>
            </div>
        </main>
    );
}