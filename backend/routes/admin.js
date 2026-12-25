// ============================================================================
// === FILE: routes/admin.js - HỆ THỐNG QUẢN TRỊ (ADMIN PANEL) ===============
// ============================================================================
// File này cung cấp các API chỉ dành cho ADMIN:
// 1. Xem thống kê tổng quan (stats)
// 2. Quản lý danh sách người dùng (CRUD)
// 3. Cập nhật điểm, role của user
// 4. Xóa user (trừ admin gốc)
// 5. Thống kê câu hỏi quiz theo danh mục
// Tất cả route đều được bảo vệ bởi adminMiddleware (chỉ admin mới vào được)
// ============================================================================

// === IMPORT CÁC THƯ VIỆN CẦN THIẾT ===

// Express framework
const express = require('express');

// Tạo Router instance - nhóm các route quản trị
const router = express.Router();

// JWT để giải mã và xác thực token
const jwt = require('jsonwebtoken');

// Connection pool MySQL
const db = require('../config/db');

// ============================================================================
// === MIDDLEWARE XÁC THỰC ADMIN (ADMIN MIDDLEWARE) ============================
// ============================================================================
// Middleware này khác với authMiddleware ở user.js:
// - authMiddleware: chỉ kiểm tra user đã đăng nhập (có token hợp lệ)
// - adminMiddleware: kiểm tra đăng nhập VÀ role phải là 'admin'
// Đây là Role-Based Access Control (RBAC) - phân quyền dựa trên vai trò
// Flow: Kiểm tra token -> Giải mã -> Kiểm tra role admin -> Cho phép/Từ chối

const adminMiddleware = (req, res, next) => {
  // Lấy header Authorization từ request
  // Frontend gửi: headers: { Authorization: 'Bearer <jwt_token>' }
  const authHeader = req.header('Authorization');

  // Nếu không có token -> chưa đăng nhập
  // HTTP 401 = Unauthorized
  if (!authHeader) return res.status(401).json({ message: 'Không có token' });

  // Tách token từ chuỗi "Bearer <token>"
  // Loại bỏ tiền tố "Bearer " để lấy JWT string thuần
  const token = authHeader.replace('Bearer ', '');

  try {
    // Lấy secret key để verify token (phải giống key dùng khi sign)
    const jwtSecret = process.env.JWT_SECRET || 'evolife_secret_key_12345';

    // Giải mã và xác thực token
    // Nếu token hết hạn hoặc bị giả mạo -> ném lỗi
    const decoded = jwt.verify(token, jwtSecret);

    // Gắn thông tin user vào request object
    req.user = decoded.user;

    // === KIỂM TRA QUYỀN ADMIN ===
    // So sánh role trong token payload với 'admin'
    // Nếu không phải admin -> HTTP 403 Forbidden (bị cấm, khác với 401)
    // 401 = chưa xác thực (chưa đăng nhập)
    // 403 = đã xác thực nhưng KHÔNG CÓ QUYỀN truy cập tài nguyên này
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Không có quyền Admin' });
    }

    // Qua tất cả kiểm tra -> user là admin hợp lệ, cho phép tiếp tục
    next();
  } catch (err) {
    // Token không hợp lệ (hết hạn, sai chữ ký, bị tamper)
    res.status(401).json({ message: 'Token không hợp lệ' });
  }
};

// ============================================================================
// === ROUTE 1: THỐNG KÊ TỔNG QUAN (DASHBOARD STATS) =========================
// ============================================================================
// @route   GET /api/admin/stats
// @desc    Lấy các số liệu tổng quan cho Admin Dashboard
// @access  Admin only (adminMiddleware bảo vệ)

router.get('/stats', adminMiddleware, async (req, res) => {
  try {
    // === TRUY VẤN CÁC SỐ LIỆU THỐNG KÊ ===
    // Mỗi query dùng hàm aggregate (COUNT, SUM) để tính toán từ database

    // Đếm tổng số người dùng đã đăng ký
    // COUNT(*) đếm tất cả các hàng trong bảng users
    // Destructuring kép [[{ totalUsers }]]: mysql2 trả về [[rows], fields]
    // rows chỉ có 1 phần tử (1 hàng kết quả) -> lấy phần tử đầu tiên
    const [[{ totalUsers }]] = await db.query('SELECT COUNT(*) as totalUsers FROM users');

    // Đếm tổng số câu hỏi quiz trong hệ thống
    const [[{ totalQuestions }]] = await db.query('SELECT COUNT(*) as totalQuestions FROM quiz_questions');

    // Đếm tổng số lựa chọn (options) cho tất cả câu hỏi
    const [[{ totalOptions }]] = await db.query('SELECT COUNT(*) as totalOptions FROM quiz_options');

    // Tính tổng điểm quiz của TẤT CẢ users cộng lại
    // COALESCE(SUM(...), 0): nếu SUM trả về NULL (bảng rỗng), dùng 0 thay thế
    // COALESCE là hàm SQL trả về giá trị đầu tiên KHÔNG NULL trong danh sách
    const [[{ totalPoints }]] = await db.query('SELECT COALESCE(SUM(quiz_points), 0) as totalPoints FROM users');

    // Trả về tất cả số liệu thống kê dưới dạng JSON
    res.json({
      totalUsers,                  // Tổng số users
      totalQuestions,              // Tổng số câu hỏi
      totalOptions,                // Tổng số options
      totalPoints,                 // Tổng điểm toàn hệ thống
      activeUsers: totalUsers      // Số user hoạt động (hiện tại = tổng users)
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// ============================================================================
// === ROUTE 2: LẤY DANH SÁCH TẤT CẢ USERS ===================================
// ============================================================================
// @route   GET /api/admin/users
// @desc    Lấy danh sách tất cả người dùng với thông tin chi tiết
// @access  Admin only

router.get('/users', adminMiddleware, async (req, res) => {
  try {
    // Query lấy thông tin user (KHÔNG lấy password_hash vì lý do bảo mật!)
    // ORDER BY id ASC: sắp xếp theo ID tăng dần (user đăng ký trước lên trước)
    // Các cột: id, username, email, role, quiz_points, unlocked_vips, creature_stats, created_at
    const [users] = await db.query(
      'SELECT id, username, email, role, quiz_points, unlocked_vips, creature_stats, created_at FROM users ORDER BY id ASC'
    );
    
    // Format dữ liệu: đảm bảo các trường JSON có giá trị mặc định
    // .map() tạo mảng mới với mỗi user được bổ sung thêm thông tin
    const formatted = users.map(u => ({
      ...u,                                                    // Spread operator: copy tất cả thuộc tính của user
      unlocked_vips: u.unlocked_vips || [],                    // Mặc định mảng rỗng nếu null
      creature_stats: u.creature_stats || {},                  // Mặc định object rỗng nếu null
      vipCount: Array.isArray(u.unlocked_vips) ? u.unlocked_vips.length : 0  // Đếm số VIP đã mở khóa
      // Array.isArray() kiểm tra có phải mảng không (tránh lỗi .length trên null)
    }));

    // Trả về danh sách users đã format
    res.json(formatted);
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// ============================================================================
// === ROUTE 3: CẬP NHẬT ĐIỂM CHO USER ========================================
// ============================================================================
// @route   PUT /api/admin/users/:id/points
// @desc    Admin cập nhật (tăng/giảm) điểm quiz cho user bất kỳ
// @access  Admin only
// :id là route parameter - ID của user cần cập nhật

router.put('/users/:id/points', adminMiddleware, async (req, res) => {
  // Lấy số điểm mới từ request body
  const { points } = req.body;

  try {
    // UPDATE trực tiếp điểm quiz của user theo ID
    // req.params.id lấy từ URL parameter :id
    await db.query('UPDATE users SET quiz_points = ? WHERE id = ?', [points, req.params.id]);

    // Trả về thông báo thành công
    res.json({ message: 'Cập nhật điểm thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// ============================================================================
// === ROUTE 4: THAY ĐỔI ROLE (VAI TRÒ) CỦA USER =============================
// ============================================================================
// @route   PUT /api/admin/users/:id/role
// @desc    Admin thay đổi role: 'user' <-> 'admin' (thăng/giáng chức)
// @access  Admin only

router.put('/users/:id/role', adminMiddleware, async (req, res) => {
  // Lấy role mới từ request body (VD: "admin" hoặc "user")
  const { role } = req.body;

  try {
    // UPDATE role của user theo ID
    // Sau khi đổi role, user cần đăng nhập lại để nhận token mới chứa role mới
    await db.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);

    // Trả về thông báo thành công
    res.json({ message: 'Cập nhật role thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// ============================================================================
// === ROUTE 5: XÓA USER ======================================================
// ============================================================================
// @route   DELETE /api/admin/users/:id
// @desc    Xóa tài khoản user (CÓ BẢO VỆ: không cho xóa admin gốc)
// @access  Admin only
// LƯU Ý: Xóa user sẽ xóa VĨNH VIỄN, không thể khôi phục!

router.delete('/users/:id', adminMiddleware, async (req, res) => {
  try {
    // === BƯỚC 1: KIỂM TRA KHÔNG CHO XÓA ADMIN GỐC ===
    // Trước khi xóa, query kiểm tra username của user sắp bị xóa
    // Đây là biện pháp bảo vệ để tránh vô tình xóa tài khoản admin chính
    const [user] = await db.query('SELECT username FROM users WHERE id = ?', [req.params.id]);

    // Nếu user tồn tại VÀ username là 'admin' -> từ chối xóa
    // HTTP 403 = Forbidden (bị cấm thực hiện hành động này)
    if (user.length > 0 && user[0].username === 'admin') {
      return res.status(403).json({ message: 'Không thể xóa tài khoản admin gốc' });
    }

    // === BƯỚC 2: XÓA USER KHỎI DATABASE ===
    // DELETE FROM: xóa bản ghi khỏi bảng users
    // WHERE id = ?: chỉ xóa user có ID khớp
    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);

    // Trả về thông báo xóa thành công
    res.json({ message: 'Xóa user thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// ============================================================================
// === ROUTE 6: THỐNG KÊ CÂU HỎI QUIZ THEO DANH MỤC =========================
// ============================================================================
// @route   GET /api/admin/quiz-stats
// @desc    Thống kê số lượng câu hỏi theo từng danh mục (sinh vật / độ khó)
// @access  Admin only
// Dùng để hiển thị biểu đồ phân bố câu hỏi trên Admin Dashboard

router.get('/quiz-stats', adminMiddleware, async (req, res) => {
  try {
    // === QUERY THỐNG KÊ PHỨC TẠP VỚI CASE WHEN ===
    // CASE WHEN: tương đương if-else trong SQL
    // Logic phân loại:
    //   - Nếu creature_id có giá trị > 0 -> nhóm theo sinh vật: "Sinh vật #1", "Sinh vật #2"...
    //   - Nếu creature_id = 0 hoặc NULL -> nhóm theo difficulty (easy/medium/hard) hoặc 'general'
    // CONCAT('Sinh vật #', creature_id): nối chuỗi "Sinh vật #" với ID
    // COALESCE(difficulty, 'general'): nếu difficulty là NULL, dùng 'general'
    // GROUP BY category: nhóm kết quả theo danh mục đã phân loại
    // COUNT(*): đếm số câu hỏi trong mỗi nhóm
    // ORDER BY count DESC: sắp xếp giảm dần (nhóm nhiều câu hỏi nhất lên trước)
    const [stats] = await db.query(`
      SELECT 
        CASE 
          WHEN creature_id IS NOT NULL AND creature_id > 0 THEN CONCAT('Sinh vật #', creature_id)
          ELSE COALESCE(difficulty, 'general')
        END as category,
        COUNT(*) as count
      FROM quiz_questions 
      GROUP BY category
      ORDER BY count DESC
    `);

    // Trả về mảng thống kê: [{ category: "Sinh vật #1", count: 15 }, ...]
    res.json(stats);
  } catch (error) {
    console.error('Quiz stats error:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// ============================================================================
// === API 5: GET /api/admin/ai-stats - SỐ LIỆU AI BOSS (P5) =================
// ============================================================================
// Trả về cho tab "AI" trong Admin Dashboard:
// - summary : số trận thật đã học, số lần quan sát, số hiệp tự luyện, đoán đúng trong trận thật
// - qTable  : 8 tình huống × 3 nước đi (tiếng Việt) và nước tốt nhất boss học được
// - habits  : thói quen chung của người chơi thật theo hoàn cảnh
// - trainingLog : tiến trình tự luyện (data/training_log.csv)
// - evaluation  : so sánh boss đánh bừa với boss đã học (data/training_eval.json)
// Đọc từ bộ nhớ đang chạy của server nên luôn là số mới nhất.
const fs = require('fs');
const path = require('path');
const { getAiStatsSnapshot } = require('../lan/dinoAiBrain');

const AI_DATA_DIR = path.join(__dirname, '..', 'data');

function readTrainingLog() {
  try {
    const lines = fs
      .readFileSync(path.join(AI_DATA_DIR, 'training_log.csv'), 'utf8')
      .split(/\r?\n/)
      .filter(Boolean);
    const header = lines[0].split(',');
    return lines.slice(1).map((line) => {
      const cells = line.split(',');
      const row = {};
      header.forEach((key, i) => {
        row[key] = cells[i] === '' || cells[i] === undefined ? null : Number(cells[i]);
      });
      return row;
    });
  } catch {
    return [];
  }
}

function readTrainingEval() {
  try {
    return JSON.parse(fs.readFileSync(path.join(AI_DATA_DIR, 'training_eval.json'), 'utf8'));
  } catch {
    return null;
  }
}

router.get('/ai-stats', adminMiddleware, (req, res) => {
  try {
    res.json({
      ...getAiStatsSnapshot(),
      trainingLog: readTrainingLog(),
      evaluation: readTrainingEval()
    });
  } catch (err) {
    console.error('Lỗi đọc số liệu AI:', err);
    res.status(500).json({ message: 'Lỗi đọc số liệu AI boss' });
  }
});

// === XUẤT ROUTER ===
// Cho phép server.js import và gắn vào prefix '/api/admin'
module.exports = router;
