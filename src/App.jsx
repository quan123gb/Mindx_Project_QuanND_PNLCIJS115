import React, { useState, useEffect, useContext } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router";
import { LanguageProvider, LanguageContext } from "@/components/layout/Header/Header";
import { ROUTES } from "@/constants";
import { getCurrentUser } from "@/services/authApi";
import { getAllJobs } from "@/services/jobApi";
import { getAllCompanies } from "@/services/companyApi";
import { LoginPage, RegisterPage } from "@/pages/auth";
import { HomePage } from "@/pages/home";
import {
    CompaniesByIndustryPage,
    CompaniesByLocationPage,
    CompaniesPage,
    CompanyDetailPage
} from "@/pages/companies";
import {
    JobPage,
    JobDetailPage,
    JobsByLocationPage,
    JobsByIndustryPage,
    JobsBySkillPage,
    JobApplyPage
} from "@/pages/jobs";
import { NotFoundPage } from "@/pages/errors";
import { CreateCvPage, OnlineInterviewPage } from "@/pages/tools";
import { GeminiChatBot } from "@/components/common/GeminiChatBot";
import { FindSuitableJobPage } from "@/pages/handbook";
import {
    RecruiterInterviewPage,
    RecruiterPostJobPage,
    RecruiterLoginForm,
    RecruiterRegisterForm
} from "@/pages/recruiter";

// Chặn truy cập trang Nhà tuyển dụng nếu chưa đăng nhập bằng tài khoản Nhà tuyển dụng
function RequireRecruiterAuth({ children }) {
    const location = useLocation();
    const recruiterUser = getCurrentUser("recruiter");
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    if (!recruiterUser) {
        return (
            <Navigate
                to={ROUTES.RECRUITER_LOGIN}
                replace
                state={{
                    from: location.pathname,
                    message:
                        language === "vi"
                            ? "Vui lòng đăng nhập bằng tài khoản Nhà tuyển dụng để tiếp tục."
                            : "Please sign in with your Employer account to continue."
                }}
            />
        );
    }

    return children;
}

function App() {
    const navigate = useNavigate();
    const location = useLocation();

    const [currentUser, setCurrentUser] = useState(() => getCurrentUser("candidate"));
    const [isLogin, setIsLogin] = useState(() => Boolean(getCurrentUser("candidate")));

    const [showModal, setShowModal] = useState(false);
    const [modalTitle, setModalTitle] = useState("");
    const [modalMessage, setModalMessage] = useState("");
    const [modalType, setModalType] = useState("success");

    // Tách biệt cờ hiển thị Popup của Ứng viên và Nhà tuyển dụng
    const showCandidateLogin = location.pathname === ROUTES.LOGIN;
    const showCandidateRegister = location.pathname === ROUTES.REGISTER;
    const showRecruiterLogin = location.pathname === ROUTES.RECRUITER_LOGIN;
    const showRecruiterRegister = location.pathname === ROUTES.RECRUITER_REGISTER;

    const handleOpenLogin = () => navigate(ROUTES.LOGIN);
    const handleOpenRegister = () => navigate(ROUTES.REGISTER);
    const handleCloseCandidateForm = () => navigate(ROUTES.HOME);
    const handleCloseRecruiterForm = () => navigate(ROUTES.HOME);

    const openModal = (title, message, type = "success") => {
        setModalTitle(title);
        setModalMessage(message);
        setModalType(type);
        setShowModal(true);
    };
    const closeModal = () => setShowModal(false);

    // 1. Đăng nhập & Đăng ký phía Trang Tìm việc làm (Ứng viên)
    const handleCandidateLoginSuccess = (userData) => {
        setCurrentUser(userData);
        setIsLogin(true);
        navigate(ROUTES.HOME, { replace: true });
        openModal(
            "Đăng nhập thành công!",
            `Chào mừng ứng viên ${userData.fullName || userData.name || "bạn"} quay trở lại JobVN.`
        );
    };

    const handleCandidateRegisterSuccess = () => {
        navigate(ROUTES.LOGIN);
        openModal(
            "Đăng ký tài khoản Ứng viên thành công!",
            "Tài khoản tìm việc của bạn đã sẵn sàng. Hãy đăng nhập để tiếp tục."
        );
    };

    // 2. Đăng nhập & Đăng ký phía Trang Nhà tuyển dụng
    const handleRecruiterLoginSuccess = (recruiterData) => {
        const redirectPath = location.state?.from || ROUTES.RECRUITER_HOME;
        navigate(redirectPath, { replace: true });
        openModal(
            "Đăng nhập Kênh Tuyển Dụng thành công!",
            `Chào mừng ${recruiterData.companyName || recruiterData.fullName} đến với JobVN Employer.`
        );
    };

    const handleRecruiterRegisterSuccess = () => {
        navigate(ROUTES.RECRUITER_LOGIN, { state: location.state });
        openModal(
            "Đăng ký Nhà tuyển dụng thành công!",
            "Tài khoản doanh nghiệp đã được tạo. Vui lòng đăng nhập để đăng tin tuyển dụng."
        );
    };

    // Đánh thức server & nạp sẵn dữ liệu Việc làm + Công ty vào Cache ngay khi mở web
    useEffect(() => {
        Promise.allSettled([getAllJobs(), getAllCompanies()]);
    }, []);

    // Đồng bộ trạng thái đăng nhập ứng viên khi chuyển trang hoặc khi đăng xuất
    useEffect(() => {
        const syncCandidateAuth = () => {
            const user = getCurrentUser("candidate");
            setCurrentUser(user);
            setIsLogin(Boolean(user));
        };

        syncCandidateAuth();
        window.addEventListener("authChange", syncCandidateAuth);
        window.addEventListener("storage", syncCandidateAuth);

        return () => {
            window.removeEventListener("authChange", syncCandidateAuth);
            window.removeEventListener("storage", syncCandidateAuth);
        };
    }, [location.pathname]);

    return (
        <LanguageProvider>
            <Routes>
                {/* TRANG CHỦ */}
                <Route
                    path={ROUTES.HOME}
                    element={
                        <div className="min-h-screen">
                            <HomePage
                                onLogin={handleOpenLogin}
                                onRegister={handleOpenRegister}
                            />
                            {isLogin && currentUser && (
                                <div className="fixed top-24 right-5 z-30 bg-white shadow-md rounded-lg px-5 py-3 text-sm font-medium text-gray-700 border border-gray-100">
                                    Xin chào, {currentUser.fullName || currentUser.name}
                                </div>
                            )}
                        </div>
                    }
                />

                {/* CÔNG TY */}
                <Route
                    path={ROUTES.COMPANIES}
                    element={<CompaniesPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.COMPANY_DETAIL}
                    element={<CompanyDetailPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.COMPANIES_BY_LOCATION}
                    element={<CompaniesByLocationPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.COMPANIES_BY_INDUSTRY}
                    element={<CompaniesByIndustryPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />

                {/* VIỆC LÀM */}
                <Route
                    path={ROUTES.JOBS}
                    element={<JobPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.JOB_DETAIL}
                    element={<JobDetailPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.JOBS_BY_LOCATION}
                    element={<JobsByLocationPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.JOBS_BY_INDUSTRY}
                    element={<JobsByIndustryPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.JOBS_BY_SKILL}
                    element={<JobsBySkillPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.JOB_APPLY}
                    element={<JobApplyPage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />

                {/* CẨM NANG & CÔNG CỤ ỨNG VIÊN */}
                <Route path={ROUTES.CREATE_CV} element={<CreateCvPage />} />
                <Route path={ROUTES.ONLINE_INTERVIEW} element={<OnlineInterviewPage />} />
                <Route path={ROUTES.FIND_SUITABLE_JOB} element={<FindSuitableJobPage />} />

                {/* KÊNH NHÀ TUYỂN DỤNG (BẮT BUỘC ĐĂNG NHẬP TÀI KHOẢN TUYỂN DỤNG) */}
                <Route
                    path={ROUTES.RECRUITER_HOME}
                    element={
                        <RequireRecruiterAuth>
                            <RecruiterPostJobPage />
                        </RequireRecruiterAuth>
                    }
                />
                <Route
                    path={ROUTES.RECRUITER_POST_JOB}
                    element={
                        <RequireRecruiterAuth>
                            <RecruiterPostJobPage />
                        </RequireRecruiterAuth>
                    }
                />
                <Route
                    path={ROUTES.RECRUITER_INTERVIEW}
                    element={
                        <RequireRecruiterAuth>
                            <RecruiterInterviewPage />
                        </RequireRecruiterAuth>
                    }
                />

                {/* NỀN PHÍA SAU KHI MỞ POPUP ĐĂNG NHẬP / ĐĂNG KÝ */}
                <Route
                    path={ROUTES.LOGIN}
                    element={<HomePage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.REGISTER}
                    element={<HomePage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.RECRUITER_LOGIN}
                    element={<HomePage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />
                <Route
                    path={ROUTES.RECRUITER_REGISTER}
                    element={<HomePage onLogin={handleOpenLogin} onRegister={handleOpenRegister} />}
                />

                <Route path="*" element={<NotFoundPage />} />
            </Routes>

            <GeminiChatBot />

            {/* POPUP ĐĂNG NHẬP ỨNG VIÊN */}
            {showCandidateLogin && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
                    onClick={handleCloseCandidateForm}
                >
                    <div
                        className="relative w-full max-w-5xl max-h-[95vh] overflow-y-auto rounded-xl bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={handleCloseCandidateForm}
                            className="absolute right-4 top-3 z-[110] text-3xl font-bold text-gray-500 hover:text-red-500 cursor-pointer"
                        >
                            ×
                        </button>
                        <LoginPage
                            onLogin={handleCandidateLoginSuccess}
                            onSwitchToRegister={handleOpenRegister}
                        />
                    </div>
                </div>
            )}

            {/* POPUP ĐĂNG KÝ ỨNG VIÊN */}
            {showCandidateRegister && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
                    onClick={handleCloseCandidateForm}
                >
                    <div
                        className="relative w-full max-w-5xl max-h-[95vh] overflow-y-auto rounded-xl bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={handleCloseCandidateForm}
                            className="absolute right-4 top-3 z-[110] text-3xl font-bold text-gray-500 hover:text-red-500 cursor-pointer"
                        >
                            ×
                        </button>
                        <RegisterPage
                            onRegister={handleCandidateRegisterSuccess}
                            onSwitchToLogin={handleOpenLogin}
                        />
                    </div>
                </div>
            )}

            {/* POPUP ĐĂNG NHẬP NHÀ TUYỂN DỤNG */}
            {showRecruiterLogin && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
                    onClick={handleCloseRecruiterForm}
                >
                    <div
                        className="relative w-full max-w-xl max-h-[95vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {location.state?.message && (
                            <div className="bg-green-50 border-b border-green-200 px-6 py-3 text-xs sm:text-sm font-semibold text-green-800 text-center">
                                {location.state.message}
                            </div>
                        )}
                        <button
                            type="button"
                            onClick={handleCloseRecruiterForm}
                            className="absolute right-4 top-3 z-[110] text-3xl font-bold text-gray-500 hover:text-red-500 cursor-pointer"
                        >
                            ×
                        </button>
                        <RecruiterLoginForm
                            onSuccess={handleRecruiterLoginSuccess}
                            onSwitchToRegister={() =>
                                navigate(ROUTES.RECRUITER_REGISTER, { state: location.state })
                            }
                        />
                    </div>
                </div>
            )}

            {/* POPUP ĐĂNG KÝ NHÀ TUYỂN DỤNG */}
            {showRecruiterRegister && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
                    onClick={handleCloseRecruiterForm}
                >
                    <div
                        className="relative w-full max-w-2xl max-h-[95vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={handleCloseRecruiterForm}
                            className="absolute right-4 top-3 z-[110] text-3xl font-bold text-gray-500 hover:text-red-500 cursor-pointer"
                        >
                            ×
                        </button>
                        <RecruiterRegisterForm
                            onSuccess={handleRecruiterRegisterSuccess}
                            onSwitchToLogin={() =>
                                navigate(ROUTES.RECRUITER_LOGIN, { state: location.state })
                            }
                        />
                    </div>
                </div>
            )}

            {/* MODAL THÔNG BÁO */}
            {showModal && (
                <div
                    className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
                    onClick={closeModal}
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl text-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex justify-center mb-5">
                            <div
                                className={`w-20 h-20 rounded-full flex items-center justify-center ${
                                    modalType === "success" ? "bg-green-100" : "bg-red-100"
                                }`}
                            >
                                {modalType === "success" ? (
                                    <svg
                                        className="w-12 h-12 text-green-600"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                ) : (
                                    <span className="text-4xl text-red-500">!</span>
                                )}
                            </div>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-3">{modalTitle}</h2>
                        <p className="text-gray-600 leading-relaxed mb-7">{modalMessage}</p>
                        <button
                            type="button"
                            onClick={closeModal}
                            className="w-full py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 transition cursor-pointer"
                        >
                            Đồng ý
                        </button>
                    </div>
                </div>
            )}
        </LanguageProvider>
    );
}

export default App;