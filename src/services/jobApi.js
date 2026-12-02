const API_KEY = "6afb13736244b5866ead127e";
const RESOURCE_URL = "https://mindx-mockup-server.vercel.app/api/resources/jobs";
const BASE_URL = `${RESOURCE_URL}?apiKey=${API_KEY}`;

const RECRUITER_JOBS_STORAGE_KEY = "jobvn_recruiter_posted_jobs";
const APPLICATIONS_STORAGE_KEY = "jobvn_job_applications";
const SAVED_JOBS_STORAGE_KEY = "jobvn_saved_jobs";
const JOBS_CACHE_KEY = "jobvn_jobs_api_cache";
const CACHE_TTL = 5 * 60 * 1000; // Cache có hiệu lực 5 phút

let memoryJobsCache = null;
let lastFetchTime = 0;
let inFlightJobsPromise = null; // Chống gọi trùng request cùng lúc

// Chuẩn hóa chuỗi tiếng Việt không dấu để so sánh tìm kiếm & khu vực
export function normalizeText(str = "") {
    return String(str)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

const HCM_ALIASES = ["tphochiminh", "hochiminh", "tphcm", "hcm", "saigon"];

export function isLocationMatch(jobLocation = "", filterLocation = "") {
    const filterKey = normalizeText(filterLocation);
    if (!filterKey || filterKey === "all" || filterKey === "tatcakhuvuc") {
        return true;
    }

    const jobKey = normalizeText(jobLocation);
    if (!jobKey) return false;

    if (HCM_ALIASES.includes(filterKey) && HCM_ALIASES.includes(jobKey)) {
        return true;
    }

    return jobKey.includes(filterKey) || filterKey.includes(jobKey);
}

// ==========================================
// CÁC HÀM TỐI ƯU TỐC ĐỘ (CACHE, TIMEOUT, RETRY)
// ==========================================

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
            // Đợi 500ms rồi thử lại lần 2
            await new Promise((resolve) => setTimeout(resolve, 500));
        }
    }
}

// 2. Đọc dữ liệu từ RAM hoặc sessionStorage
function readJobsCache() {
    if (memoryJobsCache) return memoryJobsCache;
    try {
        const raw = sessionStorage.getItem(JOBS_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.data)) {
            memoryJobsCache = parsed.data;
            lastFetchTime = parsed.timestamp || 0;
            return parsed.data;
        }
    } catch {
        // Bỏ qua lỗi đọc storage
    }
    return null;
}

// 3. Lưu dữ liệu vào RAM và sessionStorage
function writeJobsCache(data) {
    memoryJobsCache = data;
    lastFetchTime = Date.now();
    try {
        sessionStorage.setItem(
            JOBS_CACHE_KEY,
            JSON.stringify({ data, timestamp: lastFetchTime })
        );
    } catch {
        // Bỏ qua nếu trình duyệt đầy bộ nhớ
    }
}

// 4. Xóa cache khi có dữ liệu thêm/xóa mới
function clearJobsCache() {
    memoryJobsCache = null;
    lastFetchTime = 0;
    try {
        sessionStorage.removeItem(JOBS_CACHE_KEY);
    } catch {
        // Bỏ qua
    }
}

// 5. Gọi API thật và chống gọi trùng lặp (Request Deduplication)
async function fetchFreshJobsFromServer() {
    if (inFlightJobsPromise) return inFlightJobsPromise;

    inFlightJobsPromise = (async () => {
        try {
            const response = await fetchWithTimeoutAndRetry(BASE_URL, {}, 8000, 1);
            const result = await response.json();

            let apiJobs = [];
            if (Array.isArray(result)) apiJobs = result;
            else if (Array.isArray(result?.data)) apiJobs = result.data;
            else if (Array.isArray(result?.data?.data)) apiJobs = result.data.data;

            writeJobsCache(apiJobs);
            return apiJobs;
        } finally {
            inFlightJobsPromise = null;
        }
    })();

    return inFlightJobsPromise;
}

// ==========================================
// QUẢN LÝ TIN TUYỂN DỤNG (NHÀ TUYỂN DỤNG & API)
// ==========================================

// Lấy toàn bộ danh sách tin do các Nhà tuyển dụng đăng lưu đồng bộ cục bộ
export function getLocalRecruiterJobs() {
    try {
        const raw = localStorage.getItem(RECRUITER_JOBS_STORAGE_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
}

// Hàm kiểm tra 1 tin tuyển dụng có thuộc về tài khoản Nhà tuyển dụng đang đăng nhập hay không
function isJobOwnedByRecruiter(job, recruiterUser) {
    if (!job || !recruiterUser) return false;

    const myEmail = (recruiterUser.email || "").trim().toLowerCase();
    const myCompany = (recruiterUser.companyName || "").trim().toLowerCase();

    const jobEmail = (job.recruiterEmail || "").trim().toLowerCase();
    const jobCompany = (job.companyName || job.company || "").trim().toLowerCase();

    // 1. Ưu tiên khớp chính xác theo email tài khoản Nhà tuyển dụng đã đăng tin
    if (jobEmail) {
        return Boolean(myEmail && jobEmail === myEmail);
    }

    // 2. Dự phòng cho các tin cũ chưa lưu email -> đối chiếu theo tên công ty (chỉ áp dụng cho bài Nhà tuyển dụng đăng)
    return Boolean(job.isRecruiterPost && myCompany && jobCompany === myCompany);
}

// Chỉ lấy danh sách tin tuyển dụng thuộc riêng tài khoản Nhà tuyển dụng đang đăng nhập
export function getRecruiterJobsByUser(recruiterUser) {
    if (!recruiterUser) return [];
    const allRecruiterJobs = getLocalRecruiterJobs();
    return allRecruiterJobs.filter((job) => isJobOwnedByRecruiter(job, recruiterUser));
}

// Gộp tin mới đăng với danh sách từ API (loại bỏ trùng lặp ID / clientId)
function mergeWithRecruiterJobs(apiJobs = []) {
    const localRecruiterJobs = getLocalRecruiterJobs();
    const existingKeys = new Set(
        apiJobs.flatMap((j) =>
            [String(j.id), String(j._id), String(j.clientId)].filter(
                (v) => v && v !== "undefined" && v !== "null"
            )
        )
    );
    const uniqueLocalJobs = localRecruiterJobs.filter(
        (j) =>
            !existingKeys.has(String(j.id)) &&
            !existingKeys.has(String(j._id)) &&
            !existingKeys.has(String(j.clientId))
    );

    return [...uniqueLocalJobs, ...apiJobs];
}

// Chuẩn hóa cấu trúc dữ liệu tin tuyển dụng khớp 100% với bộ lọc & JobCard
function normalizeRecruiterJob(job) {
    const skillsArray = Array.isArray(job.skills)
        ? job.skills
        : typeof job.skills === "string"
        ? job.skills.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

    // Ưu tiên _id thật từ MindX Mockup Server cấp nếu có
    const serverId = job._id ? String(job._id) : "";
    const clientId = job.clientId ? String(job.clientId) : String(job.id || `rec_${Date.now()}`);
    const resolvedId = serverId || clientId;

    const resolvedLogo = job.companyLogo || job.logo || job.image || "/images/JobVN.png";
    const resolvedCompany = job.companyName || job.company || "";

    return {
        id: resolvedId,
        _id: serverId || resolvedId,
        clientId,
        title: job.title || "",
        company: resolvedCompany,
        companyName: resolvedCompany,
        logo: resolvedLogo,
        companyLogo: resolvedLogo,
        image: resolvedLogo,
        recruiterEmail: (job.recruiterEmail || "").trim().toLowerCase(),
        location: job.location || "Hà Nội",
        industry: job.industry || "Công nghệ thông tin",
        salary: job.salary || "Thỏa thuận",
        salaryRange: job.salaryRange || job.salary || "Thỏa thuận",
        workMode: job.workMode || job.type || "Toàn thời gian",
        type: job.type || job.workMode || "Toàn thời gian",
        experience: job.experience || "1 - 2 năm",
        position: job.position || "Nhân viên",
        postedTime: job.postedTime || "Hôm nay",
        skills: skillsArray,
        description: job.description || "",
        requirements: job.requirements || job.description || "",
        benefits: job.benefits || "Thưởng tháng 13, BHXH đầy đủ, môi trường năng động.",
        createdAt: job.createdAt || new Date().toLocaleDateString("vi-VN"),
        isRecruiterPost: true
    };
}

// Đăng bài tuyển dụng mới lên MindX Mockup Server & đồng bộ ngay vào danh sách việc làm
export async function createJobInApi(jobPayload) {
    const uniqueClientId = `rec_${Date.now()}`;
    const normalizedJob = normalizeRecruiterJob({
        ...jobPayload,
        id: uniqueClientId,
        clientId: uniqueClientId
    });

    // Không gửi _id giả lên server để tránh server từ chối hoặc trùng khóa
    const payloadForServer = { ...normalizedJob };
    delete payloadForServer._id;

    let serverSavedJob = null;

    try {
        const response = await fetchWithTimeoutAndRetry(
            BASE_URL,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payloadForServer)
            },
            8000,
            1
        );

        const result = await response.json();
        const createdData = result?.data || result;
        if (createdData && typeof createdData === "object") {
            serverSavedJob = normalizeRecruiterJob({
                ...normalizedJob,
                ...createdData,
                _id: createdData._id || createdData.id,
                clientId: uniqueClientId,
                recruiterEmail: normalizedJob.recruiterEmail
            });
        }
    } catch (error) {
        console.warn("Lỗi gửi POST lên MindX Mockup Server:", error);
    }

    const finalJob = serverSavedJob || normalizedJob;

    // Lưu thêm bản đồng bộ để hiển thị ngay lập tức trên Trang Tìm việc làm
    const currentLocal = getLocalRecruiterJobs();
    const updatedLocal = [
        finalJob,
        ...currentLocal.filter(
            (item) =>
                String(item.id) !== String(finalJob.id) &&
                String(item._id) !== String(finalJob._id) &&
                String(item.clientId) !== String(finalJob.clientId)
        )
    ];
    localStorage.setItem(RECRUITER_JOBS_STORAGE_KEY, JSON.stringify(updatedLocal));

    // Xóa cache cũ để lần tải tiếp theo đồng bộ dữ liệu mới nhất
    clearJobsCache();
    window.dispatchEvent(new Event("jobsUpdated"));
    return finalJob;
}

// Xóa tin tuyển dụng trên MindX Mockup Server, danh sách đồng bộ và dọn sạch đơn ứng tuyển liên quan
export async function deleteJobInApi(jobOrId) {
    const isObj = jobOrId && typeof jobOrId === "object";
    const rawId = isObj ? jobOrId.id : jobOrId;
    const rawServerId = isObj ? jobOrId._id : null;
    const rawClientId = isObj ? jobOrId.clientId : null;

    // Gom tất cả các mã định danh có thể có của tin tuyển dụng này
    const candidateIds = new Set(
        [rawId, rawServerId, rawClientId]
            .filter((v) => v !== undefined && v !== null && String(v).trim() !== "")
            .map((v) => String(v).trim())
    );

    // Tra cứu thêm trên dữ liệu thật của Server để chắc chắn lấy đúng _id trong database
    try {
        const freshServerJobs = await fetchFreshJobsFromServer();
        freshServerJobs.forEach((srvJob) => {
            const sId = String(srvJob._id || "");
            const jId = String(srvJob.id || "");
            const cId = String(srvJob.clientId || "");

            const isMatchedById =
                candidateIds.has(sId) || candidateIds.has(jId) || candidateIds.has(cId);

            // Dự phòng khớp theo tiêu đề + email nhà tuyển dụng nếu bản ghi cũ trên server không lưu clientId
            const isMatchedByMeta =
                isObj &&
                jobOrId.title &&
                srvJob.title === jobOrId.title &&
                (srvJob.recruiterEmail || "").toLowerCase() ===
                    (jobOrId.recruiterEmail || "").toLowerCase();

            if (isMatchedById || isMatchedByMeta) {
                if (sId) candidateIds.add(sId);
                if (jId) candidateIds.add(jId);
                if (cId) candidateIds.add(cId);
            }
        });
    } catch {
        // Tiếp tục xóa bằng danh sách ID hiện có nếu không tải được server
    }

    // Gửi lệnh DELETE tới MindX Mockup Server cho từng ID hợp lệ
    for (const targetId of candidateIds) {
        try {
            const res = await fetch(`${RESOURCE_URL}/${encodeURIComponent(targetId)}?apiKey=${API_KEY}`, {
                method: "DELETE"
            });
            if (res.ok) {
                break; // Đã xóa thành công bản ghi trên server
            }
        } catch (err) {
            console.warn(`Không thể xóa ID ${targetId} trên server:`, err);
        }
    }

    // 1. Xóa khỏi danh sách tin đã đăng của Nhà tuyển dụng trong localStorage
    const updatedLocal = getLocalRecruiterJobs().filter((item) => {
        const itemIds = [item.id, item._id, item.clientId].map((v) => String(v || ""));
        return !itemIds.some((idVal) => idVal && candidateIds.has(idVal));
    });
    localStorage.setItem(RECRUITER_JOBS_STORAGE_KEY, JSON.stringify(updatedLocal));

    // 2. Xóa toàn bộ hồ sơ ứng tuyển gắn với tin tuyển dụng này
    try {
        const rawApps = localStorage.getItem(APPLICATIONS_STORAGE_KEY);
        if (rawApps) {
            const apps = JSON.parse(rawApps);
            if (Array.isArray(apps)) {
                const remainingApps = apps.filter(
                    (app) => !candidateIds.has(String(app.jobId || ""))
                );
                localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(remainingApps));
            }
        }
    } catch {
        // Bỏ qua lỗi đọc/ghi storage
    }

    // 3. Xóa khỏi danh sách tin đã lưu của ứng viên (nếu có)
    try {
        const rawSaved = localStorage.getItem(SAVED_JOBS_STORAGE_KEY);
        if (rawSaved) {
            const savedIds = JSON.parse(rawSaved);
            if (Array.isArray(savedIds)) {
                localStorage.setItem(
                    SAVED_JOBS_STORAGE_KEY,
                    JSON.stringify(savedIds.filter((id) => !candidateIds.has(String(id))))
                );
            }
        }
    } catch {
        // Bỏ qua
    }

    // Xóa cache để lần gọi getAllJobs() tiếp theo lấy danh sách sạch từ server
    clearJobsCache();
    window.dispatchEvent(new Event("applicationsUpdated"));
    window.dispatchEvent(new Event("jobsUpdated"));
}

// ==========================================
// CÁC HÀM TRUY VẤN VIỆC LÀM (ĐÃ TỐI ƯU CACHE)
// ==========================================

// Lấy toàn bộ danh sách việc làm (Ưu tiên Cache tức thì + Cập nhật ngầm)
export async function getAllJobs({ forceRefresh = false } = {}) {
    const cached = readJobsCache();
    const isCacheFresh = cached && Date.now() - lastFetchTime < CACHE_TTL;

    // 1. Có cache -> trả về ngay lập tức (< 5ms) để giao diện không bị chờ
    if (cached && !forceRefresh) {
        if (!isCacheFresh) {
            // Cache quá 5 phút -> âm thầm cập nhật ở nền
            fetchFreshJobsFromServer()
                .then(() => window.dispatchEvent(new Event("jobsUpdated")))
                .catch(() => {});
        }
        return mergeWithRecruiterJobs(cached);
    }

    // 2. Chưa có cache -> tải từ server (có timeout 8s + retry)
    try {
        const freshJobs = await fetchFreshJobsFromServer();
        return mergeWithRecruiterJobs(freshJobs);
    } catch (error) {
        console.error("Lỗi fetch API việc làm:", error);
        // Nếu server chậm/lỗi nhưng có cache cũ thì dùng cache cũ cứu nguy
        if (cached) return mergeWithRecruiterJobs(cached);
        return mergeWithRecruiterJobs([]);
    }
}

// Alias tương thích với các file đã import fetchAllJobsFromApi
export const fetchAllJobsFromApi = getAllJobs;

// Lấy chi tiết 1 việc làm theo id hoặc _id
export async function getJobById(id) {
    const jobs = await getAllJobs();
    return (
        jobs.find(
            (item) =>
                String(item.id) === String(id) ||
                String(item._id) === String(id) ||
                String(item.clientId) === String(id)
        ) || null
    );
}

// Lấy danh sách việc làm nổi bật
export async function getFeaturedJobs(limit = 9) {
    const jobs = await getAllJobs();
    return jobs.slice(0, limit);
}

// Lấy danh sách việc làm theo công ty
export async function getJobsByCompanyId(companyId) {
    const jobs = await getAllJobs();
    return jobs.filter((item) => String(item.companyId) === String(companyId));
}

// Lọc danh sách việc làm theo từ khóa, khu vực và bộ lọc sidebar
export function filterJobsList(allJobs = [], filters = {}) {
    const {
        keyword = "",
        location = "",
        companyId = "",
        workModes = [],
        experiences = [],
        salaryRanges = [],
        postedTimes = [],
        positions = []
    } = filters;

    const rawKeyword = keyword.trim().toLowerCase();
    const normKeyword = normalizeText(keyword);

    const hasValueInList = (list, target) => {
        if (!Array.isArray(list) || list.length === 0) return true;
        const normTarget = normalizeText(target);
        return list.some((item) => normalizeText(item) === normTarget);
    };

    return allJobs.filter((job) => {
        if (companyId && String(job.companyId) !== String(companyId)) {
            return false;
        }

        if (rawKeyword) {
            const title = job.title || "";
            const company = job.company || job.companyName || "";
            const skills = Array.isArray(job.skills) ? job.skills.join(" ") : "";
            const combinedRaw = `${title} ${company} ${skills}`.toLowerCase();
            const combinedNorm = normalizeText(`${title} ${company} ${skills}`);

            if (
                !combinedRaw.includes(rawKeyword) &&
                (!normKeyword || !combinedNorm.includes(normKeyword))
            ) {
                return false;
            }
        }

        if (!isLocationMatch(job.location, location)) {
            return false;
        }

        if (!hasValueInList(workModes, job.workMode)) return false;
        if (!hasValueInList(experiences, job.experience)) return false;
        if (!hasValueInList(salaryRanges, job.salaryRange)) return false;
        if (!hasValueInList(postedTimes, job.postedTime)) return false;
        if (!hasValueInList(positions, job.position)) return false;

        return true;
    });
}

// Lấy và lọc danh sách việc làm trực tiếp từ API
export async function getJobs(filters = {}) {
    const jobs = await getAllJobs();
    return filterJobsList(jobs, filters);
}

// Đồng bộ các tin tuyển dụng của riêng Nhà tuyển dụng đang đăng nhập từ Server API về localStorage
export async function syncRecruiterJobsFromServer(recruiterUser) {
    if (!recruiterUser) return [];

    const myEmail = (recruiterUser.email || "").trim().toLowerCase();

    try {
        const freshServerJobs = await fetchFreshJobsFromServer();
        const matchedFromServer = freshServerJobs.filter((job) =>
            isJobOwnedByRecruiter(job, recruiterUser)
        );

        // Chỉ lọc các tin của chính tài khoản hiện tại trong localStorage (không gộp tin của công ty khác)
        const currentLocal = getLocalRecruiterJobs();
        const myLocalJobs = currentLocal.filter((job) =>
            isJobOwnedByRecruiter(job, recruiterUser)
        );

        const mergedMap = new Map();
        [...myLocalJobs, ...matchedFromServer].forEach((job) => {
            const normalized = normalizeRecruiterJob({
                ...job,
                recruiterEmail: job.recruiterEmail || myEmail
            });
            const key = String(normalized.clientId || normalized._id || normalized.id);
            if (key) {
                mergedMap.set(key, normalized);
            }
        });

        const myMergedJobs = Array.from(mergedMap.values());

        // Giữ nguyên tách biệt các tin của các tài khoản Nhà tuyển dụng khác ở trong localStorage
        const otherRecruitersJobs = currentLocal.filter(
            (job) => !isJobOwnedByRecruiter(job, recruiterUser)
        );

        localStorage.setItem(
            RECRUITER_JOBS_STORAGE_KEY,
            JSON.stringify([...myMergedJobs, ...otherRecruitersJobs])
        );

        return myMergedJobs;
    } catch {
        return getRecruiterJobsByUser(recruiterUser);
    }
}