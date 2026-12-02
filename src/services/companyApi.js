import { fetchAllJobsFromApi } from "./jobApi";

const API_KEY = "6afb13736244b5866ead127e";
const BASE_URL = `https://mindx-mockup-server.vercel.app/api/resources/companies?apiKey=${API_KEY}`;

const COMPANIES_CACHE_KEY = "jobvn_companies_api_cache";
const RECRUITER_USERS_KEY = "jobvn_recruiter_users";
const CACHE_TTL = 5 * 60 * 1000; // Cache có hiệu lực 5 phút

let memoryCompaniesCache = null;
let lastFetchTime = 0;
let inFlightCompaniesPromise = null; // Chống gọi trùng request cùng lúc

function normalizeName(name) {
    return (name || "").trim().toLowerCase();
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

// 4. Gọi API thật và chống gọi trùng lặp (Request Deduplication)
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

// 5. Đồng bộ số lượng việc làm thực tế & xếp hạng Top Công ty nổi bật theo jobCount giảm dần
async function enrichAndSortCompanies(baseCompanies = []) {
    let allJobs = [];
    try {
        const jobs = await fetchAllJobsFromApi();
        if (Array.isArray(jobs)) allJobs = jobs;
    } catch {
        allJobs = [];
    }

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
            if (!jobMetaByName.has(nameKey)) {
                jobMetaByName.set(nameKey, {
                    name: rawName,
                    logo: job.companyLogo || job.logo || job.image || "",
                    location: job.location || "Việt Nam",
                    industry: job.industry || "Đa ngành nghề"
                });
            }
        }
    });

    const mergedByName = new Map();

    // Bước A: Cập nhật jobCount cho danh sách công ty gốc từ API
    baseCompanies.forEach((comp) => {
        const compId = comp.id ?? comp._id;
        const rawName = (comp.name || comp.companyName || "").trim();
        const nameKey = normalizeName(rawName);

        const countFromId =
            compId !== undefined && compId !== null
                ? jobCountById.get(String(compId).trim()) || 0
                : 0;
        const countFromName = nameKey ? jobCountByName.get(nameKey) || 0 : 0;

        // Lấy số lượng thực tế từ danh sách việc làm hiện tại (tự động tăng/giảm khi đăng/xóa tin)
        const actualJobCount = Math.max(countFromId, countFromName);

        const enriched = {
            ...comp,
            name: rawName || comp.name,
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

                const existing = mergedByName.get(nameKey);
                const actualJobCount = jobCountByName.get(nameKey) || 0;

                mergedByName.set(nameKey, {
                    id: existing?.id || `rec_comp_${rec.id || idx}`,
                    name: rawName,
                    logo: rec.companyLogo || rec.logo || existing?.logo || "",
                    image: rec.companyLogo || rec.logo || existing?.image || "",
                    location: rec.location || existing?.location || "Việt Nam",
                    industry: rec.industry || existing?.industry || "Doanh nghiệp tuyển dụng",
                    verified: true,
                    ...existing,
                    jobCount: actualJobCount
                });
            });
        }
    } catch {
        // Bỏ qua lỗi đọc storage
    }

    // Bước C: Gộp thêm các công ty xuất hiện trong tin tuyển dụng nhưng chưa có trong danh sách trên
    jobMetaByName.forEach((meta, nameKey) => {
        if (!mergedByName.has(nameKey)) {
            mergedByName.set(nameKey, {
                id: `job_comp_${nameKey}`,
                name: meta.name,
                logo: meta.logo,
                image: meta.logo,
                location: meta.location,
                industry: meta.industry,
                verified: true,
                jobCount: jobCountByName.get(nameKey) || 0
            });
        }
    });

    // Bước D: Sắp xếp giảm dần theo jobCount -> Công ty nhiều việc làm hơn sẽ tự động lên Top
    return Array.from(mergedByName.values()).sort(
        (a, b) => (Number(b.jobCount) || 0) - (Number(a.jobCount) || 0)
    );
}

// Lấy toàn bộ danh sách công ty (Ưu tiên Cache tức thì + Cập nhật ngầm + Xếp hạng Top)
export async function getAllCompanies({ forceRefresh = false } = {}) {
    const cached = readCompaniesCache();
    const isCacheFresh = cached && Date.now() - lastFetchTime < CACHE_TTL;

    // 1. Có cache -> trả về ngay lập tức (< 5ms) kèm số lượng việc làm mới nhất
    if (cached && !forceRefresh) {
        if (!isCacheFresh) {
            fetchFreshCompaniesFromServer()
                .then(() => window.dispatchEvent(new Event("companiesUpdated")))
                .catch(() => {});
        }
        return await enrichAndSortCompanies(cached);
    }

    // 2. Chưa có cache -> tải từ server (có timeout 8s + retry)
    try {
        const fresh = await fetchFreshCompaniesFromServer();
        return await enrichAndSortCompanies(fresh);
    } catch (error) {
        console.error("Lỗi fetch API công ty:", error);
        if (cached) return await enrichAndSortCompanies(cached);
        return await enrichAndSortCompanies([]);
    }
}

// Alias tương thích nếu có component gọi fetchAllCompaniesFromApi
export const fetchAllCompaniesFromApi = getAllCompanies;

// Lấy danh sách Top Công ty nổi bật
export async function getTopFeaturedCompanies(limit = 10) {
    const sorted = await getAllCompanies();
    return sorted.slice(0, limit);
}

// Lấy chi tiết 1 công ty theo id hoặc _id
export async function getCompanyById(id) {
    const companies = await getAllCompanies();
    return (
        companies.find(
            (item) => String(item.id) === String(id) || String(item._id) === String(id)
        ) || null
    );
}