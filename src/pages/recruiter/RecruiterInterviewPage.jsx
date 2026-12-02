import React, { useContext, useEffect, useRef, useState } from "react";
import Peer from "peerjs";
import { RecruiterHeader } from "@/components/layout/RecruiterHeader";
import { Footer } from "@/components/layout/Footer/Footer";
import { LanguageContext } from "@/components/layout/Header/Header";
import { ROUTES } from "@/constants";

function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

const PEER_PREFIX = "jobvn-live-room-";

const RECRUITER_QUESTION_BANK = [
    "Bạn hãy giới thiệu ngắn gọn về bản thân và kinh nghiệm nổi bật nhất của bạn?",
    "Điều gì khiến bạn quan tâm đến vị trí này tại công ty chúng tôi?",
    "Hãy kể về một thử thách lớn trong công việc mà bạn từng vượt qua.",
    "Điểm mạnh lớn nhất của bạn là gì và bạn kỳ vọng gì ở môi trường làm việc mới?",
    "Bạn có câu hỏi nào dành cho công ty hoặc đội ngũ của chúng tôi không?"
];

export function RecruiterInterviewPage() {
    const context = useContext(LanguageContext);
    const language = context?.language || "vi";

    const [recruiterName, setRecruiterName] = useState("HR JobVN");
    const [activeRoomCode, setActiveRoomCode] = useState("");
    const [callState, setCallState] = useState("lobby"); // "lobby" | "in-call"
    const [isCandidateConnected, setIsCandidateConnected] = useState(false);
    const [candidateName, setCandidateName] = useState("");
    const [copiedCode, setCopiedCode] = useState(false);

    const [camOn, setCamOn] = useState(true);
    const [micOn, setMicOn] = useState(true);
    const [mediaError, setMediaError] = useState("");

    const [messages, setMessages] = useState([]);
    const [chatInput, setChatInput] = useState("");

    const [evaluation, setEvaluation] = useState({
        communication: 4,
        expertise: 4,
        attitude: 5,
        note: ""
    });
    const [savedEvalNotice, setSavedEvalNotice] = useState(false);

    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);
    const localStreamRef = useRef(null);
    const remoteStreamRef = useRef(null);
    const peerRef = useRef(null);
    const dataConnRef = useRef(null);
    const mediaCallRef = useRef(null);

    const t = {
        vi: {
            badge: "PHÒNG PHỎNG VẤN NHÀ TUYỂN DỤNG",
            pageTitle: "Tạo Phòng Phỏng Vấn Video Trực Tuyến",
            pageSubtitle:
                "Khởi tạo mã phòng phỏng vấn 1-1, sao chép đường dẫn mời gửi cho ứng viên và đánh giá trực tiếp qua Camera & Micro.",
            nameLabel: "Tên nhà tuyển dụng / Công ty hiển thị:",
            createRoomBtn: "Tạo phòng phỏng vấn ngay →",
            previewTitle: "Kiểm tra Camera & Micro trước khi mở phòng",
            camOn: "Camera đang bật",
            camOff: "Camera đang tắt",
            micOn: "Mic đang bật",
            micOff: "Mic đang tắt",
            roomCodeBadge: "Mã phòng:",
            copyInviteBtn: "Sao chép link mời ứng viên",
            copiedText: "Đã sao chép link!",
            waitingCandidate: "Đang chờ ứng viên nhập mã phòng để kết nối...",
            connectedStatus: "Ứng viên đã vào phòng",
            candidateLabel: "Ứng viên",
            endCallBtn: "Đóng phòng phỏng vấn",
            questionBankTitle: "Bộ câu hỏi gợi ý (Bấm gửi nhanh vào chat)",
            sendPromptBtn: "Gửi câu hỏi",
            scoreTitle: "Phiếu chấm điểm ứng viên",
            saveEvalBtn: "Lưu đánh giá",
            evalSaved: "Đã lưu!",
            chatTitle: "Trò chuyện trong phòng",
            chatPlaceholder: "Nhập tin nhắn gửi ứng viên...",
            sendBtn: "Gửi"
        },
        en: {
            badge: "RECRUITER INTERVIEW ROOM",
            pageTitle: "Create Live Video Interview Room",
            pageSubtitle:
                "Generate a 1-on-1 interview room code, copy the invite link for your candidate, and conduct a live Camera & Mic interview.",
            nameLabel: "Recruiter / Company Display Name:",
            createRoomBtn: "Create Interview Room →",
            previewTitle: "Check Camera & Microphone Before Opening Room",
            camOn: "Camera On",
            camOff: "Camera Off",
            micOn: "Mic On",
            micOff: "Mic Off",
            roomCodeBadge: "Room Code:",
            copyInviteBtn: "Copy Candidate Invite Link",
            copiedText: "Link Copied!",
            waitingCandidate: "Waiting for candidate to join with the room code...",
            connectedStatus: "Candidate Connected",
            candidateLabel: "Candidate",
            endCallBtn: "End Interview Room",
            questionBankTitle: "Suggested Questions (Quick-send to chat)",
            sendPromptBtn: "Send Prompt",
            scoreTitle: "Candidate Evaluation Scorecard",
            saveEvalBtn: "Save Score",
            evalSaved: "Saved!",
            chatTitle: "In-Call Chat",
            chatPlaceholder: "Send a message to the candidate...",
            sendBtn: "Send"
        }
    }[language];

    const initLocalMedia = async () => {
        setMediaError("");
        try {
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
            setMediaError("Không thể truy cập Camera/Mic trên trình duyệt.");
            setCamOn(false);
            setMicOn(false);
            return null;
        }
    };

    useEffect(() => {
        initLocalMedia();
        return () => cleanupConnections(true);
    }, []);

    useEffect(() => {
        if (localVideoRef.current && localStreamRef.current) {
            localVideoRef.current.srcObject = localStreamRef.current;
        }
        if (remoteVideoRef.current && remoteStreamRef.current) {
            remoteVideoRef.current.srcObject = remoteStreamRef.current;
        }
    }, [callState, isCandidateConnected, camOn]);

    const cleanupConnections = (stopHardware = false) => {
        dataConnRef.current?.close();
        mediaCallRef.current?.close();
        peerRef.current?.destroy();
        dataConnRef.current = null;
        mediaCallRef.current = null;
        peerRef.current = null;
        remoteStreamRef.current = null;
        setIsCandidateConnected(false);
        setCandidateName("");

        if (stopHardware && localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => track.stop());
            localStreamRef.current = null;
        }
    };

    const toggleCam = () => {
        if (!localStreamRef.current) return;
        const next = !camOn;
        localStreamRef.current.getVideoTracks().forEach((tr) => (tr.enabled = next));
        setCamOn(next);
    };

    const toggleMic = () => {
        if (!localStreamRef.current) return;
        const next = !micOn;
        localStreamRef.current.getAudioTracks().forEach((tr) => (tr.enabled = next));
        setMicOn(next);
    };

    const handleCreateRoom = async () => {
        let stream = localStreamRef.current;
        if (!stream) stream = await initLocalMedia();

        cleanupConnections(false);
        setMessages([]);

        const newCode = generateRoomCode();
        setActiveRoomCode(newCode);
        setCallState("in-call");

        const peer = new Peer(`${PEER_PREFIX}${newCode}`);
        peerRef.current = peer;

        peer.on("connection", (conn) => {
            dataConnRef.current = conn;
            conn.on("open", () => {
                conn.send({ type: "hello", name: recruiterName });
            });
            conn.on("data", (payload) => {
                if (payload?.type === "hello") {
                    setCandidateName(payload.name || "");
                } else if (payload?.type === "chat") {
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
        });

        peer.on("call", (incomingCall) => {
            mediaCallRef.current = incomingCall;
            incomingCall.answer(stream || undefined);
            incomingCall.on("stream", (incomingStream) => {
                remoteStreamRef.current = incomingStream;
                setIsCandidateConnected(true);
                if (remoteVideoRef.current) {
                    remoteVideoRef.current.srcObject = incomingStream;
                }
            });
            incomingCall.on("close", () => setIsCandidateConnected(false));
        });
    };

    const handleCopyInviteLink = () => {
        const inviteUrl = `${window.location.origin}${ROUTES.ONLINE_INTERVIEW}?room=${activeRoomCode}`;
        navigator.clipboard?.writeText(inviteUrl);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2500);
    };

    const handleSendChat = (customText) => {
        const textToSend = (typeof customText === "string" ? customText : chatInput).trim();
        if (!textToSend) return;

        const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        if (dataConnRef.current?.open) {
            dataConnRef.current.send({
                type: "chat",
                sender: recruiterName,
                text: textToSend,
                time: now
            });
        }

        setMessages((prev) => [
            ...prev,
            {
                id: Date.now() + Math.random(),
                sender: recruiterName,
                text: textToSend,
                time: now,
                isMe: true
            }
        ]);
        if (typeof customText !== "string") setChatInput("");
    };

    const handleSaveEvaluation = () => {
        const key = "jobvn_interview_evaluations";
        const existing = JSON.parse(localStorage.getItem(key) || "[]");
        existing.unshift({
            id: Date.now(),
            roomCode: activeRoomCode,
            candidateName: candidateName || "Ứng viên",
            recruiterName,
            date: new Date().toLocaleString("vi-VN"),
            ...evaluation
        });
        localStorage.setItem(key, JSON.stringify(existing));
        setSavedEvalNotice(true);
        setTimeout(() => setSavedEvalNotice(false), 2500);
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
            <RecruiterHeader />

            <main className="flex-1 pt-8 pb-16">
                <div className="max-w-6xl mx-auto px-4 sm:px-6">
                    {callState === "lobby" ? (
                        <div className="space-y-6">
                            <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-xs">
                                <span className="inline-block px-3 py-1 text-xs font-bold tracking-wider uppercase rounded-full bg-green-50 text-green-700 border border-green-200">
                                    {t.badge}
                                </span>
                                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mt-3">
                                    {t.pageTitle}
                                </h1>
                                <p className="text-sm md:text-base text-gray-600 mt-2 max-w-3xl">
                                    {t.pageSubtitle}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                                            {t.nameLabel}
                                        </label>
                                        <input
                                            type="text"
                                            value={recruiterName}
                                            onChange={(e) => setRecruiterName(e.target.value)}
                                            className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#ea7c24]"
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleCreateRoom}
                                        className="w-full py-3.5 rounded-xl bg-[#ea7c24] hover:bg-[#d66a15] text-white text-sm md:text-base font-bold cursor-pointer"
                                    >
                                        {t.createRoomBtn}
                                    </button>
                                </div>

                                <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
                                    <h2 className="text-base font-bold text-slate-800 border-l-4 border-green-700 pl-3">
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
                                            <p className="text-xs text-slate-300 px-4 text-center">
                                                {mediaError || t.camOff}
                                            </p>
                                        )}

                                        <div className="absolute bottom-3 inset-x-3 flex justify-center gap-3">
                                            <button
                                                type="button"
                                                onClick={toggleMic}
                                                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                                                    micOn
                                                        ? "bg-slate-800/90 text-white"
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
                                                        ? "bg-slate-800/90 text-white"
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
                    ) : (
                        <div className="space-y-5">
                            {/* Thanh mã phòng & nút sao chép link mời */}
                            <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="px-3.5 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-xs sm:text-sm font-bold text-[#ea7c24]">
                                        {t.roomCodeBadge}{" "}
                                        <span className="tracking-widest text-slate-900 ml-1">
                                            {activeRoomCode}
                                        </span>
                                    </span>

                                    <button
                                        type="button"
                                        onClick={handleCopyInviteLink}
                                        className="px-3 py-1.5 rounded-xl border border-gray-200 hover:border-[#ea7c24] text-xs font-semibold text-slate-700 cursor-pointer"
                                    >
                                        {copiedCode ? `✓ ${t.copiedText}` : `🔗 ${t.copyInviteBtn}`}
                                    </button>

                                    <span
                                        className={`text-xs font-semibold ${
                                            isCandidateConnected ? "text-green-700" : "text-amber-600"
                                        }`}
                                    >
                                        ●{" "}
                                        {isCandidateConnected
                                            ? t.connectedStatus
                                            : t.waitingCandidate}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => {
                                        cleanupConnections(false);
                                        setCallState("lobby");
                                    }}
                                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                                >
                                    {t.endCallBtn}
                                </button>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                                <div className="lg:col-span-8 space-y-4">
                                    {/* 2 khung Video */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="aspect-video rounded-2xl bg-slate-900 overflow-hidden relative flex items-center justify-center">
                                            {isCandidateConnected ? (
                                                <video
                                                    ref={remoteVideoRef}
                                                    autoPlay
                                                    playsInline
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <p className="text-xs text-slate-300 px-4 text-center">
                                                    {t.waitingCandidate}
                                                </p>
                                            )}
                                            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-xs font-semibold">
                                                {candidateName || t.candidateLabel}
                                            </span>
                                        </div>

                                        <div className="aspect-video rounded-2xl bg-slate-950 overflow-hidden relative flex items-center justify-center">
                                            {camOn && !mediaError ? (
                                                <video
                                                    ref={localVideoRef}
                                                    autoPlay
                                                    playsInline
                                                    muted
                                                    className="w-full h-full object-cover scale-x-[-1]"
                                                />
                                            ) : (
                                                <p className="text-xs text-slate-400">{t.camOff}</p>
                                            )}
                                            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-xs font-semibold">
                                                {recruiterName}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Điều khiển Mic/Cam */}
                                    <div className="bg-white rounded-2xl border border-gray-200 p-3 flex justify-center gap-3">
                                        <button
                                            type="button"
                                            onClick={toggleMic}
                                            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                                                micOn ? "bg-gray-100 text-slate-800" : "bg-red-600 text-white"
                                            }`}
                                        >
                                            {micOn ? `🎙️ ${t.micOn}` : `🔇 ${t.micOff}`}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={toggleCam}
                                            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                                                camOn ? "bg-gray-100 text-slate-800" : "bg-red-600 text-white"
                                            }`}
                                        >
                                            {camOn ? `📷 ${t.camOn}` : `🚫 ${t.camOff}`}
                                        </button>
                                    </div>

                                    {/* Bộ câu hỏi gợi ý + Phiếu chấm điểm */}
                                    <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
                                        <h3 className="text-sm font-bold text-slate-800 border-l-4 border-[#ea7c24] pl-3">
                                            {t.questionBankTitle}
                                        </h3>
                                        <div className="space-y-2">
                                            {RECRUITER_QUESTION_BANK.map((q, i) => (
                                                <div
                                                    key={i}
                                                    className="p-2.5 rounded-xl bg-gray-50 flex items-center justify-between gap-2"
                                                >
                                                    <span className="text-xs text-slate-700">{q}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSendChat(q)}
                                                        className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-semibold text-[#ea7c24] shrink-0 cursor-pointer"
                                                    >
                                                        {t.sendPromptBtn}
                                                    </button>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="pt-3 border-t border-gray-100 space-y-3">
                                            <h4 className="text-xs font-bold text-slate-800">
                                                {t.scoreTitle}
                                            </h4>
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={evaluation.note}
                                                    onChange={(e) =>
                                                        setEvaluation({ ...evaluation, note: e.target.value })
                                                    }
                                                    placeholder="Nhận xét về ứng viên..."
                                                    className="flex-1 px-3 py-2 text-xs border border-gray-300 rounded-xl"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleSaveEvaluation}
                                                    className="px-4 py-2 rounded-xl bg-green-700 text-white text-xs font-semibold cursor-pointer"
                                                >
                                                    {savedEvalNotice ? `✓ ${t.evalSaved}` : t.saveEvalBtn}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Chat bên phải */}
                                <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 p-4 flex flex-col h-[500px]">
                                    <h3 className="text-sm font-bold text-slate-800 pb-3 border-b border-gray-100">
                                        💬 {t.chatTitle}
                                    </h3>

                                    <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                                        {messages.map((msg) => (
                                            <div
                                                key={msg.id}
                                                className={`flex flex-col ${
                                                    msg.isMe ? "items-end" : "items-start"
                                                }`}
                                            >
                                                <span className="text-[10px] text-gray-400">
                                                    {msg.sender} • {msg.time}
                                                </span>
                                                <div
                                                    className={`px-3 py-2 rounded-2xl text-xs max-w-[85%] ${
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
                                            className="flex-1 px-3 py-2 text-xs border border-gray-300 rounded-xl"
                                        />
                                        <button
                                            type="submit"
                                            className="px-4 py-2 rounded-xl bg-[#ea7c24] text-white text-xs font-semibold cursor-pointer"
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