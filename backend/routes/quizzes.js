// ============================================================================
// routes/quizzes.js — Quản lý Ngân Hàng 1.081+ Câu Hỏi Trắc Nghiệm Siêu Tốc
//   1. Tự động đánh chỉ mục B-Tree (Composite Index) trên MySQL.
//   2. Tự động đồng bộ Batch kho 1.081 câu hỏi (93 thực thể x 10 câu + 151 câu Neutral)
//      vào MySQL nếu CSDL chưa đủ 1.000 câu.
//   3. Pre-warmed RAM Question Pool + Fisher-Yates Shuffle phản hồi dưới 0.2ms,
//      dùng chung cho cả Quiz Cá Nhân và Đấu Trường Kahoot Mạng LAN!
// ============================================================================

const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const db = require('../config/db');

const QUESTION_BANK_PATH = path.join(__dirname, '../data/question_bank_1000.json');
const CACHE_TTL_MS = 10 * 60 * 1000;

let quizCache = {
  allQuestions: [],
  byDifficulty: { easy: [], medium: [], hard: [] },
  byCreatureAndDiff: {},
  neutralQuestions: [],
  lastLoadedAt: 0,
  isIndexesEnsured: false,
  isSeeded1000: false
};

// Thuật toán Fisher-Yates Shuffle O(k) trực tiếp trên RAM
function pickRandomItems(sourceArray, count) {
  if (!sourceArray || sourceArray.length === 0) return [];
  const arr = sourceArray.slice();
  const limit = Math.min(count, arr.length);
  for (let i = 0; i < limit; i++) {
    const randomIndex = i + Math.floor(Math.random() * (arr.length - i));
    const temp = arr[i];
    arr[i] = arr[randomIndex];
    arr[randomIndex] = temp;
  }
  return arr.slice(0, limit);
}

function loadLocalQuestionBank() {
  try {
    const raw = fs.readFileSync(QUESTION_BANK_PATH, 'utf8');
    const items = JSON.parse(raw);
    return items.map((q, idx) => ({
      id: q.id || idx + 1,
      creature_id: q.creature_id ?? 0,
      difficulty: q.difficulty || 'medium',
      question: q.question,
      options: q.options || [],
      correctAnswer: typeof q.correctAnswer === 'number' ? q.correctAnswer : 0,
      explanation: q.explanation || '',
      isNeutral: (q.creature_id ?? 0) === 0
    }));
  } catch (err) {
    console.warn('[Quiz Pool] Không đọc được question_bank_1000.json:', err.message);
    return [];
  }
}

function buildIndexedPool(formattedQuestions) {
  const byDifficulty = { easy: [], medium: [], hard: [] };
  const byCreatureAndDiff = {};
  const neutralQuestions = [];

  for (const q of formattedQuestions) {
    if (byDifficulty[q.difficulty]) {
      byDifficulty[q.difficulty].push(q);
    }
    const key = `${q.creature_id}_${q.difficulty}`;
    if (!byCreatureAndDiff[key]) {
      byCreatureAndDiff[key] = [];
    }
    byCreatureAndDiff[key].push(q);
    if (q.creature_id === 0) {
      neutralQuestions.push(q);
    }
  }

  return {
    allQuestions: formattedQuestions,
    byDifficulty,
    byCreatureAndDiff,
    neutralQuestions,
    lastLoadedAt: Date.now(),
    isIndexesEnsured: true,
    isSeeded1000: true
  };
}

async function ensureDatabaseIndexesAndSeed1000() {
  if (quizCache.isIndexesEnsured && quizCache.isSeeded1000) return;

  try {
    const [qIndexes] = await db.query('SHOW INDEX FROM quiz_questions');
    const existingQIdx = new Set(qIndexes.map((row) => row.Key_name));
    if (!existingQIdx.has('idx_quiz_creature_diff')) {
      await db.query('CREATE INDEX idx_quiz_creature_diff ON quiz_questions (creature_id, difficulty)');
    }
    if (!existingQIdx.has('idx_quiz_difficulty')) {
      await db.query('CREATE INDEX idx_quiz_difficulty ON quiz_questions (difficulty)');
    }

    const [optIndexes] = await db.query('SHOW INDEX FROM quiz_options');
    const existingOptIdx = new Set(optIndexes.map((row) => row.Key_name));
    if (!existingOptIdx.has('idx_options_question')) {
      await db.query('CREATE INDEX idx_options_question ON quiz_options (question_id)');
    }
    quizCache.isIndexesEnsured = true;

    // Kiểm tra số lượng câu hỏi trong MySQL: nếu dưới 1.000 câu thì Batch Insert kho 1.081 câu chuẩn!
    const [[countRow]] = await db.query('SELECT COUNT(*) AS cnt FROM quiz_questions');
    if ((countRow?.cnt || 0) < 1000 && !quizCache.isSeeded1000) {
      const localBank = loadLocalQuestionBank();
      if (localBank.length >= 1000) {
        console.log(`[Quiz Optimizer] Đang đồng bộ Batch ${localBank.length} câu hỏi chuẩn vào MySQL...`);
        await db.query('SET FOREIGN_KEY_CHECKS = 0');
        await db.query('TRUNCATE TABLE quiz_options');
        await db.query('TRUNCATE TABLE quiz_questions');
        await db.query('SET FOREIGN_KEY_CHECKS = 1');

        const qValues = localBank.map((q, i) => [
          i + 1,
          q.creature_id || 0,
          q.difficulty || 'medium',
          q.question,
          q.explanation || ''
        ]);
        await db.query(
          'INSERT INTO quiz_questions (id, creature_id, difficulty, question, explanation) VALUES ?',
          [qValues]
        );

        const optValues = [];
        localBank.forEach((q, i) => {
          const qId = i + 1;
          (q.options || []).forEach((optText, optIdx) => {
            optValues.push([qId, optText, optIdx === q.correctAnswer ? 1 : 0]);
          });
        });

        // Chia batch 1500 options mỗi lệnh để vượt giới hạn max_allowed_packet an toàn
        for (let offset = 0; offset < optValues.length; offset += 1500) {
          const chunk = optValues.slice(offset, offset + 1500);
          await db.query(
            'INSERT INTO quiz_options (question_id, option_text, is_correct) VALUES ?',
            [chunk]
          );
        }
        console.log(`[Quiz Optimizer] Đồng bộ hoàn tất ${localBank.length} câu hỏi & ${optValues.length} đáp án vào MySQL!`);
      }
    }
    quizCache.isSeeded1000 = true;
  } catch (err) {
    console.warn('[Quiz Optimizer] Chạy trực tiếp từ RAM Question Pool 1.081 câu:', err.message);
  }
}

const attachOptionsToQuestions = async (questions) => {
  if (!questions || questions.length === 0) return [];
  const questionIds = questions.map((q) => q.id);
  const [allOptions] = await db.query(
    'SELECT question_id, option_text, is_correct FROM quiz_options WHERE question_id IN (?)',
    [questionIds]
  );

  const optionsByQuestion = {};
  for (const opt of allOptions) {
    if (!optionsByQuestion[opt.question_id]) {
      optionsByQuestion[opt.question_id] = [];
    }
    optionsByQuestion[opt.question_id].push(opt);
  }

  return questions.map((q) => {
    const opts = optionsByQuestion[q.id] || [];
    let correctIndex = -1;
    const optionTexts = opts.map((opt, idx) => {
      if (opt.is_correct) correctIndex = idx;
      return opt.option_text;
    });

    return {
      id: q.id,
      creature_id: q.creature_id,
      difficulty: q.difficulty,
      question: q.question,
      options: optionTexts,
      correctAnswer: correctIndex >= 0 ? correctIndex : 0,
      explanation: q.explanation,
      isNeutral: q.creature_id === 0
    };
  });
};

async function getOrWarmupQuizPool(forceRefresh = false) {
  const now = Date.now();
  if (
    !forceRefresh &&
    quizCache.allQuestions.length > 0 &&
    now - quizCache.lastLoadedAt < CACHE_TTL_MS
  ) {
    return quizCache;
  }

  await ensureDatabaseIndexesAndSeed1000();

  try {
    const [rawQuestions] = await db.query(
      'SELECT id, creature_id, difficulty, question, explanation FROM quiz_questions'
    );
    if (rawQuestions && rawQuestions.length > 0) {
      const formatted = await attachOptionsToQuestions(rawQuestions);
      quizCache = buildIndexedPool(formatted);
      return quizCache;
    }
  } catch (err) {
    // Fallback an toàn sang kho 1.081 câu trên RAM nếu MySQL chưa bật
  }

  const fallbackBank = loadLocalQuestionBank();
  quizCache = buildIndexedPool(fallbackBank);
  return quizCache;
}

// Khởi động nạp sẵn lên RAM ngay khi chạy Server
getOrWarmupQuizPool().catch(() => {});

// GET /api/quizzes/stats — Xem nhanh quy mô ngân hàng câu hỏi
router.get('/stats', async (req, res) => {
  const pool = await getOrWarmupQuizPool();
  res.json({
    totalQuestions: pool.allQuestions.length,
    neutralCount: pool.neutralQuestions.length,
    easyCount: pool.byDifficulty.easy.length,
    mediumCount: pool.byDifficulty.medium.length,
    hardCount: pool.byDifficulty.hard.length
  });
});

// 1. Lấy câu hỏi hỗn hợp từ RAM Pool (Mix Up: 15 câu, Rush Hour: 25 câu, Neutral: 15 câu)
router.get('/mixup', async (req, res) => {
  try {
    const mode = req.query.mode || 'mixup';
    const requestedLimit = parseInt(req.query.limit, 10);
    const limit =
      !isNaN(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, 50)
        : mode === 'rush_hour'
        ? 25
        : 15;

    const pool = await getOrWarmupQuizPool();
    const source = mode === 'neutral' ? pool.neutralQuestions : pool.allQuestions;
    const selected = pickRandomItems(source, limit);
    res.json(selected);
  } catch (err) {
    console.error('Lỗi khi lấy câu hỏi mixup:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// 2. Lấy câu hỏi theo ID thực thể (hoặc 'all' / '0' cho Neutral) và độ khó
router.get('/:creature_id/:difficulty', async (req, res) => {
  const { creature_id, difficulty } = req.params;

  try {
    const pool = await getOrWarmupQuizPool();
    let candidates = [];
    let limit = 5;

    if (creature_id === 'all') {
      candidates = pool.byDifficulty[difficulty] || [];
      limit = 10;
    } else if (creature_id === 'neutral' || creature_id === '0') {
      candidates =
        difficulty === 'all'
          ? pool.neutralQuestions
          : pool.byCreatureAndDiff[`0_${difficulty}`] || [];
      limit = 10;
    } else {
      const key = `${creature_id}_${difficulty}`;
      candidates = pool.byCreatureAndDiff[key] || [];
      // Nếu người dùng chọn 'all' độ khó của 1 loài thì trả đủ cả 10 câu (Dễ + TB + Khó) của loài đó!
      if (difficulty === 'all') {
        candidates = [
          ...(pool.byCreatureAndDiff[`${creature_id}_easy`] || []),
          ...(pool.byCreatureAndDiff[`${creature_id}_medium`] || []),
          ...(pool.byCreatureAndDiff[`${creature_id}_hard`] || [])
        ];
        limit = 10;
      } else {
        limit = 5;
      }
    }

    const selected = pickRandomItems(candidates, limit);
    res.json(selected);
  } catch (err) {
    console.error('Lỗi khi lấy câu hỏi theo độ khó:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

router.getOrWarmupQuizPool = getOrWarmupQuizPool;
router.pickRandomItems = pickRandomItems;

module.exports = router;
