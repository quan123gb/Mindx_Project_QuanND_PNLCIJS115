// =====================================
// 1. DỮ LIỆU KHU VỰC (34 TỈNH, THÀNH PHỐ)
// =====================================
export const MEGA_MENU_LOCATIONS = [
    // Cột 1
    { label: "Việc Làm Tại Nhà", slug: "tai-nha", isWfh: true },
    { label: "Việc Làm TPHCM", slug: "tp-ho-chi-minh" },
    { label: "Việc Làm Hà Nội", slug: "ha-noi" },
    { label: "Việc Làm Đà Nẵng", slug: "da-nang" },
    { label: "Việc Làm Hải Phòng", slug: "hai-phong" },
    { label: "Việc Làm Cần Thơ", slug: "can-tho" },
    { label: "Việc Làm Huế", slug: "hue" },
    { label: "Việc Làm Đồng Nai", slug: "dong-nai" },
    { label: "Việc Làm Tây Ninh", slug: "tay-ninh" },
    { label: "Việc Làm Vĩnh Long", slug: "vinh-long" },
    { label: "Việc Làm Đồng Tháp", slug: "dong-thap" },
    { label: "Việc Làm An Giang", slug: "an-giang" },

    // Cột 2
    { label: "Việc Làm Cà Mau", slug: "ca-mau" },
    { label: "Việc Làm Khánh Hòa", slug: "khanh-hoa" },
    { label: "Việc Làm Lâm Đồng", slug: "lam-dong" },
    { label: "Việc Làm Đắk Lắk", slug: "dak-lak" },
    { label: "Việc Làm Gia Lai", slug: "gia-lai" },
    { label: "Việc Làm Quảng Ngãi", slug: "quang-ngai" },
    { label: "Việc Làm Quảng Trị", slug: "quang-tri" },
    { label: "Việc Làm Hà Tĩnh", slug: "ha-tinh" },
    { label: "Việc Làm Nghệ An", slug: "nghe-an" },
    { label: "Việc Làm Thanh Hóa", slug: "thanh-hoa" },
    { label: "Việc Làm Ninh Bình", slug: "ninh-binh" },
    { label: "Việc Làm Hưng Yên", slug: "hung-yen" },

    // Cột 3
    { label: "Việc Làm Bắc Ninh", slug: "bac-ninh" },
    { label: "Việc Làm Quảng Ninh", slug: "quang-ninh" },
    { label: "Việc Làm Phú Thọ", slug: "phu-tho" },
    { label: "Việc Làm Thái Nguyên", slug: "thai-nguyen" },
    { label: "Việc Làm Tuyên Quang", slug: "tuyen-quang" },
    { label: "Việc Làm Lào Cai", slug: "lao-cai" },
    { label: "Việc Làm Lạng Sơn", slug: "lang-son" },
    { label: "Việc Làm Cao Bằng", slug: "cao-bang" },
    { label: "Việc Làm Sơn La", slug: "son-la" },
    { label: "Việc Làm Điện Biên", slug: "dien-bien" },
    { label: "Việc Làm Lai Châu", slug: "lai-chau" }
];

export const POPULAR_LOCATIONS = [
    { label: "Việc làm tại TPHCM", name: "TP. Hồ Chí Minh", slug: "tp-ho-chi-minh" },
    { label: "Việc làm tại Hà Nội", name: "Hà Nội", slug: "ha-noi" },
    { label: "Việc làm tại Đà Nẵng", name: "Đà Nẵng", slug: "da-nang" },
    { label: "Việc làm tại Hải Phòng", name: "Hải Phòng", slug: "hai-phong" },
    { label: "Việc làm tại Cần Thơ", name: "Cần Thơ", slug: "can-tho" },
    { label: "Việc làm tại Huế", name: "Huế", slug: "hue" },
    { label: "Việc làm tại Đồng Nai", name: "Đồng Nai", slug: "dong-nai" },
    { label: "Việc làm tại Bắc Ninh", name: "Bắc Ninh", slug: "bac-ninh" },
    { label: "Việc làm tại Khánh Hòa", name: "Khánh Hòa", slug: "khanh-hoa" }
];

export const ALL_PROVINCES_BY_REGION = [
    {
        region: "Miền Bắc (15 tỉnh, thành phố)",
        provinces: [
            { name: "Hà Nội", slug: "ha-noi" },
            { name: "Hải Phòng", slug: "hai-phong" },
            { name: "Quảng Ninh", slug: "quang-ninh" },
            { name: "Bắc Ninh", slug: "bac-ninh" },
            { name: "Hưng Yên", slug: "hung-yen" },
            { name: "Ninh Bình", slug: "ninh-binh" },
            { name: "Phú Thọ", slug: "phu-tho" },
            { name: "Thái Nguyên", slug: "thai-nguyen" },
            { name: "Tuyên Quang", slug: "tuyen-quang" },
            { name: "Lào Cai", slug: "lao-cai" },
            { name: "Lạng Sơn", slug: "lang-son" },
            { name: "Cao Bằng", slug: "cao-bang" },
            { name: "Sơn La", slug: "son-la" },
            { name: "Điện Biên", slug: "dien-bien" },
            { name: "Lai Châu", slug: "lai-chau" }
        ]
    },
    {
        region: "Miền Trung & Tây Nguyên (11 tỉnh, thành phố)",
        provinces: [
            { name: "Đà Nẵng", slug: "da-nang" },
            { name: "Huế", slug: "hue" },
            { name: "Thanh Hóa", slug: "thanh-hoa" },
            { name: "Nghệ An", slug: "nghe-an" },
            { name: "Hà Tĩnh", slug: "ha-tinh" },
            { name: "Quảng Trị", slug: "quang-tri" },
            { name: "Quảng Ngãi", slug: "quang-ngai" },
            { name: "Gia Lai", slug: "gia-lai" },
            { name: "Đắk Lắk", slug: "dak-lak" },
            { name: "Khánh Hòa", slug: "khanh-hoa" },
            { name: "Lâm Đồng", slug: "lam-dong" }
        ]
    },
    {
        region: "Miền Nam (8 tỉnh, thành phố)",
        provinces: [
            { name: "TP. Hồ Chí Minh", slug: "tp-ho-chi-minh" },
            { name: "Đồng Nai", slug: "dong-nai" },
            { name: "Tây Ninh", slug: "tay-ninh" },
            { name: "Cần Thơ", slug: "can-tho" },
            { name: "Vĩnh Long", slug: "vinh-long" },
            { name: "Đồng Tháp", slug: "dong-thap" },
            { name: "An Giang", slug: "an-giang" },
            { name: "Cà Mau", slug: "ca-mau" }
        ]
    }
];

export const LOCATION_SELECT_OPTIONS = [
    { value: "", labelVi: "Tất cả khu vực", labelEn: "All locations" },
    ...ALL_PROVINCES_BY_REGION.flatMap((group) =>
        group.provinces.map((p) => ({
            value: p.slug,
            labelVi: p.name,
            labelEn: p.name
        }))
    )
];

// =====================================
// 2. DỮ LIỆU LĨNH VỰC (MEGA MENU + TRANG RIÊNG)
// =====================================
export const MEGA_MENU_INDUSTRIES = [
    { label: "IT - Phần Mềm", keyword: "Phần mềm" },
    { label: "Kế Toán - Kiểm Toán", keyword: "Kế toán" },
    { label: "Kinh Doanh - Bán Hàng", keyword: "Kinh doanh" },
    { label: "Marketing - Truyền Thông", keyword: "SEO" },
    { label: "Hành Chính - Nhân Sự", keyword: "Trợ lý" },
    { label: "Chăm Sóc Khách Hàng", keyword: "Chăm sóc" },
    { label: "Sản Xuất - Vận Hành", keyword: "Sản xuất" },
    { label: "Giáo Dục - Đào Tạo", keyword: "Đào tạo" },
    { label: "Kỹ Thuật - Cơ Khí", keyword: "Kỹ thuật" }
];

export const POPULAR_INDUSTRIES = [
    { label: "IT - Phần Mềm", keyword: "Phần mềm" },
    { label: "Kinh Doanh - Bán Hàng", keyword: "Kinh doanh" },
    { label: "Kế Toán - Kiểm Toán", keyword: "Kế toán" },
    { label: "Marketing - Digital", keyword: "SEO" },
    { label: "Hành Chính - Văn Phòng", keyword: "Trợ lý" },
    { label: "Chăm Sóc Khách Hàng", keyword: "Chăm sóc" },
    { label: "Kỹ Thuật - Công Nghệ", keyword: "Kỹ thuật" },
    { label: "Sản Xuất - Vận Hành", keyword: "Sản xuất" }
];

export const ALL_INDUSTRIES_BY_GROUP = [
    {
        group: "Công nghệ thông tin & Viễn thông",
        items: [
            { name: "IT - Phần Mềm", keyword: "Phần mềm" },
            { name: "Lập Trình Web & Mobile", keyword: "Fullstack" },
            { name: "Kiểm Thử Phần Mềm (QA/QC)", keyword: "Kiểm Tra Chất Lượng" },
            { name: "Hỗ Trợ Kỹ Thuật IT", keyword: "Hỗ trợ kỹ thuật" },
            { name: "Quản Trị Hệ Thống & Mạng", keyword: "Hệ thống" },
            { name: "Dữ Liệu & Trí Tuệ Nhân Tạo", keyword: "Dữ liệu" }
        ]
    },
    {
        group: "Kinh doanh, Marketing & Dịch vụ khách hàng",
        items: [
            { name: "Kinh Doanh - Bán Hàng", keyword: "Kinh doanh" },
            { name: "Marketing - Truyền Thông", keyword: "Marketing" },
            { name: "Digital Marketing & SEO", keyword: "SEO" },
            { name: "Chăm Sóc Khách Hàng", keyword: "Chăm sóc" },
            { name: "Thương Mại Điện Tử", keyword: "Thương mại" },
            { name: "Phát Triển Thị Trường", keyword: "Thị trường" }
        ]
    },
    {
        group: "Tài chính, Kế toán & Hành chính nhân sự",
        items: [
            { name: "Kế Toán - Kiểm Toán", keyword: "Kế toán" },
            { name: "Tài Chính - Ngân Hàng", keyword: "Tài chính" },
            { name: "Hành Chính - Văn Phòng", keyword: "Hành chính" },
            { name: "Trợ Lý - Thư Ký", keyword: "Trợ lý" },
            { name: "Nhân Sự - Tuyển Dụng", keyword: "Nhân sự" },
            { name: "Pháp Lý - Tuân Thủ", keyword: "Pháp lý" }
        ]
    },
    {
        group: "Kỹ thuật, Sản xuất & Chuỗi cung ứng",
        items: [
            { name: "Kỹ Thuật - Cơ Khí", keyword: "Kỹ thuật" },
            { name: "Sản Xuất - Vận Hành", keyword: "Sản xuất" },
            { name: "Điện - Điện Tử - Tự Động Hóa", keyword: "Điện" },
            { name: "Xây Dựng - Kiến Trúc", keyword: "Xây dựng" },
            { name: "Logistics - Xuất Nhập Khẩu", keyword: "Logistics" },
            { name: "Lao Động Phổ Thông", keyword: "Lao động phổ thông" }
        ]
    },
    {
        group: "Giáo dục, Thiết kế & Đời sống",
        items: [
            { name: "Giáo Dục - Đào Tạo", keyword: "Đào tạo" },
            { name: "Thiết Kế - Đồ Họa - UI/UX", keyword: "Thiết kế" },
            { name: "Y Tế - Chăm Sóc Sức Khỏe", keyword: "Y tế" },
            { name: "Du Lịch - Nhà Hàng - Khách Sạn", keyword: "Du lịch" },
            { name: "Báo Chí - Biên Tập Nội Dung", keyword: "Nội dung" },
            { name: "Bất Động Sản", keyword: "Bất động sản" }
        ]
    }
];

// =====================================
// 3. DỮ LIỆU KỸ NĂNG (MEGA MENU + TRANG RIÊNG)
// =====================================
export const MEGA_MENU_SKILLS = [
    { label: "Việc làm ReactJS", keyword: "ReactJS" },
    { label: "Việc làm NodeJS", keyword: "NodeJS" },
    { label: "Việc làm Tiếng Anh", keyword: "Tiếng Anh" },
    { label: "Việc làm Tin Học Văn Phòng", keyword: "Tin Học Văn Phòng" },
    { label: "Việc làm Kế Toán Misa", keyword: "Misa" },
    { label: "Việc làm Excel", keyword: "Excel" },
    { label: "Việc làm Hỗ Trợ Phần Mềm", keyword: "Hỗ Trợ Phần Mềm" },
    { label: "Việc làm Kiểm Tra Chất Lượng", keyword: "Kiểm Tra Chất Lượng" },
    { label: "Việc làm Giao Tiếp", keyword: "Giao Tiếp" }
];

export const POPULAR_SKILLS = [
    { label: "ReactJS", keyword: "ReactJS" },
    { label: "NodeJS", keyword: "NodeJS" },
    { label: "Tiếng Anh", keyword: "Tiếng Anh" },
    { label: "Tin Học Văn Phòng", keyword: "Tin Học Văn Phòng" },
    { label: "Excel", keyword: "Excel" },
    { label: "Kế Toán Misa", keyword: "Misa" },
    { label: "SEO Website", keyword: "SEO" },
    { label: "Giao Tiếp Khách Hàng", keyword: "Giao Tiếp" }
];

export const ALL_SKILLS_BY_GROUP = [
    {
        group: "Kỹ năng Lập trình & Công nghệ",
        items: [
            { name: "ReactJS", keyword: "ReactJS" },
            { name: "NodeJS", keyword: "NodeJS" },
            { name: "JavaScript / TypeScript", keyword: "JavaScript" },
            { name: "HTML / CSS / TailwindCSS", keyword: "HTML" },
            { name: "Java / Spring Boot", keyword: "Java" },
            { name: "Python", keyword: "Python" },
            { name: "SQL / Cơ Sở Dữ Liệu", keyword: "SQL" },
            { name: "Kiểm Thử Phần Mềm (Testing)", keyword: "Kiểm Tra Chất Lượng" }
        ]
    },
    {
        group: "Kỹ năng Tin học & Nghiệp vụ văn phòng",
        items: [
            { name: "Tin Học Văn Phòng", keyword: "Tin Học Văn Phòng" },
            { name: "Microsoft Excel", keyword: "Excel" },
            { name: "Microsoft Word & PowerPoint", keyword: "Word" },
            { name: "Phần Mềm Kế Toán Misa", keyword: "Misa" },
            { name: "Hỗ Trợ Phần Mềm", keyword: "Hỗ Trợ Phần Mềm" },
            { name: "Quản Lý Hồ Sơ & Hành Chính", keyword: "Hành chính" },
            { name: "Lập Báo Cáo Tài Chính", keyword: "Kế toán" },
            { name: "Nhập Liệu & Xử Lý Dữ Liệu", keyword: "Dữ liệu" }
        ]
    },
    {
        group: "Kỹ năng Marketing, Nội dung & Thiết kế",
        items: [
            { name: "SEO / Tối Ưu Công Cụ Tìm Kiếm", keyword: "SEO" },
            { name: "Quảng Cáo Số (Google / Facebook Ads)", keyword: "Ads" },
            { name: "Sáng Tạo Nội Dung (Content)", keyword: "Content" },
            { name: "Thiết Kế Đồ Họa (Photoshop / AI)", keyword: "Thiết kế" },
            { name: "Thiết Kế Giao Diện (Figma / UI-UX)", keyword: "Figma" },
            { name: "Chăm Sóc Fanpage & Truyền Thông", keyword: "Truyền thông" },
            { name: "Phân Tích Thị Trường", keyword: "Thị trường" },
            { name: "Tổ Chức Sự Kiện", keyword: "Sự kiện" }
        ]
    },
    {
        group: "Ngoại ngữ & Kỹ năng mềm",
        items: [
            { name: "Tiếng Anh", keyword: "Tiếng Anh" },
            { name: "Tiếng Nhật", keyword: "Tiếng Nhật" },
            { name: "Tiếng Trung", keyword: "Tiếng Trung" },
            { name: "Tiếng Hàn", keyword: "Tiếng Hàn" },
            { name: "Kỹ Năng Giao Tiếp", keyword: "Giao Tiếp" },
            { name: "Đàm Phán & Thuyết Phục", keyword: "Đàm phán" },
            { name: "Quản Lý Dự Án & Đội Nhóm", keyword: "Quản lý" },
            { name: "Tư Vấn & Chăm Sóc Khách Hàng", keyword: "Chăm sóc" }
        ]
    }
];
// =====================================
// 4. DỮ LIỆU MEGA-MENU CHO MỤC CÔNG TY
// =====================================
export const COMPANY_MEGA_MENU_LOCATIONS = ALL_PROVINCES_BY_REGION.flatMap((group) =>
    group.provinces.map((p) => ({
        label: `Công ty tại ${p.name === "TP. Hồ Chí Minh" ? "TPHCM" : p.name}`,
        slug: p.slug
    }))
);

export const COMPANY_MEGA_MENU_INDUSTRIES = [
    { label: "Công ty IT - Phần Mềm", keyword: "Phần mềm" },
    { label: "Công ty Kế Toán - Kiểm Toán", keyword: "Kế toán" },
    { label: "Công ty Kinh Doanh - Bán Hàng", keyword: "Kinh doanh" },
    { label: "Công ty Marketing - Truyền Thông", keyword: "Marketing" },
    { label: "Công ty Hành Chính - Nhân Sự", keyword: "Nhân sự" },
    { label: "Công ty Chăm Sóc Khách Hàng", keyword: "Chăm sóc" },
    { label: "Công ty Sản Xuất - Vận Hành", keyword: "Sản xuất" },
    { label: "Công ty Giáo Dục - Đào Tạo", keyword: "Đào tạo" },
    { label: "Công ty Kỹ Thuật - Cơ Khí", keyword: "Kỹ thuật" },
    { label: "Công ty Logistics - Vận Tải", keyword: "Logistics" },
    { label: "Công ty Xây Dựng - Bất Động Sản", keyword: "Xây dựng" },
    { label: "Công ty Thương Mại Điện Tử", keyword: "Thương mại" }
];