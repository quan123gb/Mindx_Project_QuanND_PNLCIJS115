import React, { useState, useEffect, useContext, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router";
import { Header, LanguageContext } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { JobCard } from "@/components/common/JobCard";
import { getCompanyById } from "@/services/companyApi";
import { fetchAllJobsFromApi } from "@/services/jobApi";
import { ROUTES } from "@/constants";

function normalizeName(name) {
    return (name || "").trim().toLowerCase();
}

export function CompanyDetailPage({ onLogin, onRegister }) {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { language } = useContext(LanguageContext);
    const jobsSectionRef = useRef(null);

    const [company, setCompany] = useState(null);
    const [companyJobs, setCompanyJobs] = useState([]);
    const [loading, setLoading] = useState(true);

    const companyNameQuery = searchParams.get("name") || "";

    const t = {
        vi: {
            loading: "Đang tải thông tin công ty...",
            notFound: "Không tìm thấy thông tin công ty.",
            backHome: "Quay lại trang chủ",
            hiring: "Đang tuyển",
            companyInfo: "Thông Tin Công Ty",
            companyType: "Loại hình Công ty",
            size: "Quy mô",
            location: "Khu vực",
            industry: "Lĩnh vực công ty",
            website: "Website",
            about: "Giới Thiệu Công Ty",
            noDescription: "Doanh nghiệp đang cập nhật thông tin giới thiệu chi tiết.",
            benefits: "Quyền Lợi Công Việc",
            contactInfo: "Thông Tin Liên Hệ",
            contactPerson: "Liên hệ",
            address: "Địa chỉ",
            share: "Chia Sẻ Công Ty",
            map: "Bản Đồ",
            openJobsTitle: "Việc làm đang tuyển tại",
            noOpenJobs: "Hiện tại công ty chưa có tin tuyển dụng nào đang mở.",
            viewAllJobsPage: "Xem trên trang Tìm việc làm →"
        },
        en: {
            loading: "Loading company details...",
            notFound: "Company not found.",
            backHome: "Back to Home",
            hiring: "Hiring",
            companyInfo: "Company Information",
            companyType: "Company Type",
            size: "Company Size",
            location: "Location",
            industry: "Industry",
            website: "Website",
            about: "About Company",
            noDescription: "Company description is being updated.",
            benefits: "Job Benefits",
            contactInfo: "Contact Information",
            contactPerson: "Contact Person",
            address: "Address",
            share: "Share Company",
            map: "Map",
            openJobsTitle: "Open Positions at",
            noOpenJobs: "No open job postings from this company at the moment.",
            viewAllJobsPage: "View on Find Jobs Page →"
        }
    }[language];

    useEffect(() => {
        let isMounted = true;
        setLoading(true);

        const loadCompanyAndJobs = async () => {
            try {
                // Ưu tiên tìm theo id; nếu không khớp thì tìm theo query ?name=
                let foundCompany = await getCompanyById(id);
                if (!foundCompany && companyNameQuery) {
                    foundCompany = await getCompanyById(companyNameQuery);
                }

                const allJobs = await fetchAllJobsFromApi();
                if (!isMounted) return;

                if (foundCompany) {
                    const targetId = String(foundCompany.id ?? foundCompany._id ?? "");
                    const targetNameKey = normalizeName(foundCompany.name);

                    const matchedJobs = (Array.isArray(allJobs) ? allJobs : []).filter(
                        (job) => {
                            const jCompId = String(job.companyId ?? job.company_id ?? "");
                            const jCompNameKey = normalizeName(
                                job.companyName || job.company
                            );
                            return (
                                (targetId && jCompId && jCompId === targetId) ||
                                (targetNameKey && jCompNameKey === targetNameKey)
                            );
                        }
                    );

                    setCompany({
                        ...foundCompany,
                        jobCount: matchedJobs.length
                    });
                    setCompanyJobs(matchedJobs);
                } else {
                    setCompany(null);
                    setCompanyJobs([]);
                }
            } catch (err) {
                console.error(err);
                if (isMounted) {
                    setCompany(null);
                    setCompanyJobs([]);
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadCompanyAndJobs();
        window.addEventListener("jobsUpdated", loadCompanyAndJobs);
        window.addEventListener("authChange", loadCompanyAndJobs);

        return () => {
            isMounted = false;
            window.removeEventListener("jobsUpdated", loadCompanyAndJobs);
            window.removeEventListener("authChange", loadCompanyAndJobs);
        };
    }, [id, companyNameQuery]);

    // Khi bấm nút "Đang tuyển (2)" -> cuộn mượt xuống danh sách việc làm của công ty
    const handleScrollToJobs = () => {
        if (jobsSectionRef.current) {
            jobsSectionRef.current.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    };

    const companyLogo = company?.logo || company?.image || "";
    const contactDisplay = [company?.contactName, company?.contactPhone || company?.contactEmail]
        .filter(Boolean)
        .join(" • ");

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <Header onLogin={onLogin} onRegister={onRegister} />

            <main className="flex-1 pb-12">
                {loading ? (
                    <div className="py-24 text-center text-gray-500">
                        {t.loading}
                    </div>
                ) : !company ? (
                    <div className="py-24 text-center">
                        <p className="mb-4 text-gray-600">{t.notFound}</p>
                        <button
                            onClick={() => navigate(ROUTES.HOME)}
                            className="rounded-lg bg-green-700 px-5 py-2.5 text-white font-medium hover:bg-green-800 cursor-pointer"
                        >
                            {t.backHome}
                        </button>
                    </div>
                ) : (
                    <div className="mx-auto max-w-6xl px-4 pt-6 space-y-6">
                        {/* =====================================
                            HEADER CARD + BANNER XANH
                        ===================================== */}
                        <div className="overflow-hidden rounded-xl bg-white shadow-sm border border-gray-100">
                            <div className="h-44 w-full bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-500" />

                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-6 pb-6 pt-3">
                                <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                                    {/* Logo ảnh thật hoặc chữ viết tắt */}
                                    {companyLogo ? (
                                        <div className="-mt-14 flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-white p-1.5 shadow-md overflow-hidden">
                                            <img
                                                src={companyLogo}
                                                alt={company.name}
                                                className="h-full w-full object-contain"
                                            />
                                        </div>
                                    ) : (
                                        <div
                                            style={{
                                                backgroundColor:
                                                    company.logoColor || "#16a34a"
                                            }}
                                            className="-mt-14 flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white text-white text-2xl font-bold shadow-md"
                                        >
                                            {company.shortName ||
                                                (company.name || "DN")
                                                    .slice(0, 2)
                                                    .toUpperCase()}
                                        </div>
                                    )}

                                    <div className="pb-1">
                                        <div className="flex items-center gap-2">
                                            <h1 className="text-xl md:text-2xl font-bold text-gray-800">
                                                {company.name}
                                            </h1>

                                            {(company.isVerified || company.verified) && (
                                                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yellow-400 text-xs text-white font-bold">
                                                    ✓
                                                </span>
                                            )}
                                        </div>
                                        {company.tagline && (
                                            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                                                {company.tagline}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Nút Đang tuyển: cuộn tới danh sách công việc đã đăng của công ty */}
                                <button
                                    type="button"
                                    onClick={handleScrollToJobs}
                                    className="self-start md:self-center rounded-lg bg-[#ea7c24] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#d66a15] transition cursor-pointer"
                                >
                                    {t.hiring} ({companyJobs.length})
                                </button>
                            </div>
                        </div>

                        {/* =====================================
                            NỘI DUNG CHÍNH 2 CỘT
                        ===================================== */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* CỘT TRÁI (2/3) */}
                            <div className="lg:col-span-2 space-y-6">
                                {/* 1. THÔNG TIN CÔNG TY */}
                                <section className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                                    <h2 className="mb-5 text-lg font-bold text-gray-800">
                                        {t.companyInfo}
                                    </h2>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                                        <InfoItem
                                            icon="🏢"
                                            label={t.companyType}
                                            value={company.companyType}
                                        />

                                        <InfoItem
                                            icon="👥"
                                            label={t.size}
                                            value={company.size}
                                        />

                                        <InfoItem
                                            icon="📍"
                                            label={t.location}
                                            value={company.location}
                                        />

                                        <InfoItem
                                            icon="🏭"
                                            label={t.industry}
                                            value={company.industry}
                                        />

                                        <InfoItem
                                            icon="🌐"
                                            label={t.website}
                                            value={company.website}
                                            isLink={
                                                typeof company.website === "string" &&
                                                company.website.startsWith("http")
                                            }
                                        />
                                    </div>
                                </section>

                                {/* 2. GIỚI THIỆU CÔNG TY */}
                                <section className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                                    <h2 className="mb-3 text-lg font-bold text-gray-800">
                                        {t.about}
                                    </h2>

                                    <p className="text-sm leading-relaxed text-gray-600 whitespace-pre-line">
                                        {company.description || t.noDescription}
                                    </p>
                                </section>

                                {/* 3. QUYỀN LỢI CÔNG VIỆC */}
                                {Array.isArray(company.benefits) &&
                                    company.benefits.length > 0 && (
                                        <section className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                                            <h2 className="mb-4 text-lg font-bold text-gray-800">
                                                {t.benefits}
                                            </h2>

                                            <div className="flex flex-wrap gap-2.5">
                                                {company.benefits.map(
                                                    (benefit, index) => (
                                                        <span
                                                            key={index}
                                                            className="rounded-md bg-gray-100 px-3.5 py-1.5 text-xs font-medium text-gray-700"
                                                        >
                                                            {benefit}
                                                        </span>
                                                    )
                                                )}
                                            </div>
                                        </section>
                                    )}
                            </div>

                            {/* CỘT PHẢI (1/3) */}
                            <div className="space-y-6">
                                {/* 1. THÔNG TIN LIÊN HỆ */}
                                <section className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                                    <h2 className="mb-5 text-lg font-bold text-gray-800">
                                        {t.contactInfo}
                                    </h2>

                                    <div className="space-y-4">
                                        <InfoItem
                                            icon="🎧"
                                            label={t.contactPerson}
                                            value={contactDisplay}
                                        />

                                        <InfoItem
                                            icon="📍"
                                            label={t.address}
                                            value={company.address || company.location}
                                        />
                                    </div>

                                    <div className="mt-6 border-t border-gray-100 pt-4">
                                        <p className="mb-3 text-sm font-semibold text-gray-700">
                                            {t.share}
                                        </p>

                                        <div className="flex items-center gap-3">
                                            <a
                                                href={`https://www.facebook.com/sharer/sharer.php?u=${window.location.href}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white text-xs font-bold hover:opacity-90"
                                            >
                                                f
                                            </a>

                                            <a
                                                href={`https://twitter.com/intent/tweet?url=${window.location.href}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-white text-xs font-bold hover:opacity-90"
                                            >
                                                X
                                            </a>

                                            <a
                                                href={`https://www.linkedin.com/sharing/share-offsite/?url=${window.location.href}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-700 text-white text-xs font-bold hover:opacity-90"
                                            >
                                                in
                                            </a>
                                        </div>
                                    </div>
                                </section>

                                {/* 2. BẢN ĐỒ */}
                                <section className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                                    <h2 className="mb-4 text-lg font-bold text-gray-800">
                                        {t.map}
                                    </h2>

                                    <div className="overflow-hidden rounded-lg border border-gray-200">
                                        <iframe
                                            title="Company Map"
                                            width="100%"
                                            height="220"
                                            loading="lazy"
                                            src={`https://maps.google.com/maps?q=${encodeURIComponent(
                                                company.address || company.location || "Việt Nam"
                                            )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                                        />
                                    </div>
                                </section>
                            </div>
                        </div>

                        {/* =====================================
                            DANH SÁCH VIỆC LÀM ĐANG TUYỂN CỦA CÔNG TY
                        ===================================== */}
                        <section
                            ref={jobsSectionRef}
                            className="rounded-xl bg-white p-6 md:p-8 shadow-sm border border-gray-100 scroll-mt-24"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                                <h2 className="text-lg md:text-xl font-bold text-gray-800 border-l-4 border-[#ea7c24] pl-3">
                                    {t.openJobsTitle} {company.name} ({companyJobs.length})
                                </h2>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            `${ROUTES.JOBS}?keyword=${encodeURIComponent(company.name)}`
                                        )
                                    }
                                    className="text-xs sm:text-sm font-semibold text-[#ea7c24] hover:underline cursor-pointer"
                                >
                                    {t.viewAllJobsPage}
                                </button>
                            </div>

                            {companyJobs.length === 0 ? (
                                <p className="py-8 text-center text-sm text-gray-500">
                                    {t.noOpenJobs}
                                </p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {companyJobs.map((job) => (
                                        <JobCard
                                            key={job.id ?? job._id}
                                            job={job}
                                        />
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}

function InfoItem({ icon, label, value, isLink = false }) {
    return (
        <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 text-sm">
                {icon}
            </div>

            <div className="min-w-0">
                <p className="text-xs text-gray-400">{label}</p>

                {isLink ? (
                    <a
                        href={value}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-blue-600 hover:underline break-all"
                    >
                        {value}
                    </a>
                ) : (
                    <p className="text-sm font-medium text-gray-800 break-words">
                        {value || "Chưa cập nhật"}
                    </p>
                )}
            </div>
        </div>
    );
}