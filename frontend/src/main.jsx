/**
 * ==========================================================================
 * FILE: main.jsx - ĐIỂM KHỞI CHẠY (ENTRY POINT) CỦA ỨNG DỤNG REACT
 * ==========================================================================
 *
 * Đây là file đầu tiên được trình duyệt thực thi khi mở ứng dụng.
 * Nhiệm vụ chính:
 *   1. Import thư viện React và ReactDOM
 *   2. Import file CSS toàn cục (index.css) cho toàn bộ ứng dụng
 *   3. Import component gốc App (chứa toàn bộ giao diện)
 *   4. Tìm phần tử HTML có id="root" trong file index.html
 *   5. "Gắn" (mount) cây component React vào phần tử đó
 *
 * Flow hoạt động:
 *   index.html -> main.jsx -> App.jsx -> tất cả các component con
 *
 * StrictMode là chế độ kiểm tra nghiêm ngặt của React, giúp phát hiện
 * các lỗi tiềm ẩn trong quá trình phát triển (development mode).
 * Trong bản production (khi deploy), StrictMode không ảnh hưởng gì.
 * ==========================================================================
 */

// === CÁC IMPORT CẦN THIẾT ===

// Import StrictMode từ thư viện 'react':
// - StrictMode giúp kiểm tra lỗi khi lập trình (ví dụ: cảnh báo hook sai, side-effect lặp, v.v.)
// - Nó bọc quanh App để React chạy kiểm tra 2 lần mỗi render trong dev mode
import { StrictMode } from 'react'

// Import hàm createRoot từ 'react-dom/client':
// - Đây là API mới của React 18+ dùng để tạo "gốc" (root) cho ứng dụng
// - Thay thế cho ReactDOM.render() cũ ở React 17 trở về trước
// - createRoot hỗ trợ tính năng Concurrent Mode (render đồng thời) của React 18
import { createRoot } from 'react-dom/client'

// Import file CSS chính (index.css):
// - Chứa tất cả biến màu sắc, font chữ, animation, và style toàn cục
// - Áp dụng cho TOÀN BỘ ứng dụng, không riêng component nào
import './index.css'

// Import component gốc App:
// - App.jsx là component cha lớn nhất, chứa toàn bộ giao diện
// - Bao gồm: Globe 3D, SearchBar, Timeline, Quiz, Store, v.v.
import App from './App.jsx'

/**
 * KHỞI TẠO VÀ RENDER ỨNG DỤNG:
 *
 * 1. document.getElementById('root'):
 *    - Tìm thẻ <div id="root"></div> trong file index.html
 *    - Đây là nơi React sẽ "gắn" toàn bộ giao diện vào
 *
 * 2. createRoot(...):
 *    - Tạo một React root mới tại phần tử DOM đó
 *    - Root này quản lý toàn bộ vòng đời (lifecycle) của cây component
 *
 * 3. .render(<StrictMode><App /></StrictMode>):
 *    - Yêu cầu React render (vẽ) component App ra màn hình
 *    - StrictMode bọc quanh App để bật chế độ kiểm tra nghiêm ngặt
 *    - <App /> là cú pháp JSX, tương đương với gọi React.createElement(App)
 */
const root = createRoot(document.getElementById('root'))

if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('arenaLab') === '1') {
  import('./dev/ArenaLab.jsx').then(({ default: ArenaLab }) => {
    root.render(
      <StrictMode>
        <ArenaLab />
      </StrictMode>,
    )
  })
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
