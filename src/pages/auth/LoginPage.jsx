import React, { useState } from 'react'



export function LoginPage({onLogin, onSwitchRegister}) {
    // Lưu thông tin mật khẩu
    const [email, setEmail] = useState("");
    const [password, setPassword]= useState("");

    // Quản lý trạng thái hiện/ẩn mật khẩu
    const [showPassword, setShowPassWord] = useState(false);

    // Quản lý checkbox ghi nhớ đăng nhập
    const [rememberMe, setRememberMe] = useState(false);

    // Quản lý thông báo lỗi
    const [error, setError] = useState("");

    // Xử lý khi nhấn nút Đăng nhập
    const handleLogin = (e) => {
        e.preventDefault();
        
        // Kiểm tra email
        if (!email.trim()) {
            setError("Vui lòng nhập email")
            return;
        }
    

    // Kiểm tra định dạng email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        setError("Email không hợp lệ");
        return;

    }
    // Kiểm tra mật khẩu
    if(!password.trim()){
        setError("Vui lòng nhập mật khẩu!");
        return;
    }
    // Xóa thông báo lỗi 
    setError("");

    // Gửi dữ liệu đăng nhập lên Componenet cha
    if(onLogin) {
        onLogin({
            email,
            password,
            rememberMe
        });
    }
}

    //Xử lý quên mật khẩu
  return (
    <div className ="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-8">
        <div className="w-full max-w-5xl bg-white rounded-2xl shadow-xl overflow-hidden grid md:grid-cols-2">

        {/*Bên Trái: Giới thiệu website */}
        <div className="hidden md:flex flex-col justify-center items-center bg-blue-600 text-white p-12">
            <h1 className="text-4xl font-bold mb-4">
                JobVN
            </h1>
            <p className="text-xl text-center">
                Tìm công việc phù hợp,
                <br />
                Xây dựng tương lai của bạn!
            </p>
            <div className="text-7xl mb-6">
                💼
            </div>
            <p className="text-blue-100 text-center">
                Kết nối ứng viên với hàng nghìn cơ hội việc làm hấp dẫn.
            </p>

        </div>
        {/*Bên phải: Form Đăng nhập*/}
        <div className="p-8 md:p-12">
            <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-gray-800">
                    Đăng nhập
                </h2>
                <p className="text-gray-500 mt-2">
                    Chào mừng bạn quay trở lại JobVN!
                </p>
            </div>
            <form onSubmit={handleLogin}>
                {/*Email*/ } 
                <div className="mb-5">
                <label className="block text-gray-700 font-medium mb-2">
                    Email
                </label>
                <input
                    type="email"
                    placeHolder="Nhập email của bạn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"/>
            </div>
            {/* Mật khẩu*/}
            <div className="mb-5">
                <label className="block text-gray-700 font-medium mb-2">
                    Mật khẩu
                </label>
                <div className="relative">
                    <input 
                        type={showPassword ? "text" : "password"}
                        placeholder="Nhập mật khẩu"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full border-gray-300 rounded-lg px-4 py-16 outline-none focus:ring"
                    />
                    <button
                        type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-blue-600 hover:text-blue-800"
                    >
                        {showPassword ? "Ẩn" : "Hiện"}
                    </button>
                </div>

            </div>
            {/* Ghi nhớ và quên mật khẩu */}
            <div className="flex items-center justify-between mb-6 text-sm">
                <label className="flex items-center gap-2 text-gray-600">
                    <input 
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 accent-blue-600"
                    />
                    Ghi nhớ đăng nhập
                </label>
                <button type="button"
                       
                        className="text-blue-600 hover:underline"
                >
                    Quên mật khẩu?
                </button>
            </div>
            {/*Thông báo lỗi*/}
            {error && (
                <div className = "bg-red-100 text-red-600 p-3 rounded-lg mb-5 text-sm">
                    {error}
                </div>
            )}
            {/*Nút đăng nhập*/}
            <button type="submit"
                    className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition duration-300"
            >
                Đăng nhập
            </button>
            </form>
            {/* /* Chuyển sang Đăng ký*/ }
            <div className="text-center mt-7 text-gray-600">
                Bạn chưa có tài khoản?
                <button
                    onClick={onSwitchRegister}
                    className="text-blue-600 font-semibold ml-1 hover:underline"
                >
                    Đăng ký ngay
                </button>
            </div>
        </div>
        </div>
    </div>
  )
}

