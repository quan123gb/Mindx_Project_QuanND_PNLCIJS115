
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Header } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { ROUTES } from "@/constants";
import { POPULAR_SKILLS, ALL_SKILLS_BY_GROUP } from "@/data/jobCategoriesData";
import { filterJobsList, getAllJobs, normalizeText } from "@/services/jobApi";

// ==========================================
// 1. COMPONENT TRANG TÌM VIỆC THEO KỸ NĂNG
// ==========================================

// Nhận onLogin và onRegister từ component cha để xử lý đăng nhập, đăng ký.
export function JobsBySkillPage({ onLogin, onRegister }) {

    // useNavigate dùng để chuyển hướng người dùng sang trang khác.
    const navigate = useNavigate();

    // Lưu từ khóa kỹ năng mà người dùng nhập vào ô tìm kiếm.
    const [searchSkill, setSearchSkill] = useState("");

    // Lưu danh sách tất cả công việc lấy từ API.
    const [allJobs, setAllJobs] = useState([]);

    // ==========================================
    // 2. LẤY DANH SÁCH CÔNG VIỆC TỪ API
    // ==========================================

    useEffect(() => {

        // Gọi API để lấy toàn bộ danh sách công việc.
        getAllJobs()

            // Nếu lấy dữ liệu thành công, cập nhật danh sách công việc vào state.
            .then((data) => setAllJobs(data))

            // Nếu xảy ra lỗi, gán danh sách công việc thành mảng rỗng.
            .catch(() => setAllJobs([]));

    // Mảng dependency rỗng []: useEffect chỉ chạy một lần khi component được render lần đầu.
    }, []);

    // ==========================================
    // 3. ĐẾM SỐ LƯỢNG VIỆC LÀM THEO KỸ NĂNG
    // ==========================================

    // Nhận vào keyword là từ khóa kỹ năng cần tìm.
    const countJobsBySkill = (keyword) => {

        // Nếu chưa có dữ liệu công việc thì trả về 0.
        if (!allJobs.length) return 0;

        // Lọc danh sách công việc theo keyword.
        // .length trả về số lượng công việc tìm được.
        return filterJobsList(allJobs, { keyword }).length;
    };

    // ==========================================
    // 4. LỌC DANH SÁCH NHÓM KỸ NĂNG
    // ==========================================

    // useMemo ghi nhớ kết quả lọc để tránh tính toán lại không cần thiết.
    const filteredGroups = useMemo(() => {

        // Chuẩn hóa từ khóa tìm kiếm:
        // Ví dụ: chuyển về chữ thường và xử lý khoảng trắng, dấu tiếng Việt
        // tùy theo cách triển khai của hàm normalizeText.
        const q = normalizeText(searchSkill);

        // Nếu người dùng chưa nhập từ khóa thì hiển thị toàn bộ nhóm kỹ năng.
        if (!q) return ALL_SKILLS_BY_GROUP;

        // Duyệt qua từng nhóm kỹ năng.
        return ALL_SKILLS_BY_GROUP.map((section) => ({

            // Sao chép các thuộc tính hiện có của nhóm.
            ...section,

            // Chỉ giữ lại những kỹ năng phù hợp với từ khóa tìm kiếm.
            items: section.items.filter(
                (item) =>

                    // Kiểm tra tên kỹ năng có chứa từ khóa tìm kiếm hay không.
                    normalizeText(item.name).includes(q) ||

                    // Hoặc kiểm tra keyword của kỹ năng có chứa từ khóa hay không.
                    normalizeText(item.keyword).includes(q)
            )

        // Sau khi lọc các kỹ năng trong từng nhóm,
        // tiếp tục loại bỏ những nhóm không còn kỹ năng nào.
        })).filter((section) => section.items.length > 0);

    // Chỉ tính toán lại khi searchSkill thay đổi.
    }, [searchSkill]);

    // ==========================================
    // 5. XỬ LÝ KHI NGƯỜI DÙNG TÌM KIẾM NHANH
    // ==========================================

    const handleQuickSearchSubmit = (e) => {

        // Ngăn form tải lại trang theo hành vi mặc định của HTML.
        e.preventDefault();

        // trim() loại bỏ khoảng trắng ở đầu và cuối chuỗi tìm kiếm.
        const trimmed = searchSkill.trim();

        // Nếu người dùng không nhập từ khóa:
        if (!trimmed) {

            // Chuyển về trang danh sách tất cả việc làm.
            navigate(ROUTES.JOBS);

            // Dừng hàm tại đây, không thực hiện các lệnh phía dưới.
            return;
        }

        // Tìm kỹ năng phù hợp trong toàn bộ danh sách kỹ năng.
        const matched = ALL_SKILLS_BY_GROUP

            // flatMap() gộp các mảng items của nhiều nhóm thành một mảng duy nhất.
            .flatMap((g) => g.items)

            // find() tìm phần tử đầu tiên có tên chứa từ khóa người dùng nhập.
            .find((item) =>
                normalizeText(item.name).includes(normalizeText(trimmed))
            );

        // Nếu tìm thấy kỹ năng:
        // Sử dụng keyword tương ứng trong dữ liệu.
        // Nếu không tìm thấy:
        // Sử dụng chính từ khóa người dùng đã nhập.
        const targetKeyword = matched ? matched.keyword : trimmed;

        // Chuyển sang trang việc làm và truyền từ khóa qua URL.
        // encodeURIComponent() mã hóa từ khóa để có thể đưa vào URL an toàn.
        navigate(`${ROUTES.JOBS}?keyword=${encodeURIComponent(targetKeyword)}`);
    };

    // ==========================================
    // 6. GIAO DIỆN TRANG TÌM VIỆC THEO KỸ NĂNG
    // ==========================================

    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">

            {/* Header của trang, truyền hàm đăng nhập và đăng ký từ component cha */}
            <Header onLogin={onLogin} onRegister={onRegister} />

            {/* ==========================================
                6.1. KHU VỰC NỘI DUNG CHÍNH
            ========================================== */}

            <main className="flex-1 py-8 pb-16">
                <div className="container mx-auto px-4 lg:px-6 max-w-6xl space-y-6">

                    {/* ==========================================
                        6.2. BANNER ĐẦU TRANG
                    ========================================== */}

                    <div className="bg-gradient-to-r from-[#fdf5eb] via-[#fef9f3] to-[#fdf3e7] border border-[#f5e3cc] rounded-2xl p-6 md:p-10">

                        {/* Breadcrumb: hiển thị đường dẫn điều hướng */}
                        <div className="flex items-center gap-2 text-xs md:text-sm mb-4">

                            {/* Link quay về trang danh sách việc làm */}
                            <Link
                                to={ROUTES.JOBS}
                                className="text-[#ea7c24] font-medium hover:underline"
                            >
                                Việc làm
                            </Link>

                            {/* Dấu phân cách giữa hai cấp đường dẫn */}
                            <span className="text-gray-400">/</span>

                            {/* Tên trang hiện tại */}
                            <span className="text-gray-600">Tìm việc làm theo kỹ năng</span>
                        </div>

                        {/* Tiêu đề chính của trang */}
                        <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
                            Tìm việc làm theo kỹ năng
                        </h1>

                        {/* Mô tả chức năng của trang */}
                        <p className="text-sm md:text-base text-gray-600 mt-2.5 max-w-2xl leading-relaxed">
                            Chọn kỹ năng chuyên môn hoặc công cụ bạn thành thạo để tìm ngay các vị trí tuyển dụng phù hợp trên JobVN.
                        </p>

                        {/* Form tìm kiếm nhanh kỹ năng */}
                        <form
                            // Khi nhấn Enter hoặc nút submit sẽ gọi hàm tìm kiếm.
                            onSubmit={handleQuickSearchSubmit}
                            className="mt-6 flex flex-col sm:flex-row gap-3 max-w-3xl"
                        >
                            <div className="relative flex-1">

                                {/* Icon kính lúp dùng SVG */}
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

                                {/* Ô nhập từ khóa kỹ năng */}
                                <input
                                    type="text"

                                    // value liên kết giá trị input với state searchSkill.
                                    value={searchSkill}

                                    // Mỗi khi người dùng nhập, cập nhật state searchSkill.
                                    onChange={(e) => setSearchSkill(e.target.value)}

                                    // Nội dung gợi ý khi ô tìm kiếm chưa có dữ liệu.
                                    placeholder="Tìm nhanh kỹ năng (vd: ReactJS, Excel, Tiếng Anh, Misa...)"
                                    className="w-full bg-white border border-gray-200 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-800 placeholder:text-gray-400 focus:outline-none focus:border-[#ea7c24] shadow-2xs"
                                />
                            </div>

                            {/* Nút gửi form tìm kiếm */}
                            <button
                                type="submit"
                                className="bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm font-semibold px-7 py-3.5 rounded-xl transition-colors cursor-pointer shrink-0"
                            >
                                Tìm việc
                            </button>
                        </form>
                    </div>

                    {/* ==========================================
                        6.3. KHỐI KỸ NĂNG PHỔ BIẾN
                    ========================================== */}

                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs">

                        {/* Tiêu đề của khu vực kỹ năng phổ biến */}
                        <div className="flex items-center gap-3 mb-5">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Kỹ năng phổ biến
                            </h2>
                        </div>

                        {/* Hiển thị danh sách kỹ năng phổ biến */}
                        <div className="flex flex-wrap gap-2.5">

                            {/* map() duyệt qua từng kỹ năng trong mảng POPULAR_SKILLS */}
                            {POPULAR_SKILLS.map((skill) => (
                                <button
                                    // key giúp React xác định từng phần tử trong danh sách.
                                    key={skill.label}
                                    type="button"

                                    // Khi nhấn vào kỹ năng:
                                    // Chuyển đến trang việc làm và tìm theo keyword tương ứng.
                                    onClick={() =>
                                        navigate(
                                            `${ROUTES.JOBS}?keyword=${encodeURIComponent(
                                                skill.keyword
                                            )}`
                                        )
                                    }
                                    className="px-4 py-2 text-xs md:text-sm font-medium text-slate-700 bg-gray-50 hover:bg-orange-50 hover:text-[#ea7c24] border border-gray-200 hover:border-[#ea7c24] rounded-lg transition-colors cursor-pointer"
                                >
                                    {/* Hiển thị tên kỹ năng */}
                                    Việc làm {skill.label}
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* ==========================================
                        6.4. DANH SÁCH TẤT CẢ KỸ NĂNG THEO NHÓM
                    ========================================== */}

                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 shadow-2xs space-y-7">

                        {/* Tiêu đề khu vực danh sách kỹ năng */}
                        <div className="flex items-center gap-3">
                            <span className="w-1 h-6 bg-[#ea7c24] rounded-full" />
                            <h2 className="text-base md:text-lg font-bold text-slate-900 uppercase tracking-wide">
                                Danh sách việc làm theo kỹ năng
                            </h2>
                        </div>

                        {/* Kiểm tra danh sách nhóm kỹ năng sau khi lọc */}

                        {filteredGroups.length === 0 ? (

                            // Nếu không có nhóm kỹ năng phù hợp thì hiển thị thông báo.
                            <p className="text-sm text-gray-500 py-6 text-center">
                                Không tìm thấy kỹ năng phù hợp với "{searchSkill}".
                            </p>

                        ) : (

                            // Nếu có dữ liệu thì duyệt qua từng nhóm kỹ năng.
                            filteredGroups.map((section) => (
                                <div key={section.group}>

                                    {/* Hiển thị tên nhóm kỹ năng */}
                                    <h3 className="text-sm font-bold text-slate-800 mb-3.5 pb-2 border-b border-gray-100">
                                        {section.group}
                                    </h3>

                                    {/* Lưới hiển thị các kỹ năng trong nhóm */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">

                                        {/* Duyệt qua danh sách kỹ năng của nhóm hiện tại */}
                                        {section.items.map((item) => {

                                            // Đếm số lượng công việc tương ứng với kỹ năng hiện tại.
                                            const jobCount = countJobsBySkill(item.keyword);

                                            // Trả về giao diện cho từng kỹ năng.
                                            return (
                                                <button
                                                    // key giúp React phân biệt từng kỹ năng trong danh sách.
                                                    key={item.name}
                                                    type="button"

                                                    // Khi nhấn vào kỹ năng:
                                                    // Chuyển sang trang việc làm với keyword tương ứng.
                                                    onClick={() =>
                                                        navigate(
                                                            `${ROUTES.JOBS}?keyword=${encodeURIComponent(
                                                                item.keyword
                                                            )}`
                                                        )
                                                    }
                                                    className="flex items-center justify-between px-4 py-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-orange-50/70 hover:border-[#ea7c24]/40 text-left group transition-all cursor-pointer"
                                                >

                                                    {/* Hiển thị tên kỹ năng */}
                                                    <span className="text-sm font-medium text-slate-700 group-hover:text-[#ea7c24] transition-colors">
                                                        {item.name}
                                                    </span>

                                                    {/* Chỉ hiển thị số lượng nếu có ít nhất một công việc */}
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

            {/* Footer ở cuối trang */}
            <Footer />
        </div>
    );
}
