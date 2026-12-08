    import React, { useContext, useEffect, useRef, useState } from "react";
    import { Header, LanguageContext } from "@/components/layout/Header/Header";
    import { Footer } from "@/components/layout/Footer/Footer";
    import { getCurrentUser } from "@/services/authApi";
    import html2pdf from "html2pdf.js";

    // ==========================================
    // 1. KHAI BÁO CÁC BIẾN VÀ DỮ LIỆU BAN ĐẦU
    // ==========================================

    ``// Khóa dùng để lưu và lấy dữ liệu CV trong localStorage.``
    // Nhờ đó, người dùng có thể lưu bản nháp và sử dụng lại khi mở trang.
    const CV_STORAGE_KEY = "jobvn_cv_draft";

    // Danh sách các màu chủ đạo có sẵn cho CV.
    // Người dùng có thể chọn màu để thay đổi giao diện bản CV xem trước.
    const THEME_COLORS = [
        { name: "Xanh JobVN", value: "#15803d" },
        { name: "Cam JobVN", value: "#ea7c24" },
        { name: "Xanh dương", value: "#2563eb" },
        { name: "Xám than", value: "#1e293b" },
        { name: "Tím hiện đại", value: "#7c3aed" }
    ];

    // Hàm tạo dữ liệu CV ban đầu.
    // Thông tin họ tên, email, số điện thoại được lấy từ tài khoản đang đăng nhập
    // để người dùng không cần nhập lại những thông tin đã có.
    const getInitialCvData = (user) => ({
        template: "modern", // "modern" (2 cột) | "classic" (1 cột)
        themeColor: "#15803d",
        avatar: "",
        fullName: user?.fullName || user?.name || "",
        jobTitle: "",
        email: user?.email || "",
        phone: user?.phone || "",
        address: "",
        dob: "",
        portfolio: "",
        summary: "",

        // Danh sách kinh nghiệm làm việc.
        // Mỗi phần tử có id riêng để xác định khi cập nhật hoặc xóa.
        experiences: [
            {
                id: 1,
                role: "",
                company: "",
                period: "",
                description: ""
            }
        ],

        // Danh sách thông tin học vấn.
        educations: [
            {
                id: 1,
                school: "",
                major: "",
                period: "",
                gpa: ""
            }
        ],

        // Danh sách kỹ năng mặc định hiển thị trên CV.
        skills: ["Giao tiếp", "Làm việc nhóm", "Tin học văn phòng"],

        // Danh sách dự án hoặc chứng chỉ.
        projects: [
            {
                id: 1,
                name: "",
                role: "",
                period: "",
                description: ""
            }
        ]
    });

    // Dữ liệu CV mẫu để người dùng có thể điền nhanh.
    // Chức năng này giúp xem trước giao diện CV mà không cần tự nhập từng thông tin.
    const SAMPLE_CV_DATA = {
        template: "modern",
        themeColor: "#15803d",
        avatar: "",
        fullName: "Nguyễn Văn An",
        jobTitle: "Lập Trình Viên Frontend (ReactJS)",
        email: "nguyenvanan.dev@gmail.com",
        phone: "0912 345 678",
        address: "Quận 1, TP. Hồ Chí Minh",
        dob: "15/08/2001",
        portfolio: "github.com/nguyenvanan-dev",
        summary:
            "Lập trình viên Frontend với hơn 2 năm kinh nghiệm xây dựng giao diện web tối ưu hiệu năng bằng ReactJS và Tailwind CSS. Tư duy sản phẩm tốt, chú trọng trải nghiệm người dùng và khả năng phối hợp nhóm hiệu quả.",

        experiences: [
            {
                id: 1,
                role: "Frontend Developer",
                company: "Công Ty Cổ Phần Công Nghệ Số TechVN",
                period: "06/2024 - Hiện tại",
                description:
                    "- Phát triển và tối ưu giao diện hệ thống tuyển dụng trực tuyến với ReactJS, Tailwind CSS.\n- Tích hợp RESTful API, giảm 30% thời gian tải trang nhờ tối ưu render."
            },
            {
                id: 2,
                role: "Junior Web Developer",
                company: "Công Ty TNHH Giải Pháp Phần Mềm Nova",
                period: "01/2023 - 05/2024",
                description:
                    "- Xây dựng các trang Landing Page chuẩn Responsive trên cả Desktop và Mobile.\n- Phối hợp với đội ngũ UI/UX chuyển đổi thiết kế Figma thành mã nguồn sạch."
            }
        ],

        educations: [
            {
                id: 1,
                school: "Đại học Công Nghệ Thông Tin - ĐHQG TP.HCM",
                major: "Kỹ thuật Phần mềm",
                period: "2019 - 2023",
                gpa: "GPA: 3.45 / 4.0"
            }
        ],

        skills: ["ReactJS", "JavaScript (ES6+)", "Tailwind CSS", "RESTful API", "Git / GitHub", "Responsive Design"],

        projects: [
            {
                id: 1,
                name: "Nền tảng Tìm kiếm Việc làm JobVN",
                role: "Frontend Developer",
                period: "2026",
                description:
                    "Xây dựng cổng thông tin việc làm đa ngôn ngữ (Việt - Anh), tích hợp tìm kiếm theo khu vực, lĩnh vực và công cụ tạo CV trực tuyến."
            }
        ]
    };

    // ==========================================
    // 2. COMPONENT TRANG TẠO CV
    // ==========================================

    export function CreateCvPage({ onLogin, onRegister }) {

        // Lấy ngôn ngữ hiện tại từ LanguageContext.
        // Nếu chưa có ngôn ngữ được thiết lập thì mặc định sử dụng tiếng Việt.
        const context = useContext(LanguageContext);
        const language = context?.language || "vi";

        // Lấy thông tin người dùng hiện đang đăng nhập.
        const currentUser = getCurrentUser();

        // useRef dùng để tham chiếu đến input chọn ảnh đại diện.
        // Có thể gọi click() để mở cửa sổ chọn ảnh mà không cần hiển thị input file.
        const avatarInputRef = useRef(null);

        // State lưu toàn bộ thông tin CV mà người dùng đang nhập.
        // Khi component được khởi tạo:
        // - Kiểm tra localStorage có bản nháp đã lưu hay không.
        // - Nếu có thì lấy dữ liệu bản nháp để hiển thị.
        // - Nếu không có thì sử dụng dữ liệu mặc định từ tài khoản đăng nhập.
        const [cvData, setCvData] = useState(() => {
            try {
                const saved = localStorage.getItem(CV_STORAGE_KEY);

                // Chuyển dữ liệu JSON từ localStorage thành object JavaScript.
                if (saved) return JSON.parse(saved);
            } catch {
                // Bỏ qua nếu dữ liệu lưu tạm bị lỗi hoặc không hợp lệ.
            }

            // Khởi tạo CV mới nếu không tìm thấy bản nháp.
            return getInitialCvData(currentUser);
        });

        // State lưu nội dung kỹ năng đang được nhập ở ô thêm kỹ năng.
        const [newSkill, setNewSkill] = useState("");

        // State kiểm soát việc hiển thị thông báo lưu CV thành công.
        const [saveNotice, setSaveNotice] = useState(false);

        // ==========================================
        // 3. NỘI DUNG ĐA NGÔN NGỮ
        // ==========================================

        // Chọn bộ nội dung tương ứng với ngôn ngữ hiện tại.
        // Nếu language là "vi" thì hiển thị tiếng Việt.
        // Nếu language là "en" thì hiển thị tiếng Anh.
        const t = {
            vi: {
                pageTitle: "Tạo CV Trực Tuyến",
                pageSubtitle: "Thiết kế CV chuyên nghiệp, xem trước trực tiếp và tải về dưới dạng PDF",
                fillSample: "Điền dữ liệu mẫu",
                saveDraft: "Lưu bản nháp",
                savedSuccess: "Đã lưu CV!",
                resetBtn: "Làm mới",
                downloadPdf: "Tải PDF",
                printCv: "In CV",
                templateLabel: "Bố cục CV:",
                modernTpl: "Hiện đại (2 cột)",
                classicTpl: "Cổ điển (1 cột)",
                colorLabel: "Màu chủ đạo:",
                personalSection: "1. Thông tin cá nhân",
                uploadAvatar: "Tải ảnh đại diện",
                removeAvatar: "Xóa ảnh",
                fullName: "Họ và tên",
                jobTitle: "Vị trí ứng tuyển",
                email: "Email",
                phone: "Số điện thoại",
                dob: "Ngày sinh",
                address: "Địa chỉ",
                portfolio: "Website / GitHub / LinkedIn",
                summarySection: "2. Mục tiêu nghề nghiệp",
                summaryPlaceholder: "Tóm tắt ngắn gọn kinh nghiệm, thế mạnh và định hướng nghề nghiệp của bạn...",
                expSection: "3. Kinh nghiệm làm việc",
                rolePlaceholder: "Chức danh / Vị trí",
                companyPlaceholder: "Tên công ty",
                periodPlaceholder: "Thời gian (VD: 01/2024 - Hiện tại)",
                descPlaceholder: "Mô tả công việc và thành tích đạt được...",
                addExp: "+ Thêm kinh nghiệm",
                eduSection: "4. Học vấn",
                schoolPlaceholder: "Tên trường Đại học / Cao đẳng",
                majorPlaceholder: "Chuyên ngành",
                eduPeriodPlaceholder: "Niên khóa (VD: 2020 - 2024)",
                gpaPlaceholder: "Xếp loại / GPA (không bắt buộc)",
                addEdu: "+ Thêm học vấn",
                skillSection: "5. Kỹ năng chuyên môn",
                skillPlaceholder: "Nhập kỹ năng (VD: ReactJS) rồi nhấn Thêm...",
                addSkillBtn: "Thêm",
                projectSection: "6. Dự án / Chứng chỉ",
                projectNamePlaceholder: "Tên dự án hoặc chứng chỉ",
                projectRolePlaceholder: "Vai trò / Đơn vị cấp",
                addProject: "+ Thêm dự án",
                previewBadge: "Xem trước trực tiếp (Khổ A4)",
                // Nhãn hiển thị trên bản in CV
                cvContact: "LIÊN HỆ",
                cvSkills: "KỸ NĂNG",
                cvSummary: "MỤC TIÊU NGHỀ NGHIỆP",
                cvExperience: "KINH NGHIỆM LÀM VIỆC",
                cvEducation: "HỌC VẤN",
                cvProjects: "DỰ ÁN & CHỨNG CHỈ",
                defaultName: "HỌ VÀ TÊN CỦA BẠN",
                defaultRole: "Vị trí ứng tuyển"
            },

            en: {
                pageTitle: "Online CV Builder",
                pageSubtitle: "Create a professional resume with live preview and export to PDF",
                fillSample: "Fill Sample",
                saveDraft: "Save Draft",
                savedSuccess: "Saved!",
                resetBtn: "Reset",
                downloadPdf: "Download PDF",
                printCv: "Print CV",
                templateLabel: "Layout:",
                modernTpl: "Modern (2 Columns)",
                classicTpl: "Classic (1 Column)",
                colorLabel: "Theme Color:",
                personalSection: "1. Personal Information",
                uploadAvatar: "Upload Photo",
                removeAvatar: "Remove",
                fullName: "Full Name",
                jobTitle: "Target Position",
                email: "Email",
                phone: "Phone Number",
                dob: "Date of Birth",
                address: "Address",
                portfolio: "Website / GitHub / LinkedIn",
                summarySection: "2. Career Objective",
                summaryPlaceholder: "Briefly summarize your experience, strengths, and career goals...",
                expSection: "3. Work Experience",
                rolePlaceholder: "Job Title / Role",
                companyPlaceholder: "Company Name",
                periodPlaceholder: "Period (e.g., Jan 2024 - Present)",
                descPlaceholder: "Describe your responsibilities and achievements...",
                addExp: "+ Add Experience",
                eduSection: "4. Education",
                schoolPlaceholder: "University / College Name",
                majorPlaceholder: "Major / Degree",
                eduPeriodPlaceholder: "Period (e.g., 2020 - 2024)",
                gpaPlaceholder: "GPA / Honors (optional)",
                addEdu: "+ Add Education",
                skillSection: "5. Skills",
                skillPlaceholder: "Enter a skill (e.g., ReactJS) and click Add...",
                addSkillBtn: "Add",
                projectSection: "6. Projects / Certifications",
                projectNamePlaceholder: "Project or Certification Name",
                projectRolePlaceholder: "Role / Issuer",
                addProject: "+ Add Project",
                previewBadge: "Live Preview (A4 Format)",
                cvContact: "CONTACT",
                cvSkills: "SKILLS",
                cvSummary: "CAREER OBJECTIVE",
                cvExperience: "WORK EXPERIENCE",
                cvEducation: "EDUCATION",
                cvProjects: "PROJECTS & CERTIFICATIONS",
                defaultName: "YOUR FULL NAME",
                defaultRole: "Target Job Title"
            }
        }[language];

        // ==========================================
        // 4. TỰ ĐỘNG ẨN THÔNG BÁO LƯU CV
        // ==========================================

        // useEffect theo dõi sự thay đổi của saveNotice.
        // Khi saveNotice chuyển thành true, tạo bộ đếm 2.5 giây.
        // Sau 2.5 giây, thông báo lưu thành công sẽ tự động biến mất.
        // clearTimeout giúp hủy bộ đếm khi component bị rời khỏi trang
        // hoặc khi effect được chạy lại.
        useEffect(() => {
            if (!saveNotice) return;

            const timer = setTimeout(() => setSaveNotice(false), 2500);

            return () => clearTimeout(timer);
        }, [saveNotice]);

        // ==========================================
        // 5. CÁC HÀM XỬ LÝ VÀ CẬP NHẬT DỮ LIỆU CV
        // ==========================================

        // Hàm cập nhật một trường thông tin trong CV.
        // Ví dụ: họ tên, email, số điện thoại, màu sắc hoặc kiểu CV.
        // Sử dụng spread operator để giữ lại các thông tin khác,
        // chỉ thay đổi trường có tên trùng với field.
        const handleFieldChange = (field, value) => {
            setCvData((prev) => ({ ...prev, [field]: value }));
        };

        // Hàm tải ảnh đại diện lên CV.
        const handleAvatarUpload = (e) => {

            // Lấy file đầu tiên mà người dùng đã chọn.
            const file = e.target.files?.[0];

            // Nếu người dùng chưa chọn file thì dừng hàm.
            if (!file) return;

            // FileReader có nhiệm vụ đọc nội dung của file ảnh.
            const reader = new FileReader();

            // Khi đọc ảnh hoàn tất, lưu ảnh dưới dạng Data URL vào cvData.
            // Data URL có thể được sử dụng trực tiếp làm giá trị src của thẻ img.
            reader.onload = () => {
                handleFieldChange("avatar", reader.result);
            };

            // Đọc file ảnh và chuyển thành chuỗi Base64.
            // Nhờ đó ảnh có thể được hiển thị và lưu trong localStorage.
            reader.readAsDataURL(file);
        };

        // Hàm cập nhật thông tin của một phần tử trong các danh sách.
        // Được sử dụng chung cho kinh nghiệm, học vấn và dự án.
        //
        // section: tên danh sách cần cập nhật.
        // id: ID của phần tử cần sửa.
        // field: tên trường thông tin cần thay đổi.
        // value: giá trị mới của trường thông tin.
        const handleArrayItemChange = (section, id, field, value) => {
            setCvData((prev) => ({
                ...prev,

                // Duyệt qua danh sách được chỉ định.
                [section]: prev[section].map((item) =>

                    // Nếu ID trùng với phần tử cần sửa thì tạo object mới
                    // và cập nhật trường field bằng value.
                    // Các phần tử không liên quan được giữ nguyên.
                    item.id === id ? { ...item, [field]: value } : item
                )
            }));
        };

        // Hàm thêm một phần tử mới vào danh sách.
        // Có thể sử dụng để thêm kinh nghiệm, học vấn hoặc dự án.
        const handleAddArrayItem = (section, newItem) => {
            setCvData((prev) => ({
                ...prev,

                // Giữ các phần tử hiện có và thêm phần tử mới vào cuối danh sách.
                // Date.now() tạo ID dựa trên thời gian hiện tại
                // nhằm phân biệt từng phần tử trong danh sách.
                [section]: [...prev[section], { ...newItem, id: Date.now() }]
            }));
        };

        // Hàm xóa một phần tử trong danh sách.
        // Dựa vào section để xác định danh sách cần xóa
        // và id để xác định chính xác phần tử cần loại bỏ.
        const handleRemoveArrayItem = (section, id) => {
            setCvData((prev) => ({
                ...prev,

                // filter() tạo danh sách mới chỉ chứa những phần tử
                // có ID khác với ID được yêu cầu xóa.
                [section]: prev[section].filter((item) => item.id !== id)
            }));
        };

        // Hàm thêm kỹ năng mới vào CV.
        const handleAddSkill = (e) => {

            // Ngăn form tải lại trang khi người dùng nhấn nút Thêm.
            e.preventDefault();

            // Loại bỏ khoảng trắng thừa ở đầu và cuối nội dung nhập.
            const trimmed = newSkill.trim();

            // Nếu nội dung trống thì không thêm kỹ năng.
            if (!trimmed) return;

            // Kiểm tra kỹ năng đã tồn tại hay chưa.
            // Chỉ thêm nếu kỹ năng chưa có trong danh sách.
            if (!cvData.skills.includes(trimmed)) {
                setCvData((prev) => ({
                    ...prev,
                    skills: [...prev.skills, trimmed]
                }));
            }

            // Xóa nội dung trong ô nhập sau khi xử lý xong.
            setNewSkill("");
        };

        // Hàm xóa một kỹ năng khỏi danh sách.
        const handleRemoveSkill = (skillToRemove) => {
            setCvData((prev) => ({
                ...prev,

                // Tạo danh sách kỹ năng mới, loại bỏ kỹ năng được chọn xóa.
                skills: prev.skills.filter((s) => s !== skillToRemove)
            }));
        };

        // ==========================================
        // 6. CÁC CHỨC NĂNG LƯU, LÀM MỚI VÀ IN CV
        // ==========================================

        // Hàm lưu bản nháp CV vào localStorage.
        const handleSaveDraft = () => {

            // Chuyển object cvData thành chuỗi JSON để lưu trữ.
            // Toàn bộ thông tin CV hiện tại sẽ được lưu trên trình duyệt.
            localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(cvData));

            // Bật thông báo lưu thành công.
            // useEffect ở phía trên sẽ tự động tắt thông báo sau 2.5 giây.
            setSaveNotice(true);
        };

        // Hàm làm mới CV và xóa bản nháp đang lưu.
        const handleReset = () => {

            // Xóa dữ liệu CV đã lưu trong localStorage.
            localStorage.removeItem(CV_STORAGE_KEY);

            // Đưa toàn bộ thông tin CV về trạng thái mặc định.
            // Những thông tin có sẵn từ tài khoản đăng nhập vẫn được giữ lại.
            setCvData(getInitialCvData(currentUser));
        };

        // Hàm tải trực tiếp nội dung CV dưới dạng file PDF khổ A4.
        const handleDownloadPdf = async () => {
            const cvElement = document.getElementById("cv-print-area");

            // Kiểm tra khu vực CV trước khi xuất file.
            if (!cvElement) {
                alert("Không tìm thấy nội dung CV để tải xuống.");
                return;
            }

            // Tạo tên file từ họ tên người dùng.
            const fileName = `CV-${(cvData.fullName || "JobVN")
                .trim()
                .replace(/[^a-zA-Z0-9À-ỹ _-]/g, "")
                .replace(/\s+/g, "-")}.pdf`;

            // Cấu hình xuất PDF đúng một trang A4 dọc.
            const options = {
                margin: 0,
                filename: fileName,
                image: { type: "jpeg", quality: 0.98 },
                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: "#ffffff",
                    windowWidth: 794,
                    windowHeight: 1123,
                    onclone: (clonedDocument) => {
                        const clonedCv = clonedDocument.getElementById("cv-print-area");

                        if (clonedCv) {
                            // 794 x 1123 px tương ứng gần đúng kích thước A4 ở 96 DPI.
                            clonedCv.style.width = "794px";
                            clonedCv.style.height = "1123px";
                            clonedCv.style.minHeight = "1123px";
                            clonedCv.style.maxHeight = "1123px";
                            clonedCv.style.margin = "0";
                            clonedCv.style.border = "0";
                            clonedCv.style.borderRadius = "0";
                            clonedCv.style.boxShadow = "none";
                            clonedCv.style.overflow = "hidden";

                            // Giữ bố cục bên trong nằm gọn trong một trang A4.
                            const cvContent = clonedCv.firstElementChild;
                            if (cvContent) {
                                cvContent.style.height = "1123px";
                                cvContent.style.minHeight = "1123px";
                                cvContent.style.maxHeight = "1123px";
                                cvContent.style.overflow = "hidden";
                            }
                        }
                    }
                },
                jsPDF: {
                    unit: "mm",
                    format: "a4",
                    orientation: "portrait"
                },
                pagebreak: { mode: ["avoid-all", "css", "legacy"] }
            };

            try {
                await html2pdf().set(options).from(cvElement).save();
            } catch (error) {
                console.error("Lỗi khi xuất CV PDF:", error);
                alert("Không thể tải CV PDF. Vui lòng thử lại.");
            }
        };

        // Hàm mở hộp thoại in CV bằng máy in.
        const handlePrintCv = () => {
            window.print();
        };

        // ==========================================
        // 7. LỌC DỮ LIỆU CÓ NỘI DUNG ĐỂ HIỂN THỊ
        // ==========================================

        // Chỉ lấy những kinh nghiệm đã có ít nhất một thông tin.
        // Tránh hiển thị các mục kinh nghiệm còn để trống trên CV.
        const filledExperiences = cvData.experiences.filter(
            (exp) => exp.role.trim() || exp.company.trim() || exp.description.trim()
        );

        // Chỉ lấy những mục học vấn đã có tên trường hoặc chuyên ngành.
        const filledEducations = cvData.educations.filter(
            (edu) => edu.school.trim() || edu.major.trim()
        );

        // Chỉ lấy những dự án đã có tên hoặc mô tả.
        const filledProjects = cvData.projects.filter(
            (proj) => proj.name.trim() || proj.description.trim()
        );

        // ==========================================
        // 8. GIAO DIỆN TRANG TẠO CV
        // ==========================================

        return (
            <div className="min-h-screen flex flex-col bg-[#f8fafc]">

                {/* CSS riêng cho chế độ in và xuất PDF đúng một trang A4. */}
                <style>{`
                    @page {
                        size: A4 portrait;
                        margin: 0;
                    }

                    @media print {
                        html,
                        body {
                            width: 210mm !important;
                            height: 297mm !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            overflow: hidden !important;
                            background: #ffffff !important;
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                        }

                        body * {
                            visibility: hidden !important;
                        }

                        #cv-print-area,
                        #cv-print-area * {
                            visibility: visible !important;
                        }

                        #cv-print-area {
                            position: absolute !important;
                            left: 0 !important;
                            top: 0 !important;
                            width: 210mm !important;
                            height: 297mm !important;
                            min-height: 297mm !important;
                            max-height: 297mm !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            border: 0 !important;
                            border-radius: 0 !important;
                            box-shadow: none !important;
                            overflow: hidden !important;
                            page-break-after: avoid !important;
                            break-after: avoid-page !important;
                            page-break-inside: avoid !important;
                            break-inside: avoid-page !important;
                        }

                        #cv-print-area > div {
                            min-height: 297mm !important;
                            max-height: 297mm !important;
                            height: 297mm !important;
                            overflow: hidden !important;
                        }

                        #cv-print-area img {
                            print-color-adjust: exact !important;
                            -webkit-print-color-adjust: exact !important;
                        }

                        .no-print {
                            display: none !important;
                        }
                    }
                `}</style>

                {/* Header không hiển thị khi in CV hoặc lưu PDF. */}
                <div className="no-print">
                    <Header onLogin={onLogin} onRegister={onRegister} />
                </div>

                <main className="flex-1 pt-8 pb-16">
                    <div className="max-w-[1440px] mx-auto px-4 sm:px-6">

                        {/* ==========================================
                            8.1. THANH CÔNG CỤ ĐIỀU KHIỂN TRÊN CÙNG
                        ========================================== */}

                        <div className="no-print bg-white rounded-2xl border border-gray-200 p-5 md:p-6 mb-6 shadow-xs">

                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-gray-100">

                                {/* Tiêu đề và mô tả chức năng tạo CV. */}
                                <div>
                                    <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                                        {t.pageTitle}
                                    </h1>

                                    <p className="text-sm text-gray-500 mt-1">
                                        {t.pageSubtitle}
                                    </p>
                                </div>

                                {/* Các nút thao tác nhanh với CV. */}
                                <div className="flex flex-wrap items-center gap-2.5">

                                    {/* Nút điền nhanh dữ liệu CV mẫu.
                                        Khi nhấn sẽ thay thế dữ liệu hiện tại bằng dữ liệu mẫu. */}
                                    <button
                                        type="button"
                                        onClick={() => setCvData(SAMPLE_CV_DATA)}
                                        className="px-3.5 py-2 text-xs md:text-sm font-medium rounded-xl border border-gray-200 text-slate-700 hover:border-[#ea7c24] hover:text-[#ea7c24] transition-colors cursor-pointer"
                                    >
                                        {t.fillSample}
                                    </button>

                                    {/* Nút lưu bản nháp bằng hàm handleSaveDraft. */}
                                    <button
                                        type="button"
                                        onClick={handleSaveDraft}
                                        className="px-3.5 py-2 text-xs md:text-sm font-medium rounded-xl border border-green-600 text-green-700 hover:bg-green-50 transition-colors cursor-pointer"
                                    >
                                        {/* Thay đổi nội dung nút khi lưu thành công. */}
                                        {saveNotice ? `✓ ${t.savedSuccess}` : t.saveDraft}
                                    </button>

                                    {/* Nút xóa bản nháp và đưa CV về dữ liệu mặc định. */}
                                    <button
                                        type="button"
                                        onClick={handleReset}
                                        className="px-3.5 py-2 text-xs md:text-sm font-medium rounded-xl bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors cursor-pointer"
                                    >
                                        {t.resetBtn}
                                    </button>

                                    {/* Nút tải CV dưới dạng PDF. */}
                                    <button
                                        type="button"
                                        onClick={handleDownloadPdf}
                                        className="px-4 py-2 text-xs md:text-sm font-semibold rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white transition-colors cursor-pointer shadow-xs"
                                    >
                                        {t.downloadPdf}
                                    </button>

                                    {/* Nút in CV bằng máy in. */}
                                    <button
                                        type="button"
                                        onClick={handlePrintCv}
                                        className="px-4 py-2 text-xs md:text-sm font-semibold rounded-xl bg-[#15803d] hover:bg-green-700 text-white transition-colors cursor-pointer shadow-xs"
                                    >
                                        {t.printCv}
                                    </button>
                                </div>
                            </div>

                            {/* ==========================================
                                8.2. CHỌN BỐ CỤC VÀ MÀU SẮC CV
                            ========================================== */}

                            <div className="flex flex-wrap items-center justify-between gap-4 pt-4">

                                {/* Chọn mẫu CV hiện đại hoặc cổ điển. */}
                                <div className="flex items-center gap-2.5">
                                    <span className="text-xs font-semibold text-gray-600">
                                        {t.templateLabel}
                                    </span>

                                    {/* Khi nhấn nút, cập nhật template thành modern.
                                        Giao diện CV sẽ chuyển sang bố cục hai cột. */}
                                    <button
                                        type="button"
                                        onClick={() => handleFieldChange("template", "modern")}
                                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                                            cvData.template === "modern"
                                                ? "border-[#ea7c24] bg-orange-50 text-[#ea7c24]"
                                                : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                        }`}
                                    >
                                        {t.modernTpl}
                                    </button>

                                    {/* Khi nhấn nút, cập nhật template thành classic.
                                        Giao diện CV sẽ chuyển sang bố cục một cột. */}
                                    <button
                                        type="button"
                                        onClick={() => handleFieldChange("template", "classic")}
                                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                                            cvData.template === "classic"
                                                ? "border-[#ea7c24] bg-orange-50 text-[#ea7c24]"
                                                : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                        }`}
                                    >
                                        {t.classicTpl}
                                    </button>
                                </div>

                                {/* Chọn màu chủ đạo cho bản CV. */}
                                <div className="flex items-center gap-2.5">
                                    <span className="text-xs font-semibold text-gray-600">
                                        {t.colorLabel}
                                    </span>

                                    <div className="flex items-center gap-2">

                                        {/* Duyệt danh sách THEME_COLORS để tạo các nút chọn màu.
                                            Khi nhấn vào một màu, cập nhật themeColor trong cvData.
                                            Màu được áp dụng trực tiếp lên bản CV xem trước. */}
                                        {THEME_COLORS.map((color) => (
                                            <button
                                                key={color.value}
                                                type="button"
                                                title={color.name}
                                                onClick={() => handleFieldChange("themeColor", color.value)}
                                                style={{ backgroundColor: color.value }}
                                                className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                                                    cvData.themeColor === color.value
                                                        ? "scale-115 ring-2 ring-offset-2 ring-slate-400"
                                                        : "opacity-80 hover:opacity-100"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ==========================================
                            8.3. KHU VỰC CHÍNH:
                            FORM NHẬP LIỆU (TRÁI) VÀ XEM TRƯỚC CV (PHẢI)
                        ========================================== */}

                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">

                            {/* ==========================================
                                CỘT TRÁI: FORM NHẬP THÔNG TIN CV
                            ========================================== */}

                            <div className="no-print xl:col-span-5 space-y-5">

                                {/* ==========================================
                                    8.3.1. THÔNG TIN CÁ NHÂN
                                ========================================== */}

                                <section className="bg-white rounded-2xl border border-gray-200 p-5 md:p-6 space-y-4">

                                    <h2 className="text-base font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                                        {t.personalSection}
                                    </h2>

                                    {/* Khu vực tải và hiển thị ảnh đại diện. */}
                                    <div className="flex items-center gap-4">

                                        {/* Nếu đã có ảnh thì hiển thị ảnh.
                                            Nếu chưa có ảnh thì hiển thị biểu tượng mặc định. */}
                                        <div className="w-16 h-16 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                                            {cvData.avatar ? (
                                                <img
                                                    src={cvData.avatar}
                                                    alt="Avatar"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <svg className="w-7 h-7 text-gray-400" viewBox="0 0 24 24" fill="currentColor">
                                                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                                                </svg>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2">

                                            {/* Input chọn file ảnh.
                                                Input được ẩn đi và được điều khiển thông qua useRef. */}
                                            <input
                                                ref={avatarInputRef}
                                                type="file"
                                                accept="image/*"
                                                onChange={handleAvatarUpload}
                                                className="hidden"
                                            />

                                            {/* Khi nhấn nút, gọi click() trên input file
                                                để mở cửa sổ chọn ảnh của thiết bị. */}
                                            <button
                                                type="button"
                                                onClick={() => avatarInputRef.current?.click()}
                                                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#ea7c24] text-[#ea7c24] hover:bg-orange-50 cursor-pointer"
                                            >
                                                {t.uploadAvatar}
                                            </button>

                                            {/* Chỉ hiển thị nút xóa ảnh khi CV đã có ảnh đại diện.
                                                Khi nhấn, cập nhật avatar thành chuỗi rỗng. */}
                                            {cvData.avatar && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleFieldChange("avatar", "")}
                                                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                                                >
                                                    {t.removeAvatar}
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Các trường nhập thông tin cá nhân.
                                        Mỗi input được liên kết với cvData thông qua value.
                                        onChange gọi handleFieldChange để cập nhật dữ liệu khi người dùng nhập. */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">

                                        {/* Nhập họ và tên. */}
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                                                {t.fullName}
                                            </label>
                                            <input
                                                type="text"
                                                value={cvData.fullName}
                                                onChange={(e) => handleFieldChange("fullName", e.target.value)}
                                                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>

                                        {/* Nhập vị trí ứng tuyển. */}
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                                                {t.jobTitle}
                                            </label>
                                            <input
                                                type="text"
                                                value={cvData.jobTitle}
                                                onChange={(e) => handleFieldChange("jobTitle", e.target.value)}
                                                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>

                                        {/* Nhập địa chỉ email. */}
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                                                {t.email}
                                            </label>
                                            <input
                                                type="email"
                                                value={cvData.email}
                                                onChange={(e) => handleFieldChange("email", e.target.value)}
                                                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>

                                        {/* Nhập số điện thoại. */}
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                                                {t.phone}
                                            </label>
                                            <input
                                                type="text"
                                                value={cvData.phone}
                                                onChange={(e) => handleFieldChange("phone", e.target.value)}
                                                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>

                                        {/* Nhập ngày sinh. */}
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                                                {t.dob}
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="01/01/2000"
                                                value={cvData.dob}
                                                onChange={(e) => handleFieldChange("dob", e.target.value)}
                                                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>

                                        {/* Nhập địa chỉ nơi ở. */}
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                                                {t.address}
                                            </label>
                                            <input
                                                type="text"
                                                value={cvData.address}
                                                onChange={(e) => handleFieldChange("address", e.target.value)}
                                                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>

                                        {/* Nhập đường dẫn Website, GitHub hoặc LinkedIn. */}
                                        <div className="sm:col-span-2">
                                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                                                {t.portfolio}
                                            </label>
                                            <input
                                                type="text"
                                                value={cvData.portfolio}
                                                onChange={(e) => handleFieldChange("portfolio", e.target.value)}
                                                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>
                                    </div>
                                </section>

                                {/* ==========================================
                                    8.3.2. MỤC TIÊU NGHỀ NGHIỆP
                                ========================================== */}

                                <section className="bg-white rounded-2xl border border-gray-200 p-5 md:p-6 space-y-3">

                                    <h2 className="text-base font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                                        {t.summarySection}
                                    </h2>

                                    {/* Nhập nội dung mục tiêu nghề nghiệp.
                                        Dữ liệu được cập nhật vào trường summary trong cvData. */}
                                    <textarea
                                        rows={3}
                                        value={cvData.summary}
                                        onChange={(e) => handleFieldChange("summary", e.target.value)}
                                        placeholder={t.summaryPlaceholder}
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                    />
                                </section>

                                {/* ==========================================
                                    8.3.3. KINH NGHIỆM LÀM VIỆC
                                ========================================== */}

                                <section className="bg-white rounded-2xl border border-gray-200 p-5 md:p-6 space-y-4">

                                    <div className="flex items-center justify-between">
                                        <h2 className="text-base font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                                            {t.expSection}
                                        </h2>

                                        {/* Thêm kinh nghiệm mới.
                                            Gọi handleAddArrayItem để thêm một object rỗng
                                            vào danh sách experiences. */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleAddArrayItem("experiences", {
                                                    role: "",
                                                    company: "",
                                                    period: "",
                                                    description: ""
                                                })
                                            }
                                            className="text-xs font-semibold text-[#ea7c24] hover:underline cursor-pointer"
                                        >
                                            {t.addExp}
                                        </button>
                                    </div>

                                    <div className="space-y-4">

                                        {/* Duyệt danh sách experiences để tạo các ô nhập liệu.
                                            Mỗi kinh nghiệm được nhận diện bằng exp.id. */}
                                        {cvData.experiences.map((exp) => (
                                            <div
                                                key={exp.id}
                                                className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5 relative"
                                            >

                                                {/* Chỉ hiển thị nút xóa khi có nhiều hơn một mục kinh nghiệm.
                                                    Khi nhấn sẽ xóa phần tử có ID tương ứng. */}
                                                {cvData.experiences.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveArrayItem("experiences", exp.id)}
                                                        className="absolute top-2.5 right-2.5 text-xs text-red-500 hover:text-red-700 font-bold cursor-pointer"
                                                    >
                                                        ✕
                                                    </button>
                                                )}

                                                {/* Nhập chức danh hoặc vị trí công việc. */}
                                                <input
                                                    type="text"
                                                    placeholder={t.rolePlaceholder}
                                                    value={exp.role}
                                                    onChange={(e) =>
                                                        handleArrayItemChange("experiences", exp.id, "role", e.target.value)
                                                    }
                                                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                />

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">

                                                    {/* Nhập tên công ty. */}
                                                    <input
                                                        type="text"
                                                        placeholder={t.companyPlaceholder}
                                                        value={exp.company}
                                                        onChange={(e) =>
                                                            handleArrayItemChange("experiences", exp.id, "company", e.target.value)
                                                        }
                                                        className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                    />

                                                    {/* Nhập khoảng thời gian làm việc. */}
                                                    <input
                                                        type="text"
                                                        placeholder={t.periodPlaceholder}
                                                        value={exp.period}
                                                        onChange={(e) =>
                                                            handleArrayItemChange("experiences", exp.id, "period", e.target.value)
                                                        }
                                                        className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                    />
                                                </div>

                                                {/* Nhập mô tả công việc và thành tích.
                                                    Khi thay đổi nội dung, cập nhật trường description
                                                    của kinh nghiệm tương ứng. */}
                                                <textarea
                                                    rows={3}
                                                    placeholder={t.descPlaceholder}
                                                    value={exp.description}
                                                    onChange={(e) =>
                                                        handleArrayItemChange("experiences", exp.id, "description", e.target.value)
                                                    }
                                                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                {/* ==========================================
                                    8.3.4. HỌC VẤN
                                ========================================== */}

                                <section className="bg-white rounded-2xl border border-gray-200 p-5 md:p-6 space-y-4">

                                    <div className="flex items-center justify-between">
                                        <h2 className="text-base font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                                            {t.eduSection}
                                        </h2>

                                        {/* Thêm mục học vấn mới vào danh sách educations. */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleAddArrayItem("educations", {
                                                    school: "",
                                                    major: "",
                                                    period: "",
                                                    gpa: ""
                                                })
                                            }
                                            className="text-xs font-semibold text-[#ea7c24] hover:underline cursor-pointer"
                                        >
                                            {t.addEdu}
                                        </button>
                                    </div>

                                    <div className="space-y-4">

                                        {/* Duyệt danh sách educations để tạo các mục học vấn. */}
                                        {cvData.educations.map((edu) => (
                                            <div
                                                key={edu.id}
                                                className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5 relative"
                                            >

                                                {/* Chỉ cho phép xóa khi danh sách có nhiều hơn một mục. */}
                                                {cvData.educations.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveArrayItem("educations", edu.id)}
                                                        className="absolute top-2.5 right-2.5 text-xs text-red-500 hover:text-red-700 font-bold cursor-pointer"
                                                    >
                                                        ✕
                                                    </button>
                                                )}

                                                {/* Nhập tên trường học. */}
                                                <input
                                                    type="text"
                                                    placeholder={t.schoolPlaceholder}
                                                    value={edu.school}
                                                    onChange={(e) =>
                                                        handleArrayItemChange("educations", edu.id, "school", e.target.value)
                                                    }
                                                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                />

                                                {/* Nhập chuyên ngành hoặc bằng cấp. */}
                                                <input
                                                    type="text"
                                                    placeholder={t.majorPlaceholder}
                                                    value={edu.major}
                                                    onChange={(e) =>
                                                        handleArrayItemChange("educations", edu.id, "major", e.target.value)
                                                    }
                                                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                />

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">

                                                    {/* Nhập niên khóa học. */}
                                                    <input
                                                        type="text"
                                                        placeholder={t.eduPeriodPlaceholder}
                                                        value={edu.period}
                                                        onChange={(e) =>
                                                            handleArrayItemChange("educations", edu.id, "period", e.target.value)
                                                        }
                                                        className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                    />

                                                    {/* Nhập điểm GPA hoặc xếp loại tốt nghiệp. */}
                                                    <input
                                                        type="text"
                                                        placeholder={t.gpaPlaceholder}
                                                        value={edu.gpa}
                                                        onChange={(e) =>
                                                            handleArrayItemChange("educations", edu.id, "gpa", e.target.value)
                                                        }
                                                        className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                {/* ==========================================
                                    8.3.5. KỸ NĂNG
                                ========================================== */}

                                <section className="bg-white rounded-2xl border border-gray-200 p-5 md:p-6 space-y-3">

                                    <h2 className="text-base font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                                        {t.skillSection}
                                    </h2>

                                    {/* Form nhập kỹ năng mới.
                                        onSubmit gọi handleAddSkill khi người dùng nhấn nút Thêm
                                        hoặc nhấn Enter trong ô nhập. */}
                                    <form onSubmit={handleAddSkill} className="flex gap-2">

                                        <input
                                            type="text"
                                            placeholder={t.skillPlaceholder}
                                            value={newSkill}

                                            // Cập nhật nội dung kỹ năng đang nhập.
                                            onChange={(e) => setNewSkill(e.target.value)}

                                            className="flex-1 px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                        />

                                        <button
                                            type="submit"
                                            className="px-4 py-2 text-sm font-semibold rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white cursor-pointer"
                                        >
                                            {t.addSkillBtn}
                                        </button>
                                    </form>

                                    {/* Hiển thị toàn bộ kỹ năng đã thêm.
                                        Mỗi kỹ năng có một nút × để xóa khỏi danh sách. */}
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {cvData.skills.map((skill) => (
                                            <span
                                                key={skill}
                                                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full bg-orange-50 text-[#ea7c24] border border-orange-200"
                                            >
                                                <span>{skill}</span>

                                                {/* Xóa kỹ năng tương ứng khỏi cvData.skills. */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveSkill(skill)}
                                                    className="hover:text-red-600 font-bold cursor-pointer"
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                </section>

                                {/* ==========================================
                                    8.3.6. DỰ ÁN / CHỨNG CHỈ
                                ========================================== */}

                                <section className="bg-white rounded-2xl border border-gray-200 p-5 md:p-6 space-y-4">

                                    <div className="flex items-center justify-between">
                                        <h2 className="text-base font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                                            {t.projectSection}
                                        </h2>

                                        {/* Thêm dự án hoặc chứng chỉ mới vào danh sách projects. */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleAddArrayItem("projects", {
                                                    name: "",
                                                    role: "",
                                                    period: "",
                                                    description: ""
                                                })
                                            }
                                            className="text-xs font-semibold text-[#ea7c24] hover:underline cursor-pointer"
                                        >
                                            {t.addProject}
                                        </button>
                                    </div>

                                    <div className="space-y-4">

                                        {/* Duyệt danh sách projects để hiển thị các dự án đã nhập. */}
                                        {cvData.projects.map((proj) => (
                                            <div
                                                key={proj.id}
                                                className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5 relative"
                                            >

                                                {/* Chỉ hiển thị nút xóa khi có nhiều hơn một dự án. */}
                                                {cvData.projects.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveArrayItem("projects", proj.id)}
                                                        className="absolute top-2.5 right-2.5 text-xs text-red-500 hover:text-red-700 font-bold cursor-pointer"
                                                    >
                                                        ✕
                                                    </button>
                                                )}

                                                {/* Nhập tên dự án hoặc chứng chỉ. */}
                                                <input
                                                    type="text"
                                                    placeholder={t.projectNamePlaceholder}
                                                    value={proj.name}
                                                    onChange={(e) =>
                                                        handleArrayItemChange("projects", proj.id, "name", e.target.value)
                                                    }
                                                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                />

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">

                                                    {/* Nhập vai trò trong dự án hoặc đơn vị cấp chứng chỉ. */}
                                                    <input
                                                        type="text"
                                                        placeholder={t.projectRolePlaceholder}
                                                        value={proj.role}
                                                        onChange={(e) =>
                                                            handleArrayItemChange("projects", proj.id, "role", e.target.value)
                                                        }
                                                        className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                    />

                                                    {/* Nhập thời gian thực hiện dự án hoặc nhận chứng chỉ. */}
                                                    <input
                                                        type="text"
                                                        placeholder="2026"
                                                        value={proj.period}
                                                        onChange={(e) =>
                                                            handleArrayItemChange("projects", proj.id, "period", e.target.value)
                                                        }
                                                        className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                    />
                                                </div>

                                                {/* Nhập mô tả chi tiết về dự án hoặc chứng chỉ. */}
                                                <textarea
                                                    rows={2}
                                                    placeholder={t.descPlaceholder}
                                                    value={proj.description}
                                                    onChange={(e) =>
                                                        handleArrayItemChange("projects", proj.id, "description", e.target.value)
                                                    }
                                                    className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-[#ea7c24]"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            </div>

                            {/* ==========================================
                                CỘT PHẢI: XEM TRƯỚC CV KHỔ A4
                            ========================================== */}

                            <div className="xl:col-span-7 xl:sticky xl:top-24">

                                {/* Tiêu đề khu vực xem trước.
                                    no-print giúp phần tiêu đề không xuất hiện khi in PDF. */}
                                <div className="no-print flex items-center justify-between mb-2.5 px-1">
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {t.previewBadge}
                                    </span>
                                </div>

                                {/* ==========================================
                                    8.4. KHUNG HIỂN THỊ BẢN CV
                                ========================================== */}

                                <div
                                    id="cv-print-area"
                                    className="bg-white rounded-2xl border border-gray-200 shadow-md overflow-hidden min-h-[1040px]"
                                >

                                    {/* Kiểm tra template để quyết định bố cục CV.
                                        Nếu template là modern thì hiển thị CV hai cột.
                                        Nếu không thì hiển thị CV classic một cột. */}
                                    {cvData.template === "modern" ? (

                                        /* =====================================
                                        MẪU 1: HIỆN ĐẠI (2 CỘT)
                                        ===================================== */

                                        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[1040px]">

                                            {/* =====================================
                                            CỘT TRÁI: THÔNG TIN CƠ BẢN
                                            ===================================== */}

                                            <div
                                                style={{ backgroundColor: cvData.themeColor }}
                                                className="md:col-span-4 text-white p-6 md:p-7 space-y-6"
                                            >

                                                {/* Hiển thị ảnh đại diện, họ tên và vị trí ứng tuyển. */}
                                                <div className="text-center">

                                                    {/* Chỉ hiển thị ảnh nếu người dùng đã tải ảnh lên. */}
                                                    {cvData.avatar && (
                                                        <img
                                                            src={cvData.avatar}
                                                            alt={cvData.fullName}
                                                            className="w-28 h-28 rounded-full object-cover mx-auto mb-4 border-4 border-white/30"
                                                        />
                                                    )}

                                                    {/* Nếu chưa nhập họ tên thì hiển thị nội dung mặc định. */}
                                                    <h2 className="text-xl font-extrabold uppercase tracking-wide leading-snug">
                                                        {cvData.fullName || t.defaultName}
                                                    </h2>

                                                    {/* Nếu chưa nhập vị trí ứng tuyển thì hiển thị nội dung mặc định. */}
                                                    <p className="text-xs uppercase tracking-widest text-white/90 mt-1.5 font-medium">
                                                        {cvData.jobTitle || t.defaultRole}
                                                    </p>
                                                </div>

                                                {/* =====================================
                                                THÔNG TIN LIÊN HỆ
                                                ===================================== */}

                                                <div className="pt-4 border-t border-white/20 space-y-2.5 text-xs">
                                                    <h3 className="font-bold tracking-wider uppercase text-white/80">
                                                        {t.cvContact}
                                                    </h3>

                                                    {/* Chỉ hiển thị những thông tin người dùng đã nhập. */}
                                                    {cvData.phone && <p>📞 {cvData.phone}</p>}
                                                    {cvData.email && <p className="break-all">✉️ {cvData.email}</p>}
                                                    {cvData.dob && <p>🎂 {cvData.dob}</p>}
                                                    {cvData.address && <p>📍 {cvData.address}</p>}
                                                    {cvData.portfolio && <p className="break-all">🔗 {cvData.portfolio}</p>}
                                                </div>

                                                {/* =====================================
                                                KỸ NĂNG
                                                ===================================== */}

                                                {/* Chỉ hiển thị mục kỹ năng khi danh sách có dữ liệu. */}
                                                {cvData.skills.length > 0 && (
                                                    <div className="pt-4 border-t border-white/20 space-y-2.5">

                                                        <h3 className="text-xs font-bold tracking-wider uppercase text-white/80">
                                                            {t.cvSkills}
                                                        </h3>

                                                        {/* Duyệt danh sách kỹ năng và hiển thị từng kỹ năng. */}
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {cvData.skills.map((skill) => (
                                                                <span
                                                                    key={skill}
                                                                    className="px-2.5 py-1 text-[11px] rounded-md bg-white/15 text-white font-medium"
                                                                >
                                                                    {skill}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* =====================================
                                            CỘT PHẢI: NỘI DUNG CHI TIẾT
                                            ===================================== */}

                                            <div className="md:col-span-8 p-6 md:p-8 space-y-6 text-slate-800">

                                                {/* MỤC TIÊU NGHỀ NGHIỆP */}

                                                {/* Chỉ hiển thị khi người dùng đã nhập mục tiêu nghề nghiệp. */}
                                                {cvData.summary && (
                                                    <div>
                                                        <h3
                                                            style={{ color: cvData.themeColor, borderColor: cvData.themeColor }}
                                                            className="text-sm font-extrabold uppercase tracking-wider pb-1.5 border-b-2"
                                                        >
                                                            {t.cvSummary}
                                                        </h3>

                                                        {/* Hiển thị nội dung đã nhập.
                                                            whitespace-pre-line giữ lại các ký tự xuống dòng. */}
                                                        <p className="mt-2.5 text-xs md:text-[13px] text-gray-700 leading-relaxed whitespace-pre-line">
                                                            {cvData.summary}
                                                        </p>
                                                    </div>
                                                )}

                                                {/* KINH NGHIỆM LÀM VIỆC */}

                                                {/* Chỉ hiển thị những kinh nghiệm đã có nội dung.
                                                    filledExperiences được tạo từ phần lọc dữ liệu ở trên. */}
                                                {filledExperiences.length > 0 && (
                                                    <div>
                                                        <h3
                                                            style={{ color: cvData.themeColor, borderColor: cvData.themeColor }}
                                                            className="text-sm font-extrabold uppercase tracking-wider pb-1.5 border-b-2"
                                                        >
                                                            {t.cvExperience}
                                                        </h3>

                                                        <div className="mt-3 space-y-4">

                                                            {/* Duyệt từng kinh nghiệm để hiển thị lên CV. */}
                                                            {filledExperiences.map((exp) => (
                                                                <div key={exp.id}>

                                                                    <div className="flex flex-wrap justify-between gap-1">

                                                                        {/* Hiển thị chức danh và thời gian làm việc. */}
                                                                        <h4 className="text-sm font-bold text-slate-900">
                                                                            {exp.role}
                                                                        </h4>

                                                                        <span className="text-xs font-semibold text-gray-500">
                                                                            {exp.period}
                                                                        </span>
                                                                    </div>

                                                                    {/* Chỉ hiển thị công ty nếu người dùng đã nhập. */}
                                                                    {exp.company && (
                                                                        <p
                                                                            style={{ color: cvData.themeColor }}
                                                                            className="text-xs font-semibold mt-0.5"
                                                                        >
                                                                            {exp.company}
                                                                        </p>
                                                                    )}

                                                                    {/* Hiển thị mô tả công việc nếu có nội dung. */}
                                                                    {exp.description && (
                                                                        <p className="mt-1.5 text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                                                                            {exp.description}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* HỌC VẤN */}

                                                {/* Hiển thị danh sách học vấn đã được lọc. */}
                                                {filledEducations.length > 0 && (
                                                    <div>
                                                        <h3
                                                            style={{ color: cvData.themeColor, borderColor: cvData.themeColor }}
                                                            className="text-sm font-extrabold uppercase tracking-wider pb-1.5 border-b-2"
                                                        >
                                                            {t.cvEducation}
                                                        </h3>

                                                        <div className="mt-3 space-y-3">

                                                            {/* Duyệt các thông tin học vấn để hiển thị. */}
                                                            {filledEducations.map((edu) => (
                                                                <div key={edu.id}>

                                                                    <div className="flex flex-wrap justify-between gap-1">

                                                                        {/* Tên trường học và thời gian học. */}
                                                                        <h4 className="text-sm font-bold text-slate-900">
                                                                            {edu.school}
                                                                        </h4>

                                                                        <span className="text-xs font-semibold text-gray-500">
                                                                            {edu.period}
                                                                        </span>
                                                                    </div>

                                                                    {/* Hiển thị chuyên ngành và GPA nếu có.
                                                                        Nếu có GPA thì nối thêm dấu phân cách •. */}
                                                                    <p className="text-xs text-gray-700 mt-0.5">
                                                                        {edu.major} {edu.gpa ? `• ${edu.gpa}` : ""}
                                                                    </p>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* DỰ ÁN / CHỨNG CHỈ */}

                                                {/* Hiển thị danh sách dự án đã được lọc. */}
                                                {filledProjects.length > 0 && (
                                                    <div>
                                                        <h3
                                                            style={{ color: cvData.themeColor, borderColor: cvData.themeColor }}
                                                            className="text-sm font-extrabold uppercase tracking-wider pb-1.5 border-b-2"
                                                        >
                                                            {t.cvProjects}
                                                        </h3>

                                                        <div className="mt-3 space-y-3">

                                                            {/* Duyệt danh sách dự án để hiển thị trên CV. */}
                                                            {filledProjects.map((proj) => (
                                                                <div key={proj.id}>

                                                                    <div className="flex flex-wrap justify-between gap-1">

                                                                        {/* Tên dự án và thời gian thực hiện. */}
                                                                        <h4 className="text-sm font-bold text-slate-900">
                                                                            {proj.name}
                                                                        </h4>

                                                                        <span className="text-xs font-semibold text-gray-500">
                                                                            {proj.period}
                                                                        </span>
                                                                    </div>

                                                                    {/* Hiển thị vai trò nếu người dùng đã nhập. */}
                                                                    {proj.role && (
                                                                        <p
                                                                            style={{ color: cvData.themeColor }}
                                                                            className="text-xs font-semibold mt-0.5"
                                                                        >
                                                                            {proj.role}
                                                                        </p>
                                                                    )}

                                                                    {/* Hiển thị mô tả dự án nếu có nội dung. */}
                                                                    {proj.description && (
                                                                        <p className="mt-1 text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                                                                            {proj.description}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                    ) : (

                                        /* =====================================
                                        MẪU 2: CỔ ĐIỂN (1 CỘT CHUẨN ATS)
                                        ===================================== */

                                        <div className="p-8 md:p-10 space-y-6 text-slate-800">

                                            {/* =====================================
                                            PHẦN ĐẦU CV: ẢNH VÀ THÔNG TIN CÁ NHÂN
                                            ===================================== */}

                                            <div
                                                style={{ borderColor: cvData.themeColor }}
                                                className="flex flex-col sm:flex-row items-center gap-5 pb-5 border-b-2"
                                            >

                                                {/* Chỉ hiển thị ảnh nếu người dùng đã tải ảnh lên. */}
                                                {cvData.avatar && (
                                                    <img
                                                        src={cvData.avatar}
                                                        alt={cvData.fullName}
                                                        className="w-24 h-24 rounded-xl object-cover shrink-0 border border-gray-200"
                                                    />
                                                )}

                                                <div className="text-center sm:text-left flex-1">

                                                    {/* Hiển thị họ tên và màu chủ đạo của CV. */}
                                                    <h2
                                                        style={{ color: cvData.themeColor }}
                                                        className="text-2xl font-extrabold uppercase"
                                                    >
                                                        {cvData.fullName || t.defaultName}
                                                    </h2>

                                                    {/* Hiển thị vị trí ứng tuyển. */}
                                                    <p className="text-sm font-semibold text-gray-600 mt-1">
                                                        {cvData.jobTitle || t.defaultRole}
                                                    </p>

                                                    {/* Hiển thị các thông tin liên hệ đã nhập. */}
                                                    <div className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1 mt-2.5 text-xs text-gray-600">
                                                        {cvData.phone && <span>📞 {cvData.phone}</span>}
                                                        {cvData.email && <span>✉️ {cvData.email}</span>}
                                                        {cvData.address && <span>📍 {cvData.address}</span>}
                                                        {cvData.portfolio && <span>🔗 {cvData.portfolio}</span>}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* =====================================
                                            MỤC TIÊU NGHỀ NGHIỆP
                                            ===================================== */}

                                            {/* Chỉ hiển thị phần này khi có nội dung summary. */}
                                            {cvData.summary && (
                                                <div>
                                                    <h3
                                                        style={{ color: cvData.themeColor }}
                                                        className="text-sm font-extrabold uppercase tracking-wider"
                                                    >
                                                        {t.cvSummary}
                                                    </h3>

                                                    <p className="mt-1.5 text-xs md:text-[13px] text-gray-700 leading-relaxed whitespace-pre-line">
                                                        {cvData.summary}
                                                    </p>
                                                </div>
                                            )}

                                            {/* =====================================
                                            KINH NGHIỆM LÀM VIỆC
                                            ===================================== */}

                                            {/* Hiển thị các kinh nghiệm có nội dung. */}
                                            {filledExperiences.length > 0 && (
                                                <div>
                                                    <h3
                                                        style={{ color: cvData.themeColor }}
                                                        className="text-sm font-extrabold uppercase tracking-wider"
                                                    >
                                                        {t.cvExperience}
                                                    </h3>

                                                    <div className="mt-2.5 space-y-3.5">

                                                        {/* Duyệt từng kinh nghiệm và hiển thị thông tin. */}
                                                        {filledExperiences.map((exp) => (
                                                            <div key={exp.id}>

                                                                <div className="flex justify-between">

                                                                    {/* Gộp chức danh và tên công ty trên cùng một dòng. */}
                                                                    <h4 className="text-sm font-bold text-slate-900">
                                                                        {exp.role} {exp.company ? `- ${exp.company}` : ""}
                                                                    </h4>

                                                                    {/* Thời gian làm việc. */}
                                                                    <span className="text-xs text-gray-500 font-medium">
                                                                        {exp.period}
                                                                    </span>
                                                                </div>

                                                                {/* Mô tả công việc. */}
                                                                {exp.description && (
                                                                    <p className="mt-1 text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                                                                        {exp.description}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* =====================================
                                            HỌC VẤN
                                            ===================================== */}

                                            {/* Hiển thị các mục học vấn có nội dung. */}
                                            {filledEducations.length > 0 && (
                                                <div>
                                                    <h3
                                                        style={{ color: cvData.themeColor }}
                                                        className="text-sm font-extrabold uppercase tracking-wider"
                                                    >
                                                        {t.cvEducation}
                                                    </h3>

                                                    <div className="mt-2 space-y-2.5">

                                                        {/* Duyệt và hiển thị từng thông tin học vấn. */}
                                                        {filledEducations.map((edu) => (
                                                            <div key={edu.id} className="flex justify-between">
                                                                <div>

                                                                    {/* Tên trường học. */}
                                                                    <h4 className="text-sm font-bold text-slate-900">
                                                                        {edu.school}
                                                                    </h4>

                                                                    {/* Chuyên ngành và GPA nếu có. */}
                                                                    <p className="text-xs text-gray-700">
                                                                        {edu.major} {edu.gpa ? `• ${edu.gpa}` : ""}
                                                                    </p>
                                                                </div>

                                                                {/* Thời gian học. */}
                                                                <span className="text-xs text-gray-500 font-medium">
                                                                    {edu.period}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* =====================================
                                            KỸ NĂNG
                                            ===================================== */}

                                            {/* Hiển thị các kỹ năng dưới dạng một dòng,
                                                các kỹ năng được phân cách bằng dấu chấm. */}
                                            {cvData.skills.length > 0 && (
                                                <div>
                                                    <h3
                                                        style={{ color: cvData.themeColor }}
                                                        className="text-sm font-extrabold uppercase tracking-wider"
                                                    >
                                                        {t.cvSkills}
                                                    </h3>

                                                    <p className="mt-1.5 text-xs text-gray-700">
                                                        {cvData.skills.join("  •  ")}
                                                    </p>
                                                </div>
                                            )}

                                            {/* =====================================
                                            DỰ ÁN / CHỨNG CHỈ
                                            ===================================== */}

                                            {/* Hiển thị các dự án hoặc chứng chỉ có nội dung. */}
                                            {filledProjects.length > 0 && (
                                                <div>
                                                    <h3
                                                        style={{ color: cvData.themeColor }}
                                                        className="text-sm font-extrabold uppercase tracking-wider"
                                                    >
                                                        {t.cvProjects}
                                                    </h3>

                                                    <div className="mt-2 space-y-2.5">

                                                        {/* Duyệt danh sách dự án để hiển thị. */}
                                                        {filledProjects.map((proj) => (
                                                            <div key={proj.id}>

                                                                <div className="flex justify-between">

                                                                    {/* Hiển thị tên dự án.
                                                                        Nếu có vai trò thì hiển thị trong dấu ngoặc. */}
                                                                    <h4 className="text-sm font-bold text-slate-900">
                                                                        {proj.name} {proj.role ? `(${proj.role})` : ""}
                                                                    </h4>

                                                                    {/* Thời gian thực hiện dự án. */}
                                                                    <span className="text-xs text-gray-500 font-medium">
                                                                        {proj.period}
                                                                    </span>
                                                                </div>

                                                                {/* Mô tả dự án hoặc chứng chỉ. */}
                                                                {proj.description && (
                                                                    <p className="mt-1 text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                                                                        {proj.description}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </main>

                {/* Footer không hiển thị khi in CV hoặc lưu PDF. */}
                <div className="no-print">
                    <Footer />
                </div>
            </div>
        );
    }