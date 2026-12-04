// ============================================================================
// server.js — Điểm khởi đầu (Entry Point) của ứng dụng Backend Node.js/Express
// Tích hợp đồng thời HTTP REST API + Máy chủ Đấu trường Kahoot LAN (TCP/WebSocket)
// lắng nghe trên toàn mạng nội bộ 0.0.0.0:5000.
// ============================================================================

const http = require('http');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { attachKahootLanServer } = require('./lan/kahootLanServer');

dotenv.config();

const app = express();
const server = http.createServer(app);

// Cấu hình Middleware toàn cục
app.use(cors());
app.use(express.json());

// Route kiểm tra trạng thái hoạt động của Server (Health Check)
app.get('/', (req, res) => {
  res.send('API EvoLife Explorer & Kahoot LAN Server đang chạy...');
});

// Đăng ký các phân hệ API (Routes)
app.use('/api/auth', require('./routes/auth'));           // Đăng ký, Đăng nhập, Quên mật khẩu
app.use('/api/creatures', require('./routes/creatures')); // Nguồn chuẩn 93 Sinh vật & Thiên thể + Tỷ lệ 3D
app.use('/api/quizzes', require('./routes/quizzes'));     // Ngân hàng 1.081+ câu hỏi trên RAM Pool
app.use('/api/user', require('./routes/user'));           // Đồng bộ điểm số và bộ sưu tập VIP
app.use('/api/admin', require('./routes/admin'));         // Quản trị hệ thống (Thống kê, Quản lý User)

// Gắn Máy chủ Đấu trường Kahoot Mạng LAN (WebSocket over TCP)
attachKahootLanServer(server, app);

// Khởi chạy Server lắng nghe trên 0.0.0.0 để các thiết bị cùng Wi-Fi LAN kết nối trực tiếp
const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server & Kahoot LAN Arena running on http://0.0.0.0:${PORT}`);
});
