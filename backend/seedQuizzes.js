const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Đọc nội dung quizzes.js
const quizzesFilePath = path.join(__dirname, '../frontend/src/data/quizzes.js');
let fileContent = fs.readFileSync(quizzesFilePath, 'utf8');

// Parse mảng quizzesData từ file js
fileContent = fileContent.replace('export const quizzesData = ', '').trim();
if (fileContent.endsWith(';')) {
  fileContent = fileContent.slice(0, -1);
}

// eval để lấy array (vì file js có comment và object literal)
let originalQuizzes = [];
try {
  eval('originalQuizzes = ' + fileContent);
} catch (e) {
  console.error("Lỗi parse quizzes.js:", e);
  process.exit(1);
}

// Thêm các câu hỏi mở rộng (General Knowledge - creature_id: 0)
const extraQuizzes = [
  {
    creature_id: 0,
    question: "Sự sống trên Trái Đất bắt đầu xuất hiện khoảng thời gian nào?",
    options: ["A. 1 tỷ năm trước", "B. 3.5 đến 3.8 tỷ năm trước", "C. 4.5 tỷ năm trước", "D. 500 triệu năm trước"],
    correctAnswer: 1,
    explanation: "Các hóa thạch vi khuẩn cổ đại cho thấy sự sống bắt đầu hình thành trong đại dương từ 3.5 đến 3.8 tỷ năm trước."
  },
  {
    creature_id: 0,
    question: "Đại tuyệt chủng nào tàn khốc nhất trong lịch sử Trái Đất, xóa sổ 96% sinh vật biển?",
    options: ["A. Đại tuyệt chủng kỷ Creta", "B. Đại tuyệt chủng kỷ Permi-Trias", "C. Đại tuyệt chủng kỷ Ordovic", "D. Kỷ băng hà"],
    correctAnswer: 1,
    explanation: "Đại tuyệt chủng Permi-Trias (cách đây 252 triệu năm) là sự kiện tồi tệ nhất, được mệnh danh là 'The Great Dying'."
  },
  {
    creature_id: 0,
    question: "Kỷ Cambri nổi tiếng với sự kiện gì?",
    options: ["A. Khủng long xuất hiện", "B. Cây trên cạn đầu tiên", "C. Sự bùng nổ sinh học (Cambrian Explosion)", "D. Chim tiến hóa"],
    correctAnswer: 2,
    explanation: "Sự bùng nổ kỷ Cambri là giai đoạn các ngành động vật hiện đại đột ngột xuất hiện với tốc độ tiến hóa chóng mặt."
  },
  {
    creature_id: 0,
    question: "Loại khí nào KHÔNG có trong khí quyển nguyên thủy của Trái Đất, nhưng lại dồi dào nhờ vi khuẩn lam (Cyanobacteria)?",
    options: ["A. Carbon dioxide (CO2)", "B. Khí Nito (N2)", "C. Khí Methane (CH4)", "D. Khí Oxy (O2)"],
    correctAnswer: 3,
    explanation: "Oxy tự do ban đầu không tồn tại. Nhờ quá trình quang hợp của vi khuẩn lam cách đây 2.4 tỷ năm, oxy mới lấp đầy khí quyển (Sự kiện oxy hóa lớn)."
  },
  {
    creature_id: 0,
    question: "Tổ tiên của tất cả các loài động vật bốn chân (Tetrapod) trên cạn là gì?",
    options: ["A. Bọ cạp biển", "B. Cá vây thùy (Lobe-finned fish)", "C. Ếch cổ đại", "D. Bò sát biển"],
    correctAnswer: 1,
    explanation: "Cá vây thùy (như Tiktaalik) đã sử dụng vây khỏe mạnh của chúng để bò lên cạn, dần tiến hóa thành động vật lưỡng cư."
  },
  {
    creature_id: 0,
    question: "DNA của con người giống tinh tinh (Chimpanzee) khoảng bao nhiêu phần trăm?",
    options: ["A. 60%", "B. 80%", "C. Xấp xỉ 98.8%", "D. 99.9%"],
    correctAnswer: 2,
    explanation: "Con người và tinh tinh có chung tổ tiên cách đây khoảng 6-8 triệu năm, vì thế bộ gen của chúng ta giống nhau tới ~98.8%."
  },
  {
    creature_id: 0,
    question: "Châu lục siêu khổng lồ tồn tại vào cuối thời cổ đại (khoảng 335 triệu năm trước) được gọi là gì?",
    options: ["A. Laurasia", "B. Gondwana", "C. Pangea", "D. Atlantis"],
    correctAnswer: 2,
    explanation: "Pangea (Toàn lục địa) là siêu lục địa cuối cùng của Trái Đất trước khi nứt gãy thành các châu lục hiện đại."
  },
  {
    creature_id: 0,
    question: "Loài chim có quan hệ họ hàng gần nhất với nhóm sinh vật nào đã tuyệt chủng?",
    options: ["A. Thằn lằn bay (Pterosaur)", "B. Khủng long chân thú (Theropods)", "C. Bò sát biển (Mosasaur)", "D. Rùa răng kiếm"],
    correctAnswer: 1,
    explanation: "Chim hiện đại được khoa học phân loại là khủng long phi điểu, tiến hóa trực tiếp từ nhóm khủng long chân thú (như T-Rex, Velociraptor)."
  },
  {
    creature_id: 0,
    question: "Hóa thạch được hình thành phổ biến nhất nhờ quá trình nào?",
    options: ["A. Vi khuẩn ăn xương", "B. Đóng băng dưới tuyết", "C. Khoáng hóa (Perimineralization)", "D. Bị cháy thành than"],
    correctAnswer: 2,
    explanation: "Quá trình khoáng hóa thay thế từ từ các mô sinh học bằng khoáng chất (như canxi cacbonat, silic), tạo thành đá cứng lưu giữ hình dạng."
  },
  {
    creature_id: 0,
    question: "Một trong những bằng chứng mạnh mẽ nhất ủng hộ Thuyết Tiến Hóa của Darwin là gì?",
    options: ["A. Sinh quyển tự làm sạch", "B. Cơ quan thoái hóa (ví dụ: ruột thừa, xương cụt ở người)", "C. Cây mọc hướng sáng", "D. Động vật biết bơi"],
    correctAnswer: 1,
    explanation: "Các cơ quan thoái hóa là dấu tích còn sót lại từ tổ tiên, chứng tỏ các loài sinh vật liên tục biến đổi và thích nghi theo thời gian."
  }
];

const allQuizzes = [...originalQuizzes, ...extraQuizzes];

(async () => {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'Evo_base'
    });

    console.log(`Bắt đầu seed ${allQuizzes.length} câu hỏi vào database...`);

    // Xóa dữ liệu cũ
    await pool.query('SET FOREIGN_KEY_CHECKS = 0');
    await pool.query('TRUNCATE TABLE quiz_options');
    await pool.query('TRUNCATE TABLE quiz_questions');
    await pool.query('SET FOREIGN_KEY_CHECKS = 1');

    for (const q of allQuizzes) {
      // Xác định difficulty tự động
      let difficulty = 'medium';
      if (q.question.length > 80 || (q.explanation && q.explanation.length > 150)) {
        difficulty = 'hard';
      } else if (q.options[0].length < 15 && q.options[1].length < 15) {
        difficulty = 'easy';
      }

      const [result] = await pool.query(
        'INSERT INTO quiz_questions (creature_id, difficulty, question, explanation) VALUES (?, ?, ?, ?)',
        [q.creature_id || 0, difficulty, q.question, q.explanation || '']
      );

      const questionId = result.insertId;

      for (let i = 0; i < q.options.length; i++) {
        const isCorrect = (i === q.correctAnswer) ? 1 : 0;
        await pool.query(
          'INSERT INTO quiz_options (question_id, option_text, is_correct) VALUES (?, ?, ?)',
          [questionId, q.options[i], isCorrect]
        );
      }
    }

    console.log(`Đã seed thành công ${allQuizzes.length} câu hỏi vào database!`);
    process.exit(0);
  } catch (error) {
    console.error('Lỗi seed data:', error);
    process.exit(1);
  }
})();
