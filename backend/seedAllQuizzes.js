const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Import dữ liệu
let creatureQuizzes = [];
let generalQuizzes = [];
let originalQuizzes = [];

try { creatureQuizzes = require('./quizData_creatures'); console.log(`Loaded ${creatureQuizzes.length} creature quizzes`); } catch(e) { console.warn('quizData_creatures.js not found, skipping'); }
try { generalQuizzes = require('./quizData_general'); console.log(`Loaded ${generalQuizzes.length} general quizzes`); } catch(e) { console.warn('quizData_general.js not found, skipping'); }

// Parse original quizzes from frontend
try {
  const quizzesFilePath = path.join(__dirname, '../frontend/src/data/quizzes.js');
  let fileContent = fs.readFileSync(quizzesFilePath, 'utf8');
  fileContent = fileContent.replace('export const quizzesData = ', '').trim();
  if (fileContent.endsWith(';')) fileContent = fileContent.slice(0, -1);
  eval('originalQuizzes = ' + fileContent);
  console.log(`Loaded ${originalQuizzes.length} original quizzes`);
} catch(e) { console.warn('Could not parse quizzes.js:', e.message); }

const allQuizzes = [...originalQuizzes, ...creatureQuizzes, ...generalQuizzes];

// De-duplicate bằng question text
const seen = new Set();
const uniqueQuizzes = allQuizzes.filter(q => {
  const key = q.question.trim().toLowerCase();
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

console.log(`Total unique: ${uniqueQuizzes.length} (removed ${allQuizzes.length - uniqueQuizzes.length} duplicates)`);

(async () => {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'Evo_base'
    });

    console.log('Cleaning database...');
    await pool.query('SET FOREIGN_KEY_CHECKS = 0');
    await pool.query('TRUNCATE TABLE quiz_options');
    await pool.query('TRUNCATE TABLE quiz_questions');
    await pool.query('SET FOREIGN_KEY_CHECKS = 1');

    console.log(`Seeding ${uniqueQuizzes.length} questions...`);
    let count = 0;

    for (const q of uniqueQuizzes) {
      let difficulty = 'medium';
      if (q.question.length > 100 || (q.explanation && q.explanation.length > 200)) difficulty = 'hard';
      else if (q.question.length < 50) difficulty = 'easy';

      const [result] = await pool.query(
        'INSERT INTO quiz_questions (creature_id, difficulty, question, explanation) VALUES (?, ?, ?, ?)',
        [q.creature_id || 0, difficulty, q.question, q.explanation || '']
      );

      const questionId = result.insertId;
      for (let i = 0; i < q.options.length; i++) {
        await pool.query(
          'INSERT INTO quiz_options (question_id, option_text, is_correct) VALUES (?, ?, ?)',
          [questionId, q.options[i], (i === q.correctAnswer) ? 1 : 0]
        );
      }
      count++;
      if (count % 50 === 0) console.log(`  ... ${count}/${uniqueQuizzes.length}`);
    }

    console.log(`\n✅ Done! Seeded ${count} questions into database.`);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
})();
