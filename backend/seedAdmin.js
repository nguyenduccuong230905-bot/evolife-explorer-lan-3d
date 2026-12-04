const bcrypt = require('bcryptjs');
const db = require('./config/db');

async function seedAdmin() {
  try {
    const adminUsername = 'admin';
    const adminPasswordUnencrypted = '123456';
    const adminEmail = 'admin@evolife.com';

    console.log(`Đang kiểm tra tài khoản '${adminUsername}'...`);
    const [existing] = await db.query('SELECT * FROM users WHERE username = ?', [adminUsername]);

    if (existing.length > 0) {
      console.log('Tài khoản admin đã tồn tại trong Hệ thống CSDL. Không tạo thêm.');
      process.exit(0);
    }

    console.log('Tạo mã Hash cho mật khẩu "123456"...');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(adminPasswordUnencrypted, salt);

    console.log('Cập nhật nội dung lên DB Laragon...');
    await db.query(
      'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [adminUsername, adminEmail, passwordHash, 'admin']
    );

    console.log('Thành công! Mật khẩu Tài khoản admin đã được khởi tạo: "123456"');
  } catch (error) {
    console.error('Lỗi trong tiến trình tạo Admin:', error);
  } finally {
    process.exit();
  }
}

seedAdmin();
