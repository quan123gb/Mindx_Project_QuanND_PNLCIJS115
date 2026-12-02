const API_KEY = "6afb13736244b5866ead127e";
const USERS_API_URL = `https://mindx-mockup-server.vercel.app/api/resources/users?apiKey=${API_KEY}`;

const CANDIDATE_SESSION_KEY = "jobvn_current_candidate";
const RECRUITER_SESSION_KEY = "jobvn_current_recruiter";
const LOCAL_USERS_KEY = "jobvn_all_users_local";

function normalizeEmail(email) {
    return (email || "").trim().toLowerCase();
}

// Đọc danh sách tài khoản lưu cục bộ
function getLocalUsers() {
    try {
        const raw = localStorage.getItem(LOCAL_USERS_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
}

function saveLocalUser(user) {
    const list = getLocalUsers();
    const emailKey = normalizeEmail(user.email);
    const filtered = list.filter((u) => normalizeEmail(u.email) !== emailKey);
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify([user, ...filtered]));
}

// Lấy TOÀN BỘ tài khoản (gồm cả Ứng viên và Nhà tuyển dụng) để kiểm tra trùng email chéo
export async function getAllUsers() {
    const localUsers = getLocalUsers();
    try {
        const response = await fetch(USERS_API_URL);
        if (!response.ok) return localUsers;

        const result = await response.json();
        let apiUsers = [];
        if (Array.isArray(result)) apiUsers = result;
        else if (Array.isArray(result?.data)) apiUsers = result.data;
        else if (Array.isArray(result?.data?.data)) apiUsers = result.data.data;

        // Gộp danh sách từ API và localStorage (loại bỏ trùng lặp theo email)
        const mergedMap = new Map();
        [...apiUsers, ...localUsers].forEach((u) => {
            const key = normalizeEmail(u.email);
            if (key) mergedMap.set(key, u);
        });

        return Array.from(mergedMap.values());
    } catch {
        return localUsers;
    }
}

// Hàm kiểm tra Email đã tồn tại ở bất kỳ vai trò nào chưa (Ứng viên hoặc Nhà tuyển dụng)
export async function checkEmailConflict(email) {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) return null;

    const allUsers = await getAllUsers();
    const found = allUsers.find((u) => normalizeEmail(u.email) === cleanEmail);
    if (!found) return null;

    const existingRole = found.role === "recruiter" ? "recruiter" : "candidate";
    return {
        exists: true,
        role: existingRole,
        message:
            existingRole === "recruiter"
                ? "Email này đã được đăng ký cho tài khoản Nhà tuyển dụng! Vui lòng sử dụng email khác."
                : "Email này đã được đăng ký cho tài khoản Người tìm việc! Vui lòng sử dụng email khác."
    };
}

// Đăng ký tài khoản (Chặn trùng email giữa Người tìm việc và Nhà tuyển dụng)
export async function registerUser(userData, role = "candidate") {
    const cleanEmail = normalizeEmail(userData.email);
    const cleanPhone = (userData.phone || "").replace(/\D/g, "").trim();

    // 1. Kiểm tra trùng Email trên toàn bộ hệ thống (cả Ứng viên lẫn Nhà tuyển dụng)
    const conflict = await checkEmailConflict(cleanEmail);
    if (conflict?.exists) {
        throw new Error(conflict.message);
    }

    // 2. Kiểm tra trùng số điện thoại
    const allUsers = await getAllUsers();
    const isDuplicatePhone =
        cleanPhone !== "" &&
        allUsers.some((u) => (u.phone || "").replace(/\D/g, "").trim() === cleanPhone);
    if (isDuplicatePhone) {
        throw new Error("Số điện thoại này đã được đăng ký! Vui lòng dùng số khác.");
    }

    const newUserPayload = {
        fullName: (userData.fullName || "").trim(),
        companyName: role === "recruiter" ? (userData.companyName || "").trim() : undefined,
        companyLogo: role === "recruiter" ? userData.companyLogo || userData.logo || "" : undefined,
        email: cleanEmail,
        phone: cleanPhone,
        password: userData.password,
        role,
        createdAt: new Date().toISOString()
    };

    // 3. Lưu lên API `users`
    let savedUser = { id: `user_${Date.now()}`, ...newUserPayload };
    try {
        const response = await fetch(USERS_API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(newUserPayload)
        });
        if (response.ok) {
            const resJson = await response.json();
            const created = resJson?.data || resJson;
            if (created && typeof created === "object") {
                savedUser = { ...savedUser, ...created };
            }
        }
    } catch {
        // Vẫn lưu cục bộ nếu API tạm gián đoạn
    }

    saveLocalUser(savedUser);

    // Nếu đăng ký Nhà tuyển dụng -> lưu luôn phiên đăng nhập Nhà tuyển dụng
    if (role === "recruiter") {
        localStorage.setItem(RECRUITER_SESSION_KEY, JSON.stringify(savedUser));
        window.dispatchEvent(new Event("authChange"));
    }

    return savedUser;
}

// Đăng nhập đúng vai trò (Ngăn tài khoản Ứng viên đăng nhập nhầm vào Kênh Tuyển Dụng và ngược lại)
export async function loginUser({ email, password }, expectedRole = "candidate") {
    const cleanEmail = normalizeEmail(email);
    const allUsers = await getAllUsers();

    const matchedUser = allUsers.find(
        (u) => normalizeEmail(u.email) === cleanEmail && u.password === password
    );

    if (!matchedUser) {
        throw new Error("Email hoặc mật khẩu không chính xác!");
    }

    const actualRole = matchedUser.role === "recruiter" ? "recruiter" : "candidate";

    if (expectedRole === "recruiter" && actualRole !== "recruiter") {
        throw new Error(
            "Email này thuộc tài khoản Người tìm việc, không thể đăng nhập Kênh Tuyển Dụng!"
        );
    }

    if (expectedRole === "candidate" && actualRole === "recruiter") {
        throw new Error(
            "Email này thuộc tài khoản Nhà tuyển dụng! Vui lòng đăng nhập tại Kênh Tuyển Dụng."
        );
    }

    const storageKey =
        actualRole === "recruiter" ? RECRUITER_SESSION_KEY : CANDIDATE_SESSION_KEY;
    localStorage.setItem(storageKey, JSON.stringify(matchedUser));
    window.dispatchEvent(new Event("authChange"));

    return matchedUser;
}

// Lấy thông tin người dùng đang đăng nhập theo vai trò
export function getCurrentUser(role = "candidate") {
    try {
        const key = role === "recruiter" ? RECRUITER_SESSION_KEY : CANDIDATE_SESSION_KEY;
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

// Đăng xuất theo vai trò
export function logoutUser(role = "candidate") {
    const key = role === "recruiter" ? RECRUITER_SESSION_KEY : CANDIDATE_SESSION_KEY;
    localStorage.removeItem(key);
    window.dispatchEvent(new Event("authChange"));
}