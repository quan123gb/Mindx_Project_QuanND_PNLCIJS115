import { fetchAllJobsFromApi } from "./jobApi";

const API_KEY = "6afb13736244b5866ead127e";
const BASE_URL = `https://mindx-mockup-server.vercel.app/api/resources/companies?apiKey=${API_KEY}`;

const COMPANIES_CACHE_KEY = "jobvn_companies_api_cache";
const RECRUITER_USERS_KEY = "jobvn_recruiter_users";
const CUSTOM_COMPANIES_KEY = "jobvn_custom_companies";
const CACHE_TTL = 5 * 60 * 1000; // Cache có hiệu lực 5 phút

let memoryCompaniesCache = null;
let lastFetchTime = 0;
let inFlightCompaniesPromise = null;

function normalizeName(name) {
    return (name || "").trim().toLowerCase();
}

function getShortName(name) {
    const words = (name || "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "DN";
    if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
    return words
        .slice(0, 3)
        .map((w) => w[0])
        .join("")
        .toUpperCase();
}

// Đọc thông tin chi tiết doanh nghiệp đã cập nhật từ RecruiterPostJobPage
function readCustomCompanyProfiles() {
    const mapByName = new Map();

    try {
        const rawCustom = localStorage.getItem(CUSTOM_COMPANIES_KEY);
        const list = rawCustom ? JSON.parse(rawCustom) : [];
        if (Array.isArray(list)) {
            list.forEach((item) => {
                const key = normalizeName(item.name || item.companyName);
                if (key) mapByName.set(key, item);
            });
        }

        // Quét thêm các key jobvn_company_profile_<email>
        for (let i = 0; i < localStorage.length; i++) {
            const storageKey = localStorage.key(i);
            if (storageKey && storageKey.startsWith("jobvn_company_profile_")) {
                const rawProfile = localStorage.getItem(storageKey);
                if (!rawProfile) continue;
                const profile = JSON.parse(rawProfile);
                const key = normalizeName(profile.companyName);
                if (key) {
                    const prev = mapByName.get(key) || {};
                    mapByName.set(key, {
                        ...prev,
                        name: profile.companyName || prev.name,
                        tagline: profile.companyTagline || prev.tagline,
                        industry: profile.companyIndustry || prev.industry,
                        size: profile.companySize || prev.size,
                        website: profile.companyWebsite || prev.website,
                        address: profile.companyAddress || prev.address,
                        location: profile.companyAddress || prev.location,
                        description: profile.companyDescription || prev.description
                    });
                }
            }
        }
    } catch {
        // Bỏ qua lỗi đọc storage
    }

    return mapByName;
}

// 1. Fetch có giới hạn thời gian chờ (8s) & tự thử lại 1 lần khi server cold-start
async function fetchWithTimeoutAndRetry(url, options = {}, timeoutMs = 8000, retries = 1) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        try {
            const response = await fetch(url, {
                ...options,
                signal: controller.signal
            });
            clearTimeout(timer);

            if (!response.ok) {
                throw new Error(`Lỗi HTTP: ${response.status}`);
            }
            return response;
        } catch (error) {
            clearTimeout(timer);
            if (attempt === retries) throw error;
            await new Promise((resolve) => setTimeout(resolve, 500));
        }
    }
}

// 2. Đọc dữ liệu từ RAM hoặc sessionStorage
function readCompaniesCache() {
    if (memoryCompaniesCache) return memoryCompaniesCache;
    try {
        const raw = sessionStorage.getItem(COMPANIES_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.data)) {
            memoryCompaniesCache = parsed.data;
            lastFetchTime = parsed.timestamp || 0;
            return parsed.data;
        }
    } catch {
        // Bỏ qua lỗi đọc storage
    }
    return null;
}

// 3. Lưu dữ liệu vào RAM và sessionStorage
function writeCompaniesCache(data) {
    memoryCompaniesCache = data;
    lastFetchTime = Date.now();
    try {
        sessionStorage.setItem(
            COMPANIES_CACHE_KEY,
            JSON.stringify({ data, timestamp: lastFetchTime })
        );
    } catch {
        // Bỏ qua nếu trình duyệt đầy bộ nhớ
    }
}

// 4. Gọi API thật và chống gọi trùng lặp
async function fetchFreshCompaniesFromServer() {
    if (inFlightCompaniesPromise) return inFlightCompaniesPromise;

    inFlightCompaniesPromise = (async () => {
        try {
            const response = await fetchWithTimeoutAndRetry(BASE_URL, {}, 8000, 1);
            const result = await response.json();

            let apiCompanies = [];
            if (Array.isArray(result)) apiCompanies = result;
            else if (Array.isArray(result?.data)) apiCompanies = result.data;
            else if (Array.isArray(result?.data?.data)) apiCompanies = result.data.data;

            writeCompaniesCache(apiCompanies);
            return apiCompanies;
        } finally {
            inFlightCompaniesPromise = null;
        }
    })();

    return inFlightCompaniesPromise;
}

// 5. Đồng bộ số lượng việc làm thực tế, thông tin chi tiết & xếp hạng Top Công ty
async function enrichAndSortCompanies(baseCompanies = []) {
    let allJobs = [];
    try {
        const jobs = await fetchAllJobsFromApi();
        if (Array.isArray(jobs)) allJobs = jobs;
    } catch {
        allJobs = [];
    }

    const customProfilesByName = readCustomCompanyProfiles();
    const jobCountById = new Map();
    const jobCountByName = new Map();
    const jobMetaByName = new Map();

    allJobs.forEach((job) => {
        const compId = job.companyId ?? job.company_id;
        if (compId !== undefined && compId !== null && String(compId).trim() !== "") {
            const idKey = String(compId).trim();
            jobCountById.set(idKey, (jobCountById.get(idKey) || 0) + 1);
        }

        const rawName = (job.companyName || job.company || "").trim();
        const nameKey = normalizeName(rawName);
        if (nameKey) {
            jobCountByName.set(nameKey, (jobCountByName.get(nameKey) || 0) + 1);
            const prevMeta = jobMetaByName.get(nameKey) || {};
            jobMetaByName.set(nameKey, {
                name: rawName,
                logo: job.companyLogo || job.logo || job.image || prevMeta.logo || "",
                location: job.location || prevMeta.location || "Việt Nam",
                industry: job.industry || prevMeta.industry || "Đa ngành nghề",
                address: job.companyAddress || prevMeta.address || "",
                website: job.companyWebsite || prevMeta.website || "",
                size: job.companySize || prevMeta.size || "",
                description: job.companyDescription || prevMeta.description || ""
            });
        }
    });

    const mergedByName = new Map();

    // Bước A: Cập nhật jobCount & thông tin chi tiết cho danh sách công ty gốc từ API
    baseCompanies.forEach((comp) => {
        const compId = comp.id ?? comp._id;
        const rawName = (comp.name || comp.companyName || "").trim();
        const nameKey = normalizeName(rawName);
        const custom = nameKey ? customProfilesByName.get(nameKey) : null;
        const jobMeta = nameKey ? jobMetaByName.get(nameKey) : null;

        const countFromId =
            compId !== undefined && compId !== null
                ? jobCountById.get(String(compId).trim()) || 0
                : 0;
        const countFromName = nameKey ? jobCountByName.get(nameKey) || 0 : 0;
        const actualJobCount = Math.max(countFromId, countFromName);

        const resolvedLogo =
            custom?.logo || comp.logo || comp.image || jobMeta?.logo || "";

        const enriched = {
            ...comp,
            name: custom?.name || rawName || comp.name,
            shortName: comp.shortName || getShortName(rawName || comp.name),
            logo: resolvedLogo,
            image: resolvedLogo,
            companyType: comp.companyType || custom?.companyType || "Công ty TNHH / Cổ phần",
            size: custom?.size || comp.size || jobMeta?.size || "",
            location: custom?.location || comp.location || jobMeta?.location || "Việt Nam",
            industry: custom?.industry || comp.industry || jobMeta?.industry || "",
            website: custom?.website || comp.website || jobMeta?.website || "",
            address: custom?.address || comp.address || jobMeta?.address || "",
            description: custom?.description || comp.description || jobMeta?.description || "",
            isVerified: comp.isVerified ?? comp.verified ?? true,
            jobCount: actualJobCount
        };

        if (nameKey) {
            mergedByName.set(nameKey, enriched);
        } else if (compId !== undefined) {
            mergedByName.set(`id_${compId}`, enriched);
        }
    });

    // Bước B: Gộp thêm các công ty từ tài khoản Nhà tuyển dụng mới đăng ký
    try {
        const rawRecruiters = localStorage.getItem(RECRUITER_USERS_KEY);
        const recruiters = rawRecruiters ? JSON.parse(rawRecruiters) : [];
        if (Array.isArray(recruiters)) {
            recruiters.forEach((rec, idx) => {
                const rawName = (rec.companyName || "").trim();
                const nameKey = normalizeName(rawName);
                if (!nameKey) return;

                const existing = mergedByName.get(nameKey) || {};
                const custom = customProfilesByName.get(nameKey) || {};
                const jobMeta = jobMetaByName.get(nameKey) || {};
                const actualJobCount = jobCountByName.get(nameKey) || 0;
                const resolvedLogo =
                    rec.companyLogo ||
                    rec.logo ||
                    custom.logo ||
                    existing.logo ||
                    jobMeta.logo ||
                    "";

                mergedByName.set(nameKey, {
                    ...existing,
                    id: existing.id || `rec_comp_${rec.id || idx}`,
                    name: custom.name || rawName,
                    shortName: existing.shortName || getShortName(rawName),
                    logo: resolvedLogo,
                    image: resolvedLogo,
                    companyType: existing.companyType || "Doanh nghiệp tư nhân / TNHH",
                    size: custom.size || rec.companySize || existing.size || jobMeta.size || "",
                    location:
                        custom.location ||
                        rec.location ||
                        existing.location ||
                        jobMeta.location ||
                        "Việt Nam",
                    industry:
                        custom.industry ||
                        rec.companyIndustry ||
                        rec.industry ||
                        existing.industry ||
                        jobMeta.industry ||
                        "Đa ngành nghề",
                    website:
                        custom.website ||
                        rec.companyWebsite ||
                        existing.website ||
                        jobMeta.website ||
                        "",
                    address:
                        custom.address ||
                        rec.companyAddress ||
                        existing.address ||
                        jobMeta.address ||
                        "",
                    description:
                        custom.description ||
                        rec.companyDescription ||
                        existing.description ||
                        jobMeta.description ||
                        "",
                    contactName: rec.fullName || existing.contactName || "",
                    contactEmail: rec.email || existing.contactEmail || "",
                    contactPhone: rec.phone || existing.contactPhone || "",
                    isVerified: true,
                    verified: true,
                    jobCount: actualJobCount
                });
            });
        }
    } catch {
        // Bỏ qua lỗi đọc storage
    }

    // Bước C: Gộp thêm các công ty xuất hiện trong tin tuyển dụng hoặc hồ sơ tùy chỉnh
    customProfilesByName.forEach((custom, nameKey) => {
        if (!mergedByName.has(nameKey)) {
            const jobMeta = jobMetaByName.get(nameKey) || {};
            const resolvedLogo = custom.logo || jobMeta.logo || "";
            mergedByName.set(nameKey, {
                id: custom.id || `job_comp_${encodeURIComponent(nameKey)}`,
                name: custom.name,
                shortName: getShortName(custom.name),
                logo: resolvedLogo,
                image: resolvedLogo,
                companyType: "Doanh nghiệp tuyển dụng",
                size: custom.size || jobMeta.size || "",
                location: custom.location || jobMeta.location || "Việt Nam",
                industry: custom.industry || jobMeta.industry || "Đa ngành nghề",
                website: custom.website || jobMeta.website || "",
                address: custom.address || jobMeta.address || "",
                description: custom.description || jobMeta.description || "",
                isVerified: true,
                verified: true,
                jobCount: jobCountByName.get(nameKey) || 0
            });
        }
    });

    jobMetaByName.forEach((meta, nameKey) => {
        if (!mergedByName.has(nameKey)) {
            mergedByName.set(nameKey, {
                id: `job_comp_${encodeURIComponent(nameKey)}`,
                name: meta.name,
                shortName: getShortName(meta.name),
                logo: meta.logo,
                image: meta.logo,
                companyType: "Doanh nghiệp tuyển dụng",
                size: meta.size || "",
                location: meta.location,
                industry: meta.industry,
                website: meta.website || "",
                address: meta.address || "",
                description: meta.description || "",
                isVerified: true,
                verified: true,
                jobCount: jobCountByName.get(nameKey) || 0
            });
        }
    });

    return Array.from(mergedByName.values()).sort(
        (a, b) => (Number(b.jobCount) || 0) - (Number(a.jobCount) || 0)
    );
}

// Lấy toàn bộ danh sách công ty
export async function getAllCompanies({ forceRefresh = false } = {}) {
    const cached = readCompaniesCache();
    const isCacheFresh = cached && Date.now() - lastFetchTime < CACHE_TTL;

    if (cached && !forceRefresh) {
        if (!isCacheFresh) {
            fetchFreshCompaniesFromServer()
                .then(() => window.dispatchEvent(new Event("companiesUpdated")))
                .catch(() => {});
        }
        return await enrichAndSortCompanies(cached);
    }

    try {
        const fresh = await fetchFreshCompaniesFromServer();
        return await enrichAndSortCompanies(fresh);
    } catch (error) {
        console.error("Lỗi fetch API công ty:", error);
        if (cached) return await enrichAndSortCompanies(cached);
        return await enrichAndSortCompanies([]);
    }
}

export const fetchAllCompaniesFromApi = getAllCompanies;

export async function getTopFeaturedCompanies(limit = 10) {
    const sorted = await getAllCompanies();
    return sorted.slice(0, limit);
}

// Lấy chi tiết 1 công ty theo id, _id, slug hoặc tên công ty
export async function getCompanyById(idOrSlug) {
    const companies = await getAllCompanies();
    const decoded = decodeURIComponent(String(idOrSlug || "")).trim();
    const normalizedTarget = normalizeName(
        decoded.replace(/^job_comp_/, "")
    );

    return (
        companies.find(
            (item) =>
                String(item.id) === decoded ||
                String(item._id) === decoded ||
                (normalizedTarget && normalizeName(item.name) === normalizedTarget)
        ) || null
    );
}