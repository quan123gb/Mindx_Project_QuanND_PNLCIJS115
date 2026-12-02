import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Header } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { ROUTES } from "@/constants";
import { POPULAR_INDUSTRIES, ALL_INDUSTRIES_BY_GROUP } from "@/data/jobCategoriesData";
import { getAllCompanies } from "@/services/companyApi";
import { normalizeText } from "@/services/jobApi";

export function CompaniesByIndustryPage({ onLogin, onRegister }) {
    // Hook điều hướng chuyển trang (ví dụ: bấm vào lĩnh vực -> chuyển sang /cong-ty?keyword=...)
    const navigate = useNavigate();

    // =====================================
    // 1. KHAI BÁO STATE
    // =====================================
    // Lưu từ khóa người dùng gõ vào ô tìm nhanh lĩnh vực trên banner
    const [searchIndustry, setSearchIndustry] = useState("");
    // Lưu toàn bộ danh sách công ty lấy từ API để đếm số lượng doanh nghiệp theo từng ngành
    const [allCompanies, setAllCompanies] = useState([]);

    // =====================================
    // 2. TẢI DỮ LIỆU CÔNG TY TỪ API
    // =====================================
    // Chạy 1 lần duy nhất khi vào trang để lấy danh sách công ty phục vụ việc đếm số lượng
    useEffect(() => {
        getAllCompanies()
            .then((data) => setAllCompanies(Array.isArray(data) ? data : []))
            .catch(() => setAllCompanies([]));
    }, []);

    // =====================================
    // 3. CÁC HÀM XỬ LÝ LOGIC & BỘ LỌC
    // =====================================
    /**
     * Đếm số lượng công ty hoạt động trong một lĩnh vực cụ thể.
     * Gộp các trường industry, field, name, description và chuẩn hóa bằng normalizeText()
     * để tìm kiếm chính xác không phân biệt chữ hoa/thường hay dấu tiếng Việt.
     */
    const countCompaniesInIndustry = (keyword) => {
        if (!allCompanies.length) return 0;
        const q = normalizeText(keyword);
        return allCompanies.filter((comp) => {
            const combined = normalizeText(
                `${comp.industry || ""} ${comp.field || ""} ${comp.name || ""} ${
                    comp.description || ""
                }`
            );
            return combined.includes(q);
        }).length;
    };

    /**
     * Tự động lọc danh sách 30 lĩnh vực theo nhóm ngành ngay khi người dùng gõ phím.
     * - Dùng useMemo để tối ưu hiệu năng, chỉ tính toán lại khi searchIndustry thay đổi.
     * - Lọc cả theo tên hiển thị (item.name) lẫn từ khóa tìm kiếm (item.keyword).
     */
    const filteredGroups = useMemo(() => {
        const q = normalizeText(searchIndustry);
        // Nếu ô tìm kiếm trống -> hiển thị toàn bộ các nhóm ngành
        if (!q) return ALL_INDUSTRIES_BY_GROUP;

        return ALL_INDUSTRIES_BY_GROUP.map((section) => ({
            ...section,
            // Giữ lại các lĩnh vực khớp với từ khóa đang gõ
            items: section.items.filter(
                (item) =>
                    normalizeText(item.name).includes(q) ||
                    normalizeText(item.keyword).includes(q)
            )
        }))
            // Ẩn đi những nhóm ngành không còn mục nào khớp từ khóa
            .filter((section) => section.items.length > 0);
    }, [searchIndustry]);

    /**
     * Xử lý khi người dùng bấm nút "Tìm công ty" hoặc nhấn Enter trên thanh tìm kiếm banner.
     */
    const handleQuickSearchSubmit = (e) => {
        e.preventDefault();
        const trimmed = searchIndustry.trim();

        // Nếu không nhập gì -> chuyển sang trang danh sách tất cả công ty
        if (!trimmed) {
            navigate(ROUTES.COMPANIES);
            return;
        }

        // Kiểm tra xem từ khóa nhập vào có khớp với tên lĩnh vực có sẵn nào không
        const matched = ALL_INDUSTRIES_BY_GROUP.flatMap((g) => g.items).find((item) =>
            normalizeText(item.name).includes(normalizeText(trimmed))
        );

        // Nếu khớp lĩnh vực chuẩn thì lấy keyword chuẩn của lĩnh vực đó, ngược lại dùng nguyên từ khóa người dùng gõ
        const targetKeyword = matched ? matched.keyword : trimmed;
        navigate(`${ROUTES.COMPANIES}?keyword=${encodeURIComponent(targetKeyword)}`);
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
                                to={ROUTES.COMPANIES}
                                className="text-[#ea7c24] font-medium hover:underline"
                            >
                                Công ty
                            </Link>
                            <span className="text-gray-400">/</span>
                            <span className="text-gray-600">Tìm công ty theo lĩnh vực</span>
                        </div>

                        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
                            Tìm công ty theo lĩnh vực
                        </h1>
                        <p className="text-sm md:text-base text-gray-600 mt-2.5 max-w-2xl leading-relaxed">
                            Tra cứu các doanh nghiệp hàng đầu theo từng lĩnh vực hoạt động và ngành nghề chuyên môn trên JobVN.
                        </p>

                        {/* Form tìm nhanh lĩnh vực */}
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
                                    value={searchIndustry}
                                    onChange={(e) => setSearchIndustry(e.target.value)}
                                    placeholder="Tìm nhanh lĩnh vực hoạt động (vd: IT, Kế toán, Marketing...)"
                                    className="w-full bg-white border border-gray-200 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-800 placeholder:text-gray-400 focus:outline-none focus:border-[#ea7c24] shadow-2xs"
                                />
                            </div>

                            <button
                                type="submit"
                                className="bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm font-semibold px-7 py-3.5 rounded-xl transition-colors cursor-pointer shrink-0"
                            >
                                Tìm công ty
                            </button>
                        </form>
                    </div>

                    {/* KHỐI 2: DANH SÁCH LĨNH VỰC PHỔ BIẾN (DẠNG THẺ PILL BẤM NHANH) */}
                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs">
                        <div className="flex items-center gap-3 mb-5">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Lĩnh vực phổ biến
                            </h2>
                        </div>

                        <div className="flex flex-wrap gap-2.5">
                            {POPULAR_INDUSTRIES.map((ind) => (
                                <button
                                    key={ind.label}
                                    type="button"
                                    // Chuyển sang trang danh sách công ty kèm query ?keyword=...
                                    onClick={() =>
                                        navigate(
                                            `${ROUTES.COMPANIES}?keyword=${encodeURIComponent(
                                                ind.keyword
                                            )}`
                                        )
                                    }
                                    className="px-4 py-2 text-xs md:text-sm font-medium text-slate-700 bg-gray-50 hover:bg-orange-50 hover:text-[#ea7c24] border border-gray-200 hover:border-[#ea7c24] rounded-lg transition-colors cursor-pointer"
                                >
                                    Công ty {ind.label}
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* KHỐI 3: DANH SÁCH TẤT CẢ LĨNH VỰC CHIA THEO NHÓM NGÀNH */}
                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs space-y-7">
                        <div className="flex items-center gap-3">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Danh sách công ty theo lĩnh vực
                            </h2>
                        </div>

                        {/* Hiển thị thông báo nếu gõ tìm kiếm không khớp lĩnh vực nào */}
                        {filteredGroups.length === 0 ? (
                            <p className="text-sm text-gray-500 py-6 text-center">
                                Không tìm thấy lĩnh vực phù hợp với "{searchIndustry}".
                            </p>
                        ) : (
                            // Render từng nhóm ngành nghề lớn
                            filteredGroups.map((section) => (
                                <div key={section.group}>
                                    <h3 className="text-sm font-bold text-slate-800 mb-3.5 pb-2 border-b border-gray-100">
                                        {section.group}
                                    </h3>

                                    {/* Lưới danh sách các lĩnh vực con (tối đa 3 cột trên màn hình lớn) */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                        {section.items.map((item) => {
                                            // Lấy số lượng công ty hiện có thuộc lĩnh vực này
                                            const companyCount = countCompaniesInIndustry(
                                                item.keyword
                                            );
                                            return (
                                                <button
                                                    key={item.name}
                                                    type="button"
                                                    onClick={() =>
                                                        navigate(
                                                            `${ROUTES.COMPANIES}?keyword=${encodeURIComponent(
                                                                item.keyword
                                                            )}`
                                                        )
                                                    }
                                                    className="flex items-center justify-between px-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-orange-50/70 hover:border-[#ea7c24]/40 text-left group transition-all cursor-pointer"
                                                >
                                                    <span className="text-sm font-medium text-slate-700 group-hover:text-[#ea7c24] transition-colors">
                                                        {item.name}
                                                    </span>

                                                    {/* Chỉ hiển thị huy hiệu số lượng nếu lĩnh vực đó có ít nhất 1 công ty */}
                                                    {companyCount > 0 && (
                                                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-[#ea7c24] shrink-0 ml-2">
                                                            {companyCount}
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