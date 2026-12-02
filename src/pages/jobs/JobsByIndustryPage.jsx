
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Header } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { ROUTES } from "@/constants";
import { POPULAR_INDUSTRIES, ALL_INDUSTRIES_BY_GROUP } from "@/data/jobCategoriesData";
import { filterJobsList, getAllJobs, normalizeText } from "@/services/jobApi";

// ==========================================
// 1. COMPONENT TRANG TÌM VIỆC THEO LĨNH VỰC
// ==========================================

export function JobsByIndustryPage({ onLogin, onRegister }) {

    // Hook điều hướng đến các trang khác trong ứng dụng.
    const navigate = useNavigate();

    // Lưu từ khóa lĩnh vực mà người dùng nhập vào ô tìm kiếm.
    const [searchIndustry, setSearchIndustry] = useState("");

    // Lưu toàn bộ danh sách việc làm lấy từ API.
    const [allJobs, setAllJobs] = useState([]);

    // ==========================================
    // 2. LẤY DANH SÁCH VIỆC LÀM TỪ API
    // ==========================================

    useEffect(() => {

        // Gọi API để lấy toàn bộ danh sách việc làm.
        getAllJobs()

            // Nếu lấy dữ liệu thành công thì lưu vào state allJobs.
            .then((data) => setAllJobs(data))

            // Nếu xảy ra lỗi thì gán danh sách việc làm bằng mảng rỗng.
            .catch(() => setAllJobs([]));

    // Mảng dependency rỗng: chỉ gọi API một lần khi component được tạo.
    }, []);

    // ==========================================
    // 3. ĐẾM SỐ LƯỢNG VIỆC LÀM THEO LĨNH VỰC
    // ==========================================

    // Đếm số lượng việc làm khớp với từng lĩnh vực.
    const countJobsInIndustry = (keyword) => {

        // Nếu chưa có dữ liệu việc làm thì trả về 0.
        if (!allJobs.length) return 0;

        // Gọi filterJobsList để lọc các công việc phù hợp với từ khóa lĩnh vực.
        // Trả về độ dài mảng kết quả để biết có bao nhiêu việc làm.
        return filterJobsList(allJobs, { keyword }).length;
    };

    // ==========================================
    // 4. LỌC NHANH DANH SÁCH LĨNH VỰC
    // ==========================================

    // Lọc nhanh nhóm lĩnh vực khi gõ từ khóa.
    const filteredGroups = useMemo(() => {

        // Chuẩn hóa từ khóa tìm kiếm để hỗ trợ tìm kiếm không phân biệt dấu tiếng Việt.
        const q = normalizeText(searchIndustry);

        // Nếu ô tìm kiếm trống thì hiển thị toàn bộ nhóm lĩnh vực.
        if (!q) return ALL_INDUSTRIES_BY_GROUP;

        // Duyệt qua từng nhóm lĩnh vực và lọc các lĩnh vực bên trong nhóm.
        return ALL_INDUSTRIES_BY_GROUP.map((section) => ({

            // Giữ lại các thuộc tính ban đầu của nhóm lĩnh vực.
            ...section,

            // Chỉ giữ lại những lĩnh vực có tên hoặc từ khóa phù hợp với nội dung tìm kiếm.
            items: section.items.filter(
                (item) =>
                    normalizeText(item.name).includes(q) ||
                    normalizeText(item.keyword).includes(q)
            )

        // Sau khi lọc các lĩnh vực bên trong, loại bỏ những nhóm không còn lĩnh vực nào.
        })).filter((section) => section.items.length > 0);

    // Chỉ tính toán lại khi từ khóa tìm kiếm thay đổi.
    }, [searchIndustry]);

    // ==========================================
    // 5. XỬ LÝ TÌM KIẾM NHANH LĨNH VỰC
    // ==========================================

    const handleQuickSearchSubmit = (e) => {

        // Ngăn form tải lại trang khi người dùng nhấn nút submit.
        e.preventDefault();

        // Lấy từ khóa và loại bỏ khoảng trắng ở hai đầu.
        const trimmed = searchIndustry.trim();

        // Nếu không nhập từ khóa thì chuyển về trang danh sách việc làm.
        if (!trimmed) {
            navigate(ROUTES.JOBS);
            return;
        }

        // Tìm lĩnh vực có tên phù hợp với từ khóa người dùng nhập.
        // flatMap() gộp các items của tất cả nhóm lĩnh vực thành một mảng duy nhất.
        const matched = ALL_INDUSTRIES_BY_GROUP.flatMap((g) => g.items).find((item) =>
            normalizeText(item.name).includes(normalizeText(trimmed))
        );

        // Nếu tìm thấy lĩnh vực thì sử dụng keyword được định nghĩa sẵn.
        // Nếu không tìm thấy thì sử dụng trực tiếp từ khóa người dùng nhập.
        const targetKeyword = matched ? matched.keyword : trimmed;

        // Chuyển đến trang danh sách việc làm và truyền từ khóa qua URL.
        // encodeURIComponent() mã hóa từ khóa để có thể sử dụng an toàn trong query params.
        navigate(`${ROUTES.JOBS}?keyword=${encodeURIComponent(targetKeyword)}`);
    };

    // ==========================================
    // 6. GIAO DIỆN TRANG TÌM VIỆC THEO LĨNH VỰC
    // ==========================================

    return (
        // Khung tổng thể của trang, sử dụng flex để bố trí Header, nội dung và Footer theo chiều dọc.
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">

            {/* HEADER: Thanh điều hướng phía trên trang */}
            <Header onLogin={onLogin} onRegister={onRegister} />

            {/* MAIN: Khu vực nội dung chính */}
            <main className="flex-1 py-8 pb-16">
                <div className="container mx-auto px-4 lg:px-6 max-w-6xl space-y-6">

                    {/* ========================================== */}
                    {/* 6.1. BANNER ĐẦU TRANG */}
                    {/* ========================================== */}

                    {/* BANNER ĐẦU TRANG */}
                    <div className="bg-gradient-to-r from-[#fdf5eb] via-[#fef9f3] to-[#fdf3e7] border border-[#f5e3cc] rounded-2xl p-6 md:p-10">

                        {/* Đường dẫn điều hướng giúp người dùng biết vị trí hiện tại. */}
                        <div className="flex items-center gap-2 text-xs md:text-sm mb-4">

                            {/* Link quay lại trang danh sách việc làm. */}
                            <Link
                                to={ROUTES.JOBS}
                                className="text-[#ea7c24] font-medium hover:underline"
                            >
                                Việc làm
                            </Link>

                            {/* Dấu phân cách giữa các cấp điều hướng. */}
                            <span className="text-gray-400">/</span>

                            {/* Tên trang hiện tại. */}
                            <span className="text-gray-600">Tìm việc làm theo lĩnh vực</span>
                        </div>

                        {/* Tiêu đề chính của trang. */}
                        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
                            Tìm việc làm theo lĩnh vực
                        </h1>

                        {/* Mô tả chức năng của trang. */}
                        <p className="text-sm md:text-base text-gray-600 mt-2.5 max-w-2xl leading-relaxed">
                            Khám phá toàn bộ ngành nghề đang tuyển dụng và chọn lĩnh vực phù hợp với chuyên môn của bạn trên JobVN.
                        </p>

                        {/* Form tìm kiếm nhanh lĩnh vực. */}
                        <form
                            // Khi submit form thì gọi hàm xử lý tìm kiếm nhanh.
                            onSubmit={handleQuickSearchSubmit}
                            className="mt-6 flex flex-col sm:flex-row gap-3 max-w-3xl"
                        >
                            <div className="relative flex-1">

                                {/* ICON: Biểu tượng kính lúp trong ô tìm kiếm. */}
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

                                {/* Ô nhập từ khóa tìm kiếm lĩnh vực. */}
                                <input
                                    type="text"

                                    // Liên kết giá trị input với state searchIndustry.
                                    value={searchIndustry}

                                    // Cập nhật state mỗi khi người dùng nhập hoặc xóa nội dung.
                                    onChange={(e) => setSearchIndustry(e.target.value)}

                                    // Gợi ý một số từ khóa để người dùng dễ tìm kiếm.
                                    placeholder="Tìm nhanh lĩnh vực, ngành nghề (vd: IT, Kế toán, Marketing...)"
                                    className="w-full bg-white border border-gray-200 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-800 placeholder:text-gray-400 focus:outline-none focus:border-[#ea7c24] shadow-2xs"
                                />
                            </div>

                            {/* Nút gửi yêu cầu tìm kiếm. */}
                            <button
                                type="submit"
                                className="bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm font-semibold px-7 py-3.5 rounded-xl transition-colors cursor-pointer shrink-0"
                            >
                                Tìm việc
                            </button>
                        </form>
                    </div>

                    {/* ========================================== */}
                    {/* 6.2. KHỐI LĨNH VỰC PHỔ BIẾN */}
                    {/* ========================================== */}

                    {/* KHỐI LĨNH VỰC PHỔ BIẾN */}
                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs">

                        {/* Tiêu đề khu vực lĩnh vực phổ biến. */}
                        <div className="flex items-center gap-3 mb-5">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Lĩnh vực phổ biến
                            </h2>
                        </div>

                        {/* Danh sách các lĩnh vực phổ biến được định nghĩa trong dữ liệu. */}
                        <div className="flex flex-wrap gap-2.5">

                            {/* map() tạo một nút cho mỗi lĩnh vực trong POPULAR_INDUSTRIES. */}
                            {POPULAR_INDUSTRIES.map((ind) => (
                                <button
                                    key={ind.label}
                                    type="button"

                                    // Khi click vào lĩnh vực:
                                    // Chuyển đến trang việc làm và lọc theo keyword tương ứng.
                                    onClick={() =>
                                        navigate(
                                            `${ROUTES.JOBS}?keyword=${encodeURIComponent(ind.keyword)}`
                                        )
                                    }
                                    className="px-4 py-2 text-xs md:text-sm font-medium text-slate-700 bg-gray-50 hover:bg-orange-50 hover:text-[#ea7c24] border border-gray-200 hover:border-[#ea7c24] rounded-lg transition-colors cursor-pointer"
                                >
                                    {/* Hiển thị tên lĩnh vực. */}
                                    {ind.label}
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* ========================================== */}
                    {/* 6.3. DANH SÁCH TẤT CẢ LĨNH VỰC THEO NHÓM NGÀNH */}
                    {/* ========================================== */}

                    {/* DANH SÁCH TẤT CẢ LĨNH VỰC THEO NHÓM NGÀNH */}
                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs space-y-7">

                        {/* Tiêu đề khu vực danh sách lĩnh vực. */}
                        <div className="flex items-center gap-3">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Danh sách việc làm theo lĩnh vực
                            </h2>
                        </div>

                        {/* Kiểm tra kết quả sau khi lọc lĩnh vực. */}
                        {filteredGroups.length === 0 ? (

                            // Nếu không có nhóm lĩnh vực phù hợp thì hiển thị thông báo.
                            <p className="text-sm text-gray-500 py-6 text-center">
                                Không tìm thấy lĩnh vực phù hợp với "{searchIndustry}".
                            </p>

                        ) : (

                            // Nếu có kết quả thì duyệt qua từng nhóm lĩnh vực để hiển thị.
                            filteredGroups.map((section) => (
                                <div key={section.group}>

                                    {/* Hiển thị tên nhóm ngành. */}
                                    <h3 className="text-sm font-bold text-slate-800 mb-3.5 pb-2 border-b border-gray-100">
                                        {section.group}
                                    </h3>

                                    {/* Lưới hiển thị các lĩnh vực thuộc nhóm hiện tại. */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">

                                        {/* Duyệt qua danh sách lĩnh vực trong nhóm. */}
                                        {section.items.map((item) => {

                                            // Đếm số lượng việc làm phù hợp với keyword của lĩnh vực hiện tại.
                                            const jobCount = countJobsInIndustry(item.keyword);

                                            return (
                                                <button
                                                    key={item.name}
                                                    type="button"

                                                    // Khi click vào một lĩnh vực:
                                                    // Chuyển sang trang việc làm và lọc theo keyword của lĩnh vực đó.
                                                    onClick={() =>
                                                        navigate(
                                                            `${ROUTES.JOBS}?keyword=${encodeURIComponent(
                                                                item.keyword
                                                            )}`
                                                        )
                                                    }
                                                    className="flex items-center justify-between px-4 py-3.5 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-orange-50/70 hover:border-[#ea7c24]/40 text-left group transition-all cursor-pointer"
                                                >

                                                    {/* Hiển thị tên lĩnh vực. */}
                                                    <span className="text-sm font-medium text-slate-700 group-hover:text-[#ea7c24] transition-colors">
                                                        {item.name}
                                                    </span>

                                                    {/* Chỉ hiển thị số lượng nếu lĩnh vực có việc làm phù hợp. */}
                                                    {jobCount > 0 && (
                                                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-[#ea7c24] shrink-0 ml-2">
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

            {/* FOOTER: Phần chân trang */}
            <Footer />
        </div>
    );
}
