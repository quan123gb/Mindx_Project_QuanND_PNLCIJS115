import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Header } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { ROUTES } from "@/constants";
import { POPULAR_LOCATIONS, ALL_PROVINCES_BY_REGION } from "@/data/jobCategoriesData";
import { getAllJobs, isLocationMatch, normalizeText } from "@/services/jobApi";

export function JobsByLocationPage({ onLogin, onRegister }) {
    // Hook điều hướng chuyển trang (ví dụ: bấm vào tỉnh thành -> chuyển sang /jobs?location=...)
    const navigate = useNavigate();

    // =====================================
    // 1. KHAI BÁO STATE
    // =====================================
    // Lưu từ khóa người dùng gõ vào ô tìm nhanh tỉnh/thành trên banner
    const [searchProvince, setSearchProvince] = useState("");
    // Lưu toàn bộ danh sách việc làm lấy từ API để đếm số lượng tin theo từng tỉnh
    const [allJobs, setAllJobs] = useState([]);

    // =====================================
    // 2. TẢI DỮ LIỆU VIỆC LÀM TỪ API
    // =====================================
    // Chạy 1 lần duy nhất khi vào trang để lấy dữ liệu phục vụ việc đếm số lượng job
    useEffect(() => {
        getAllJobs()
            .then((data) => setAllJobs(data))
            .catch(() => setAllJobs([]));
    }, []);

    // =====================================
    // 3. CÁC HÀM XỬ LÝ LOGIC & BỘ LỌC
    // =====================================
    /**
     * Đếm số lượng việc làm đang tuyển tại một tỉnh/thành cụ thể.
     * Sử dụng isLocationMatch() để so khớp chuẩn xác (vd: "tp-ho-chi-minh" khớp với "TPHCM").
     */
    const countJobsInLocation = (slug) => {
        if (!allJobs.length) return 0;
        return allJobs.filter((job) => isLocationMatch(job.location, slug)).length;
    };

    /**
     * Tự động lọc danh sách 34 tỉnh/thành theo vùng miền ngay khi người dùng gõ phím.
     * - Dùng useMemo để tránh tính toán lại không cần thiết khi component re-render.
     * - Dùng normalizeText() để tìm kiếm không phân biệt chữ hoa/thường và dấu tiếng Việt.
     */
    const filteredRegions = useMemo(() => {
        const q = normalizeText(searchProvince);
        // Nếu ô tìm kiếm trống -> trả về toàn bộ 3 miền
        if (!q) return ALL_PROVINCES_BY_REGION;

        return ALL_PROVINCES_BY_REGION.map((group) => ({
            ...group,
            // Lọc giữ lại các tỉnh có tên chứa từ khóa đang gõ
            provinces: group.provinces.filter((p) => normalizeText(p.name).includes(q))
        }))
            // Loại bỏ những vùng miền không còn tỉnh nào khớp từ khóa
            .filter((group) => group.provinces.length > 0);
    }, [searchProvince]);

    /**
     * Xử lý khi người dùng bấm nút "Tìm việc" hoặc nhấn Enter trên thanh tìm kiếm banner.
     */
    const handleQuickSearchSubmit = (e) => {
        e.preventDefault();

        // Nếu không nhập gì -> chuyển sang trang danh sách tất cả việc làm
        if (!searchProvince.trim()) {
            navigate(ROUTES.JOBS);
            return;
        }

        // Kiểm tra xem từ khóa có khớp với tên của tỉnh/thành nào trong 34 tỉnh không
        const matched = ALL_PROVINCES_BY_REGION.flatMap((g) => g.provinces).find((p) =>
            normalizeText(p.name).includes(normalizeText(searchProvince))
        );

        if (matched) {
            // Nếu khớp tỉnh/thành -> lọc theo tham số ?location=...
            navigate(`${ROUTES.JOBS}?location=${matched.slug}`);
        } else {
            // Nếu không phải tên tỉnh -> chuyển sang tìm kiếm theo từ khóa ?keyword=...
            navigate(`${ROUTES.JOBS}?keyword=${encodeURIComponent(searchProvince)}`);
        }
    };

    // =====================================
    // 4. GIAO DIỆN HIỂN THỊ (JSX)
    // =====================================
    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
            {/* Thanh điều hướng Header (truyền props đăng nhập/đăng ký từ App.jsx) */}
            <Header onLogin={onLogin} onRegister={onRegister} />

            <main className="flex-1 py-8 pb-16">
                <div className="container mx-auto px-4 lg:px-6 max-w-6xl space-y-6">
                    
                    {/* KHỐI 1: BANNER ĐẦU TRANG & THANH TÌM KIẾM NHANH */}
                    <div className="bg-gradient-to-r from-[#fdf5eb] via-[#fef9f3] to-[#fdf3e7] border border-[#f5e3cc] rounded-2xl p-6 md:p-10">
                        {/* Điều hướng phân cấp (Breadcrumb) */}
                        <div className="flex items-center gap-2 text-xs md:text-sm mb-4">
                            <Link
                                to={ROUTES.JOBS}
                                className="text-[#ea7c24] font-medium hover:underline"
                            >
                                Việc làm
                            </Link>
                            <span className="text-gray-400">/</span>
                            <span className="text-gray-600">Tìm việc làm theo khu vực</span>
                        </div>

                        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
                            Tìm việc làm theo khu vực
                        </h1>
                        <p className="text-sm md:text-base text-gray-600 mt-2.5 max-w-2xl leading-relaxed">
                            Chọn nhanh khu vực / tỉnh thành để xem danh sách việc làm phù hợp trên JobVN.
                        </p>

                        {/* Form tìm nhanh tỉnh thành */}
                        <form
                            onSubmit={handleQuickSearchSubmit}
                            className="mt-6 flex flex-col sm:flex-row gap-3 max-w-3xl"
                        >
                            <div className="relative flex-1">
                                <svg
                                    className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2"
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
                                    value={searchProvince}
                                    onChange={(e) => setSearchProvince(e.target.value)}
                                    placeholder="Tìm việc làm theo tỉnh thành (vd: Hà Nội, TPHCM, Đà Nẵng...)"
                                    className="w-full bg-white border border-gray-200 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-800 placeholder:text-gray-400 focus:outline-none focus:border-[#ea7c24] shadow-2xs"
                                />
                            </div>

                            <button
                                type="submit"
                                className="bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm font-semibold px-7 py-3.5 rounded-xl transition-colors cursor-pointer shrink-0"
                            >
                                Tìm việc
                            </button>
                        </form>
                    </div>

                    {/* KHỐI 2: DANH SÁCH KHU VỰC PHỔ BIẾN (DẠNG THẺ PILL BẤM NHANH) */}
                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs">
                        <div className="flex items-center gap-3 mb-5">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Khu vực phổ biến
                            </h2>
                        </div>

                        <div className="flex flex-wrap gap-2.5">
                            {POPULAR_LOCATIONS.map((loc) => (
                                <button
                                    key={loc.slug}
                                    type="button"
                                    // Chuyển sang trang JobPage kèm query ?location=<slug>
                                    onClick={() => navigate(`${ROUTES.JOBS}?location=${loc.slug}`)}
                                    className="px-4 py-2 text-xs md:text-sm font-medium text-slate-700 bg-gray-50 hover:bg-orange-50 hover:text-[#ea7c24] border border-gray-200 hover:border-[#ea7c24] rounded-lg transition-colors cursor-pointer"
                                >
                                    {loc.label}
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* KHỐI 3: DANH SÁCH 34 TỈNH/THÀNH CHIA THEO 3 MIỀN */}
                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs space-y-7">
                        <div className="flex items-center gap-3">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Danh sách việc làm theo tỉnh thành
                            </h2>
                        </div>

                        {/* Hiển thị thông báo nếu gõ tìm kiếm không khớp tỉnh nào */}
                        {filteredRegions.length === 0 ? (
                            <p className="text-sm text-gray-500 py-6 text-center">
                                Không tìm thấy tỉnh thành phù hợp với "{searchProvince}".
                            </p>
                        ) : (
                            // Render từng nhóm vùng miền (Bắc / Trung / Nam)
                            filteredRegions.map((group) => (
                                <div key={group.region}>
                                    <h3 className="text-sm font-bold text-slate-800 mb-3.5 pb-2 border-b border-gray-100">
                                        {group.region}
                                    </h3>

                                    {/* Lưới danh sách các tỉnh trong vùng (tối đa 4 cột trên màn hình lớn) */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                        {group.provinces.map((province) => {
                                            // Lấy số lượng job hiện có của tỉnh này
                                            const jobCount = countJobsInLocation(province.slug);
                                            return (
                                                <button
                                                    key={province.slug}
                                                    type="button"
                                                    onClick={() =>
                                                        navigate(
                                                            `${ROUTES.JOBS}?location=${province.slug}`
                                                        )
                                                    }
                                                    className="flex items-center justify-between px-4 py-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-orange-50/70 hover:border-[#ea7c24]/40 text-left group transition-all cursor-pointer"
                                                >
                                                    <span className="text-sm font-medium text-slate-700 group-hover:text-[#ea7c24] transition-colors">
                                                        Việc làm tại {province.name}
                                                    </span>

                                                    {/* Chỉ hiển thị huy hiệu số lượng nếu tỉnh đó có ít nhất 1 việc làm */}
                                                    {jobCount > 0 && (
                                                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-[#ea7c24]">
                                                            {jobCount}
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))
                        )}
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
}