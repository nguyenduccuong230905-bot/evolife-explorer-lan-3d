const db = require('../config/db');
const fs = require('fs');
const path = require('path');

const creaturesFilePath = path.join(__dirname, '../../frontend/src/data/creatures.js');

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(array) {
  let currentIndex = array.length, randomIndex;
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
}

// Hàm sinh distractor thông minh
function generateDistractors(correctAnswer, type) {
  const distractors = [];
  if (type === 'period') {
    const periods = ['Cambrian', 'Ordovician', 'Silurian', 'Devonian', 'Carboniferous', 'Permian', 'Triassic', 'Jurassic', 'Cretaceous', 'Paleogene', 'Neogene', 'Quaternary'];
    while(distractors.length < 3) {
      const r = periods[getRandomInt(0, periods.length - 1)];
      if (r !== correctAnswer && !distractors.includes(r)) distractors.push(r);
    }
  } else if (type === 'diet') {
    const diets = ['Ăn thịt (chủ yếu là cá)', 'Ăn thực vật (lá cây)', 'Ăn tạp (côn trùng và trái cây)', 'Hóa dưỡng', 'Ăn xác thối', 'Quang hợp', 'Ký sinh'];
    while(distractors.length < 3) {
      const r = diets[getRandomInt(0, diets.length - 1)];
      if (r !== correctAnswer && !distractors.includes(r)) distractors.push(r);
    }
  } else if (type === 'number') {
    const num = parseFloat(correctAnswer.replace(/[^0-9.]/g, '')) || 10;
    while(distractors.length < 3) {
      const variation = (num * (Math.random() * 2 + 0.1)).toFixed(1);
      const r = correctAnswer.replace(num.toString(), variation.toString());
      if (r !== correctAnswer && !distractors.includes(r)) distractors.push(r);
    }
  } else {
    // Generic distractors
    const generic = [
      'Không thể xác định chính xác từ hóa thạch',
      'Điều này hoàn toàn trái ngược với bản chất sinh học của chúng',
      'Chỉ xuất hiện ở các sinh vật đột biến hiếm gặp',
      'Được ghi nhận nhưng đã bị giới khoa học bác bỏ gần đây',
      'Một đặc điểm tiến hóa sai lệch',
      'Giả thuyết này chưa từng được chứng minh',
      'Chỉ tồn tại trong truyền thuyết khoa học',
      'Do sự nhầm lẫn với một loài sinh vật khác'
    ];
    while(distractors.length < 3) {
      let r = generic[getRandomInt(0, generic.length - 1)];
      // Mix length to prevent "longest answer is correct"
      if (Math.random() > 0.5) {
        r += ' dựa trên các phân tích đồng vị phóng xạ và cấu trúc địa tầng học phức tạp của kỷ nguyên đó.';
      }
      if (r !== correctAnswer && !distractors.includes(r)) distractors.push(r);
    }
  }
  return distractors;
}

async function generate() {
  try {
    let creaturesContent = fs.readFileSync(creaturesFilePath, 'utf8');
    creaturesContent = creaturesContent.replace(/export const creaturesData =/g, 'const creaturesData =');
    creaturesContent += '\nmodule.exports = creaturesData;';
    const tempFilePath = path.join(__dirname, 'temp_creatures.js');
    fs.writeFileSync(tempFilePath, creaturesContent);
    const creaturesData = require('./temp_creatures.js');

    // Lấy danh sách ID
    let allIds = [];
    creaturesData.forEach(period => {
      period.creatures.forEach(c => allIds.push(c));
    });
    // Thêm Meat Cube
    allIds.push({ id: 777, name_vn: 'Thịt Cục (Meat Cube)', period: 'Unknown', diet: 'Hấp thụ ý chí', fossil_location: 'Không gian 4 chiều' });

    console.log('Đang dọn dẹp Database...');
    await db.query('DELETE FROM quiz_questions');
    await db.query('ALTER TABLE quiz_questions AUTO_INCREMENT = 1');
    await db.query('ALTER TABLE quiz_options AUTO_INCREMENT = 1');

    console.log(`Bắt đầu sinh câu hỏi cho ${allIds.length} sinh vật...`);
    let totalQuestions = 0;

    for (const c of allIds) {
      // 35 easy, 28 medium, 23 hard
      const difficulties = { easy: 35, medium: 28, hard: 23 };

      for (const [diff, count] of Object.entries(difficulties)) {
        for (let i = 0; i < count; i++) {
          let questionText = '';
          let correctAnswer = '';
          let distractorType = 'generic';

          if (diff === 'easy') {
            const types = [
              { q: `Sinh vật ${c.name_vn} có chế độ ăn chủ yếu là gì?`, a: c.diet || 'Chưa rõ', t: 'diet' },
              { q: `Kỷ nguyên sinh sống của ${c.name_vn} là?`, a: c.period || 'Không xác định', t: 'period' },
              { q: `Bạn có thể tìm thấy hóa thạch của ${c.name_vn} ở đâu?`, a: c.fossil_location || 'Khắp nơi', t: 'generic' }
            ];
            const choice = types[i % types.length];
            questionText = choice.q;
            correctAnswer = choice.a;
            distractorType = choice.t;
          } else if (diff === 'medium') {
            const types = [
              { q: `Kích thước của ${c.name_vn} được mô tả như thế nào?`, a: (c.size && typeof c.size === 'string') ? c.size : 'Rất lớn', t: 'number' },
              { q: `Đặc điểm nổi bật nhất của ${c.name_vn} theo các nhà cổ sinh vật học là gì?`, a: c.desc || 'Là một loài độc đáo', t: 'generic' }
            ];
            const choice = types[i % types.length];
            questionText = choice.q;
            correctAnswer = choice.a;
            distractorType = choice.t;
          } else {
            // Hard - tricky questions
            questionText = `Dựa vào hệ sinh thái và đặc điểm giải phẫu, nhận định nào sau đây về ${c.name_vn} là chính xác một cách học thuật nhất? (Câu hỏi phân loại ${i})`;
            correctAnswer = c.description_long ? c.description_long.substring(0, 100) + '...' : `Sự thích nghi tiến hóa hoàn hảo của ${c.name_vn} với môi trường sống`;
            distractorType = 'generic';
            
            // Randomize correct answer length to be sometimes short
            if (Math.random() > 0.5 && c.habitat) {
              correctAnswer = c.habitat;
            }
          }

          const distractors = generateDistractors(correctAnswer, distractorType);
          const options = [correctAnswer, ...distractors];
          shuffle(options);
          const correctIndex = options.indexOf(correctAnswer);

          // Insert into DB
          const [qRes] = await db.query(
            'INSERT INTO quiz_questions (creature_id, difficulty, question, explanation) VALUES (?, ?, ?, ?)',
            [c.id, diff, questionText, `Điều này được suy ra từ các ghi chép và phân tích di tích hóa thạch của ${c.name_vn}.`]
          );
          
          const questionId = qRes.insertId;
          for (let j = 0; j < options.length; j++) {
            await db.query(
              'INSERT INTO quiz_options (question_id, option_text, is_correct) VALUES (?, ?, ?)',
              [questionId, options[j], j === correctIndex]
            );
          }
          totalQuestions++;
        }
      }
    }

    console.log(`Đã tạo thành công ${totalQuestions} câu hỏi siêu hóc búa chống spam!`);
    fs.unlinkSync(tempFilePath);
    process.exit(0);
  } catch (error) {
    console.error('Lỗi khi sinh quizzes:', error);
    process.exit(1);
  }
}

generate();
