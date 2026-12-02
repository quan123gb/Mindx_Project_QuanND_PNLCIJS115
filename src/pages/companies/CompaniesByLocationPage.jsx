
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Header } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { ROUTES } from "@/constants";
import { POPULAR_LOCATIONS, ALL_PROVINCES_BY_REGION } from "@/data/jobCategoriesData";
import { getAllCompanies } from "@/services/companyApi";
import { isLocationMatch, normalizeText } from "@/services/jobApi";

export function CompaniesByLocationPage({ onLogin, onRegister }) {
    // Khởi tạo hàm navigate để chuyển hướng sang các trang khác.
    const navigate = useNavigate();

    // State lưu từ khóa tỉnh/thành mà người dùng nhập vào ô tìm kiếm.
    const [searchProvince, setSearchProvince] = useState("");

    // State lưu toàn bộ danh sách công ty lấy từ API.
    const [allCompanies, setAllCompanies] = useState([]);

    // useEffect chạy một lần khi component được hiển thị.
    // Gọi API để lấy danh sách công ty và lưu kết quả vào state.
    useEffect(() => {
        getAllCompanies()
            .then((data) => setAllCompanies(Array.isArray(data) ? data : []))
            .catch(() => setAllCompanies([]));
    }, []);

    // Hàm đếm số lượng công ty đang hoạt động tại từng tỉnh/thành.
    const countCompaniesInLocation = (slug) => {
        if (!allCompanies.length) return 0;

        // filter() lọc ra những công ty có địa chỉ phù hợp với tỉnh/thành.
        // isLocationMatch() kiểm tra địa điểm có khớp với slug hay không.
        return allCompanies.filter((comp) =>
            isLocationMatch(comp.location || comp.address || comp.city || "", slug)
        ).length;
    };

    // useMemo ghi nhớ kết quả lọc danh sách tỉnh/thành.
    // Chỉ thực hiện lọc lại khi searchProvince thay đổi.
    const filteredRegions = useMemo(() => {

        // Chuẩn hóa từ khóa tìm kiếm để việc so sánh dễ dàng hơn.
        // Ví dụ: loại bỏ dấu tiếng Việt, chuẩn hóa chữ hoa và chữ thường.
        const q = normalizeText(searchProvince);

        // Nếu người dùng chưa nhập từ khóa thì hiển thị tất cả tỉnh/thành.
        if (!q) return ALL_PROVINCES_BY_REGION;

        // Duyệt qua từng vùng miền và lọc tỉnh/thành theo từ khóa.
        return ALL_PROVINCES_BY_REGION.map((group) => ({
            ...group,

            // Chỉ giữ lại những tỉnh/thành có tên chứa từ khóa tìm kiếm.
            provinces: group.provinces.filter((p) => normalizeText(p.name).includes(q))
        }))

        // Loại bỏ những vùng miền không còn tỉnh/thành nào sau khi lọc.
        .filter((group) => group.provinces.length > 0);
    }, [searchProvince]);

    // Hàm xử lý khi người dùng nhấn nút Tìm công ty hoặc Enter.
    const handleQuickSearchSubmit = (e) => {

        // Ngăn trình duyệt tải lại trang khi submit form.
        e.preventDefault();

        // Lấy từ khóa và loại bỏ khoảng trắng ở đầu và cuối.
        const trimmed = searchProvince.trim();

        // Nếu ô tìm kiếm trống thì chuyển đến trang danh sách công ty.
        if (!trimmed) {
            navigate(ROUTES.COMPANIES);
            return;
        }

        // Tìm tỉnh/thành có tên phù hợp với từ khóa người dùng nhập.
        const matched = ALL_PROVINCES_BY_REGION.flatMap((g) => g.provinces).find((p) =>
            normalizeText(p.name).includes(normalizeText(trimmed))
        );

        // Nếu tìm thấy tỉnh/thành thì chuyển đến trang công ty
        // với query parameter location chứa slug của tỉnh/thành đó.
        if (matched) {
            navigate(`${ROUTES.COMPANIES}?location=${matched.slug}`);
        } else {

            // Nếu không tìm thấy tỉnh/thành thì tìm kiếm theo keyword.
            // encodeURIComponent() mã hóa từ khóa để đưa lên URL an toàn.
            navigate(`${ROUTES.COMPANIES}?keyword=${encodeURIComponent(trimmed)}`);
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
            {/* Header chung của website, nhận các hàm đăng nhập và đăng ký. */}
            <Header onLogin={onLogin} onRegister={onRegister} />

            <main className="flex-1 py-8 pb-16">
                <div className="container mx-auto px-4 lg:px-6 max-w-6xl space-y-6">

                    {/* BANNER ĐẦU TRANG */}
                    <div className="bg-gradient-to-r from-[#fdf5eb] via-[#fef9f3] to-[#fdf3e7] border border-[#f5e3cc] rounded-2xl p-6 md:p-10">
                        <div className="flex items-center gap-2 text-xs md:text-sm mb-4">

                            {/* Link giúp người dùng quay lại trang danh sách công ty. */}
                            <Link
                                to={ROUTES.COMPANIES}
                                className="text-[#ea7c24] font-medium hover:underline"
                            >
                                Công ty
                            </Link>

                            <span className="text-gray-400">/</span>
                            <span className="text-gray-600">Tìm công ty theo khu vực</span>
                        </div>

                        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
                            Tìm công ty theo khu vực
                        </h1>

                        <p className="text-sm md:text-base text-gray-600 mt-2.5 max-w-2xl leading-relaxed">
                            Khám phá danh sách các doanh nghiệp uy tín đang tuyển dụng tại từng tỉnh thành trên JobVN.
                        </p>

                        {/* FORM TÌM KIẾM NHANH THEO TỈNH/THÀNH */}
                        <form
                            onSubmit={handleQuickSearchSubmit}
                            className="mt-6 flex flex-col sm:flex-row gap-3 max-w-3xl"
                        >
                            <div className="relative flex-1">

                                {/* Icon kính lúp nằm bên trong ô tìm kiếm. */}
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

                                {/* Ô nhập từ khóa tìm kiếm tỉnh/thành.
                                    onChange cập nhật giá trị vào state searchProvince. */}
                                <input
                                    type="text"
                                    value={searchProvince}
                                    onChange={(e) => setSearchProvince(e.target.value)}
                                    placeholder="Tìm công ty theo tỉnh thành (vd: Hà Nội, TPHCM, Đà Nẵng...)"
                                    className="w-full bg-white border border-gray-200 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-800 placeholder:text-gray-400 focus:outline-none focus:border-[#ea7c24] shadow-2xs"
                                />
                            </div>

                            {/* Nút submit form để thực hiện tìm kiếm. */}
                            <button
                                type="submit"
                                className="bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm font-semibold px-7 py-3.5 rounded-xl transition-colors cursor-pointer shrink-0"
                            >
                                Tìm công ty
                            </button>
                        </form>
                    </div>

                    {/* KHỐI KHU VỰC PHỔ BIẾN */}
                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs">
                        <div className="flex items-center gap-3 mb-5">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Khu vực phổ biến
                            </h2>
                        </div>

                        {/* Hiển thị các tỉnh/thành phổ biến lấy từ POPULAR_LOCATIONS. */}
                        <div className="flex flex-wrap gap-2.5">
                            {POPULAR_LOCATIONS.map((loc) => (
                                <button
                                    key={loc.slug}
                                    type="button"

                                    // Khi nhấn vào một khu vực, chuyển sang trang công ty
                                    // và truyền slug của khu vực qua URL.
                                    onClick={() =>
                                        navigate(`${ROUTES.COMPANIES}?location=${loc.slug}`)
                                    }
                                    className="px-4 py-2 text-xs md:text-sm font-medium text-slate-700 bg-gray-50 hover:bg-orange-50 hover:text-[#ea7c24] border border-gray-200 hover:border-[#ea7c24] rounded-lg transition-colors cursor-pointer"
                                >
                                    Công ty tại {loc.name === "TP. Hồ Chí Minh" ? "TPHCM" : loc.name}
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* DANH SÁCH 34 TỈNH THÀNH THEO VÙNG MIỀN */}
                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs space-y-7">
                        <div className="flex items-center gap-3">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Danh sách công ty theo tỉnh thành
                            </h2>
                        </div>

                        {/* Nếu không tìm thấy tỉnh/thành phù hợp thì hiển thị thông báo. */}
                        {filteredRegions.length === 0 ? (
                            <p className="text-sm text-gray-500 py-6 text-center">
                                Không tìm thấy tỉnh thành phù hợp với "{searchProvince}".
                            </p>
                        ) : (

                            // Nếu có kết quả, duyệt qua từng vùng miền để hiển thị.
                            filteredRegions.map((group) => (
                                <div key={group.region}>

                                    {/* Tên vùng miền: Miền Bắc, Miền Trung, Miền Nam... */}
                                    <h3 className="text-sm font-bold text-slate-800 mb-3.5 pb-2 border-b border-gray-100">
                                        {group.region}
                                    </h3>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">

                                        {/* Duyệt qua danh sách tỉnh/thành trong từng vùng miền. */}
                                        {group.provinces.map((province) => {

                                            // Đếm số công ty tương ứng với tỉnh/thành hiện tại.
                                            const companyCount = countCompaniesInLocation(
                                                province.slug
                                            );

                                            return (
                                                <button
                                                    key={province.slug}
                                                    type="button"

                                                    // Chuyển đến trang công ty theo tỉnh/thành được chọn.
                                                    onClick={() =>
                                                        navigate(
                                                            `${ROUTES.COMPANIES}?location=${province.slug}`
                                                        )
                                                    }
                                                    className="flex items-center justify-between px-4 py-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-orange-50/70 hover:border-[#ea7c24]/40 text-left group transition-all cursor-pointer"
                                                >
                                                    <span className="text-sm font-medium text-slate-700 group-hover:text-[#ea7c24] transition-colors">
                                                        Công ty tại {province.name}
                                                    </span>

                                                    {/* Chỉ hiển thị số lượng nếu có ít nhất một công ty. */}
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

            {/* Footer chung của website. */}
            <Footer />
        </div>
    );
}
