import { getAllJobs } from "@/services/jobApi";

const API_KEY = "6afb13736244b5866ead127e";
const RESOURCE_URL = "https://mindx-mockup-server.vercel.app/api/resources/applications";
const BASE_URL = `${RESOURCE_URL}?apiKey=${API_KEY}`;

const READ_NOTIFICATIONS_KEY = "jobvn_read_application_results";

// Fetch có giới hạn thời gian chờ (8s) & tự thử lại 1 lần khi server cold-start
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

// 1. Lấy toàn bộ danh sách đơn ứng tuyển trực tiếp từ API MindX
export async function getAllJobApplicationsFromApi() {
    try {
        const response = await fetchWithTimeoutAndRetry(BASE_URL, {}, 8000, 1);
        const result = await response.json();

        let apiApps = [];
        if (Array.isArray(result)) apiApps = result;
        else if (Array.isArray(result?.data)) apiApps = result.data;
        else if (Array.isArray(result?.data?.data)) apiApps = result.data.data;

        return apiApps
            .map((app) => ({
                ...app,
                id: String(app._id || app.id || ""),
                _id: String(app._id || app.id || "")
            }))
            .sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));
    } catch (error) {
        console.error("Lỗi lấy danh sách đơn ứng tuyển từ API:", error);
        return [];
    }
}

// 2. Nộp đơn ứng tuyển mới -> Gửi thẳng lên API MindX (POST)
export async function submitJobApplication(applicationData) {
    const newApplication = {
        jobId: String(applicationData.jobId || ""),
        jobTitle: applicationData.jobTitle || "Vị trí tuyển dụng",
        companyName: applicationData.companyName || "",
        recruiterEmail: (applicationData.recruiterEmail || "").trim().toLowerCase(),
        candidateName: applicationData.candidateName || "Ứng viên JobVN",
        candidateEmail: (applicationData.candidateEmail || "").trim().toLowerCase(),
        candidatePhone: applicationData.candidatePhone || "",
        cvLink: applicationData.cvLink || "",
        coverLetter: applicationData.coverLetter || "",
        status: "pending", // pending | accepted | rejected
        recruiterFeedback: "",
        respondedAt: "",
        appliedAt: new Date().toISOString()
    };

    const response = await fetchWithTimeoutAndRetry(
        BASE_URL,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(newApplication)
        },
        10000,
        1
    );

    const result = await response.json();
    const created = result?.data || result || {};
    const savedApp = {
        ...newApplication,
        ...created,
        id: String(created._id || created.id || Date.now()),
        _id: String(created._id || created.id || Date.now())
    };

    window.dispatchEvent(new Event("applicationsUpdated"));
    return savedApp;
}

// 3. Nhà tuyển dụng TRẢ KẾT QUẢ cho ứng viên (cập nhật lên API MindX)
export async function respondToApplicationInApi(application, { status, feedback }) {
    const targetId = application?._id || application?.id;
    if (!targetId) throw new Error("Không tìm thấy mã hồ sơ ứng tuyển!");

    const updatedPayload = {
        ...application,
        status, // "accepted" | "rejected"
        recruiterFeedback: (feedback || "").trim(),
        respondedAt: new Date().toISOString()
    };

    // Loại bỏ các trường nội bộ _id/id trong body nếu server không cho ghi đè
    const { _id, id, ...bodyWithoutId } = updatedPayload;

    try {
        await fetchWithTimeoutAndRetry(
            `${RESOURCE_URL}/${targetId}?apiKey=${API_KEY}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(bodyWithoutId)
            },
            8000,
            1
        );
    } catch {
        // Fallback nếu server dùng PATCH thay vì PUT
        await fetchWithTimeoutAndRetry(
            `${RESOURCE_URL}/${targetId}?apiKey=${API_KEY}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(bodyWithoutId)
            },
            8000,
            1
        );
    }

    window.dispatchEvent(new Event("applicationsUpdated"));
    return updatedPayload;
}

// 4. Lấy danh sách thông báo kết quả cho Ứng viên đang đăng nhập
export async function getCandidateNotificationsFromApi(candidateUser) {
    if (!candidateUser?.email) return [];

    const myEmail = candidateUser.email.trim().toLowerCase();
    const allApps = await getAllJobApplicationsFromApi();
    const readIds = getReadNotificationIds();

    return allApps
        .filter((app) => {
            const appCandidateEmail = (app.candidateEmail || "").trim().toLowerCase();
            const hasResult = app.status === "accepted" || app.status === "rejected";
            return appCandidateEmail === myEmail && hasResult;
        })
        .map((app) => ({
            ...app,
            isRead: readIds.includes(`${app.id}_${app.respondedAt || ""}`)
        }))
        .sort((a, b) => new Date(b.respondedAt || b.appliedAt) - new Date(a.respondedAt || a.appliedAt));
}

export function getReadNotificationIds() {
    try {
        const raw = localStorage.getItem(READ_NOTIFICATIONS_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
}

export function markNotificationsAsRead(notifications = []) {
    const existing = new Set(getReadNotificationIds());
    notifications.forEach((item) => {
        existing.add(`${item.id}_${item.respondedAt || ""}`);
    });
    localStorage.setItem(READ_NOTIFICATIONS_KEY, JSON.stringify(Array.from(existing)));
    window.dispatchEvent(new Event("notificationsRead"));
}

// 5. Lấy danh sách đơn ứng tuyển từ API cho riêng tài khoản Nhà tuyển dụng đang đăng nhập
export async function getApplicationsForRecruiterFromApi(recruiterUser) {
    if (!recruiterUser) return [];

    const myEmail = (recruiterUser.email || "").trim().toLowerCase();
    const myCompany = (recruiterUser.companyName || "").trim().toLowerCase();

    const [allApps, allJobs] = await Promise.all([
        getAllJobApplicationsFromApi(),
        getAllJobs()
    ]);

    const myJobIds = new Set(
        allJobs
            .filter((job) => {
                const jobEmail = (job.recruiterEmail || "").trim().toLowerCase();
                const jobCompany = (job.companyName || job.company || "").trim().toLowerCase();
                if (jobEmail) return myEmail && jobEmail === myEmail;
                return Boolean(job.isRecruiterPost) && myCompany && jobCompany === myCompany;
            })
            .map((job) => String(job._id || job.id))
    );

    return allApps.filter((app) => {
        const appEmail = (app.recruiterEmail || "").trim().toLowerCase();
        const appCompany = (app.companyName || "").trim().toLowerCase();
        const isMyJob = app.jobId && myJobIds.has(String(app.jobId));

        if (isMyJob) return true;
        if (appEmail) return myEmail && appEmail === myEmail;
        return myCompany && appCompany === myCompany;
    });
}

// 6. Xóa toàn bộ đơn ứng tuyển trên API gắn với tin tuyển dụng đã bị xóa (DELETE)
export async function deleteApplicationsByJobId(jobId) {
    if (jobId === undefined || jobId === null) return;
    const strId = String(jobId);

    const allApps = await getAllJobApplicationsFromApi();
    const appsToDelete = allApps.filter((app) => String(app.jobId) === strId);

    await Promise.allSettled(
        appsToDelete.map((app) => {
            const targetId = app._id || app.id;
            if (!targetId) return Promise.resolve();
            return fetchWithTimeoutAndRetry(
                `${RESOURCE_URL}/${targetId}?apiKey=${API_KEY}`,
                { method: "DELETE" },
                6000,
                0
            );
        })
    );

    window.dispatchEvent(new Event("applicationsUpdated"));
}
// 7. Xóa vĩnh viễn 1 hồ sơ ứng tuyển trên API MindX (sau khi đã trả kết quả)
export async function deleteApplicationById(applicationId) {
    if (!applicationId) return;
    const targetId = String(applicationId);

    await fetchWithTimeoutAndRetry(
        `${RESOURCE_URL}/${targetId}?apiKey=${API_KEY}`,
        { method: "DELETE" },
        8000,
        1
    );

    window.dispatchEvent(new Event("applicationsUpdated"));
}