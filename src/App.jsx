import React from 'react';
import { LoginPage } from '@/pages/auth';


function App() {
  const handleLogin = (userData) => {
    console.log("Thông tin đăng nhập:", userData);
  };

  const handleSwitchToRegister = () => {
    console.log("Chuyển sang trang đăng ký");
  };

  return (
    <LoginPage
      onLogin={handleLogin}
      onSwitchToRegister={handleSwitchToRegister}
    />
  );
}

export default App;