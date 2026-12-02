
import React, { useState, useContext } from "react";
import { LanguageContext } from "@/components/layout/Header/Header";

export function JobSearch({ onSearch }) {

    // Lấy ngôn ngữ từ LanguageContext
    const { language } = useContext(LanguageContext);

    // Quản lý state
    const [keyword, setKeyword] = useState("");
    const [location, setLocation] = useState("");
    const [showLocation, setShowLocation] = useState(false);
    const [searchLocation, setSearchLocation] = useState("");

    // Nội dung đa ngôn ngữ
    const translations = {
        vi: {
            keyword: "Tìm việc theo từ khóa",
            allLocations: "Tất cả khu vực",
            searchLocation: "Tìm kiếm theo khu vực",
            noLocation: "Không tìm thấy khu vực",
            search: "Tìm việc",
        },

        en: {
            keyword: "Search jobs by keyword",
            allLocations: "All locations",
            searchLocation: "Search by location",
            noLocation: "No locations found",
            search: "Search Jobs",
        }
    };

    const t = translations[language];

    // Danh sách tỉnh/thành phố
    const provinces = [
        { value: "an-giang", label: "An Giang", labelEn: "An Giang" },
        { value: "bac-ninh", label: "Bắc Ninh", labelEn: "Bac Ninh" },
        { value: "ca-mau", label: "Cà Mau", labelEn: "Ca Mau" },
        { value: "cao-bang", label: "Cao Bằng", labelEn: "Cao Bang" },
        { value: "can-tho", label: "Cần Thơ", labelEn: "Can Tho" },
        { value: "dak-lak", label: "Đắk Lắk", labelEn: "Dak Lak" },
        { value: "da-nang", label: "Đà Nẵng", labelEn: "Da Nang" },
        { value: "dien-bien", label: "Điện Biên", labelEn: "Dien Bien" },
        { value: "dong-nai", label: "Đồng Nai", labelEn: "Dong Nai" },
        { value: "dong-thap", label: "Đồng Tháp", labelEn: "Dong Thap" },
        { value: "gia-lai", label: "Gia Lai", labelEn: "Gia Lai" },
        { value: "ha-noi", label: "Hà Nội", labelEn: "Ha Noi" },
        { value: "ha-tinh", label: "Hà Tĩnh", labelEn: "Ha Tinh" },
        { value: "hai-phong", label: "Hải Phòng", labelEn: "Hai Phong" },
        { value: "hue", label: "Huế", labelEn: "Hue" },
        { value: "hung-yen", label: "Hưng Yên", labelEn: "Hung Yen" },
        { value: "khanh-hoa", label: "Khánh Hòa", labelEn: "Khanh Hoa" },
        { value: "lai-chau", label: "Lai Châu", labelEn: "Lai Chau" },
        { value: "lam-dong", label: "Lâm Đồng", labelEn: "Lam Dong" },
        { value: "lang-son", label: "Lạng Sơn", labelEn: "Lang Son" },
        { value: "lao-cai", label: "Lào Cai", labelEn: "Lao Cai" },
        { value: "nghe-an", label: "Nghệ An", labelEn: "Nghe An" },
        { value: "ninh-binh", label: "Ninh Bình", labelEn: "Ninh Binh" },
        { value: "phu-tho", label: "Phú Thọ", labelEn: "Phu Tho" },
        { value: "quang-ngai", label: "Quảng Ngãi", labelEn: "Quang Ngai" },
        { value: "quang-ninh", label: "Quảng Ninh", labelEn: "Quang Ninh" },
        { value: "quang-tri", label: "Quảng Trị", labelEn: "Quang Tri" },
        { value: "son-la", label: "Sơn La", labelEn: "Son La" },
        { value: "tay-ninh", label: "Tây Ninh", labelEn: "Tay Ninh" },
        { value: "thai-nguyen", label: "Thái Nguyên", labelEn: "Thai Nguyen" },
        { value: "thanh-hoa", label: "Thanh Hóa", labelEn: "Thanh Hoa" },
        { value: "tp-ho-chi-minh", label: "TP. Hồ Chí Minh", labelEn: "Ho Chi Minh City" },
        { value: "tuyen-quang", label: "Tuyên Quang", labelEn: "Tuyen Quang" },
        { value: "vinh-long", label: "Vĩnh Long", labelEn: "Vinh Long" },
    ];

    // Lọc danh sách tỉnh/thành phố
    const filteredProvinces = provinces.filter((province) => {
        const provinceName =
            language === "en" ? province.labelEn : province.label;

        return provinceName
            .toLowerCase()
            .includes(searchLocation.toLowerCase().trim());
    });

    // Lấy tỉnh/thành phố đã chọn
    const selectedLocation = provinces.find(
        (province) => province.value === location
    );

    // Xử lý khi chọn tỉnh/thành phố
    const handleSelectLocation = (value) => {
        setLocation(value);
        setShowLocation(false);
        setSearchLocation("");
    };

    // Xử lý tìm kiếm
    const handleSearch = () => {
        if (onSearch) {
            onSearch({
                keyword,
                location
            });
        }
    };

    return (
        <div className="w-full max-w-3xl">

            <div className="flex flex-col md:flex-row gap-3">

                {/* Ô nhập từ khóa */}
                <div className="flex-1">
                    <input
                        type="text"
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        placeholder={t.keyword}
                        className="w-full h-12 px-4 rounded-lg border border-gray-300 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                </div>

                {/* Dropdown chọn khu vực */}
                <div className="relative flex-1">

                    <button
                        type="button"
                        onClick={() => setShowLocation(!showLocation)}
                        className="w-full h-12 px-4 flex items-center justify-between rounded-lg border border-gray-300 bg-white text-left hover:border-green-600"
                    >
                        <span>
                            {selectedLocation
                                ? (language === "en"
                                    ? selectedLocation.labelEn
                                    : selectedLocation.label)
                                : t.allLocations}
                        </span>

                        <span className="text-gray-500">
                            {showLocation ? "▲" : "▼"}
                        </span>
                    </button>

                    {/* Danh sách dropdown */}
                    {showLocation && (
                        <div className="absolute z-50 top-full left-0 mt-2 w-full bg-white border border-gray-200 rounded-lg shadow-lg">

                            {/* Ô tìm kiếm tỉnh/thành */}
                            <div className="p-3 border-b">
                                <input
                                    type="text"
                                    value={searchLocation}
                                    onChange={(e) =>
                                        setSearchLocation(e.target.value)
                                    }
                                    placeholder={t.searchLocation}
                                    className="w-full h-10 px-3 border border-gray-300 rounded-md outline-none focus:border-green-600"
                                />
                            </div>

                            {/* Danh sách tỉnh/thành */}
                            <div className="max-h-60 overflow-y-auto">

                                {/* Tất cả khu vực */}
                                <button
                                    type="button"
                                    onClick={() => handleSelectLocation("")}
                                    className="w-full px-4 py-3 text-left hover:bg-green-50"
                                >
                                    {t.allLocations}
                                </button>

                                {filteredProvinces.length > 0 ? (
                                    filteredProvinces.map((province) => (
                                        <button
                                            key={province.value}
                                            type="button"
                                            onClick={() =>
                                                handleSelectLocation(
                                                    province.value
                                                )
                                            }
                                            className={`w-full px-4 py-3 text-left hover:bg-green-50 ${
                                                location === province.value
                                                    ? "bg-green-50 text-green-700 font-medium"
                                                    : ""
                                            }`}
                                        >
                                            {language === "en"
                                                ? province.labelEn
                                                : province.label}
                                        </button>
                                    ))
                                ) : (
                                    <p className="px-4 py-3 text-center text-gray-500">
                                        {t.noLocation}
                                    </p>
                                )}

                            </div>
                        </div>
                    )}
                </div>

                {/* Nút tìm việc */}
                <button
                    type="button"
                    onClick={handleSearch}
                    className="h-12 px-7 rounded-lg bg-green-700 text-white font-semibold hover:bg-green-800 transition"
                >
                    {t.search}
                </button>

            </div>
        </div>
    );
}
