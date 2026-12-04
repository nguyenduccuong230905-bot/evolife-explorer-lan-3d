// ============================================================================
// routes/user.js — Quản lý tiến trình học tập & bộ sưu tập của người dùng
// Bao gồm: Lấy tiến trình (GET /progress) và Lưu tiến trình (POST /save-progress)
// Bảo vệ bởi JWT Middleware (chỉ người dùng đã đăng nhập mới truy cập được).
// ============================================================================

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Middleware xác thực JWT Token từ Header "Authorization: Bearer <token>"
const authMiddleware = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader) return res.status(401).json({ message: 'Không có token, từ chối truy cập' });

  const token = authHeader.replace('Bearer ', '');
  try {
    const jwtSecret = process.env.JWT_SECRET || 'evolife_secret_key_12345';
    const decoded = jwt.verify(token, jwtSecret);
    req.user = decoded.user;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token không hợp lệ' });
  }
};

// 1. GET /api/user/progress — Lấy điểm tích lũy và danh sách sinh vật VIP đã mở khóa
router.get('/progress', authMiddleware, async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT username, quiz_points, unlocked_vips FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) return res.status(404).json({ message: 'Không tìm thấy user' });

    const user = users[0];
    // Tài khoản admin được cấp sẵn điểm tối đa để thuận tiện kiểm thử
    const points = user.username === 'admin' ? 999999999 : (user.quiz_points || 0);

    res.json({
      quiz_points: points,
      unlocked_vips: user.unlocked_vips || []
    });
  } catch (error) {
    console.error('Lỗi khi lấy tiến trình:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// 2. POST /api/user/save-progress — Lưu điểm quiz và danh sách VIP đã mở khóa vào MySQL
router.post('/save-progress', authMiddleware, async (req, res) => {
  const { quiz_points, unlocked_vips } = req.body;

  try {
    const fields = [];
    const params = [];

    if (quiz_points !== undefined) {
      fields.push('quiz_points = ?');
      params.push(quiz_points);
    }

    if (unlocked_vips !== undefined) {
      fields.push('unlocked_vips = ?');
      params.push(JSON.stringify(unlocked_vips));
    }

    if (fields.length > 0) {
      params.push(req.user.id);
      await db.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
    }

    res.json({ message: 'Lưu tiến trình thành công' });
  } catch (error) {
    console.error('Lỗi khi lưu tiến trình:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
});

module.exports = router;
