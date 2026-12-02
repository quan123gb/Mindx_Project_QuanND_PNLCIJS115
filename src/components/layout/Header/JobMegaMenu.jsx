import React, { useState } from "react";
import { useNavigate } from "react-router";
import { ROUTES } from "@/constants";
import {
    MEGA_MENU_LOCATIONS,
    MEGA_MENU_INDUSTRIES,
    MEGA_MENU_SKILLS
} from "@/data/jobCategoriesData";

const LEFT_CATEGORIES = [
    {
        id: "location",
        label: "Việc làm theo khu vực",
        footerText: "Tìm Việc Làm Theo Khu Vực",
        route: ROUTES.JOBS_BY_LOCATION || "/viec-lam-theo-khu-vuc"
    },
    {
        id: "industry",
        label: "Việc làm theo lĩnh vực",
        footerText: "Tìm Việc Làm Theo Lĩnh Vực",
        route: ROUTES.JOBS_BY_INDUSTRY || "/viec-lam-theo-linh-vuc"
    },
    {
        id: "skill",
        label: "Việc làm theo kỹ năng",
        footerText: "Tìm Việc Làm Theo Kỹ Năng",
        route: ROUTES.JOBS_BY_SKILL || "/viec-lam-theo-ky-nang"
    }
];

export function JobMegaMenu({ onClose }) {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("location");

    const activeCategory =
        LEFT_CATEGORIES.find((cat) => cat.id === activeTab) || LEFT_CATEGORIES[0];

    const handleSelectLocation = (item) => {
        onClose?.();
        if (item.isWfh) {
            navigate(`${ROUTES.JOBS}?keyword=${encodeURIComponent("Tại nhà")}`);
        } else {
            navigate(`${ROUTES.JOBS}?location=${item.slug}`);
        }
    };

    const handleSelectKeyword = (keyword) => {
        onClose?.();
        navigate(`${ROUTES.JOBS}?keyword=${encodeURIComponent(keyword)}`);
    };

    const handleGoToCategoryPage = (route) => {
        onClose?.();
        navigate(route);
    };

    const getRightItems = () => {
        switch (activeTab) {
            case "industry":
                return MEGA_MENU_INDUSTRIES;
            case "skill":
                return MEGA_MENU_SKILLS;
            default:
                return MEGA_MENU_LOCATIONS;
        }
    };

    const rightItems = getRightItems();

    return (
        <div className="absolute top-full left-0 pt-2 z-50">
            <div className="bg-white rounded-xl shadow-[0_12px_36px_rgba(0,0,0,0.12)] border border-gray-100 flex overflow-hidden w-[860px] max-w-[92vw]">
                {/* CỘT TRÁI: 3 DANH MỤC CHÍNH */}
                <div className="w-60 bg-white border-r border-gray-100 py-2 shrink-0">
                    {LEFT_CATEGORIES.map((cat) => {
                        const isActive = activeTab === cat.id;
                        return (
                            <button
                                key={cat.id}
                                type="button"
                                onMouseEnter={() => setActiveTab(cat.id)}
                                onClick={() => handleGoToCategoryPage(cat.route)}
                                className={`w-full flex items-center justify-between px-5 py-3.5 text-sm font-medium transition-colors cursor-pointer ${
                                    isActive
                                        ? "bg-gray-100 text-slate-900 font-semibold"
                                        : "text-gray-700 hover:bg-gray-50 hover:text-[#ea7c24]"
                                }`}
                            >
                                <span>{cat.label}</span>
                                <svg
                                    className={`w-4 h-4 ${
                                        isActive ? "text-slate-700" : "text-gray-400"
                                    }`}
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M7.5 5l5 5-5 5"
                                    />
                                </svg>
                            </button>
                        );
                    })}
                </div>

                {/* CỘT PHẢI: LƯỚI 3 CỘT ĐỊA ĐIỂM / LĨNH VỰC / KỸ NĂNG */}
                <div className="flex-1 px-7 py-5 flex flex-col justify-between bg-white">
                    <div className="grid grid-cols-3 gap-x-6 gap-y-3.5">
                        {rightItems.map((item) => (
                            <button
                                key={item.label}
                                type="button"
                                onClick={() =>
                                    activeTab === "location"
                                        ? handleSelectLocation(item)
                                        : handleSelectKeyword(item.keyword)
                                }
                                className="text-left text-[14px] text-slate-700 hover:text-[#ea7c24] transition-colors truncate cursor-pointer"
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    {/* LINK FOOTER MÀU CAM Ở DƯỚI CÙNG (MỞ TRANG RIÊNG TƯƠNG ỨNG) */}
                    <div className="mt-6 pt-3 border-t border-gray-100 text-center">
                        <button
                            type="button"
                            onClick={() => handleGoToCategoryPage(activeCategory.route)}
                            className="inline-flex items-center gap-1 text-sm font-medium text-[#ea7c24] hover:underline cursor-pointer"
                        >
                            <span>{activeCategory.footerText}</span>
                            <span>&gt;</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
