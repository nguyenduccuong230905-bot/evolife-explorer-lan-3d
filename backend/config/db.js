// ============================================================================
// === FILE: config/db.js - CẤU HÌNH KẾT NỐI CƠ SỞ DỮ LIỆU MySQL =========
// ============================================================================
// File này tạo và xuất (export) một "connection pool" để kết nối đến MySQL.
// Connection pool giúp tái sử dụng kết nối thay vì tạo mới mỗi lần query,
// giúp tăng hiệu suất và tránh lỗi quá nhiều kết nối đồng thời.
// ============================================================================

// === IMPORT THƯ VIỆN ===

// 'mysql2/promise' là thư viện kết nối MySQL cho Node.js
// Phiên bản '/promise' hỗ trợ async/await thay vì callback truyền thống
// Điều này giúp code dễ đọc hơn nhiều so với callback lồng nhau (callback hell)
// Ví dụ: const [rows] = await pool.query('SELECT * FROM users') thay vì pool.query(..., (err, rows) => {...})
const mysql = require('mysql2/promise');

// 'dotenv' để đọc các biến cấu hình từ file .env
// Các thông tin nhạy cảm như mật khẩu DB nên lưu trong .env, KHÔNG hardcode trong code
const dotenv = require('dotenv');

// === NẠP BIẾN MÔI TRƯỜNG ===

// Gọi config() để đọc file .env và đưa các biến vào process.env
// File .env thường nằm ở thư mục gốc của dự án (backend/)
dotenv.config();

// === TẠO CONNECTION POOL ===
// Pool (bể kết nối) là một tập hợp các kết nối được tạo sẵn
// Khi cần query, pool sẽ "cho mượn" một kết nối có sẵn thay vì tạo mới
// Sau khi query xong, kết nối được trả lại pool để tái sử dụng
// Ưu điểm:
// - Giảm thời gian tạo kết nối (connection overhead)
// - Kiểm soát số lượng kết nối tối đa (tránh quá tải MySQL server)
// - Tự động quản lý kết nối bị lỗi hoặc timeout

const pool = mysql.createPool({
  // Host: địa chỉ server MySQL đang chạy
  // 'localhost' nghĩa là MySQL chạy cùng máy với Node.js server
  // Trong production có thể là IP hoặc domain của database server
  host: process.env.DB_HOST || 'localhost',

  // User: tên đăng nhập MySQL
  // 'root' là tài khoản quản trị mặc định của MySQL (Laragon thường dùng root)
  // Trong production nên tạo user riêng với quyền hạn giới hạn
  user: process.env.DB_USER || 'root',

  // Password: mật khẩu MySQL
  // Laragon mặc định password rỗng cho user root
  // QUAN TRỌNG: Trong production PHẢI đặt mật khẩu mạnh!
  password: process.env.DB_PASSWORD || '',

  // Database: tên cơ sở dữ liệu sẽ kết nối đến
  // 'Evo_base' là database chứa tất cả bảng của ứng dụng EvoLife Explorer
  database: process.env.DB_NAME || 'Evo_base',

  // waitForConnections: nếu tất cả kết nối trong pool đều đang bận,
  // request mới sẽ ĐỢI (true) thay vì bị từ chối ngay lập tức (false)
  // true = đợi đến khi có kết nối trống -> tốt hơn cho trải nghiệm người dùng
  waitForConnections: true,

  // connectionLimit: số lượng kết nối TỐI ĐA trong pool
  // 10 là giá trị phù hợp cho ứng dụng nhỏ-trung bình
  // Nếu có nhiều user đồng thời, có thể tăng lên 20-50
  // Lưu ý: MySQL mặc định cho phép tối đa 151 kết nối
  connectionLimit: 10,

  // queueLimit: số request tối đa được xếp hàng đợi khi pool hết kết nối
  // 0 = KHÔNG giới hạn (đợi vô hạn cho đến khi có kết nối trống)
  // Nếu đặt > 0, request vượt quá sẽ bị từ chối với lỗi
  queueLimit: 0
});

// === XUẤT POOL ĐỂ CÁC FILE KHÁC SỬ DỤNG ===

// module.exports xuất đối tượng pool ra ngoài
// Các file route có thể import bằng: const db = require('../config/db')
// Sau đó dùng: const [rows] = await db.query('SELECT * FROM ...')
// Pool tự động quản lý việc lấy và trả kết nối, developer không cần lo
module.exports = pool;
