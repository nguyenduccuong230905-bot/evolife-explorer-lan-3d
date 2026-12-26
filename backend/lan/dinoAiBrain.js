// ============================================================================
// backend/lan/dinoAiBrain.js
// BỘ NÃO A.I CỦA BOSS: ĐOÁN NƯỚC ĐI CỦA LỚP + CHỌN NƯỚC ĐI ĐỂ KHẮC CHẾ
// ----------------------------------------------------------------------------
// 1. Bàn cờ 20 sinh vật:
//    - Ô 1..3  (THĂM DÒ - PROBE): boss thử ngẫu nhiên nhiều để học thói quen của lớp.
//    - Ô 4..9  (THÍCH NGHI - ADAPTIVE): bắt đầu dựa vào những gì đã học.
//    - Ô 10..20 (BẬC THẦY - APEX): gần như luôn chọn nước tốt nhất đã học.
// 2. Đoán nước đi tiếp theo của từng đội (chuỗi Markov, làm mượt Laplace):
//      điểm(nước) = 3 × số lần đội này đi nước đó (cùng hoàn cảnh, sau cùng nước vừa đi)
//                 + 4 × tỉ lệ thói quen chung của các lớp trước (cùng hoàn cảnh)
//                 + 1
//      xác suất = điểm / tổng điểm.  Hoàn cảnh: đủ AP tung tuyệt kỹ / yếu máu / bình thường.
//    Thói quen chung chỉ tính như 4 lần quan sát, nên sau vài hiệp boss nghiêng theo lớp đang chơi.
// 3. Chọn nước đi bằng Q-learning: 8 tình huống × 3 nước đi
//      (Đánh thường, Bật khiên, Tuyệt kỹ boss)
//      Q(s,a) ← Q(s,a) + α · [ r + γ · max Q(s',a') − Q(s,a) ],  α = 0.32, γ = 0.75
//      s' là tình huống ở hiệp sau, nên Q của hiệp này được cập nhật đầu hiệp sau.
// 4. Bảng Q được luyện trước bằng 20.000 hiệp tự chơi (backend/scripts/train-boss-ai.mjs),
//    rồi tiếp tục học trong trận thật. Mọi thứ lưu ở backend/data/ai_dino_memory.json.
// 5. Boss KHÔNG nhìn trộm phiếu bầu: quyết định trước khi lật phiếu của 2 đội.
// ============================================================================

const fs = require('fs');
const path = require('path');
const { EXPEDITION_BOARD_20 } = require('./lanCreaturesData');
const { rollThreeGamblingDice } = require('./battleRules');

const MEMORY_FILE = path.join(__dirname, '..', 'data', 'ai_dino_memory.json');

const AI_ACTIONS = ['NORMAL_STRIKE', 'FORTIFY_GUARD', 'BOSS_SPECIAL'];
const MOVES = ['SPECIAL', 'ATTACK', 'DEFEND', 'GAMBLE'];

const ALPHA = 0.32; // Tốc độ học
const GAMMA = 0.75; // Mức coi trọng phần thưởng ở các hiệp sau
const LOCAL_WEIGHT = 3; // Mỗi lần quan sát của lớp đang chơi
const PRIOR_WEIGHT = 4; // Thói quen chung tính như 4 lần quan sát
const LOW_HP = 45;

const ACTION_LABELS = {
  NORMAL_STRIKE: 'Đánh thường',
  FORTIFY_GUARD: 'Bật khiên',
  BOSS_SPECIAL: 'Tuyệt kỹ boss'
};
const MOVE_LABELS = { SPECIAL: 'Tuyệt kỹ', ATTACK: 'Đánh', DEFEND: 'Thủ', GAMBLE: 'Xúc xắc' };
const TIER_LABELS = { PROBE: 'Thăm dò', ADAPTIVE: 'Thích nghi', APEX: 'Bậc thầy' };
const STATE_PART_LABELS = {
  HIGH_SPEC_THREAT: 'Sắp bị tung tuyệt kỹ',
  LOW_SPEC_THREAT: 'Ít nguy cơ tuyệt kỹ',
  PLAYER_WEAK: 'có đội đang yếu',
  PLAYER_HEALTHY: 'hai đội còn khỏe',
  BOSS_READY: 'boss đủ nộ',
  BOSS_CHARGING: 'boss chưa đủ nộ'
};
const ALL_STATE_KEYS = [];
for (const threat of ['HIGH_SPEC_THREAT', 'LOW_SPEC_THREAT']) {
  for (const vuln of ['PLAYER_WEAK', 'PLAYER_HEALTHY']) {
    for (const charge of ['BOSS_READY', 'BOSS_CHARGING']) {
      ALL_STATE_KEYS.push(`${threat}|${vuln}|${charge}`);
    }
  }
}

const round1 = (x) => Math.round(x * 10) / 10;
const round2 = (x) => Math.round(x * 100) / 100;
const round3 = (x) => Math.round(x * 1000) / 1000;
const pct = (x) => `${Math.round(x * 100)}%`;
// 47 -> "47,0"; -10.62 -> "−10,6" (dấu trừ in, dễ đọc trên màn chiếu)
const viNum1 = (x) => {
  const v = round1(x);
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.', ',');
};

function describeStateKey(stateKey) {
  return String(stateKey)
    .split('|')
    .map((part) => STATE_PART_LABELS[part] || part)
    .join(' · ');
}

function allowedActionsForState(stateKey) {
  return String(stateKey).includes('BOSS_READY') ? AI_ACTIONS : ['NORMAL_STRIKE', 'FORTIFY_GUARD'];
}

function initialQValues() {
  // Boss chưa biết gì: mọi nước đi bắt đầu từ 0 điểm, điểm được học dần qua thưởng/phạt
  return { NORMAL_STRIKE: 0, FORTIFY_GUARD: 0, BOSS_SPECIAL: 0 };
}

// ============================================================================
// BỘ NHỚ LƯU QUA CÁC TRẬN (backend/data/ai_dino_memory.json)
// ============================================================================
function createEmptyMemory() {
  return {
    version: 2,
    matchesLearned: 0,
    totalObservations: 0,
    // Thói quen chung của người chơi thật theo hoàn cảnh (đếm số lần)
    globalMarkov: {
      canSpecial: { SPECIAL: 2, ATTACK: 1, DEFEND: 1, GAMBLE: 1 },
      lowHpNoAp: { SPECIAL: 0, ATTACK: 2, DEFEND: 2, GAMBLE: 0 },
      normal: { SPECIAL: 0, ATTACK: 3, DEFEND: 1, GAMBLE: 0 }
    },
    qTable: {},
    // Số lần boss đoán đúng nước đi trong các trận thật
    predictionStats: { correct: 0, total: 0, randomExpected: 0 },
    // Thông tin lần tự luyện gần nhất (do scripts/train-boss-ai.mjs ghi)
    selfPlay: null
  };
}

function normalizeMemory(raw) {
  const base = createEmptyMemory();
  if (!raw || typeof raw !== 'object' || !raw.qTable || !raw.globalMarkov) return base;
  return {
    ...base,
    ...raw,
    version: 2,
    globalMarkov: { ...base.globalMarkov, ...raw.globalMarkov },
    predictionStats: { ...base.predictionStats, ...(raw.predictionStats || {}) },
    selfPlay: raw.selfPlay || null
  };
}

function loadPersistentMemory(file = MEMORY_FILE) {
  try {
    if (fs.existsSync(file)) {
      return normalizeMemory(JSON.parse(fs.readFileSync(file, 'utf8')));
    }
  } catch {}
  return createEmptyMemory();
}

let sharedPersistentMemory = loadPersistentMemory();

function savePersistentMemory() {
  try {
    fs.mkdirSync(path.dirname(MEMORY_FILE), { recursive: true });
    fs.writeFileSync(MEMORY_FILE, JSON.stringify(sharedPersistentMemory, null, 2), 'utf8');
  } catch (err) {
    console.warn('[DinoAI] Không thể ghi file bộ nhớ AI:', err.message);
  }
}

// ============================================================================
// BỘ NÃO A.I CỦA 1 TRẬN ĐẤU (trí nhớ trong trận + bộ nhớ lưu qua các trận)
// options:
//   memory   : bộ nhớ dùng chung (mặc định: file ai_dino_memory.json)
//   training : true khi tự luyện -> không ghi file, không học thói quen người thật
//   rng      : hàm ngẫu nhiên 0..1 (tự luyện dùng bộ có seed để chạy lại ra y hệt)
//   learnQ   : false khi chỉ đánh giá (không sửa bảng Q)
//   alpha    : tốc độ học (mặc định 0.32; khi tự luyện giảm dần để bảng điểm ổn định)
// ============================================================================
class MatchDinoAiBrain {
  constructor(options = {}) {
    this.memory = options.memory || sharedPersistentMemory;
    this.training = Boolean(options.training);
    this.rng = options.rng || Math.random;
    this.learnQ = options.learnQ !== false;
    this.alpha = typeof options.alpha === 'number' ? options.alpha : ALPHA;

    this.roundObservations = 0;
    this.bossCharge = 0; // Tích nộ: đủ 2 hiệp (hoặc ở ô Bậc thầy) mới được tung tuyệt kỹ
    this.lastDecisionMeta = null;
    this.pendingTransition = null; // (s, a, r) của hiệp trước, chờ biết s' để cập nhật Q
    this.lastQUpdate = null;

    // Chuỗi Markov trong trận: transitions[đội][hoàn cảnh][nước trước][nước sau] = số lần
    this.lastMoves = { A: null, B: null };
    this.transitions = { A: {}, B: {} };

    this.matchStats = { correct: 0, total: 0, randomExpected: 0, specialsSeen: 0, specialsBlocked: 0 };
  }

  // Hoàn cảnh của 1 đội: đủ AP tung tuyệt kỹ / yếu máu / bình thường
  getTeamBucket(teamHp, canAffordSpecial) {
    if (canAffordSpecial) return 'canSpecial';
    if (teamHp <= LOW_HP) return 'lowHp';
    return 'normal';
  }

  // Thói quen chung (người chơi thật các trận trước) trong 1 hoàn cảnh, làm mượt Laplace (+1)
  habitPrior(bucket, allowed) {
    const globalKey = bucket === 'lowHp' ? 'lowHpNoAp' : bucket;
    const counts = this.memory.globalMarkov[globalKey] || {};
    const raw = allowed.map((m) => (counts[m] || 0) + 1);
    const sum = raw.reduce((a, b) => a + b, 0);
    const prior = {};
    allowed.forEach((m, i) => {
      prior[m] = raw[i] / sum;
    });
    return prior;
  }

  // Dự đoán xác suất đội `letter` sắp dùng Tuyệt kỹ / Đánh / Thủ / Xúc xắc
  predictTeamProbabilities(letter, teamHp, canAffordSpecial, allowedMoves = null) {
    const bucket = this.getTeamBucket(teamHp, canAffordSpecial);
    const fallbackAllowed = canAffordSpecial ? MOVES : ['ATTACK', 'DEFEND'];
    const allowed = (allowedMoves && allowedMoves.length ? allowedMoves : fallbackAllowed).filter((m) =>
      MOVES.includes(m)
    );
    const prevMove = this.lastMoves[letter] || 'NONE';
    const local = (this.transitions[letter][bucket] && this.transitions[letter][bucket][prevMove]) || {};
    const prior = this.habitPrior(bucket, allowed);

    const score = {};
    let sum = 0;
    let localCount = 0;
    for (const m of allowed) {
      score[m] = LOCAL_WEIGHT * (local[m] || 0) + PRIOR_WEIGHT * prior[m] + 1;
      sum += score[m];
      localCount += local[m] || 0;
    }
    const prob = (m) => (allowed.includes(m) ? score[m] / sum : 0);
    const top = allowed.reduce((best, m) => (prob(m) > prob(best) ? m : best), allowed[0]);

    return {
      bucket,
      prevMove,
      allowed,
      top,
      localCount,
      pSpecial: round2(prob('SPECIAL')),
      pGamble: round2(prob('GAMBLE')),
      pAttack: round2(prob('ATTACK')),
      pDefend: round2(prob('DEFEND'))
    };
  }

  // Tình huống Q-learning: (sắp bị tung tuyệt kỹ?) × (có đội yếu?) × (boss đủ nộ?) = 8 tình huống
  encodeQState(probSpecialThreat, playerVulnerability, bossCanSpecial) {
    const threatTag = probSpecialThreat >= 0.45 ? 'HIGH_SPEC_THREAT' : 'LOW_SPEC_THREAT';
    const vulnTag = playerVulnerability >= 0.55 ? 'PLAYER_WEAK' : 'PLAYER_HEALTHY';
    const chargeTag = bossCanSpecial ? 'BOSS_READY' : 'BOSS_CHARGING';
    return `${threatTag}|${vulnTag}|${chargeTag}`;
  }

  getQValues(stateKey) {
    if (!this.memory.qTable[stateKey]) {
      this.memory.qTable[stateKey] = initialQValues();
    }
    return this.memory.qTable[stateKey];
  }

  maxQ(stateKey) {
    const q = this.getQValues(stateKey);
    return Math.max(...allowedActionsForState(stateKey).map((a) => q[a]));
  }

  // Q(s,a) ← Q(s,a) + α [ r + γ · max Q(s',a') − Q(s,a) ]   (hết trận: max Q(s') = 0)
  applyQUpdate(transition, nextStateKey) {
    const q = this.getQValues(transition.stateKey);
    const before = q[transition.action];
    const maxNext = nextStateKey ? this.maxQ(nextStateKey) : 0;
    const target = transition.reward + GAMMA * maxNext;
    q[transition.action] = round3(before + this.alpha * (target - before));
    this.lastQUpdate = {
      stateKey: transition.stateKey,
      stateLabel: describeStateKey(transition.stateKey),
      action: transition.action,
      actionLabel: ACTION_LABELS[transition.action],
      reward: round1(transition.reward),
      before: round1(before),
      after: round1(q[transition.action]),
      nextStateKey: nextStateKey || null
    };
    return this.lastQUpdate;
  }

  // Tỉ lệ thử ngẫu nhiên (epsilon) trong trận thật: 3 ô đầu thử nhiều, càng về sau càng ít
  liveEpsilon(currentBoss) {
    const iqFactor = (currentBoss.iqLevel || 30) / 100;
    return currentBoss.aiTier === 'PROBE'
      ? Math.max(0.45, 0.78 - iqFactor * 0.8)
      : Math.max(0.04, 0.42 - iqFactor * 0.4);
  }

  // --------------------------------------------------------------------------
  // RA QUYẾT ĐỊNH TRƯỚC KHI LẬT PHIẾU NGƯỜI CHƠI (không nhìn trộm phiếu bầu)
  // teamXInfo: { hp, ap, canAffordSpecial, allowedMoves }
  // options:   { epsilon } để tự luyện đặt tỉ lệ thử; { policy: 'random' } để so sánh
  // --------------------------------------------------------------------------
  chooseBossMove(currentBoss, teamAInfo, teamBInfo, options = {}) {
    this.bossCharge += 1;
    const predA = this.predictTeamProbabilities('A', teamAInfo.hp, teamAInfo.canAffordSpecial, teamAInfo.allowedMoves);
    const predB = this.predictTeamProbabilities('B', teamBInfo.hp, teamBInfo.canAffordSpecial, teamBInfo.allowedMoves);

    // Xác suất ít nhất 1 trong 2 đội sắp tung tuyệt kỹ
    const combinedSpecialThreat = round2(1 - (1 - predA.pSpecial) * (1 - predB.pSpecial));

    // Độ yếu của 1 đội: máu thấp, vừa cạn AP, ít có thói quen thủ
    const vulnScoreOf = (t, pred) => {
      const hpWeak = Math.max(0, (100 - t.hp) / 100);
      const apDepleted = t.ap <= 1 ? 0.35 : 0;
      const lowGuardHabit = (1 - pred.pDefend) * 0.35;
      return Math.min(1, hpWeak * 0.65 + apDepleted + lowGuardHabit);
    };
    const vulnA = vulnScoreOf(teamAInfo, predA);
    const vulnB = vulnScoreOf(teamBInfo, predB);
    const maxVulnerability = round2(Math.max(vulnA, vulnB));
    const weakestTeam = vulnA >= vulnB ? 'A' : 'B';

    const bossCanSpecial = this.bossCharge >= 2 || currentBoss.aiTier === 'APEX';
    const stateKey = this.encodeQState(combinedSpecialThreat, maxVulnerability, bossCanSpecial);

    // Đã biết tình huống hiệp này (s') -> cập nhật Q cho nước đi của hiệp trước
    let learnedFromPrevious = null;
    if (this.pendingTransition) {
      if (this.learnQ) learnedFromPrevious = this.applyQUpdate(this.pendingTransition, stateKey);
      this.pendingTransition = null;
    }

    const qVals = this.getQValues(stateKey);
    const candidates = allowedActionsForState(stateKey);
    const epsilon = typeof options.epsilon === 'number' ? options.epsilon : this.liveEpsilon(currentBoss);

    let chosenAction;
    let explore = false;
    let reasoning;
    if (options.policy === 'random') {
      chosenAction = candidates[Math.floor(this.rng() * candidates.length)];
      explore = true;
      reasoning = 'Boss đánh bừa (dùng để so sánh).';
    } else if (this.rng() < epsilon) {
      chosenAction = candidates[Math.floor(this.rng() * candidates.length)];
      explore = true;
      reasoning =
        currentBoss.aiTier === 'PROBE'
          ? `Thăm dò: boss thử ngẫu nhiên ${pct(epsilon)} số hiệp để học thói quen của lớp.`
          : `Thử ngẫu nhiên (${pct(epsilon)} số hiệp) để lớp không bắt bài được.`;
    } else {
      // Chọn nước có điểm Q cao nhất trong tình huống này; lý do = tình huống + điểm
      chosenAction = candidates.reduce((best, a) => (qVals[a] > qVals[best] ? a : best), candidates[0]);
      const score = viNum1(qVals[chosenAction]);
      const danger = predA.pSpecial >= predB.pSpecial ? 'A' : 'B';
      const dangerP = Math.max(predA.pSpecial, predB.pSpecial);
      const weakHp = weakestTeam === 'A' ? teamAInfo.hp : teamBInfo.hp;
      const threatText =
        combinedSpecialThreat < 0.45
          ? 'Ít nguy cơ tuyệt kỹ'
          : dangerP >= 0.45
            ? `Đoán Phe ${danger} ${pct(dangerP)} sẽ tung tuyệt kỹ`
            : `Đoán ${pct(combinedSpecialThreat)} có đội sẽ tung tuyệt kỹ`;
      const weakText =
        maxVulnerability >= 0.55 ? `Phe ${weakestTeam} đang yếu (${weakHp} máu)` : 'Hai đội còn khỏe';
      const chargeText = bossCanSpecial ? 'boss đủ nộ' : 'boss chưa đủ nộ';
      const situation = chosenAction === 'BOSS_SPECIAL' ? weakText : threatText;
      const actionText =
        chosenAction === 'FORTIFY_GUARD'
          ? 'bật khiên'
          : chosenAction === 'BOSS_SPECIAL'
            ? 'tung tuyệt kỹ'
            : 'đánh thường';
      reasoning = `${situation}, ${chargeText} → ${actionText} (điểm ${score}, cao nhất).`;
    }

    if (chosenAction === 'BOSS_SPECIAL') {
      this.bossCharge = 0; // Xả nộ xong nạp lại
    }

    const qShown = {};
    for (const a of candidates) qShown[a] = round1(qVals[a]);

    const decision = {
      action: chosenAction,
      actionLabel: ACTION_LABELS[chosenAction],
      stateKey,
      stateLabel: describeStateKey(stateKey),
      qValues: qShown,
      explore,
      epsilon: round2(epsilon),
      iqLevel: currentBoss.iqLevel,
      aiTier: currentBoss.aiTier,
      tierLabel: TIER_LABELS[currentBoss.aiTier] || currentBoss.aiTier,
      targetFocus: weakestTeam,
      predictions: {
        teamA: predA,
        teamB: predB,
        combinedSpecialThreat,
        maxVulnerability
      },
      reasoning,
      learnedFromPrevious,
      learnedSamples: this.roundObservations + this.memory.totalObservations
    };

    this.lastDecisionMeta = {
      ...decision,
      preSnapshot: {
        A: { hp: teamAInfo.hp, canAffordSpecial: teamAInfo.canAffordSpecial },
        B: { hp: teamBInfo.hp, canAffordSpecial: teamBInfo.canAffordSpecial }
      }
    };
    return decision;
  }

  // --------------------------------------------------------------------------
  // HỌC SAU MỖI HIỆP: chấm đoán đúng/sai, cập nhật chuỗi Markov, ghi (s, a, r) cho Q-learning
  // actualMoves: { A: 'SPECIAL' | 'ATTACK' | 'DEFEND' | 'GAMBLE', B: ... }
  // --------------------------------------------------------------------------
  learnFromRoundOutcome(actualMoves, rewardSignal, rewardReason = '') {
    if (!this.lastDecisionMeta) return null;
    this.roundObservations += 1;
    if (!this.training) this.memory.totalObservations += 1;

    const predictionCheck = {};
    for (const letter of ['A', 'B']) {
      const move = actualMoves[letter];
      if (!move) continue;
      const pred = this.lastDecisionMeta.predictions[letter === 'A' ? 'teamA' : 'teamB'];

      // 1. Chấm điểm dự đoán
      const correct = pred.top === move;
      const randomChance = 1 / Math.max(1, pred.allowed.length);
      this.matchStats.total += 1;
      this.matchStats.randomExpected += randomChance;
      if (correct) this.matchStats.correct += 1;
      if (!this.training) {
        const ps = this.memory.predictionStats;
        ps.total += 1;
        ps.randomExpected = round2(ps.randomExpected + randomChance);
        if (correct) ps.correct += 1;
      }
      predictionCheck[letter] = {
        predicted: pred.top,
        predictedLabel: MOVE_LABELS[pred.top],
        actual: move,
        actualLabel: MOVE_LABELS[move],
        correct
      };

      // 2. Chuỗi Markov trong trận: (hoàn cảnh, nước trước) -> nước sau
      const byBucket = this.transitions[letter][pred.bucket] || (this.transitions[letter][pred.bucket] = {});
      const row = byBucket[pred.prevMove] || (byBucket[pred.prevMove] = {});
      row[move] = (row[move] || 0) + 1;
      this.lastMoves[letter] = move;

      // 3. Thói quen chung: chỉ học từ người chơi thật (không học từ người chơi giả khi tự luyện)
      if (!this.training) {
        const globalKey = pred.bucket === 'lowHp' ? 'lowHpNoAp' : pred.bucket;
        const habits = this.memory.globalMarkov[globalKey] || (this.memory.globalMarkov[globalKey] = {});
        habits[move] = (habits[move] || 0) + 1;
      }
    }

    if (actualMoves.A === 'SPECIAL' || actualMoves.B === 'SPECIAL') {
      this.matchStats.specialsSeen += 1;
      if (this.lastDecisionMeta.action === 'FORTIFY_GUARD') this.matchStats.specialsBlocked += 1;
    }

    // 4. Q-learning: ghi lại (s, a, r); khi biết tình huống hiệp sau (s') mới cập nhật
    this.pendingTransition = {
      stateKey: this.lastDecisionMeta.stateKey,
      action: this.lastDecisionMeta.action,
      reward: rewardSignal
    };

    this.saveIfShared();

    return {
      reward: round1(rewardSignal),
      rewardReason,
      predictionCheck,
      matchStats: this.getMatchStats()
    };
  }

  // Chỉ ghi file khi đang dùng bộ nhớ thật (không ghi khi tự luyện hoặc khi test)
  saveIfShared() {
    if (!this.training && this.memory === sharedPersistentMemory) savePersistentMemory();
  }

  getMatchStats() {
    const s = this.matchStats;
    return {
      rounds: this.roundObservations,
      correct: s.correct,
      total: s.total,
      randomExpected: round1(s.randomExpected),
      accuracy: s.total ? round2(s.correct / s.total) : 0,
      specialsSeen: s.specialsSeen,
      specialsBlocked: s.specialsBlocked
    };
  }

  // Hết trận: cập nhật Q cho hiệp cuối (không còn hiệp sau) và lưu bộ nhớ
  finalizeMatchLearning() {
    if (this.pendingTransition) {
      if (this.learnQ) this.applyQUpdate(this.pendingTransition, null);
      this.pendingTransition = null;
    }
    if (!this.training) this.memory.matchesLearned += 1;
    this.saveIfShared();
    return this.getMatchStats();
  }
}

// Bảng Q đọc được (tiếng Việt) cho trang Admin và báo cáo
function describeQTable(memory = sharedPersistentMemory) {
  return ALL_STATE_KEYS.map((stateKey) => {
    const q = memory.qTable[stateKey] || initialQValues();
    const allowed = allowedActionsForState(stateKey);
    const best = allowed.reduce((b, a) => (q[a] > q[b] ? a : b), allowed[0]);
    return {
      stateKey,
      stateLabel: describeStateKey(stateKey),
      learned: Boolean(memory.qTable[stateKey]),
      values: Object.fromEntries(AI_ACTIONS.map((a) => [a, allowed.includes(a) ? round1(q[a]) : null])),
      best,
      bestLabel: ACTION_LABELS[best]
    };
  });
}

function getSharedMemorySummary() {
  const m = sharedPersistentMemory;
  return {
    matchesLearned: m.matchesLearned,
    totalObservations: m.totalObservations,
    selfPlayRounds: m.selfPlay ? m.selfPlay.rounds : 0,
    predictionStats: { ...m.predictionStats }
  };
}

function getAiStatsSnapshot() {
  const m = sharedPersistentMemory;
  return {
    summary: getSharedMemorySummary(),
    selfPlay: m.selfPlay,
    habits: m.globalMarkov,
    qTable: describeQTable(m),
    params: { alpha: ALPHA, gamma: GAMMA, localWeight: LOCAL_WEIGHT, priorWeight: PRIOR_WEIGHT }
  };
}

module.exports = {
  EXPEDITION_BOARD_20,
  MatchDinoAiBrain,
  rollThreeGamblingDice, // Giữ để tương thích: luật xúc xắc nằm ở battleRules.js
  AI_ACTIONS,
  MOVES,
  ALPHA,
  GAMMA,
  ACTION_LABELS,
  MOVE_LABELS,
  TIER_LABELS,
  ALL_STATE_KEYS,
  MEMORY_FILE,
  describeStateKey,
  describeQTable,
  createEmptyMemory,
  normalizeMemory,
  loadPersistentMemory,
  getSharedMemorySummary,
  getAiStatsSnapshot
};
