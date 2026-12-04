const db = require('../config/db');
const path = require('path');

// Giả lập export ES module của frontend/src/data/quizzes.js
const fs = require('fs');
const quizzesFilePath = path.join(__dirname, '../../frontend/src/data/quizzes.js');

async function seedQuizzes() {
  try {
    // 1. Tạo các bảng nếu chưa có (mới thêm vào schema)
    console.log('Tạo bảng quiz_questions và quiz_options...');
    await db.query(`
      CREATE TABLE IF NOT EXISTS quiz_questions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        creature_id INT NOT NULL COMMENT 'ID của sinh vật, 777 cho Meat Cube, 0 cho kiến thức chung',
        difficulty ENUM('easy', 'medium', 'hard') NOT NULL DEFAULT 'medium',
        question TEXT NOT NULL,
        explanation TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS quiz_options (
        id INT AUTO_INCREMENT PRIMARY KEY,
        question_id INT NOT NULL,
        option_text VARCHAR(255) NOT NULL,
        is_correct BOOLEAN DEFAULT FALSE,
        FOREIGN KEY (question_id) REFERENCES quiz_questions(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Xóa dữ liệu cũ để tránh trùng lặp nếu chạy lại script
    console.log('Đang dọn dẹp dữ liệu quiz cũ...');
    await db.query('DELETE FROM quiz_questions');
    await db.query('ALTER TABLE quiz_questions AUTO_INCREMENT = 1');
    await db.query('ALTER TABLE quiz_options AUTO_INCREMENT = 1');

    console.log('Đang nạp dữ liệu từ frontend/src/data/quizzes.js...');
    
    // Đọc file quizzes.js như text
    let quizzesContent = fs.readFileSync(quizzesFilePath, 'utf8');
    
    // Xóa phần export để biến nó thành một biến cục bộ có thể eval()
    quizzesContent = quizzesContent.replace(/export const quizzesData =/g, 'const quizzesData =');
    quizzesContent += '\nmodule.exports = quizzesData;';
    
    // Ghi tạm ra một file temp để require()
    const tempFilePath = path.join(__dirname, 'temp_quizzes.js');
    fs.writeFileSync(tempFilePath, quizzesContent);
    
    const quizzesData = require('./temp_quizzes.js');

    let totalInserted = 0;

    for (const q of quizzesData) {
      // Phân bổ độ khó giả lập (Do dữ liệu cũ chưa có độ khó)
      // Chuyển 'Neutral' thành độ khó dựa trên một số logic đơn giản
      let diff = 'medium';
      if (q.question.length > 100) diff = 'hard';
      else if (q.question.length < 50) diff = 'easy';

      // Insert question
      const [qRes] = await db.query(
        'INSERT INTO quiz_questions (creature_id, difficulty, question, explanation) VALUES (?, ?, ?, ?)',
        [q.isNeutral ? 0 : q.creature_id, diff, q.question, q.explanation]
      );
      
      const questionId = qRes.insertId;

      // Insert options
      for (let i = 0; i < q.options.length; i++) {
        const isCorrect = (i === q.correctAnswer);
        await db.query(
          'INSERT INTO quiz_options (question_id, option_text, is_correct) VALUES (?, ?, ?)',
          [questionId, q.options[i], isCorrect]
        );
      }
      totalInserted++;
    }

    console.log(`Hoàn tất! Đã thêm ${totalInserted} câu hỏi vào Database.`);

    // Xóa file tạm
    fs.unlinkSync(tempFilePath);
    
    process.exit(0);
  } catch (error) {
    console.error('Lỗi khi seed quizzes:', error);
    process.exit(1);
  }
}

seedQuizzes();
