'use strict';
// ============================================================================
// Test bộ não AI boss: chuỗi Markov (đoán nước đi) và công thức Q-learning.
// Mọi test dùng bộ nhớ riêng (createEmptyMemory) nên không đụng file ai_dino_memory.json.
// ============================================================================

const test = require('node:test');
const assert = require('node:assert/strict');
const { MatchDinoAiBrain, createEmptyMemory, ALPHA, GAMMA } = require('../lan/dinoAiBrain');

const ALL = ['SPECIAL', 'ATTACK', 'DEFEND', 'GAMBLE'];
const BOSS = { iqLevel: 60, aiTier: 'ADAPTIVE' };

function newBrain(extra = {}) {
  return new MatchDinoAiBrain({ memory: createEmptyMemory(), training: true, rng: () => 0.99, ...extra });
}

// Chơi 1 hiệp: boss quyết định (không thử ngẫu nhiên), rồi 2 đội đi nước cho trước
function playRound(brain, moveA, moveB, info = { hp: 80, ap: 0, canAffordSpecial: false }) {
  const decision = brain.chooseBossMove(BOSS, info, info, { epsilon: 0 });
  const learn = brain.learnFromRoundOutcome({ A: moveA, B: moveB }, 5, 'test');
  return { decision, learn };
}

test('Dự đoán: xác suất cộng lại bằng 1 và nước không đủ AP có xác suất 0', () => {
  const brain = newBrain();
  const full = brain.predictTeamProbabilities('A', 80, true, ALL);
  const sumFull = full.pSpecial + full.pAttack + full.pDefend + full.pGamble;
  assert.ok(Math.abs(sumFull - 1) < 0.02);
  assert.ok(full.pSpecial > 0 && full.pGamble > 0 && full.pAttack > 0 && full.pDefend > 0);

  const noAp = brain.predictTeamProbabilities('A', 80, false, ['ATTACK', 'DEFEND']);
  assert.equal(noAp.pSpecial, 0);
  assert.equal(noAp.pGamble, 0);
  assert.ok(Math.abs(noAp.pAttack + noAp.pDefend - 1) < 0.02);
});

test('Markov: đội đi xen kẽ Thủ → Đánh → Thủ… thì boss đoán theo nước vừa đi', () => {
  const brain = newBrain();
  let move = 'DEFEND';
  for (let i = 0; i < 8; i += 1) {
    playRound(brain, move, 'ATTACK');
    move = move === 'DEFEND' ? 'ATTACK' : 'DEFEND';
  }
  // Nước vừa đi của Phe A là ATTACK (hiệp thứ 8), nên hiệp tới đoán THỦ
  assert.equal(brain.lastMoves.A, 'ATTACK');
  const afterAttack = brain.predictTeamProbabilities('A', 80, false, ['ATTACK', 'DEFEND']);
  assert.equal(afterAttack.top, 'DEFEND');
  assert.ok(afterAttack.pDefend > 0.6);

  // Nếu nước vừa đi là THỦ thì đoán ĐÁNH
  brain.lastMoves.A = 'DEFEND';
  const afterDefend = brain.predictTeamProbabilities('A', 80, false, ['ATTACK', 'DEFEND']);
  assert.equal(afterDefend.top, 'ATTACK');
});

test('Thói quen chung chỉ tính như vài lần quan sát: vài hiệp là boss đổi dự đoán', () => {
  const memory = createEmptyMemory();
  memory.globalMarkov.canSpecial = { SPECIAL: 500, ATTACK: 10, DEFEND: 10, GAMBLE: 10 };
  const brain = new MatchDinoAiBrain({ memory, training: true, rng: () => 0.99 });
  const info = { hp: 80, ap: 6, canAffordSpecial: true, allowedMoves: ALL };
  assert.equal(brain.predictTeamProbabilities('A', 80, true, ALL).top, 'SPECIAL');
  for (let i = 0; i < 3; i += 1) {
    brain.chooseBossMove(BOSS, info, info, { epsilon: 0 });
    brain.learnFromRoundOutcome({ A: 'DEFEND', B: 'DEFEND' }, 0);
  }
  assert.equal(brain.predictTeamProbabilities('A', 80, true, ALL).top, 'DEFEND');
});

test('Q-learning: cập nhật đúng công thức Q ← Q + α(r + γ·maxQ(s′) − Q) ở đầu hiệp sau', () => {
  const brain = newBrain();
  const info = { hp: 80, ap: 0, canAffordSpecial: false, allowedMoves: ['ATTACK', 'DEFEND'] };
  const d1 = brain.chooseBossMove(BOSS, info, info, { epsilon: 0 });
  const s = d1.stateKey;
  const a = d1.action;
  const before = brain.memory.qTable[s][a];
  brain.learnFromRoundOutcome({ A: 'ATTACK', B: 'ATTACK' }, 10);
  // Chưa cập nhật vì chưa biết tình huống hiệp sau
  assert.equal(brain.memory.qTable[s][a], before);

  // Hiệp 1 boss chưa đủ nộ, hiệp 2 đủ nộ, nên s' khác s
  const d2 = brain.chooseBossMove(BOSS, info, info, { epsilon: 0 });
  const sNext = d2.stateKey;
  assert.notEqual(sNext, s);
  assert.ok(sNext.endsWith('BOSS_READY'));
  const qNext = brain.memory.qTable[sNext];
  const maxNext = Math.max(qNext.NORMAL_STRIKE, qNext.FORTIFY_GUARD, qNext.BOSS_SPECIAL);
  const expected = Math.round((before + ALPHA * (10 + GAMMA * maxNext - before)) * 1000) / 1000;
  assert.equal(brain.memory.qTable[s][a], expected);
  assert.ok(d2.learnedFromPrevious);
  assert.equal(d2.learnedFromPrevious.action, a);
});

test('Q-learning: tình huống boss chưa đủ nộ thì không tính Tuyệt kỹ boss vào max Q(s′)', () => {
  const brain = newBrain();
  const charging = 'LOW_SPEC_THREAT|PLAYER_HEALTHY|BOSS_CHARGING';
  brain.memory.qTable[charging] = { NORMAL_STRIKE: 2, FORTIFY_GUARD: 1, BOSS_SPECIAL: 99 };
  const from = 'HIGH_SPEC_THREAT|PLAYER_WEAK|BOSS_READY';
  brain.memory.qTable[from] = { NORMAL_STRIKE: 0, FORTIFY_GUARD: 0, BOSS_SPECIAL: 0 };
  brain.applyQUpdate({ stateKey: from, action: 'BOSS_SPECIAL', reward: 4 }, charging);
  // max Q(s') = 2 (Đánh thường), không phải 99
  assert.equal(brain.memory.qTable[from].BOSS_SPECIAL, Math.round(ALPHA * (4 + GAMMA * 2) * 1000) / 1000);
});

test('Hết trận: hiệp cuối được cập nhật với max Q(s′) = 0', () => {
  const brain = newBrain();
  const info = { hp: 80, ap: 0, canAffordSpecial: false, allowedMoves: ['ATTACK', 'DEFEND'] };
  const d = brain.chooseBossMove(BOSS, info, info, { epsilon: 0 });
  const before = brain.memory.qTable[d.stateKey][d.action];
  brain.learnFromRoundOutcome({ A: 'ATTACK', B: 'DEFEND' }, -8);
  const stats = brain.finalizeMatchLearning();
  assert.equal(
    brain.memory.qTable[d.stateKey][d.action],
    Math.round((before + ALPHA * (-8 - before)) * 1000) / 1000
  );
  assert.equal(stats.total, 2);
});

test('Tự luyện không học thói quen người chơi giả; trận thật thì có học', () => {
  const trainingMemory = createEmptyMemory();
  const habitsBefore = JSON.stringify(trainingMemory.globalMarkov);
  const trainBrain = new MatchDinoAiBrain({ memory: trainingMemory, training: true, rng: () => 0.99 });
  playRound(trainBrain, 'ATTACK', 'DEFEND');
  trainBrain.finalizeMatchLearning();
  assert.equal(JSON.stringify(trainingMemory.globalMarkov), habitsBefore);
  assert.equal(trainingMemory.totalObservations, 0);
  assert.equal(trainingMemory.matchesLearned, 0);

  const realMemory = createEmptyMemory();
  const realBrain = new MatchDinoAiBrain({ memory: realMemory, training: false, rng: () => 0.99 });
  playRound(realBrain, 'ATTACK', 'DEFEND');
  realBrain.finalizeMatchLearning();
  assert.equal(realMemory.totalObservations, 1);
  assert.equal(realMemory.matchesLearned, 1);
  assert.equal(realMemory.globalMarkov.normal.ATTACK, 3 + 1);
  assert.equal(realMemory.predictionStats.total, 2);
});

test('Thống kê đoán đúng: đếm đúng số lần và mức đoán bừa', () => {
  const brain = newBrain();
  for (let i = 0; i < 5; i += 1) playRound(brain, 'ATTACK', 'ATTACK');
  const stats = brain.getMatchStats();
  assert.equal(stats.total, 10);
  assert.ok(stats.correct >= 8); // Lặp lại 1 nước thì boss đoán trúng gần hết
  assert.equal(stats.randomExpected, 5); // 2 nước có thể đi → đoán bừa đúng 1/2
});
