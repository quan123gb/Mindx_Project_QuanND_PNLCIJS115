// Lấy React: thư viện chính để viết giao diện
import React from "react";
// Lấy ReactDOM: công cụ để đưa ứng dụng React lên trang web
import ReactDOM from "react-dom/client";
// Lấy component BrowserRouter từ thư viện react-router (thư viện quản lý đường dẫn URL)
import { BrowserRouter } from "react-router";
// Lấy component App (component gốc của ứng dụng)
import App from "./App.jsx";
// Nạp file CSS chung (hiện đang để trống)
import "./index.css";

// Tìm thẻ <div id="root"> trong index.html, rồi vẽ ứng dụng vào đó
ReactDOM.createRoot(document.getElementById("root")).render(
  // StrictMode: chế độ kiểm tra lỗi khi đang làm dự án (đã học ở Lesson 3)
  <React.StrictMode>
    {/* BrowserRouter: bọc cả ứng dụng để React Router theo dõi đường dẫn URL trên trình duyệt */}
    <BrowserRouter>
      {/* App nằm bên trong BrowserRouter, nên mọi component trong App đều dùng được React Router */}
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
