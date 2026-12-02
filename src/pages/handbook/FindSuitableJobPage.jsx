import React, { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Header, LanguageContext } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { JobCard } from "@/components/common/JobCard";
import { ROUTES } from "@/constants";
import { fetchAllJobsFromApi } from "@/services/jobApi";

const GUIDE_STEPS = {
    vi: [
        {
            step: "01",
            title: "Xác định rõ thế mạnh & Tiêu chí cốt lõi",
            desc: "Liệt kê 3–5 kỹ năng nổi bật nhất của bạn cùng mức lương kỳ vọng, khu vực làm việc (Hà Nội, TP.HCM, Remote...) và quy mô doanh nghiệp mong muốn."
        },
        {
            step: "02",
            title: "Tối ưu CV theo từng vị trí ứng tuyển",
            desc: "Đưa các từ khóa kỹ năng trong mô tả công việc (JD) vào phần Tóm tắt và Kinh nghiệm trên CV để tăng tỷ lệ vượt qua vòng lọc hồ sơ."
        },
        {
            step: "03",
            title: "Đánh giá độ khớp thực tế trước khi nộp đơn",
            desc: "Ưu tiên các tin tuyển dụng có mức độ trùng khớp từ 60% kỹ năng trở lên, đồng thời tìm hiểu văn hóa công ty trước khi gửi hồ sơ."
        },
        {
            step: "04",
            title: "Luyện phỏng vấn & Theo dõi phản hồi",
            desc: "Chuẩn bị sẵn 2–3 tình huống thực tế theo cấu trúc STAR và chủ động tham gia phòng phỏng vấn trực tuyến đúng giờ."
        }
    ],
    en: [
        {
            step: "01",
            title: "Define Your Strengths & Core Criteria",
            desc: "List your top 3–5 skills along with your expected salary, preferred location, and ideal company size."
        },
        {
            step: "02",
            title: "Tailor Your CV to Each Role",
            desc: "Mirror key skills from the job description in your CV summary and work experience to pass recruiter screening."
        },
        {
            step: "03",
            title: "Check Role Match Before Applying",
            desc: "Prioritize openings where you match at least 60% of required skills and research the employer's profile."
        },
        {
            step: "04",
            title: "Practice Interviews & Follow Up",
            desc: "Prepare 2–3 real examples using the STAR method and join your online interview room ahead of time."
        }
    ]
};

export function FindSuitableJobPage({ onLogin, onRegister }) {
    const navigate = useNavigate();
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    // Đọc danh sách CV đã tạo trên JobVN (nếu có)
    const [savedCvs] = useState(() => {
        try {
            const raw = localStorage.getItem("jobvn_cv_list");
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    const [rawJobs, setRawJobs] = useState([]);
    const [loadingJobs, setLoadingJobs] = useState(true);

    // State tiêu chí tìm việc phù hợp của người dùng
    const [selectedCvId, setSelectedCvId] = useState(savedCvs[0]?.id || "custom");
    const [desiredRole, setDesiredRole] = useState(savedCvs[0]?.jobTitle || "");
    const [desiredLocation, setDesiredLocation] = useState("ALL");
    const [desiredIndustry, setDesiredIndustry] = useState("ALL");
    const [selectedSkills, setSelectedSkills] = useState(
        savedCvs[0]?.skills?.slice(0, 6) || ["ReactJS", "Giao tiếp", "Kinh doanh"]
    );
    const [skillInput, setSkillInput] = useState("");

    const t = {
        vi: {
            badge: "CẨM NANG NGHỀ NGHIỆP JOBVN",
            pageTitle: "Cách Tìm Việc Phù Hợp & Gợi Ý Việc Làm Theo Hồ Sơ",
            pageSubtitle:
                "Nắm vững 4 bước chọn đúng công việc mục tiêu và sử dụng công cụ đối chiếu kỹ năng từ CV của bạn với danh sách việc làm đang tuyển trên JobVN.",
            guideTitle: "4 Bước Tìm Công Việc Phù Hợp Với Năng Lực",
            matcherTitle: "Công Cụ Gợi Ý Việc Làm Phù Hợp Với Bạn",
            matcherSubtitle:
                "Đồng bộ tự động từ CV đã tạo trên JobVN hoặc tự nhập kỹ năng, khu vực để hệ thống xếp hạng mức độ phù hợp (%).",
            syncCvLabel: "Lấy dữ liệu từ CV đã tạo:",
            customProfileOption: "-- Tự nhập tiêu chí tìm việc --",
            roleLabel: "Vị trí / Từ khóa mong muốn:",
            rolePlaceholder: "VD: Lập trình viên, Kinh doanh, Kế toán...",
            locationLabel: "Khu vực làm việc:",
            allLocations: "Tất cả khu vực",
            industryLabel: "Lĩnh vực / Ngành nghề:",
            allIndustries: "Tất cả lĩnh vực",
            skillsLabel: "Kỹ năng của bạn (dùng để tính % độ khớp):",
            skillPlaceholder: "Nhập thêm kỹ năng rồi bấm Thêm...",
            addSkillBtn: "Thêm",
            resultHeader: "Việc làm gợi ý phù hợp nhất",
            matchScoreBadge: "Độ phù hợp",
            matchedSkillsText: "Kỹ năng trùng khớp:",
            noSkillMatch: "Phù hợp theo lĩnh vực / khu vực",
            emptyResult:
                "Chưa có việc làm khớp hoàn toàn với bộ tiêu chí hiện tại. Hãy thử chọn 'Tất cả khu vực' hoặc thêm kỹ năng phổ biến.",
            resetFilterBtn: "Đặt lại tiêu chí",
            createCvCta: "Tạo / Cập nhật CV ngay",
            viewAllJobsCta: "Xem tất cả việc làm"
        },
        en: {
            badge: "JOBVN CAREER HANDBOOK",
            pageTitle: "How to Find the Right Job & Smart Role Matcher",
            pageSubtitle:
                "Follow 4 proven steps to target the right career path and match your CV skills directly against live openings on JobVN.",
            guideTitle: "4 Steps to Finding Your Ideal Role",
            matcherTitle: "Smart Job Match Tool",
            matcherSubtitle:
                "Sync automatically from your JobVN CV or enter your target skills and location to rank matching jobs by compatibility (%).",
            syncCvLabel: "Sync from your saved CV:",
            customProfileOption: "-- Enter custom preferences --",
            roleLabel: "Target Role / Keyword:",
            rolePlaceholder: "e.g. Developer, Sales, Accountant...",
            locationLabel: "Preferred Location:",
            allLocations: "All locations",
            industryLabel: "Industry:",
            allIndustries: "All industries",
            skillsLabel: "Your Skills (used to calculate match %):",
            skillPlaceholder: "Add a skill and click Add...",
            addSkillBtn: "Add",
            resultHeader: "Top Recommended Jobs for You",
            matchScoreBadge: "Match",
            matchedSkillsText: "Matched skills:",
            noSkillMatch: "Matches your preferred industry / location",
            emptyResult:
                "No jobs matched all selected criteria. Try switching to 'All locations' or adding broader skills.",
            resetFilterBtn: "Reset Criteria",
            createCvCta: "Create / Edit CV",
            viewAllJobsCta: "Browse All Jobs"
        }
    }[language];

    // Lấy toàn bộ việc làm từ API
    useEffect(() => {
        let isMounted = true;
        setLoadingJobs(true);
        fetchAllJobsFromApi()
            .then((data) => {
                if (isMounted) setRawJobs(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                if (isMounted) setRawJobs([]);
            })
            .finally(() => {
                if (isMounted) setLoadingJobs(false);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    // Lấy danh sách khu vực & lĩnh vực duy nhất từ API
    const availableLocations = useMemo(() => {
        const set = new Set();
        rawJobs.forEach((job) => {
            if (job.location) set.add(job.location);
        });
        return Array.from(set);
    }, [rawJobs]);

    const availableIndustries = useMemo(() => {
        const set = new Set();
        rawJobs.forEach((job) => {
            if (job.industry) set.add(job.industry);
        });
        return Array.from(set);
    }, [rawJobs]);

    // Khi người dùng đổi CV được chọn ở dropdown
    const handleSelectCv = (cvId) => {
        setSelectedCvId(cvId);
        if (cvId === "custom") return;
        const foundCv = savedCvs.find((c) => c.id === cvId);
        if (foundCv) {
            setDesiredRole(foundCv.jobTitle || "");
            if (Array.isArray(foundCv.skills) && foundCv.skills.length > 0) {
                setSelectedSkills(foundCv.skills);
            }
        }
    };

    const handleAddSkill = (e) => {
        e.preventDefault();
        const trimmed = skillInput.trim();
        if (!trimmed) return;
        if (!selectedSkills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
            setSelectedSkills((prev) => [...prev, trimmed]);
        }
        setSkillInput("");
    };

    const handleRemoveSkill = (skillToRemove) => {
        setSelectedSkills((prev) => prev.filter((s) => s !== skillToRemove));
    };

    // Thuật toán tính điểm & xếp hạng mức độ phù hợp của từng công việc
    const recommendedJobs = useMemo(() => {
        const lowerRole = desiredRole.trim().toLowerCase();
        const lowerUserSkills = selectedSkills.map((s) => s.toLowerCase());

        return rawJobs
            .filter((job) => {
                if (desiredLocation !== "ALL" && job.location !== desiredLocation) {
                    return false;
                }
                if (desiredIndustry !== "ALL" && job.industry !== desiredIndustry) {
                    return false;
                }
                return true;
            })
            .map((job) => {
                let score = 35; // Điểm cơ bản khi đạt điều kiện khu vực & lĩnh vực
                const jobTitleLower = (job.title || "").toLowerCase();
                const jobIndustryLower = (job.industry || "").toLowerCase();
                const jobSkills = Array.isArray(job.skills) ? job.skills : [];

                // 1. Cộng điểm nếu khớp từ khóa vị trí mong muốn
                if (lowerRole) {
                    const roleTokens = lowerRole.split(/\s+/).filter((w) => w.length > 1);
                    const hitTokens = roleTokens.filter(
                        (tk) => jobTitleLower.includes(tk) || jobIndustryLower.includes(tk)
                    );
                    if (hitTokens.length > 0) {
                        score += Math.min(30, hitTokens.length * 15);
                    }
                } else {
                    score += 15;
                }

                // 2. Cộng điểm theo số kỹ năng trùng khớp
                const matchedSkills = jobSkills.filter((js) =>
                    lowerUserSkills.some(
                        (us) =>
                            js.toLowerCase().includes(us) || us.includes(js.toLowerCase())
                    )
                );

                if (matchedSkills.length > 0) {
                    score += Math.min(35, matchedSkills.length * 14);
                }

                return {
                    ...job,
                    matchPercent: Math.min(99, score),
                    matchedSkills
                };
            })
            .sort((a, b) => b.matchPercent - a.matchPercent)
            .slice(0, 8);
    }, [rawJobs, desiredRole, desiredLocation, desiredIndustry, selectedSkills]);

    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
            <Header onLogin={onLogin} onRegister={onRegister} />

            <main className="flex-1 pt-8 pb-16">
                <div className="container mx-auto px-4 max-w-6xl space-y-8">
                    {/* ==========================================
                        1. BANNER GIỚI THIỆU CẨM NANG
                    ========================================== */}
                    <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-xs">
                        <span className="inline-block px-3 py-1 text-xs font-bold tracking-wider uppercase rounded-full bg-green-50 text-green-700 border border-green-200">
                            {t.badge}
                        </span>
                        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mt-3">
                            {t.pageTitle}
                        </h1>
                        <p className="text-sm md:text-base text-gray-600 mt-2 max-w-3xl leading-relaxed">
                            {t.pageSubtitle}
                        </p>
                    </div>

                    {/* ==========================================
                        2. CẨM NANG 4 BƯỚC TÌM VIỆC PHÙ HỢP
                    ========================================== */}
                    <section className="space-y-4">
                        <h2 className="text-lg md:text-xl font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                            {t.guideTitle}
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {GUIDE_STEPS[language].map((item) => (
                                <div
                                    key={item.step}
                                    className="bg-white rounded-2xl border border-gray-200 p-5 space-y-2.5 hover:border-orange-300 transition-colors"
                                >
                                    <span className="inline-block px-2.5 py-1 rounded-lg bg-orange-50 text-[#ea7c24] text-xs font-extrabold">
                                        BƯỚC {item.step}
                                    </span>
                                    <h3 className="text-sm md:text-base font-bold text-slate-900 leading-snug">
                                        {item.title}
                                    </h3>
                                    <p className="text-xs text-gray-600 leading-relaxed">
                                        {item.desc}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* ==========================================
                        3. CÔNG CỤ GỢI Ý VIỆC LÀM THEO CV / TIÊU CHÍ
                    ========================================== */}
                    <section className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 space-y-6 shadow-xs">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-gray-100">
                            <div>
                                <h2 className="text-lg md:text-xl font-bold text-slate-900 border-l-4 border-green-700 pl-3">
                                    {t.matcherTitle}
                                </h2>
                                <p className="text-xs md:text-sm text-gray-500 mt-1.5">
                                    {t.matcherSubtitle}
                                </p>
                            </div>

                            {/* Đồng bộ từ CV đã tạo trên JobVN */}
                            {savedCvs.length > 0 && (
                                <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-xs font-semibold text-gray-600">
                                        {t.syncCvLabel}
                                    </span>
                                    <select
                                        value={selectedCvId}
                                        onChange={(e) => handleSelectCv(e.target.value)}
                                        className="px-3 py-2 text-xs font-semibold bg-green-50 text-green-800 border border-green-200 rounded-xl focus:outline-none"
                                    >
                                        {savedCvs.map((cv) => (
                                            <option key={cv.id} value={cv.id}>
                                                📄 {cv.cvName}
                                            </option>
                                        ))}
                                        <option value="custom">{t.customProfileOption}</option>
                                    </select>
                                </div>
                            )}
                        </div>

                        {/* Bộ lọc tiêu chí */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                    {t.roleLabel}
                                </label>
                                <input
                                    type="text"
                                    value={desiredRole}
                                    onChange={(e) => {
                                        setSelectedCvId("custom");
                                        setDesiredRole(e.target.value);
                                    }}
                                    placeholder={t.rolePlaceholder}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                    {t.locationLabel}
                                </label>
                                <select
                                    value={desiredLocation}
                                    onChange={(e) => setDesiredLocation(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                >
                                    <option value="ALL">{t.allLocations}</option>
                                    {availableLocations.map((loc) => (
                                        <option key={loc} value={loc}>
                                            {loc}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                    {t.industryLabel}
                                </label>
                                <select
                                    value={desiredIndustry}
                                    onChange={(e) => setDesiredIndustry(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#ea7c24]"
                                >
                                    <option value="ALL">{t.allIndustries}</option>
                                    {availableIndustries.map((ind) => (
                                        <option key={ind} value={ind}>
                                            {ind}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Danh sách kỹ năng đối chiếu */}
                        <div className="space-y-2.5 pt-1">
                            <label className="block text-xs font-semibold text-gray-600">
                                {t.skillsLabel}
                            </label>

                            <form onSubmit={handleAddSkill} className="flex gap-2 max-w-md">
                                <input
                                    type="text"
                                    value={skillInput}
                                    onChange={(e) => setSkillInput(e.target.value)}
                                    placeholder={t.skillPlaceholder}
                                    className="flex-1 px-3.5 py-2 text-xs md:text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                />
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white text-xs md:text-sm font-semibold cursor-pointer"
                                >
                                    {t.addSkillBtn}
                                </button>
                            </form>

                            <div className="flex flex-wrap gap-2 pt-1">
                                {selectedSkills.map((skill) => (
                                    <span
                                        key={skill}
                                        className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full bg-orange-50 text-[#ea7c24] border border-orange-200"
                                    >
                                        <span>{skill}</span>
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
                        </div>
                    </section>

                    {/* ==========================================
                        4. DANH SÁCH VIỆC LÀM ĐƯỢC XẾP HẠNG ĐỘ PHÙ HỢP
                    ========================================== */}
                    <section className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-lg md:text-xl font-bold text-slate-900">
                                {t.resultHeader} ({recommendedJobs.length})
                            </h2>

                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => navigate(ROUTES.CREATE_CV)}
                                    className="px-4 py-2 rounded-xl border border-[#ea7c24] text-[#ea7c24] hover:bg-orange-50 text-xs font-semibold cursor-pointer"
                                >
                                    {t.createCvCta}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate(ROUTES.JOBS)}
                                    className="px-4 py-2 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-semibold cursor-pointer"
                                >
                                    {t.viewAllJobsCta}
                                </button>
                            </div>
                        </div>

                        {loadingJobs ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[1, 2, 3, 4].map((n) => (
                                    <div
                                        key={n}
                                        className="h-36 rounded-2xl bg-white border border-gray-200 animate-pulse"
                                    />
                                ))}
                            </div>
                        ) : recommendedJobs.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
                                <p className="text-sm text-gray-600">{t.emptyResult}</p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDesiredLocation("ALL");
                                        setDesiredIndustry("ALL");
                                        setDesiredRole("");
                                    }}
                                    className="px-4 py-2 rounded-xl bg-[#ea7c24] text-white text-xs font-semibold cursor-pointer"
                                >
                                    {t.resetFilterBtn}
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {recommendedJobs.map((job) => (
                                    <div
                                        key={job.id}
                                        className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3 hover:border-[#ea7c24] transition-colors"
                                    >
                                        {/* Thanh hiển thị % độ phù hợp */}
                                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100">
                                            <span
                                                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                                                    job.matchPercent >= 75
                                                        ? "bg-green-50 text-green-700 border border-green-200"
                                                        : "bg-orange-50 text-[#ea7c24] border border-orange-200"
                                                }`}
                                            >
                                                🎯 {t.matchScoreBadge}: {job.matchPercent}%
                                            </span>

                                            <span className="text-[11px] text-gray-500 truncate max-w-[240px]">
                                                {job.matchedSkills.length > 0
                                                    ? `${t.matchedSkillsText} ${job.matchedSkills.join(", ")}`
                                                    : t.noSkillMatch}
                                            </span>
                                        </div>

                                        {/* Thẻ JobCard có sẵn của dự án */}
                                        <JobCard job={job} />
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
}