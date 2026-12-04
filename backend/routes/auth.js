// ============================================================================
// === FILE: routes/auth.js - XÁC THỰC NGƯỜI DÙNG (AUTHENTICATION) ===========
// ============================================================================
// File này xử lý tất cả các chức năng liên quan đến xác thực:
// 1. Đăng ký tài khoản mới (Register)
// 2. Đăng nhập và cấp JWT token (Login)
// 3. Khôi phục mật khẩu (Reset Password)
// ============================================================================

// === IMPORT CÁC THƯ VIỆN CẦN THIẾT ===

// Express framework - dùng để tạo router xử lý HTTP requests
const express = require('express');

// Router là một "mini-app" trong Express, cho phép nhóm các route liên quan lại
// Sau đó gắn vào app chính bằng app.use('/api/auth', router)
const router = express.Router();

// 'bcryptjs' là thư viện mã hóa mật khẩu sử dụng thuật toán bcrypt
// BCRYPT là gì? Là thuật toán hash một chiều (one-way) - chuyển "password123" thành
// chuỗi hash dài như "$2a$10$N9qo8..." KHÔNG THỂ giải mã ngược lại
// Tại sao dùng bcrypt? Vì nó có "salt" (muối) ngẫu nhiên -> cùng mật khẩu "123456"
// nhưng mỗi lần hash ra kết quả KHÁC NHAU, chống tấn công rainbow table
const bcrypt = require('bcryptjs');

// 'jsonwebtoken' (JWT) là thư viện tạo và xác thực JSON Web Token
// JWT là gì? Là một chuỗi mã hóa chứa thông tin user (id, role) + chữ ký bí mật
// JWT giúp server xác nhận "người này đã đăng nhập" mà KHÔNG cần lưu session
// Cấu trúc JWT: [Header].[Payload].[Signature] (3 phần ngăn cách bằng dấu chấm)
// Ví dụ: eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjp7ImlkIjoxfX0.abc123...
const jwt = require('jsonwebtoken');

// Import pool kết nối database từ file config
// 'db' ở đây chính là connection pool MySQL, dùng db.query() để truy vấn
const db = require('../config/db');

// ============================================================================
// === ROUTE 1: ĐĂNG KÝ TÀI KHOẢN MỚI =======================================
// ============================================================================
// @route   POST /api/auth/register
// @desc    Đăng ký tài khoản người dùng bình thường (role = 'user')
// @access  Public (ai cũng có thể đăng ký, không cần đăng nhập)
// Flow: Validate input -> Kiểm tra trùng -> Hash password -> Lưu DB -> Trả kết quả

router.post('/register', async (req, res) => {
  // Destructuring: trích xuất username, email, password từ req.body
  // req.body chứa dữ liệu JSON mà frontend gửi lên
  // Ví dụ frontend gửi: { "username": "john", "email": "john@mail.com", "password": "abc123" }
  const { username, email, password } = req.body;

  // try-catch: bắt lỗi bất ngờ (lỗi DB, lỗi mạng, v.v.)
  // async/await: cho phép viết code bất đồng bộ (asynchronous) như đồng bộ
  // Không có async/await, phải dùng .then().catch() lồng nhau rất rối
  try {
    // === BƯỚC 1: VALIDATE (Kiểm tra) dữ liệu đầu vào ===
    // Đảm bảo client gửi đủ 3 trường bắt buộc
    // Toán tử ! kiểm tra giá trị falsy (null, undefined, chuỗi rỗng "")
    if (!username || !email || !password) {
      // HTTP 400 = Bad Request (yêu cầu không hợp lệ - lỗi do client)
      // return để dừng hàm ngay, không chạy tiếp các dòng bên dưới
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin' });
    }

    // === BƯỚC 2: KIỂM TRA TÀI KHOẢN ĐÃ TỒN TẠI CHƯA ===
    // Query SQL: SELECT tất cả user có username HOẶC email trùng với input
    // Dấu ? là prepared statement (parameterized query) - CHỐNG SQL INJECTION
    // SQL Injection: hacker nhập username = "admin' OR '1'='1" để hack DB
    // Prepared statement tự động escape ký tự đặc biệt, ngăn chặn tấn công này
    // [existingUsers] dùng destructuring lấy phần tử đầu tiên (mảng rows)
    // mysql2/promise trả về [rows, fields] -> chỉ cần rows
    const [existingUsers] = await db.query('SELECT * FROM users WHERE username = ? OR email = ?', [username, email]);

    // Nếu tìm thấy ít nhất 1 user trùng -> từ chối đăng ký
    if (existingUsers.length > 0) {
      // HTTP 400: thông báo username hoặc email đã có người dùng
      return res.status(400).json({ message: 'Tên đăng nhập hoặc Email đã tồn tại' });
    }

    // === BƯỚC 3: MÃ HÓA (HASH) MẬT KHẨU ===
    // KHÔNG BAO GIỜ lưu mật khẩu dạng plaintext (nguyên bản) vào database!
    // Nếu DB bị hack, hacker sẽ thấy mật khẩu của tất cả user

    // genSalt(10): tạo "muối" (salt) ngẫu nhiên với cost factor = 10
    // Cost factor = 10 nghĩa là bcrypt sẽ hash 2^10 = 1024 vòng lặp
    // Số càng cao -> hash càng chậm -> khó brute force hơn (nhưng tốn CPU hơn)
    // 10 là giá trị cân bằng tốt giữa bảo mật và hiệu suất
    const salt = await bcrypt.genSalt(10);

    // hash(password, salt): kết hợp mật khẩu gốc với salt để tạo chuỗi hash
    // Kết quả VD: "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"
    // Trong đó: $2a$ = thuật toán, $10$ = cost factor, phần còn lại = salt + hash
    const password_hash = await bcrypt.hash(password, salt);

    // === BƯỚC 4: LƯU USER MỚI VÀO CƠ SỞ DỮ LIỆU ===
    // INSERT INTO: thêm bản ghi mới vào bảng 'users'
    // Các cột: username, email, password_hash, role
    // Role mặc định = 'user' (người dùng thường, không phải admin)
    // result.insertId: ID tự động tăng (AUTO_INCREMENT) của bản ghi vừa tạo
    const [result] = await db.query(
      'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [username, email, password_hash, 'user']
    );

    // HTTP 201 = Created (tạo tài nguyên mới thành công)
    // Trả về ID của user vừa tạo để frontend có thể sử dụng
    res.status(201).json({ message: 'Đăng ký thành công', userId: result.insertId });

  } catch (error) {
    // Ghi log lỗi ra console để developer debug
    console.error('Lỗi khi đăng ký:', error);
    // HTTP 500 = Internal Server Error (lỗi phía server, không phải lỗi client)
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// ============================================================================
// === ROUTE 2: ĐĂNG NHẬP VÀ CẤP JWT TOKEN ===================================
// ============================================================================
// @route   POST /api/auth/login
// @desc    Đăng nhập: xác thực credentials, trả về JWT token
// @access  Public
// Flow: Tìm user -> So sánh password hash -> Tạo JWT -> Trả token + user info

router.post('/login', async (req, res) => {
  // Lấy username và password từ request body do frontend gửi lên
  const { username, password } = req.body;

  try {
    // === BƯỚC 1: TÌM USER TRONG DATABASE BẰNG USERNAME ===
    // Query tìm user có username khớp chính xác
    // Prepared statement (?) tự động escape input, chống SQL injection
    const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);

    // Nếu không tìm thấy user nào -> username sai
    if (users.length === 0) {
      // HTTP 400: thông báo tài khoản không tồn tại
      // Lưu ý bảo mật: một số ứng dụng dùng thông báo chung "Sai tài khoản hoặc mật khẩu"
      // để hacker không biết username nào tồn tại (enumeration attack)
      return res.status(400).json({ message: 'Tài khoản không tồn tại' });
    }

    // Lấy user đầu tiên (và duy nhất) trong kết quả query
    const user = users[0];

    // === BƯỚC 2: SO SÁNH MẬT KHẨU VỚI HASH TRONG DATABASE ===
    // bcrypt.compare() so sánh mật khẩu plaintext với hash đã lưu
    // Nó tự động trích xuất salt từ hash, rồi hash mật khẩu input với cùng salt
    // Nếu kết quả hash giống nhau -> mật khẩu đúng
    // LƯU Ý: KHÔNG BAO GIỜ so sánh trực tiếp password == password_hash
    const isMatch = await bcrypt.compare(password, user.password_hash);

    // Nếu mật khẩu không khớp -> sai mật khẩu
    if (!isMatch) {
      return res.status(400).json({ message: 'Mật khẩu không chính xác' });
    }

    // === BƯỚC 3: TẠO JWT TOKEN ===
    // Payload: dữ liệu sẽ được mã hóa vào trong token
    // Chỉ chứa thông tin CẦN THIẾT (id, role), KHÔNG chứa password hay thông tin nhạy cảm
    // Vì JWT có thể bị decode (giải mã phần payload) bởi bất kỳ ai
    // (Chỉ có phần chữ ký - signature - là bí mật)
    const payload = {
      user: {
        id: user.id,       // ID duy nhất của user trong database
        role: user.role     // Vai trò: 'user' hoặc 'admin' - dùng để phân quyền
      }
    };

    // JWT Secret Key: chuỗi bí mật dùng để ký (sign) token
    // Ai có secret key mới có thể XÁC THỰC token là hợp lệ
    // QUAN TRỌNG: Secret key PHẢI giữ bí mật, lưu trong .env, KHÔNG commit lên git
    // Fallback string chỉ dùng cho development, production PHẢI dùng key mạnh
    const jwtSecret = process.env.JWT_SECRET || 'evolife_secret_key_12345';

    // jwt.sign() tạo token từ payload + secret key + options
    // Callback pattern: (err, token) => {...} - nhận lỗi hoặc token đã tạo
    jwt.sign(
      payload,          // Dữ liệu mã hóa vào token
      jwtSecret,        // Khóa bí mật để ký token
      { expiresIn: '10h' }, // Token hết hạn sau 10 tiếng (tự động invalid)
      (err, token) => {
        // Nếu có lỗi khi tạo token -> ném lỗi để catch block bắt
        if (err) throw err;

        // Trả về token và thông tin user cho frontend
        // Frontend sẽ lưu token vào localStorage/sessionStorage
        // Mỗi request sau đó sẽ gửi token trong header: Authorization: Bearer <token>
        res.json({ 
          token,              // JWT token string
          user: { 
            id: user.id,           // ID của user
            username: user.username, // Tên đăng nhập
            role: user.role         // Vai trò (user/admin)
          } 
        });
      }
    );

  } catch (error) {
    console.error('Lỗi khi đăng nhập:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// ============================================================================
// === ROUTE 3: KHÔI PHỤC MẬT KHẨU (RESET PASSWORD) ==========================
// ============================================================================
// @route   POST /api/auth/reset-password
// @desc    Khôi phục mật khẩu khi user quên mật mã
// @access  Public
// Flow: Xác thực username + email -> Hash mật khẩu mới -> Cập nhật DB
// LƯU Ý: Đây là cách reset password đơn giản (xác thực bằng email).
// Trong production nên gửi email chứa link reset có thời hạn (OTP/token)

router.post('/reset-password', async (req, res) => {
  // Lấy 3 thông tin cần thiết: username + email (để xác thực) + mật khẩu mới
  const { username, email, newPassword } = req.body;

  try {
    // === BƯỚC 1: VALIDATE DỮ LIỆU ĐẦU VÀO ===
    // Kiểm tra đủ 3 trường bắt buộc
    if (!username || !email || !newPassword) {
      return res.status(400).json({ message: 'Vui lòng cung cấp đủ thông tin xác thực.' });
    }

    // === BƯỚC 2: XÁC THỰC DANH TÍNH NGƯỜI DÙNG ===
    // Kiểm tra username VÀ email phải KHỚP với nhau trong database
    // Toán tử AND: cả 2 điều kiện phải đúng -> đảm bảo người yêu cầu reset
    // thực sự là chủ tài khoản (biết cả username lẫn email)
    const [users] = await db.query('SELECT * FROM users WHERE username = ? AND email = ?', [username, email]);

    // Nếu không tìm thấy -> thông tin xác thực sai
    if (users.length === 0) {
      return res.status(400).json({ message: 'Tài khoản hoặc Email xác thực không chính xác.' });
    }

    // === BƯỚC 3: HASH MẬT KHẨU MỚI ===
    // Quy trình giống hệt bước hash trong đăng ký
    // Tạo salt mới (KHÔNG dùng salt cũ) -> hash mật khẩu mới
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(newPassword, salt);

    // === BƯỚC 4: CẬP NHẬT MẬT KHẨU TRONG DATABASE ===
    // UPDATE: thay đổi password_hash của user có username tương ứng
    // Sau lệnh này, mật khẩu cũ hoàn toàn bị thay thế
    await db.query('UPDATE users SET password_hash = ? WHERE username = ?', [password_hash, username]);

    // HTTP 200 = OK (thành công)
    res.status(200).json({ message: 'Khôi phục mật mã thành công.' });

  } catch (error) {
    console.error('Lỗi khi khôi phục mật mã:', error);
    res.status(500).json({ message: 'Lỗi server' });
  }
});

// === XUẤT ROUTER ===
// module.exports cho phép server.js import router này
// và gắn vào prefix '/api/auth' bằng: app.use('/api/auth', require('./routes/auth'))
module.exports = router;
