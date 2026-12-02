import React, { useContext, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import Peer from "peerjs";
import { Header, LanguageContext } from "@/components/layout/Header/Header";
import { Footer } from "@/components/layout/Footer/Footer";
import { ROUTES } from "@/constants";
import { getCurrentUser } from "@/services/authApi";

const PEER_PREFIX = "jobvn-live-room-";

export function OnlineInterviewPage({ onLogin, onRegister }) {
    const navigate = useNavigate();
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";
    const currentUser = getCurrentUser();
    const [searchParams, setSearchParams] = useSearchParams();

    // ==========================================
    // 1. STATE PHÒNG CHỜ & KẾT NỐI ỨNG VIÊN
    // ==========================================
    const defaultName =
        currentUser?.fullName || currentUser?.name || currentUser?.email || "";

    const urlRoomCode = (searchParams.get("room") || "").toUpperCase();

    const [candidateName, setCandidateName] = useState(defaultName);
    const [roomCodeInput, setRoomCodeInput] = useState(urlRoomCode);
    const [activeRoomCode, setActiveRoomCode] = useState("");

    // Trạng thái cuộc gọi: "lobby" (Phòng chờ) | "in-call" (Đang phỏng vấn)
    const [callState, setCallState] = useState("lobby");
    const [isRecruiterConnected, setIsRecruiterConnected] = useState(false);
    const [recruiterName, setRecruiterName] = useState("");
    const [statusMessage, setStatusMessage] = useState("");

    // State thiết bị Camera & Mic
    const [camOn, setCamOn] = useState(true);
    const [micOn, setMicOn] = useState(true);
    const [mediaError, setMediaError] = useState("");

    // State Chat & Gửi CV nhanh trong phòng phỏng vấn
    const [messages, setMessages] = useState([]);
    const [chatInput, setChatInput] = useState("");
    const [savedCvs] = useState(() => {
        try {
            const raw = localStorage.getItem("jobvn_cv_list");
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    // ==========================================
    // 2. REFS QUẢN LÝ WEBRTC (PEERJS) & MEDIA
    // ==========================================
    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);
    const localStreamRef = useRef(null);
    const remoteStreamRef = useRef(null);
    const peerRef = useRef(null);
    const dataConnRef = useRef(null);
    const mediaCallRef = useRef(null);

    // ==========================================
    // 3. TỪ ĐIỂN ĐA NGÔN NGỮ
    // ==========================================
    const t = {
        vi: {
            badge: "PHÒNG PHỎNG VẤN TRỰC TIẾP",
            pageTitle: "Tham Gia Phỏng Vấn Trực Tuyến",
            pageSubtitle:
                "Nhập mã phòng do nhà tuyển dụng gửi qua email hoặc tin nhắn, kiểm tra Camera và Micro rồi tham gia phỏng vấn video trực tiếp.",
            joinCardTitle: "Thông tin tham gia phỏng vấn",
            yourNameLabel: "Họ và tên ứng viên:",
            yourNamePlaceholder: "Nhập họ tên đầy đủ của bạn...",
            roomCodeLabel: "Mã phòng phỏng vấn (6 ký tự):",
            roomCodePlaceholder: "VD: A8K9P2",
            roomCodeHint:
                "Mã phòng gồm 6 ký tự được đính kèm trong thư mời phỏng vấn từ nhà tuyển dụng.",
            joinRoomBtn: "Tham gia phòng phỏng vấn →",
            noCodeTitle: "Bạn chưa có mã phòng phỏng vấn?",
            noCodeDesc:
                "Hãy hoàn thiện CV trực tuyến và ứng tuyển vào các vị trí phù hợp để nhận lịch mời phỏng vấn từ nhà tuyển dụng.",
            goCreateCv: "Tạo CV trực tuyến",
            goJobs: "Tìm việc làm ngay",
            previewTitle: "Kiểm tra Camera & Micro trước khi vào phòng",
            camOn: "Camera đang bật",
            camOff: "Camera đang tắt",
            micOn: "Mic đang bật",
            micOff: "Mic đang tắt",
            mediaDenied:
                "Không thể mở Camera/Mic (chưa cấp quyền trình duyệt hoặc thiết bị đang bận). Bạn vẫn có thể vào phòng để nhắn tin.",
            // Trong phòng gọi
            roomCodeBadge: "Mã phòng:",
            connectingRecruiter: "Đang kết nối tới phòng phỏng vấn của nhà tuyển dụng...",
            connectedStatus: "Đang kết nối trực tiếp",
            recruiterLabel: "Nhà tuyển dụng",
            youLabel: "Bạn",
            leaveCallBtn: "Rời phòng phỏng vấn",
            // Chat
            chatTitle: "Trao đổi trong phòng",
            chatPlaceholder: "Nhập tin nhắn gửi nhà tuyển dụng...",
            sendBtn: "Gửi",
            shareCvQuickBtn: "Gửi thông tin CV đã tạo",
            missingNameAlert: "Vui lòng nhập họ và tên của bạn!",
            missingRoomAlert: "Vui lòng nhập mã phòng gồm 6 ký tự!",
            roomNotFoundError:
                "Không kết nối được tới phòng phỏng vấn. Vui lòng kiểm tra lại mã phòng hoặc đảm bảo nhà tuyển dụng đã mở phòng!"
        },
        en: {
            badge: "LIVE VIDEO INTERVIEW",
            pageTitle: "Join Online Live Interview",
            pageSubtitle:
                "Enter the room code from your interview invitation, test your Camera & Microphone, and join your live video call with the recruiter.",
            joinCardTitle: "Candidate Check-In",
            yourNameLabel: "Candidate Full Name:",
            yourNamePlaceholder: "Enter your full name...",
            roomCodeLabel: "Interview Room Code (6 characters):",
            roomCodePlaceholder: "e.g. A8K9P2",
            roomCodeHint:
                "Enter the 6-character code included in your recruiter's interview invitation.",
            joinRoomBtn: "Join Interview Room →",
            noCodeTitle: "Don't have an interview room code yet?",
            noCodeDesc:
                "Build your online CV and apply to matching jobs to receive interview invitations from employers.",
            goCreateCv: "Create Online CV",
            goJobs: "Browse Jobs",
            previewTitle: "Check Camera & Microphone Before Joining",
            camOn: "Camera On",
            camOff: "Camera Off",
            micOn: "Mic On",
            micOff: "Mic Off",
            mediaDenied:
                "Could not access Camera/Mic (permission denied or device busy). You can still join via text chat.",
            roomCodeBadge: "Room Code:",
            connectingRecruiter: "Connecting to the recruiter's interview room...",
            connectedStatus: "Live Connected",
            recruiterLabel: "Recruiter",
            youLabel: "You",
            leaveCallBtn: "Leave Interview",
            chatTitle: "In-Call Chat",
            chatPlaceholder: "Send a message to the recruiter...",
            sendBtn: "Send",
            shareCvQuickBtn: "Share Online CV Summary",
            missingNameAlert: "Please enter your full name!",
            missingRoomAlert: "Please enter the 6-character room code!",
            roomNotFoundError:
                "Could not connect to the interview room. Please verify the room code or make sure the recruiter has opened the room!"
        }
    }[language];

    // ==========================================
    // 4. KHỞI TẠO CAMERA & MICRO KHI VÀO TRANG
    // ==========================================
    const initLocalMedia = async () => {
        setMediaError("");
        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                setMediaError(t.mediaDenied);
                return null;
            }
            const stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });
            localStreamRef.current = stream;
            setCamOn(true);
            setMicOn(true);
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }
            return stream;
        } catch {
            setMediaError(t.mediaDenied);
            setCamOn(false);
            setMicOn(false);
            return null;
        }
    };

    useEffect(() => {
        initLocalMedia();

        return () => {
            cleanupConnections(true);
        };
    }, []);

    useEffect(() => {
        if (localVideoRef.current && localStreamRef.current) {
            localVideoRef.current.srcObject = localStreamRef.current;
        }
        if (remoteVideoRef.current && remoteStreamRef.current) {
            remoteVideoRef.current.srcObject = remoteStreamRef.current;
        }
    }, [callState, isRecruiterConnected, camOn]);

    const toggleCam = () => {
        const stream = localStreamRef.current;
        if (!stream) return;
        const next = !camOn;
        stream.getVideoTracks().forEach((track) => {
            track.enabled = next;
        });
        setCamOn(next);
    };

    const toggleMic = () => {
        const stream = localStreamRef.current;
        if (!stream) return;
        const next = !micOn;
        stream.getAudioTracks().forEach((track) => {
            track.enabled = next;
        });
        setMicOn(next);
    };

    // ==========================================
    // 5. DỌN DẸP & THIẾT LẬP KẾT NỐI PEERJS
    // ==========================================
    const cleanupConnections = (stopHardware = false) => {
        if (dataConnRef.current) {
            dataConnRef.current.close();
            dataConnRef.current = null;
        }
        if (mediaCallRef.current) {
            mediaCallRef.current.close();
            mediaCallRef.current = null;
        }
        if (peerRef.current) {
            peerRef.current.destroy();
            peerRef.current = null;
        }
        remoteStreamRef.current = null;
        setIsRecruiterConnected(false);
        setRecruiterName("");

        if (stopHardware && localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => track.stop());
            localStreamRef.current = null;
        }
    };

    const setupDataConnection = (conn, myName) => {
        dataConnRef.current = conn;

        conn.on("open", () => {
            conn.send({ type: "hello", name: myName });
        });

        conn.on("data", (payload) => {
            if (!payload || typeof payload !== "object") return;
            if (payload.type === "hello") {
                setRecruiterName(payload.name || "");
            } else if (payload.type === "chat") {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: Date.now() + Math.random(),
                        sender: payload.sender,
                        text: payload.text,
                        time: payload.time,
                        isMe: false
                    }
                ]);
            }
        });

        conn.on("close", () => {
            setIsRecruiterConnected(false);
            setRecruiterName("");
        });
    };

    // ==========================================
    // 6. ỨNG VIÊN THAM GIA PHÒNG PHỎNG VẤN
    // ==========================================
    const handleJoinRoom = async (e) => {
        e.preventDefault();

        const cleanName = candidateName.trim();
        if (!cleanName) {
            alert(t.missingNameAlert);
            return;
        }

        const targetCode = roomCodeInput.trim().toUpperCase();
        if (targetCode.length < 4) {
            alert(t.missingRoomAlert);
            return;
        }

        let stream = localStreamRef.current;
        if (!stream) {
            stream = await initLocalMedia();
        }

        cleanupConnections(false);
        setMessages([]);
        setActiveRoomCode(targetCode);
        setSearchParams({ room: targetCode });
        setCallState("in-call");
        setStatusMessage(t.connectingRecruiter);

        const peer = new Peer();
        peerRef.current = peer;

        peer.on("open", () => {
            const hostPeerId = `${PEER_PREFIX}${targetCode}`;

            // 1. Kết nối kênh chat & gửi tên ứng viên
            const conn = peer.connect(hostPeerId);
            setupDataConnection(conn, cleanName);

            // 2. Kết nối luồng Camera & Micro tới nhà tuyển dụng
            if (stream) {
                const outgoingCall = peer.call(hostPeerId, stream);
                mediaCallRef.current = outgoingCall;

                outgoingCall.on("stream", (incomingStream) => {
                    remoteStreamRef.current = incomingStream;
                    setIsRecruiterConnected(true);
                    if (remoteVideoRef.current) {
                        remoteVideoRef.current.srcObject = incomingStream;
                    }
                });

                outgoingCall.on("close", () => {
                    setIsRecruiterConnected(false);
                });
            }
        });

        peer.on("error", () => {
            setStatusMessage(t.roomNotFoundError);
        });
    };

    const handleLeaveCall = () => {
        cleanupConnections(false);
        setCallState("lobby");
        setActiveRoomCode("");
        setSearchParams({});
    };

    // ==========================================
    // 7. GỬI TIN NHẮN & GỬI THÔNG TIN CV TRONG PHÒNG
    // ==========================================
    const handleSendChat = (customText) => {
        const textToSend = (typeof customText === "string" ? customText : chatInput).trim();
        if (!textToSend) return;

        const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const msgObj = {
            type: "chat",
            sender: candidateName.trim(),
            text: textToSend,
            time: now
        };

        if (dataConnRef.current && dataConnRef.current.open) {
            dataConnRef.current.send(msgObj);
        }

        setMessages((prev) => [
            ...prev,
            {
                id: Date.now() + Math.random(),
                sender: candidateName.trim(),
                text: textToSend,
                time: now,
                isMe: true
            }
        ]);

        if (typeof customText !== "string") {
            setChatInput("");
        }
    };

    const handleShareOnlineCv = () => {
        const cv = savedCvs[0];
        if (!cv) return;
        const summaryText = `📄 CV: ${cv.fullName || candidateName} | Vị trí: ${
            cv.jobTitle || "Ứng viên"
        } | Kỹ năng: ${(cv.skills || []).slice(0, 5).join(", ")}`;
        handleSendChat(summaryText);
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
            <Header onLogin={onLogin} onRegister={onRegister} />

            <main className="flex-1 pt-8 pb-16">
                <div className="container mx-auto px-4 max-w-6xl">
                    {/* ==========================================
                        MÀN HÌNH 1: PHÒNG CHỜ ỨNG VIÊN
                    ========================================== */}
                    {callState === "lobby" && (
                        <div className="space-y-6">
                            {/* Banner tiêu đề */}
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

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                {/* Cột trái: Form nhập tên & mã phòng */}
                                <div className="lg:col-span-5 space-y-5">
                                    <form
                                        onSubmit={handleJoinRoom}
                                        className="bg-white rounded-2xl border border-gray-200 p-6 md:p-7 space-y-5"
                                    >
                                        <h2 className="text-base md:text-lg font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                                            {t.joinCardTitle}
                                        </h2>

                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                                {t.yourNameLabel}
                                            </label>
                                            <input
                                                type="text"
                                                value={candidateName}
                                                onChange={(e) => setCandidateName(e.target.value)}
                                                placeholder={t.yourNamePlaceholder}
                                                className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                                {t.roomCodeLabel}
                                            </label>
                                            <input
                                                type="text"
                                                maxLength={6}
                                                value={roomCodeInput}
                                                onChange={(e) =>
                                                    setRoomCodeInput(e.target.value.toUpperCase())
                                                }
                                                placeholder={t.roomCodePlaceholder}
                                                className="w-full px-4 py-3 text-base font-bold tracking-widest uppercase border border-gray-300 rounded-xl focus:outline-none focus:border-green-700"
                                            />
                                            <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                                                {t.roomCodeHint}
                                            </p>
                                        </div>

                                        <button
                                            type="submit"
                                            className="w-full py-3.5 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm md:text-base font-bold transition-colors cursor-pointer shadow-xs"
                                        >
                                            {t.joinRoomBtn}
                                        </button>
                                    </form>

                                    {/* Gợi ý nếu ứng viên chưa có mã phòng */}
                                    <div className="bg-green-50/70 rounded-2xl border border-green-100 p-5 space-y-3">
                                        <h3 className="text-sm font-bold text-green-900">
                                            {t.noCodeTitle}
                                        </h3>
                                        <p className="text-xs text-green-800/80 leading-relaxed">
                                            {t.noCodeDesc}
                                        </p>
                                        <div className="flex flex-wrap gap-2.5 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => navigate(ROUTES.CREATE_CV)}
                                                className="px-3.5 py-2 rounded-xl bg-white border border-green-200 text-green-800 hover:bg-green-100 text-xs font-semibold cursor-pointer"
                                            >
                                                {t.goCreateCv}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => navigate(ROUTES.JOBS)}
                                                className="px-3.5 py-2 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-semibold cursor-pointer"
                                            >
                                                {t.goJobs}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Cột phải: Xem trước Camera & Micro */}
                                <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-6 md:p-7 space-y-4">
                                    <h2 className="text-base md:text-lg font-bold text-slate-800 border-l-4 border-green-700 pl-3">
                                        {t.previewTitle}
                                    </h2>

                                    <div className="aspect-video rounded-2xl bg-slate-900 overflow-hidden relative flex items-center justify-center">
                                        {camOn && !mediaError ? (
                                            <video
                                                ref={localVideoRef}
                                                autoPlay
                                                playsInline
                                                muted
                                                className="w-full h-full object-cover scale-x-[-1]"
                                            />
                                        ) : (
                                            <div className="text-center px-6 space-y-2">
                                                <div className="text-3xl">📷</div>
                                                <p className="text-xs text-slate-300">
                                                    {mediaError || t.camOff}
                                                </p>
                                            </div>
                                        )}

                                        {/* Nút bật/tắt Mic và Camera */}
                                        <div className="absolute bottom-3 inset-x-3 flex items-center justify-center gap-3">
                                            <button
                                                type="button"
                                                onClick={toggleMic}
                                                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                                                    micOn
                                                        ? "bg-slate-800/90 text-white hover:bg-slate-700"
                                                        : "bg-red-600 text-white"
                                                }`}
                                            >
                                                {micOn ? `🎙️ ${t.micOn}` : `🔇 ${t.micOff}`}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={toggleCam}
                                                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                                                    camOn
                                                        ? "bg-slate-800/90 text-white hover:bg-slate-700"
                                                        : "bg-red-600 text-white"
                                                }`}
                                            >
                                                {camOn ? `📷 ${t.camOn}` : `🚫 ${t.camOff}`}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ==========================================
                        MÀN HÌNH 2: PHÒNG GỌI VIDEO TRỰC TIẾP VỚI NHÀ TUYỂN DỤNG
                    ========================================== */}
                    {callState === "in-call" && (
                        <div className="space-y-5">
                            {/* Thanh trạng thái trên cùng */}
                            <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="px-3.5 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-xs md:text-sm font-bold text-[#ea7c24]">
                                        {t.roomCodeBadge}{" "}
                                        <span className="tracking-widest text-slate-900 ml-1">
                                            {activeRoomCode}
                                        </span>
                                    </span>

                                    <span
                                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                            isRecruiterConnected
                                                ? "text-green-700"
                                                : "text-amber-600"
                                        }`}
                                    >
                                        <span
                                            className={`w-2 h-2 rounded-full ${
                                                isRecruiterConnected
                                                    ? "bg-green-600"
                                                    : "bg-amber-500 animate-ping"
                                            }`}
                                        />
                                        {isRecruiterConnected
                                            ? t.connectedStatus
                                            : statusMessage}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleLeaveCall}
                                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                                >
                                    {t.leaveCallBtn}
                                </button>
                            </div>

                            {/* Lưới chính: Video 2 người (trái) + Chat (phải) */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                                <div className="lg:col-span-8 space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {/* Khung video Nhà tuyển dụng */}
                                        <div className="aspect-video rounded-2xl bg-slate-900 overflow-hidden relative flex items-center justify-center border border-slate-800">
                                            {isRecruiterConnected ? (
                                                <video
                                                    ref={remoteVideoRef}
                                                    autoPlay
                                                    playsInline
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="text-center px-4 space-y-2">
                                                    <div className="w-14 h-14 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center text-xl mx-auto animate-pulse">
                                                        💼
                                                    </div>
                                                    <p className="text-xs text-slate-300">
                                                        {statusMessage}
                                                    </p>
                                                </div>
                                            )}

                                            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-xs font-semibold">
                                                {recruiterName || t.recruiterLabel}
                                            </span>
                                        </div>

                                        {/* Khung video của Ứng viên */}
                                        <div className="aspect-video rounded-2xl bg-slate-950 overflow-hidden relative flex items-center justify-center border border-slate-800">
                                            {camOn && !mediaError ? (
                                                <video
                                                    ref={localVideoRef}
                                                    autoPlay
                                                    playsInline
                                                    muted
                                                    className="w-full h-full object-cover scale-x-[-1]"
                                                />
                                            ) : (
                                                <div className="text-center px-4 text-slate-400 text-xs">
                                                    {t.camOff}
                                                </div>
                                            )}

                                            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-xs font-semibold">
                                                {candidateName} ({t.youLabel})
                                            </span>
                                        </div>
                                    </div>

                                    {/* Thanh điều khiển Mic & Camera */}
                                    <div className="bg-white rounded-2xl border border-gray-200 p-3.5 flex items-center justify-center gap-3">
                                        <button
                                            type="button"
                                            onClick={toggleMic}
                                            className={`px-5 py-2.5 rounded-xl text-xs md:text-sm font-semibold cursor-pointer ${
                                                micOn
                                                    ? "bg-gray-100 text-slate-800 hover:bg-gray-200"
                                                    : "bg-red-600 text-white"
                                            }`}
                                        >
                                            {micOn ? `🎙️ ${t.micOn}` : `🔇 ${t.micOff}`}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={toggleCam}
                                            className={`px-5 py-2.5 rounded-xl text-xs md:text-sm font-semibold cursor-pointer ${
                                                camOn
                                                    ? "bg-gray-100 text-slate-800 hover:bg-gray-200"
                                                    : "bg-red-600 text-white"
                                            }`}
                                        >
                                            {camOn ? `📷 ${t.camOn}` : `🚫 ${t.camOff}`}
                                        </button>
                                    </div>
                                </div>

                                {/* Khung Chat bên phải */}
                                <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 p-4 flex flex-col h-[460px]">
                                    <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                                        <h3 className="text-sm font-bold text-slate-800">
                                            💬 {t.chatTitle}
                                        </h3>

                                        {savedCvs.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleShareOnlineCv}
                                                className="px-2.5 py-1 rounded-lg bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 text-[11px] font-semibold cursor-pointer"
                                            >
                                                {t.shareCvQuickBtn}
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                                        {messages.length === 0 && (
                                            <p className="text-xs text-gray-400 text-center mt-10">
                                                {t.chatPlaceholder}
                                            </p>
                                        )}

                                        {messages.map((msg) => (
                                            <div
                                                key={msg.id}
                                                className={`flex flex-col ${
                                                    msg.isMe ? "items-end" : "items-start"
                                                }`}
                                            >
                                                <span className="text-[10px] text-gray-400 mb-0.5">
                                                    {msg.sender} • {msg.time}
                                                </span>
                                                <div
                                                    className={`px-3.5 py-2 rounded-2xl text-xs max-w-[85%] leading-relaxed ${
                                                        msg.isMe
                                                            ? "bg-[#ea7c24] text-white"
                                                            : "bg-gray-100 text-slate-800"
                                                    }`}
                                                >
                                                    {msg.text}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            handleSendChat();
                                        }}
                                        className="pt-3 border-t border-gray-100 flex gap-2"
                                    >
                                        <input
                                            type="text"
                                            value={chatInput}
                                            onChange={(e) => setChatInput(e.target.value)}
                                            placeholder={t.chatPlaceholder}
                                            className="flex-1 px-3 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                        />
                                        <button
                                            type="submit"
                                            className="px-4 py-2 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white text-xs font-semibold cursor-pointer"
                                        >
                                            {t.sendBtn}
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    );
}