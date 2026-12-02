
import React, { useState, useEffect, useContext, useMemo, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Header, LanguageContext } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { CompanyCard } from "@/components/common/CompanyCard";
import { getAllCompanies } from "@/services/companyApi";
import { isLocationMatch, normalizeText } from "@/services/jobApi";
import { ALL_PROVINCES_BY_REGION } from "@/data/jobCategoriesData";
import { ROUTES } from "@/constants";

// ==========================================
// 1. COMPONENT TRANG DANH SÁCH CÔNG TY
// ==========================================

export function CompaniesPage({ onLogin, onRegister }) {

    // Hook điều hướng đến các trang khác trong ứng dụng.
    const navigate = useNavigate();

    // Lấy ngôn ngữ hiện tại từ LanguageContext để hiển thị nội dung tiếng Việt hoặc tiếng Anh.
    const { language } = useContext(LanguageContext);

    // Lấy và cập nhật các tham số trên URL.
    // Ví dụ: /companies?location=hanoi&keyword=IT
    const [searchParams, setSearchParams] = useSearchParams();

    // Tạo ref tham chiếu đến khu vực tìm kiếm để kiểm tra người dùng có click ra ngoài hay không.
    const searchBoxRef = useRef(null);

    // ==========================================
    // 2. KHAI BÁO STATE
    // ==========================================

    // Lưu danh sách tất cả công ty lấy từ API.
    const [companies, setCompanies] = useState([]);

    // Quản lý trạng thái tải dữ liệu công ty.
    const [loading, setLoading] = useState(true);

    // State bộ lọc & sắp xếp

    // Lưu từ khóa người dùng nhập vào ô tìm kiếm.
    const [search, setSearch] = useState("");

    // Kiểm soát việc hiển thị hoặc ẩn danh sách gợi ý tìm kiếm.
    const [showSuggestions, setShowSuggestions] = useState(false);

    // Lưu khu vực được chọn để lọc công ty.
    // Giá trị "all" nghĩa là không giới hạn khu vực.
    const [selectedLocation, setSelectedLocation] = useState("all");

    // Lưu lĩnh vực hoạt động được chọn.
    const [selectedIndustry, setSelectedIndustry] = useState("all");

    // Lưu quy mô nhân sự được chọn.
    const [selectedSize, setSelectedSize] = useState("all");

    // Lưu loại hình công ty được chọn.
    const [selectedType, setSelectedType] = useState("all");

    // Nếu true thì chỉ hiển thị các công ty đã được xác thực.
    const [onlyVerified, setOnlyVerified] = useState(false);

    // Lưu kiểu sắp xếp danh sách công ty.
    // "default": thứ tự mặc định, "jobs_desc": nhiều việc làm nhất,
    // "name_asc": sắp xếp tên công ty từ A đến Z.
    const [sortBy, setSortBy] = useState("default");

    // ==========================================
    // 3. LẤY DANH SÁCH CÔNG TY TỪ API
    // ==========================================

    useEffect(() => {

        // Gọi API để lấy toàn bộ danh sách công ty.
        getAllCompanies()

            // Xử lý dữ liệu trả về từ API.
            .then((data) => {

                // Kiểm tra dữ liệu có phải mảng hay không trước khi lưu vào state.
                // Nếu không phải mảng thì gán mảng rỗng để tránh lỗi khi sử dụng map/filter.
                setCompanies(Array.isArray(data) ? data : []);
            })

            // Nếu API xảy ra lỗi thì hiển thị lỗi trong Console.
            .catch((err) => console.error("Lỗi tải danh sách công ty:", err))

            // Luôn kết thúc trạng thái loading dù API thành công hay thất bại.
            .finally(() => setLoading(false));

    // Mảng dependency rỗng: chỉ gọi API một lần khi component được tạo.
    }, []);

    // ==========================================
    // 4. TẠO DANH SÁCH TÙY CHỌN BỘ LỌC
    // ==========================================

    // Tự động trích xuất danh sách tùy chọn lọc từ dữ liệu API.
    // useMemo giúp ghi nhớ kết quả và chỉ tính toán lại khi danh sách companies thay đổi.
    const filterOptions = useMemo(() => {

        // Lấy danh sách khu vực không trùng lặp từ dữ liệu công ty.
        const locations = [...new Set(companies.map((c) => c.location).filter(Boolean))];

        // Lấy danh sách lĩnh vực không trùng lặp.
        const industries = [...new Set(companies.map((c) => c.industry).filter(Boolean))];

        // Lấy danh sách quy mô nhân sự không trùng lặp.
        const sizes = [...new Set(companies.map((c) => c.size).filter(Boolean))];

        // Lấy danh sách loại hình công ty không trùng lặp.
        const companyTypes = [...new Set(companies.map((c) => c.companyType).filter(Boolean))];

        // Trả về đối tượng chứa tất cả danh sách tùy chọn lọc.
        return { locations, industries, sizes, companyTypes };

    }, [companies]);

    // ==========================================
    // 5. ĐỒNG BỘ BỘ LỌC VỚI QUERY PARAMS TRÊN URL
    // ==========================================

    // Đồng bộ bộ lọc khi nhận query params từ Mega-menu hoặc trang Khu vực / Lĩnh vực.
    useEffect(() => {

        // Lấy tham số location và keyword từ URL.
        const locationParam = searchParams.get("location");
        const keywordParam = searchParams.get("keyword");

        // Xử lý tham số khu vực.
        if (locationParam) {

            // Tìm khu vực tương ứng trong danh sách khu vực lấy từ API.
            // isLocationMatch hỗ trợ so sánh tên khu vực với slug hoặc cách viết tương ứng.
            const matchedLoc = filterOptions.locations.find((loc) =>
                isLocationMatch(loc, locationParam)
            );

            // Nếu tìm thấy khu vực phù hợp thì sử dụng tên khu vực đó.
            // Nếu không tìm thấy thì giữ nguyên giá trị lấy từ URL.
            setSelectedLocation(matchedLoc || locationParam);

        } else {

            // Nếu URL không có location thì bỏ lọc khu vực.
            setSelectedLocation("all");
        }

        // Xử lý tham số từ khóa.
        if (keywordParam) {

            // Chuẩn hóa từ khóa để việc so sánh không bị ảnh hưởng bởi dấu tiếng Việt.
            const normKw = normalizeText(keywordParam);

            // Tìm lĩnh vực có tên phù hợp với từ khóa trên URL.
            // So sánh theo cả hai chiều để hỗ trợ trường hợp một chuỗi chứa chuỗi còn lại.
            const matchedInd = filterOptions.industries.find(
                (ind) =>
                    normalizeText(ind).includes(normKw) ||
                    normKw.includes(normalizeText(ind))
            );

            if (matchedInd) {

                // Nếu từ khóa trùng với một lĩnh vực thì chọn lĩnh vực đó.
                setSelectedIndustry(matchedInd);

                // Xóa ô tìm kiếm vì từ khóa đã được chuyển thành bộ lọc lĩnh vực.
                setSearch("");

            } else {

                // Nếu không khớp lĩnh vực cụ thể thì bỏ lọc lĩnh vực.
                setSelectedIndustry("all");

                // Đưa từ khóa trên URL vào ô tìm kiếm.
                setSearch(keywordParam);
            }

        } else {

            // Nếu URL không có keyword thì đặt lĩnh vực về tất cả.
            setSelectedIndustry("all");

            // Xóa từ khóa tìm kiếm.
            setSearch("");
        }

    // Chạy lại khi query params hoặc danh sách tùy chọn lọc thay đổi.
    }, [searchParams, filterOptions]);

    // ==========================================
    // 6. ĐÓNG DANH SÁCH GỢI Ý KHI CLICK RA NGOÀI
    // ==========================================

    // Đóng popup gợi ý khi click ra ngoài ô tìm kiếm.
    useEffect(() => {

        // Hàm xử lý sự kiện click chuột trên tài liệu.
        const handleClickOutside = (event) => {

            // Kiểm tra ô tìm kiếm có tồn tại và vị trí click có nằm ngoài ô tìm kiếm hay không.
            if (
                searchBoxRef.current &&
                !searchBoxRef.current.contains(event.target)
            ) {

                // Nếu click bên ngoài thì ẩn danh sách gợi ý.
                setShowSuggestions(false);
            }
        };

        // Đăng ký sự kiện mousedown trên toàn bộ document.
        document.addEventListener("mousedown", handleClickOutside);

        // Cleanup: gỡ bỏ sự kiện khi component bị hủy.
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };

    // Chỉ đăng ký sự kiện một lần khi component được tạo.
    }, []);

    // ==========================================
    // 7. XỬ LÝ TÊN HIỂN THỊ CỦA KHU VỰC
    // ==========================================

    // Lấy tên hiển thị đẹp cho tỉnh/thành từ slug.
    const customLocationLabel = useMemo(() => {

        // Nếu đang chọn tất cả khu vực hoặc khu vực đã tồn tại trong dữ liệu API
        // thì không cần tạo thêm nhãn tùy chỉnh.
        if (
            selectedLocation === "all" ||
            filterOptions.locations.includes(selectedLocation)
        ) {
            return null;
        }

        // Tìm tỉnh/thành tương ứng trong danh sách tỉnh được chia theo vùng.
        // flatMap chuyển danh sách nhiều nhóm tỉnh thành một mảng duy nhất.
        const found = ALL_PROVINCES_BY_REGION.flatMap((g) => g.provinces).find(
            (p) => p.slug === selectedLocation || isLocationMatch(p.name, selectedLocation)
        );

        // Nếu tìm thấy thì trả về tên tỉnh/thành.
        // Nếu không thì giữ nguyên giá trị selectedLocation.
        return found ? found.name : selectedLocation;

    // Tính toán lại khi khu vực được chọn hoặc danh sách khu vực thay đổi.
    }, [selectedLocation, filterOptions.locations]);

    // ==========================================
    // 8. LỌC VÀ SẮP XẾP DANH SÁCH CÔNG TY
    // ==========================================

    // Xử lý lọc và sắp xếp danh sách công ty.
    const filteredCompanies = useMemo(() => {

        // Chuyển từ khóa về chữ thường và loại bỏ khoảng trắng ở hai đầu.
        const keyword = search.toLowerCase().trim();

        // Chuẩn hóa từ khóa để hỗ trợ tìm kiếm không phân biệt dấu tiếng Việt.
        const normKeyword = normalizeText(search);

        // filter() duyệt qua từng công ty và chỉ giữ lại công ty thỏa mãn tất cả điều kiện lọc.
        const result = companies.filter((c) => {

            // Kiểm tra từ khóa có xuất hiện trong tên công ty, lĩnh vực hoặc khu vực hay không.
            const matchKeyword =
                !keyword ||
                c.name?.toLowerCase().includes(keyword) ||
                c.industry?.toLowerCase().includes(keyword) ||
                c.location?.toLowerCase().includes(keyword) ||
                (normKeyword &&
                    normalizeText(
                        `${c.name || ""} ${c.industry || ""} ${c.location || ""}`
                    ).includes(normKeyword));

            // Kiểm tra công ty có thuộc khu vực được chọn hay không.
            // Nếu selectedLocation là "all" thì không giới hạn khu vực.
            const matchLocation =
                selectedLocation === "all" ||
                isLocationMatch(c.location || "", selectedLocation);

            // Kiểm tra lĩnh vực hoạt động của công ty.
            const matchIndustry =
                selectedIndustry === "all" || c.industry === selectedIndustry;

            // Kiểm tra quy mô nhân sự của công ty.
            const matchSize =
                selectedSize === "all" || c.size === selectedSize;

            // Kiểm tra loại hình công ty.
            const matchType =
                selectedType === "all" || c.companyType === selectedType;

            // Nếu bật onlyVerified thì chỉ giữ lại công ty có isVerified là true.
            const matchVerified =
                !onlyVerified || Boolean(c.isVerified);

            // Một công ty phải thỏa mãn tất cả điều kiện mới được giữ lại.
            return (
                matchKeyword &&
                matchLocation &&
                matchIndustry &&
                matchSize &&
                matchType &&
                matchVerified
            );
        });

        // Nếu chọn sắp xếp theo số lượng việc làm giảm dần.
        if (sortBy === "jobs_desc") {
            return [...result].sort(
                (a, b) => (Number(b.jobCount) || 0) - (Number(a.jobCount) || 0)
            );
        }

        // Nếu chọn sắp xếp tên công ty theo thứ tự A - Z.
        if (sortBy === "name_asc") {
            return [...result].sort((a, b) =>
                (a.name || "").localeCompare(b.name || "", "vi")
            );
        }

        // Nếu không chọn kiểu sắp xếp đặc biệt thì trả về kết quả lọc ban đầu.
        return result;

    // Tính toán lại khi dữ liệu công ty, từ khóa, bộ lọc hoặc kiểu sắp xếp thay đổi.
    }, [
        companies,
        search,
        selectedLocation,
        selectedIndustry,
        selectedSize,
        selectedType,
        onlyVerified,
        sortBy
    ]);

    // ==========================================
    // 9. TẠO DANH SÁCH GỢI Ý TÌM KIẾM
    // ==========================================

    // Danh sách gợi ý nhanh: tối đa 5 công ty phù hợp với từ khóa đang nhập.
    const suggestedCompanies = useMemo(() => {

        // Nếu ô tìm kiếm trống thì không hiển thị gợi ý.
        if (!search.trim()) return [];

        // Lấy tối đa 5 công ty đầu tiên trong danh sách đã lọc.
        return filteredCompanies.slice(0, 5);

    // Tính lại khi danh sách công ty phù hợp hoặc từ khóa tìm kiếm thay đổi.
    }, [filteredCompanies, search]);

    // ==========================================
    // 10. XỬ LÝ CÁC SỰ KIỆN
    // ==========================================

    // Chọn một công ty trong danh sách gợi ý.
    const handleSelectSuggestion = (company) => {

        // Đưa tên công ty được chọn vào ô tìm kiếm.
        setSearch(company.name || "");

        // Đóng danh sách gợi ý.
        setShowSuggestions(false);
    };

    // Chuyển sang trang việc làm và chỉ lọc các công việc của đúng công ty này.
    const handleOpenCompanyJobs = (company) => {

        // Lấy ID công ty.
        // Dùng toán tử ?? để lấy _id nếu company.id là null hoặc undefined.
        const companyId = company.id ?? company._id;

        // Chỉ điều hướng nếu ID công ty tồn tại.
        if (companyId !== undefined && companyId !== null) {

            // Chuyển đến trang danh sách việc làm kèm companyId trên URL.
            navigate(`${ROUTES.JOBS}?companyId=${companyId}`);
        }
    };

    // ==========================================
    // 11. KIỂM TRA VÀ XÓA BỘ LỌC
    // ==========================================

    // Kiểm tra xem người dùng có đang sử dụng bộ lọc hoặc kiểu sắp xếp khác mặc định hay không.
    const hasActiveFilters =
        search.trim() !== "" ||
        selectedLocation !== "all" ||
        selectedIndustry !== "all" ||
        selectedSize !== "all" ||
        selectedType !== "all" ||
        onlyVerified ||
        sortBy !== "default";

    // Hàm đưa tất cả bộ lọc về trạng thái ban đầu.
    const handleResetFilters = () => {

        // Xóa từ khóa tìm kiếm.
        setSearch("");

        // Đóng danh sách gợi ý.
        setShowSuggestions(false);

        // Đưa khu vực về tất cả.
        setSelectedLocation("all");

        // Đưa lĩnh vực về tất cả.
        setSelectedIndustry("all");

        // Đưa quy mô về tất cả.
        setSelectedSize("all");

        // Đưa loại hình công ty về tất cả.
        setSelectedType("all");

        // Tắt bộ lọc chỉ hiển thị công ty đã xác thực.
        setOnlyVerified(false);

        // Đưa kiểu sắp xếp về mặc định.
        setSortBy("default");

        // Nếu URL đang có query params thì xóa toàn bộ tham số đó.
        if (searchParams.toString()) {
            setSearchParams({});
        }
    };

    // ==========================================
    // 12. NỘI DUNG ĐA NGÔN NGỮ
    // ==========================================

    // Tạo đối tượng chứa các nội dung hiển thị theo ngôn ngữ hiện tại.
    const t =
        language === "en"
            ? {
                  // Nội dung tiếng Anh.
                  title: "Company Directory",
                  subtitle: `Showing ${filteredCompanies.length} of ${companies.length} recruiting companies`,
                  searchPlaceholder: "Search by company name, industry, city...",
                  allLocations: "All locations",
                  allIndustries: "All industries",
                  allSizes: "Company size",
                  allTypes: "Company type",
                  verifiedOnly: "Verified only",
                  sortDefault: "Sort: Default",
                  sortJobsDesc: "Most open jobs",
                  sortNameAsc: "Name: A - Z",
                  reset: "Clear filters",
                  loading: "Loading companies...",
                  emptyTitle: "No matching companies found",
                  emptyDesc: "Try adjusting your search keywords or clearing active filters."
              }
            : {
                  // Nội dung tiếng Việt.
                  title: "Danh sách công ty",
                  subtitle: `Hiển thị ${filteredCompanies.length} / ${companies.length} công ty đang tuyển dụng`,
                  searchPlaceholder: "Tìm theo tên công ty, lĩnh vực, khu vực...",
                  allLocations: "Tất cả khu vực",
                  allIndustries: "Tất cả lĩnh vực",
                  allSizes: "Quy mô nhân sự",
                  allTypes: "Loại hình công ty",
                  verifiedOnly: "Đã xác thực",
                  sortDefault: "Sắp xếp: Mặc định",
                  sortJobsDesc: "Việc làm: Nhiều nhất",
                  sortNameAsc: "Tên công ty: A - Z",
                  reset: "Xóa bộ lọc",
                  loading: "Đang tải dữ liệu...",
                  emptyTitle: "Không tìm thấy công ty phù hợp",
                  emptyDesc: "Hãy thử thay đổi từ khóa hoặc nhấn xóa bộ lọc để xem lại toàn bộ danh sách."
              };

    // ==========================================
    // 13. GIAO DIỆN TRANG DANH SÁCH CÔNG TY
    // ==========================================

    return (
        // Khung tổng thể của trang, sử dụng flex để Header, nội dung và Footer bố trí theo chiều dọc.
        <div className="min-h-screen flex flex-col bg-gray-50">

            {/* HEADER: Thanh điều hướng phía trên trang */}
            <Header onLogin={onLogin} onRegister={onRegister} />

            {/* MAIN: Khu vực nội dung chính */}
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">

                {/* ========================================== */}
                {/* 13.1. TIÊU ĐỀ & THANH TÌM KIẾM */}
                {/* ========================================== */}

                {/* TIÊU ĐỀ & THANH TÌM KIẾM */}
                <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>

                        {/* Tiêu đề thay đổi theo ngôn ngữ hiện tại. */}
                        <h1 className="text-2xl font-bold text-gray-800">
                            {t.title}
                        </h1>

                        {/* Hiển thị số công ty phù hợp trên tổng số công ty. */}
                        <p className="text-sm text-gray-500 mt-1">
                            {t.subtitle}
                        </p>
                    </div>

                    {/* Ô tìm kiếm + danh sách gợi ý công ty */}
                    <div ref={searchBoxRef} className="relative w-full md:w-80">
                        <div className="relative">

                            {/* Ô nhập từ khóa tìm kiếm công ty. */}
                            <input
                                type="text"

                                // value liên kết giá trị ô input với state search.
                                value={search}

                                // Khi nhập từ khóa:
                                // 1. Lấy nội dung người dùng vừa nhập.
                                // 2. Cập nhật state search.
                                // 3. Hiển thị gợi ý nếu từ khóa không rỗng.
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setSearch(value);
                                    setShowSuggestions(value.trim().length > 0);
                                }}

                                // Khi focus vào ô tìm kiếm, hiển thị lại gợi ý nếu đã có từ khóa.
                                onFocus={() => {
                                    if (search.trim()) setShowSuggestions(true);
                                }}

                                // Nhấn phím Escape để đóng danh sách gợi ý.
                                onKeyDown={(e) => {
                                    if (e.key === "Escape") {
                                        setShowSuggestions(false);
                                    }
                                }}

                                // Placeholder thay đổi theo ngôn ngữ.
                                placeholder={t.searchPlaceholder}
                                className="h-11 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-9 text-sm outline-none focus:border-[#ea7c24] transition-colors"
                            />

                            {/* ICON: Biểu tượng kính lúp trong ô tìm kiếm */}
                            <svg
                                className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <circle cx="11" cy="11" r="8" />
                                <path strokeLinecap="round" d="M21 21l-4.35-4.35" />
                            </svg>

                            {/* Chỉ hiển thị nút xóa khi ô tìm kiếm có nội dung. */}
                            {search && (
                                <button
                                    type="button"

                                    // Xóa từ khóa và đóng danh sách gợi ý.
                                    onClick={() => {
                                        setSearch("");
                                        setShowSuggestions(false);
                                    }}

                                    // aria-label mô tả chức năng nút cho công cụ hỗ trợ truy cập.
                                    aria-label="Xóa từ khóa"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-base leading-none cursor-pointer"
                                >
                                    ×
                                </button>
                            )}
                        </div>

                        {/* DANH SÁCH GỢI Ý CÔNG TY KHI ĐANG GÕ */}

                        {/* Chỉ hiển thị popup khi showSuggestions là true và có ít nhất một công ty gợi ý. */}
                        {showSuggestions && suggestedCompanies.length > 0 && (
                            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-gray-200 shadow-xl z-40 overflow-hidden">

                                {/* Phần tiêu đề của danh sách gợi ý. */}
                                <div className="px-3.5 py-2 bg-gray-50 border-b border-gray-100">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">

                                        {/* Hiển thị số lượng công ty phù hợp theo ngôn ngữ. */}
                                        {language === "en"
                                            ? `Suggested companies (${filteredCompanies.length})`
                                            : `Gợi ý công ty phù hợp (${filteredCompanies.length})`}
                                    </span>
                                </div>

                                {/* Danh sách tối đa 5 công ty gợi ý. */}
                                <ul className="divide-y divide-gray-100 max-h-80 overflow-y-auto">

                                    {/* map() tạo một phần tử li cho mỗi công ty trong danh sách gợi ý. */}
                                    {suggestedCompanies.map((company, index) => (
                                        <li key={company.id || company._id || `${company.name}-${index}`}>
                                            <button
                                                type="button"

                                                // Khi chọn một gợi ý, gọi hàm cập nhật từ khóa tìm kiếm.
                                                onClick={() => handleSelectSuggestion(company)}
                                                className="w-full text-left px-3.5 py-3 hover:bg-orange-50/70 transition-colors flex items-center gap-3 group cursor-pointer"
                                            >

                                                {/* Khu vực hiển thị biểu tượng công ty. */}
                                                <div className="w-9 h-9 rounded-lg shrink-0 border border-gray-100 bg-orange-50 text-[#ea7c24] flex items-center justify-center">
                                                    <svg
                                                        className="w-4 h-4"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="1.8"
                                                    >
                                                        <rect x="3" y="7" width="18" height="14" rx="2" />
                                                        <path d="M8 7V4h8v3M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" />
                                                    </svg>
                                                </div>

                                                {/* Khu vực hiển thị thông tin công ty. */}
                                                <div className="flex-1 min-w-0">

                                                    {/* Hiển thị tên công ty.
                                                        Nếu chưa có tên thì dùng nội dung mặc định theo ngôn ngữ. */}
                                                    <p className="text-sm font-semibold text-gray-800 truncate group-hover:text-[#ea7c24] transition-colors">
                                                        {company.name || (language === "en" ? "Unnamed company" : "Công ty chưa có tên")}
                                                    </p>

                                                    {/* Hiển thị lĩnh vực và khu vực của công ty. */}
                                                    <p className="text-xs text-gray-500 truncate mt-0.5">
                                                        {company.industry || (language === "en" ? "Other industry" : "Chưa cập nhật lĩnh vực")}
                                                        {company.location ? ` • ${company.location}` : ""}
                                                    </p>
                                                </div>
                                            </button>
                                        </li>
                                    ))}
                                </ul>

                                {/* Nếu có hơn 5 kết quả thì hiển thị nút xem tất cả. */}
                                {filteredCompanies.length > 5 && (
                                    <button
                                        type="button"

                                        // Đóng popup gợi ý để người dùng tiếp tục xem kết quả trong danh sách chính.
                                        onClick={() => setShowSuggestions(false)}
                                        className="w-full py-2 text-xs font-semibold text-center text-[#ea7c24] bg-orange-50/50 hover:bg-orange-50 border-t border-gray-100 transition-colors cursor-pointer"
                                    >
                                        {language === "en"
                                            ? `View all results (${filteredCompanies.length})`
                                            : `Xem tất cả kết quả (${filteredCompanies.length})`}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* ========================================== */}
                {/* 13.2. THANH CÔNG CỤ LỌC & SẮP XẾP */}
                {/* ========================================== */}

                {/* THANH CÔNG CỤ LỌC & SẮP XẾP */}
                <div className="mb-8 bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">

                        {/* 1. Lọc theo Khu vực */}
                        <select

                            // Giá trị của select được quản lý bởi state selectedLocation.
                            value={selectedLocation}

                            // Cập nhật khu vực khi người dùng chọn một option.
                            onChange={(e) => setSelectedLocation(e.target.value)}
                            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 outline-none focus:border-[#ea7c24] cursor-pointer"
                        >
                            <option value="all">{t.allLocations}</option>

                            {/* Nếu khu vực lấy từ URL chưa có trong dữ liệu API thì hiển thị thêm option tùy chỉnh. */}
                            {customLocationLabel && (
                                <option value={selectedLocation}>
                                    {customLocationLabel}
                                </option>
                            )}

                            {/* Tạo các option từ danh sách khu vực lấy từ API. */}
                            {filterOptions.locations.map((loc) => (
                                <option key={loc} value={loc}>
                                    {loc}
                                </option>
                            ))}
                        </select>

                        {/* 2. Lọc theo Lĩnh vực */}
                        <select
                            value={selectedIndustry}
                            onChange={(e) => setSelectedIndustry(e.target.value)}
                            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 outline-none focus:border-[#ea7c24] cursor-pointer"
                        >
                            <option value="all">{t.allIndustries}</option>

                            {/* Tạo option cho từng lĩnh vực không trùng lặp. */}
                            {filterOptions.industries.map((ind) => (
                                <option key={ind} value={ind}>
                                    {ind}
                                </option>
                            ))}
                        </select>

                        {/* 3. Lọc theo Quy mô */}
                        <select
                            value={selectedSize}
                            onChange={(e) => setSelectedSize(e.target.value)}
                            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 outline-none focus:border-[#ea7c24] cursor-pointer"
                        >
                            <option value="all">{t.allSizes}</option>

                            {/* Tạo option cho từng quy mô nhân sự. */}
                            {filterOptions.sizes.map((size) => (
                                <option key={size} value={size}>
                                    {size}
                                </option>
                            ))}
                        </select>

                        {/* 4. Lọc theo Loại hình công ty */}
                        <select
                            value={selectedType}
                            onChange={(e) => setSelectedType(e.target.value)}
                            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 outline-none focus:border-[#ea7c24] cursor-pointer"
                        >
                            <option value="all">{t.allTypes}</option>

                            {/* Tạo option cho từng loại hình công ty. */}
                            {filterOptions.companyTypes.map((type) => (
                                <option key={type} value={type}>
                                    {type}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Hàng dưới: Checkbox Đã xác thực + Sắp xếp + Nút xóa bộ lọc */}
                    <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">

                        {/* Checkbox chỉ hiển thị công ty đã xác thực. */}
                        <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                            <input
                                type="checkbox"

                                // checked liên kết trạng thái checkbox với onlyVerified.
                                checked={onlyVerified}

                                // Cập nhật state theo trạng thái được chọn hoặc bỏ chọn.
                                onChange={(e) => setOnlyVerified(e.target.checked)}
                                className="w-4 h-4 rounded border-gray-300 text-[#ea7c24] focus:ring-[#ea7c24] cursor-pointer"
                            />
                            <span>{t.verifiedOnly}</span>
                        </label>

                        <div className="flex items-center gap-3 ml-auto">

                            {/* Chỉ hiển thị nút xóa bộ lọc khi có ít nhất một bộ lọc đang hoạt động. */}
                            {hasActiveFilters && (
                                <button
                                    type="button"

                                    // Đưa toàn bộ bộ lọc và sắp xếp về trạng thái mặc định.
                                    onClick={handleResetFilters}
                                    className="text-sm font-medium text-red-500 hover:text-red-600 hover:underline cursor-pointer"
                                >
                                    {t.reset}
                                </button>
                            )}

                            {/* Select lựa chọn cách sắp xếp danh sách công ty. */}
                            <select
                                value={sortBy}

                                // Cập nhật kiểu sắp xếp khi người dùng thay đổi lựa chọn.
                                onChange={(e) => setSortBy(e.target.value)}
                                className="h-9 rounded-lg border border-gray-300 bg-gray-50 px-3 text-sm text-gray-700 outline-none focus:border-[#ea7c24] cursor-pointer"
                            >
                                <option value="default">{t.sortDefault}</option>
                                <option value="jobs_desc">{t.sortJobsDesc}</option>
                                <option value="name_asc">{t.sortNameAsc}</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* ========================================== */}
                {/* 13.3. HIỂN THỊ DANH SÁCH CÔNG TY */}
                {/* ========================================== */}

                {/* DANH SÁCH THẺ CÔNG TY */}

                {/* Kiểm tra trạng thái tải dữ liệu, kết quả lọc và hiển thị danh sách tương ứng. */}
                {loading ? (

                    // Trường hợp đang tải dữ liệu từ API.
                    <div className="py-20 text-center text-gray-500">
                        {t.loading}
                    </div>

                ) : filteredCompanies.length === 0 ? (

                    // Trường hợp tải xong nhưng không có công ty phù hợp với điều kiện lọc.
                    <div className="bg-white rounded-xl border border-gray-200 py-16 px-4 text-center">
                        <h3 className="text-base font-semibold text-gray-800">
                            {t.emptyTitle}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1">
                            {t.emptyDesc}
                        </p>

                        {/* Nút xóa bộ lọc để người dùng xem lại toàn bộ danh sách công ty. */}
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-[#ea7c24] text-white text-sm font-medium hover:bg-[#d66a15] transition-colors cursor-pointer"
                        >
                            {t.reset}
                        </button>
                    </div>

                ) : (

                    // Trường hợp có dữ liệu: hiển thị danh sách CompanyCard theo dạng lưới.
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">

                        {/* Duyệt qua danh sách công ty đã lọc và tạo một CompanyCard cho mỗi công ty. */}
                        {filteredCompanies.map((company) => (
                            <CompanyCard

                                // key giúp React nhận diện từng phần tử khi danh sách thay đổi.
                                key={company.id || company._id}

                                // Truyền dữ liệu công ty vào component CompanyCard.
                                company={company}

                                // Truyền hàm xử lý khi người dùng muốn xem việc làm của công ty.
                                onOpenJobs={handleOpenCompanyJobs}
                            />
                        ))}
                    </div>
                )}
            </main>

            {/* FOOTER: Phần chân trang */}
            <Footer />
        </div>
    );
}
