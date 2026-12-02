
import React, { useState, useEffect, useContext } from "react";
import { useParams, useNavigate } from "react-router";
import { Header, LanguageContext } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { getCompanyById } from "@/services/companyApi";
import { ROUTES } from "@/constants";

export function CompanyDetailPage({ onLogin, onRegister }) {

    // Lấy id của công ty từ URL bằng useParams().
    // Ví dụ: /companies/123 thì id = 123.
    const { id } = useParams();

    // Khởi tạo navigate để chuyển hướng sang các trang khác.
    const navigate = useNavigate();

    // useContext lấy ngôn ngữ hiện tại từ LanguageContext.
    // language có thể là "vi" (Tiếng Việt) hoặc "en" (Tiếng Anh).
    const { language } = useContext(LanguageContext);

    // State lưu thông tin chi tiết của công ty.
    // Ban đầu là null vì chưa lấy dữ liệu từ API.
    const [company, setCompany] = useState(null);

    // State kiểm tra trạng thái tải dữ liệu.
    // Ban đầu là true vì trang cần lấy thông tin công ty.
    const [loading, setLoading] = useState(true);

    // Đối tượng chứa nội dung hiển thị theo từng ngôn ngữ.
    // Dựa vào language để chọn bộ nội dung tiếng Việt hoặc tiếng Anh.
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
            benefits: "Quyền Lợi Công Việc",
            contactInfo: "Thông Tin Liên Hệ",
            contactPerson: "Liên hệ",
            address: "Địa chỉ",
            share: "Chia Sẻ Công Ty",
            map: "Bản Đồ",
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
            benefits: "Job Benefits",
            contactInfo: "Contact Information",
            contactPerson: "Contact Person",
            address: "Address",
            share: "Share Company",
            map: "Map",
        },
    }[language];

    // useEffect gọi API lấy thông tin công ty theo id trên URL.
    // Mỗi khi id thay đổi thì useEffect sẽ chạy lại.
    useEffect(() => {

        // Biến kiểm tra component còn tồn tại hay không.
        // Tránh cập nhật state khi component đã bị gỡ khỏi giao diện.
        let isMounted = true;

        // Bắt đầu quá trình tải dữ liệu.
        setLoading(true);

        // Gọi API lấy thông tin chi tiết công ty theo id.
        getCompanyById(id)
            .then((data) => {

                // Nếu component vẫn tồn tại thì lưu dữ liệu công ty vào state.
                if (isMounted) setCompany(data || null);
            })
            .catch((err) => {

                // Nếu API xảy ra lỗi thì hiển thị lỗi trong Console.
                console.error(err);

                // Nếu component vẫn tồn tại thì đặt company về null.
                if (isMounted) setCompany(null);
            })
            .finally(() => {

                // Dù thành công hay thất bại thì kết thúc trạng thái tải.
                if (isMounted) setLoading(false);
            });

        // Hàm cleanup chạy khi component bị gỡ hoặc id thay đổi.
        return () => {
            isMounted = false;
        };

    }, [id]);

    // Xác định ID công ty để sử dụng khi chuyển sang trang việc làm.
    // Ưu tiên company.id, nếu không có thì lấy company._id.
    // Nếu cả hai không có thì sử dụng id từ URL.
    const companyId = company?.id ?? company?._id ?? id;

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">

            {/* Header chung của website, nhận các hàm đăng nhập và đăng ký. */}
            <Header onLogin={onLogin} onRegister={onRegister} />

            <main className="flex-1 pb-12">

                {/* KIỂM TRA TRẠNG THÁI HIỂN THỊ DỮ LIỆU */}

                {loading ? (

                    // Trường hợp 1: Đang tải dữ liệu từ API.
                    <div className="py-24 text-center text-gray-500">
                        {t.loading}
                    </div>

                ) : !company ? (

                    // Trường hợp 2: Không tìm thấy thông tin công ty hoặc API bị lỗi.
                    <div className="py-24 text-center">
                        <p className="mb-4 text-gray-600">{t.notFound}</p>

                        {/* Nhấn nút để quay về trang chủ. */}
                        <button
                            onClick={() => navigate(ROUTES.HOME)}
                            className="rounded-lg bg-green-700 px-5 py-2.5 text-white font-medium hover:bg-green-800 cursor-pointer"
                        >
                            {t.backHome}
                        </button>
                    </div>

                ) : (

                    // Trường hợp 3: Đã tải thành công và có dữ liệu công ty.
                    <div className="mx-auto max-w-6xl px-4 pt-6">

                        {/* =====================================
                            HEADER CARD + BANNER XANH
                        ===================================== */}

                        <div className="mb-6 overflow-hidden rounded-xl bg-white shadow-sm border border-gray-100">

                            {/* Banner xanh dương phía trên thông tin công ty. */}
                            <div className="h-44 w-full bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-500" />

                            {/* Thanh thông tin chính của công ty. */}
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-6 pb-6 pt-3">
                                <div className="flex flex-col sm:flex-row sm:items-end gap-4">

                                    {/* Logo công ty được đặt đè lên banner.
                                        backgroundColor lấy từ dữ liệu API.
                                        Nếu không có logoColor thì sử dụng màu mặc định. */}
                                    <div
                                        style={{
                                            backgroundColor:
                                                company.logoColor || "#16a34a",
                                        }}
                                        className="-mt-14 flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white text-white text-2xl font-bold shadow-md"
                                    >
                                        {company.shortName}
                                    </div>

                                    {/* Hiển thị tên công ty. */}
                                    <div className="flex items-center gap-2 pb-1">
                                        <h1 className="text-xl md:text-2xl font-bold text-gray-800">
                                            {company.name}
                                        </h1>

                                        {/* Nếu công ty đã xác minh thì hiển thị dấu tích. */}
                                        {company.isVerified && (
                                            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yellow-400 text-xs text-white font-bold">
                                                ✓
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Nút Đang tuyển.
                                    Khi nhấn sẽ chuyển sang trang việc làm
                                    và truyền companyId để lọc việc làm của công ty này. */}
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(`${ROUTES.JOBS}?companyId=${companyId}`)
                                    }
                                    className="self-start md:self-center rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 transition cursor-pointer"
                                >
                                    {t.hiring} ({company.jobCount || 0})
                                </button>
                            </div>
                        </div>

                        {/* =====================================
                            NỘI DUNG CHÍNH 2 CỘT
                        ===================================== */}

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                            {/* CỘT TRÁI (chiếm 2/3 chiều rộng trên màn hình lớn). */}
                            <div className="lg:col-span-2 space-y-6">

                                {/* 1. THÔNG TIN CÔNG TY */}
                                <section className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                                    <h2 className="mb-5 text-lg font-bold text-gray-800">
                                        {t.companyInfo}
                                    </h2>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">

                                        {/* Component InfoItem dùng để hiển thị
                                            icon, tên thông tin và giá trị tương ứng. */}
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

                                        {/* Website được kiểm tra có phải đường dẫn HTTP
                                            hay HTTPS hay không để quyết định có tạo liên kết. */}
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

                                    {/* Hiển thị nội dung giới thiệu lấy từ API. */}
                                    <p className="text-sm leading-relaxed text-gray-600">
                                        {company.description}
                                    </p>
                                </section>

                                {/* 3. QUYỀN LỢI CÔNG VIỆC */}

                                {/* Kiểm tra benefits có phải mảng và có phần tử hay không.
                                    Nếu có thì mới hiển thị phần quyền lợi. */}
                                {Array.isArray(company.benefits) &&
                                    company.benefits.length > 0 && (
                                        <section className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                                            <h2 className="mb-4 text-lg font-bold text-gray-800">
                                                {t.benefits}
                                            </h2>

                                            <div className="flex flex-wrap gap-2.5">

                                                {/* map() duyệt qua từng quyền lợi
                                                    để hiển thị thành một thẻ riêng. */}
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

                            {/* CỘT PHẢI (chiếm 1/3 chiều rộng trên màn hình lớn). */}
                            <div className="space-y-6">

                                {/* 1. THÔNG TIN LIÊN HỆ */}
                                <section className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                                    <h2 className="mb-5 text-lg font-bold text-gray-800">
                                        {t.contactInfo}
                                    </h2>

                                    <div className="space-y-4">

                                        {/* Hiển thị người liên hệ của công ty. */}
                                        <InfoItem
                                            icon="🎧"
                                            label={t.contactPerson}
                                            value={company.contactName}
                                        />

                                        {/* Hiển thị địa chỉ công ty. */}
                                        <InfoItem
                                            icon="📍"
                                            label={t.address}
                                            value={company.address}
                                        />
                                    </div>

                                    {/* CHIA SẺ THÔNG TIN CÔNG TY QUA MẠNG XÃ HỘI */}
                                    <div className="mt-6 border-t border-gray-100 pt-4">
                                        <p className="mb-3 text-sm font-semibold text-gray-700">
                                            {t.share}
                                        </p>

                                        <div className="flex items-center gap-3">

                                            {/* Chia sẻ đường dẫn trang công ty lên Facebook.
                                                target="_blank" mở liên kết trong tab mới. */}
                                            <a
                                                href={`https://www.facebook.com/sharer/sharer.php?u=${window.location.href}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white text-xs font-bold hover:opacity-90"
                                            >
                                                f
                                            </a>

                                            {/* Chia sẻ đường dẫn lên X (Twitter). */}
                                            <a
                                                href={`https://twitter.com/intent/tweet?url=${window.location.href}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-white text-xs font-bold hover:opacity-90"
                                            >
                                                X
                                            </a>

                                            {/* Chia sẻ đường dẫn lên LinkedIn. */}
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

                                        {/* iframe nhúng bản đồ Google Maps.
                                            encodeURIComponent() mã hóa địa chỉ để đưa vào URL.
                                            Ưu tiên địa chỉ công ty, nếu không có thì dùng khu vực.
                                            loading="lazy" giúp trì hoãn tải bản đồ khi chưa cần thiết. */}
                                        <iframe
                                            title="Company Map"
                                            width="100%"
                                            height="220"
                                            loading="lazy"
                                            src={`https://maps.google.com/maps?q=${encodeURIComponent(
                                                company.address || company.location
                                            )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                                        />
                                    </div>
                                </section>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Footer chung của website. */}
            <Footer />
        </div>
    );
}

// =====================================================
// COMPONENT CON: InfoItem
// =====================================================

// Component dùng lại để hiển thị một thông tin gồm:
// - icon: Biểu tượng.
// - label: Tên thông tin.
// - value: Giá trị thông tin.
// - isLink: Xác định giá trị có phải đường dẫn liên kết hay không.
// Giúp tránh phải viết lại cùng một đoạn giao diện nhiều lần.
function InfoItem({ icon, label, value, isLink = false }) {
    return (
        <div className="flex items-start gap-3">

            {/* Hiển thị biểu tượng trong hình tròn. */}
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 text-sm">
                {icon}
            </div>

            <div>

                {/* Tên thông tin. */}
                <p className="text-xs text-gray-400">{label}</p>

                {/* Nếu isLink = true thì hiển thị thẻ a để mở liên kết.
                    Nếu isLink = false thì hiển thị văn bản thông thường. */}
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

                    // Nếu value không có dữ liệu thì hiển thị "Chưa cập nhật".
                    <p className="text-sm font-medium text-gray-800">
                        {value || "Chưa cập nhật"}
                    </p>
                )}
            </div>
        </div>
    );
}
