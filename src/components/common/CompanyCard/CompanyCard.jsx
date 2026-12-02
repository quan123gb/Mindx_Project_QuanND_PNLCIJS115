import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { LanguageContext } from "@/components/layout/Header/Header";
import { getAllCompanies } from "@/services/companyApi";
import { getAllJobs } from "@/services/jobApi";
import { ROUTES } from "@/constants";

// Sắp xếp công ty theo số lượng việc làm giảm dần và lấy Top 10 công ty
function getTopCompaniesByJobs(list, count = 10) {
    if (!Array.isArray(list) || list.length === 0) return [];

    return [...list]
        .sort((a, b) => (Number(b.jobCount) || 0) - (Number(a.jobCount) || 0))
        .slice(0, count);
}

// ==========================================
// 1. COMPONENT THẺ THÔNG TIN CÔNG TY
// ==========================================

// Nhận company chứa thông tin công ty.
// companies là danh sách công ty tùy chọn truyền từ ngoài vào.
// onOpenJobs là hàm tùy chọn được truyền từ component cha.
export function CompanyCard({ company, companies, onOpenJobs }) {

    // useNavigate dùng để chuyển hướng sang trang khác.
    const navigate = useNavigate();

    // useContext lấy dữ liệu ngôn ngữ từ LanguageContext.
    const context = useContext(LanguageContext);

    // Lấy ngôn ngữ hiện tại.
    // Nếu context hoặc language không tồn tại thì mặc định là tiếng Việt ("vi").
    const language = context?.language || "vi";

    // State lưu danh sách Top 10 công ty và trang hiện tại khi không truyền prop `company`.
    const [topCompanies, setTopCompanies] = useState([]);
    const [currentPage, setCurrentPage] = useState(0);

    // Lấy Top 10 công ty khi không truyền 1 `company` cụ thể.
    useEffect(() => {
        if (company) return;

        if (Array.isArray(companies)) {
            setTopCompanies(getTopCompaniesByJobs(companies, 10));
            setCurrentPage(0);
            return;
        }

        let isMounted = true;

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

                const normalizedCompanies = companiesData.map((item) => {
                    const apiJobCount = Number(item.jobCount);
                    if (!Number.isNaN(apiJobCount) && apiJobCount > 0) {
                        return { ...item, jobCount: apiJobCount };
                    }

                    const compId = item.id ?? item._id;
                    const fallbackCount = jobsData.filter(
                        (job) =>
                            (job.companyId !== undefined &&
                                String(job.companyId) === String(compId)) ||
                            job.company?.trim().toLowerCase() ===
                                item.name?.trim().toLowerCase()
                    ).length;

                    return {
                        ...item,
                        jobCount: fallbackCount
                    };
                });

                setTopCompanies(getTopCompaniesByJobs(normalizedCompanies, 10));
                setCurrentPage(0);
            })
            .catch((err) => {
                console.error("Lỗi tải danh sách công ty nổi bật:", err);
                if (isMounted) setTopCompanies([]);
            });

        return () => {
            isMounted = false;
        };
    }, [company, companies]);

    // Nếu không truyền `company`, hiển thị 4 công ty mỗi trang kèm 2 nút < > và các chấm phân trang.
    if (!company) {
        const companiesPerPage = 4;
        const totalPages = Math.max(1, Math.ceil(topCompanies.length / companiesPerPage));
        const displayedCompanies = topCompanies.slice(
            currentPage * companiesPerPage,
            (currentPage + 1) * companiesPerPage
        );

        return (
            <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {displayedCompanies.map((item) => (
                        <CompanyCard
                            key={item.id ?? item._id}
                            company={item}
                            onOpenJobs={onOpenJobs}
                        />
                    ))}
                </div>

                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-3.5 mt-7">
                        {/* Nút quay lại trang trước (<) */}
                        <button
                            type="button"
                            onClick={() =>
                                setCurrentPage((prev) =>
                                    prev === 0 ? totalPages - 1 : prev - 1
                                )
                            }
                            aria-label="Previous"
                            className="w-9 h-9 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:border-[#ea7c24] hover:text-[#ea7c24] transition-colors cursor-pointer"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>

                        {/* Các chấm tròn phân trang */}
                        <div className="flex items-center gap-2">
                            {Array.from({ length: totalPages }).map((_, dotIndex) => (
                                <button
                                    key={dotIndex}
                                    type="button"
                                    onClick={() => setCurrentPage(dotIndex)}
                                    aria-label={`Trang ${dotIndex + 1}`}
                                    className={`w-2.5 h-2.5 rounded-full transition-colors cursor-pointer ${
                                        currentPage === dotIndex
                                            ? "bg-slate-600"
                                            : "bg-gray-300 hover:bg-gray-400"
                                    }`}
                                />
                            ))}
                        </div>

                        {/* Nút chuyển sang trang tiếp theo (>) */}
                        <button
                            type="button"
                            onClick={() =>
                                setCurrentPage((prev) => (prev + 1) % totalPages)
                            }
                            aria-label="Next"
                            className="w-9 h-9 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:border-[#ea7c24] hover:text-[#ea7c24] transition-colors cursor-pointer"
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

    // Lấy ID công ty.
    // Nếu company.id không tồn tại (null hoặc undefined) thì sử dụng company._id.
    const companyId = company.id ?? company._id;

    // Nội dung hiển thị cho số lượng việc làm đang tuyển.
    // Nếu ngôn ngữ là tiếng Anh thì hiển thị "open jobs".
    // Ngược lại hiển thị "việc làm đang tuyển".
    const openJobsText = language === "en" ? "open jobs" : "việc làm đang tuyển";

    // ==========================================
    // 2. XỬ LÝ MỞ TRANG CHI TIẾT CÔNG TY
    // ==========================================

    const handleOpenDetail = () => {

        // Kiểm tra ID công ty có tồn tại hay không.
        // Tránh điều hướng khi không có ID hợp lệ.
        if (companyId !== undefined && companyId !== null) {

            // Thay thế ":id" trong đường dẫn chi tiết công ty bằng ID thực tế.
            // Ví dụ: /companies/:id -> /companies/123.
            navigate(ROUTES.COMPANY_DETAIL.replace(":id", companyId));
        }
    };

    // ==========================================
    // 3. XỬ LÝ MỞ DANH SÁCH VIỆC LÀM CỦA CÔNG TY
    // ==========================================

    // Hàm này được gọi khi người dùng nhấn nút xem việc làm.
    const handleOpenJobs = (e) => {

        // Ngăn sự kiện click lan truyền lên phần tử cha.
        // Nếu không có dòng này, nhấn nút việc làm cũng sẽ kích hoạt handleOpenDetail
        // vì nút đang nằm bên trong thẻ div có onClick.
        e.stopPropagation();

        // Nếu ID công ty không tồn tại thì dừng hàm.
        if (companyId === undefined || companyId === null) return;

        // Kiểm tra component cha có truyền hàm onOpenJobs hay không.
        if (onOpenJobs) {

            // Nếu có, gọi hàm và truyền toàn bộ thông tin công ty vào.
            onOpenJobs(company);

            // Dừng hàm để không thực hiện điều hướng mặc định bên dưới.
            return;
        }

        // Nếu component cha không truyền onOpenJobs,
        // chuyển đến trang việc làm và truyền companyId qua URL.
        // Trang việc làm có thể sử dụng companyId để lọc việc làm của công ty.
        navigate(`${ROUTES.JOBS}?companyId=${companyId}`);
    };

    // ==========================================
    // 4. GIAO DIỆN THẺ CÔNG TY
    // ==========================================

    return (
        <div
            // Khi nhấn vào khu vực thẻ công ty, mở trang chi tiết công ty.
            onClick={handleOpenDetail}
            className="group bg-white rounded-xl border border-gray-200 p-5 flex flex-col items-center text-center hover:border-[#ea7c24] hover:shadow-md transition-all cursor-pointer"
        >

            {/* ==========================================
                4.1. KHUNG LOGO CÔNG TY
            ========================================== */}

            {/* Khung hiển thị tên viết tắt của công ty */}
            <div
                style={{
                    // Lấy màu nền từ dữ liệu công ty.
                    // Nếu không có logoColor thì sử dụng màu xanh mặc định.
                    backgroundColor: company.logoColor || "#16a34a"
                }}
                className="w-20 h-20 rounded-xl flex items-center justify-center overflow-hidden mb-4 text-white transition-transform group-hover:scale-105 shadow-sm"
            >
                {/* Hiển thị tên viết tắt của công ty */}
                <span className="text-sm font-extrabold tracking-wider px-2">
                    {company.shortName}
                </span>
            </div>

            {/* ==========================================
                4.2. TÊN CÔNG TY VÀ TRẠNG THÁI XÁC THỰC
            ========================================== */}

            <div className="flex items-start justify-center gap-1.5 w-full">

                {/* Hiển thị tên công ty */}
                <h3
                    // title giúp hiển thị tên đầy đủ khi di chuột vào tên công ty.
                    title={company.name}
                    className="text-sm font-bold text-slate-800 uppercase line-clamp-2 min-h-[40px] group-hover:text-[#ea7c24] transition-colors"
                >
                    {company.name}
                </h3>

                {/* Chỉ hiển thị dấu tích xác thực nếu isVerified có giá trị đúng */}
                {company.isVerified && (
                    <span
                        // Nội dung hiển thị khi di chuột vào biểu tượng.
                        title="Đã xác thực"
                        className="w-3.5 h-3.5 rounded-full bg-amber-400 text-white flex items-center justify-center shrink-0 mt-0.5"
                    >

                        {/* SVG vẽ biểu tượng dấu tích xác thực */}
                        <svg className="w-2.5 h-2.5" viewBox="0 0 20 20" fill="currentColor">
                            <path
                                fillRule="evenodd"
                                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                clipRule="evenodd"
                            />
                        </svg>
                    </span>
                )}
            </div>

            {/* ==========================================
                4.3. LĨNH VỰC HOẠT ĐỘNG VÀ KHU VỰC
            ========================================== */}

            <p className="text-xs text-gray-500 mt-1.5 truncate w-full">

                {/* Hiển thị lĩnh vực hoạt động và địa điểm của công ty */}
                {company.industry} • {company.location}
            </p>

            {/* ==========================================
                4.4. NÚT XEM VIỆC LÀM ĐANG TUYỂN
            ========================================== */}

            <div className="mt-4 pt-3 border-t border-gray-100 w-full flex items-center justify-center">

                {/* Nút xem danh sách việc làm của công ty */}
                <button
                    type="button"

                    // Khi nhấn nút, gọi hàm xử lý mở danh sách việc làm.
                    onClick={handleOpenJobs}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-green-800 bg-green-50 group-hover:bg-[#ea7c24] group-hover:text-white hover:!bg-[#c2590c] px-3 py-1.5 rounded-full transition-colors cursor-pointer"
                >

                    {/* SVG biểu tượng chiếc cặp công việc */}
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z" />
                    </svg>

                    {/* Hiển thị số lượng việc làm và nội dung theo ngôn ngữ */}
                    <span>
                        {company.jobCount || 0} {openJobsText}
                    </span>
                </button>
            </div>
        </div>
    );
}