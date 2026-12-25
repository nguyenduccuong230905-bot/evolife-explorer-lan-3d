// ============================================================================
// backend/scripts/train-boss-ai.mjs
// TỰ LUYỆN AI BOSS: boss đấu 20.000 hiệp với 5 kiểu người chơi giả,
// dùng ĐÚNG luật đấu của trận thật (backend/lan/battleRules.js).
// ----------------------------------------------------------------------------
// Chạy (trong thư mục backend, nhớ TẮT server backend trước):
//     npm run train-ai
// Tùy chọn: --rounds 20000  --eval 2000  --seed 2026  --dry (chạy thử, không ghi file)
// Kết quả:
//   - data/ai_dino_memory.json : bảng Q đã luyện (giữ nguyên số trận thật và thói quen người thật)
//   - data/training_log.csv    : tiến trình mỗi 500 hiệp
//   - data/training_eval.json  : so sánh boss đánh bừa và boss đã học (mỗi bên 2.000 hiệp)
// Cùng seed thì chạy lại ra đúng y hệt kết quả.
// ============================================================================

import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

const { REPRESENTATIVE_CREATURES, EXPEDITION_BOARD_20 } = require('../lan/lanCreaturesData.js');
const rules = require('../lan/battleRules.js');
const {
  MatchDinoAiBrain,
  createEmptyMemory,
  loadPersistentMemory,
  describeQTable,
  MEMORY_FILE,
  ACTION_LABELS
} = require('../lan/dinoAiBrain.js');

// ---------------------------------------------------------------------------
// Tham số
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const argNum = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? Number(args[i + 1]) : def;
};
const TRAIN_ROUNDS = argNum('rounds', 20000);
const EVAL_ROUNDS = argNum('eval', 2000);
const SEED = argNum('seed', 2026);
const DRY_RUN = args.includes('--dry');
const LOG_EVERY = 500;
const EXAM_ROUNDS = 300; // "Bài thi" cố định chấm boss sau mỗi 500 hiệp luyện
const ROUNDS_PER_MATCH = 20;
const EPS_START = 1.0;
const EPS_END = 0.05;
const EPS_DECAY_ROUNDS = Math.round(TRAIN_ROUNDS * 0.8);

// Tỉ lệ thử ngẫu nhiên khi tự luyện: giảm đều từ 100% xuống 5% trong 80% số hiệp đầu
const trainingEpsilon = (roundIndex) =>
  Math.max(EPS_END, EPS_START - ((EPS_START - EPS_END) * roundIndex) / EPS_DECAY_ROUNDS);
// Tốc độ học khi tự luyện: giảm đều từ 0.32 xuống 0.05 (về cuối học chậm lại để bảng Q không dao động)
const ALPHA_START = 0.32;
const ALPHA_END = 0.05;
const trainingAlpha = (roundIndex) =>
  Math.max(ALPHA_END, ALPHA_START - ((ALPHA_START - ALPHA_END) * roundIndex) / EPS_DECAY_ROUNDS);

// Bộ sinh số ngẫu nhiên có seed (mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// 5 kiểu người chơi giả
// ---------------------------------------------------------------------------
const PLAYER_TYPES = [
  { id: 'aggressive', label: 'Hay đánh' },
  { id: 'defensive', label: 'Hay thủ' },
  { id: 'gambler', label: 'Mê xúc xắc' },
  { id: 'random', label: 'Ngẫu nhiên' },
  { id: 'repeat', label: 'Lặp lại nước cũ' }
];

function chooseSkill(typeId, creature, team, lastMove, rng) {
  const affordable = rules
    .buildSkillsWithGambling(creature, team.ap)
    .filter((s) => rules.isSkillAffordableForTeam(s, team.ap));
  const byCat = (cat) => affordable.filter((s) => rules.skillMoveCategory(s) === cat);
  const strongest = (list, key) => list.reduce((b, s) => (s[key] > b[key] ? s : b), list[0]);
  const randomOf = (list) => list[Math.floor(rng() * list.length)];
  const attackPick = () => strongest(byCat('ATTACK'), 'attackPower');
  const defendPick = () => strongest(byCat('DEFEND'), 'defensePower');
  const special = byCat('SPECIAL')[0];
  const gamble = byCat('GAMBLE')[0];

  switch (typeId) {
    case 'aggressive': // Đủ AP là tung tuyệt kỹ, không thì đánh mạnh nhất
      return special || attackPick();
    case 'defensive': // Máu dưới 60 thì thủ; còn lại nửa thủ nửa đánh
      if (team.hp <= 60 || rng() < 0.5) return defendPick();
      return special && rng() < 0.4 ? special : attackPick();
    case 'gambler': // Đủ AP là đổ xúc xắc
      return gamble || attackPick();
    case 'repeat': // Lặp lại nhóm nước vừa đi nếu còn đủ AP
      if (lastMove === 'ATTACK') return attackPick();
      if (lastMove === 'DEFEND') return defendPick();
      if (lastMove === 'SPECIAL' && special) return special;
      if (lastMove === 'GAMBLE' && gamble) return gamble;
      return randomOf(affordable);
    default:
      return randomOf(affordable);
  }
}

// ---------------------------------------------------------------------------
// Cách đoán CŨ (trước P5) để so sánh: chỉ xét hoàn cảnh, đếm thô cả thói quen chung
// ---------------------------------------------------------------------------
class OldStylePredictor {
  constructor(globalMarkov) {
    this.global = globalMarkov;
    const init = () => ({
      canSpecial: { SPECIAL: 1, ATTACK: 1, DEFEND: 1, GAMBLE: 1 },
      lowHp: { SPECIAL: 0, ATTACK: 1, DEFEND: 1, GAMBLE: 0 },
      normal: { SPECIAL: 0, ATTACK: 2, DEFEND: 1, GAMBLE: 0 }
    });
    this.local = { A: init(), B: init() };
  }

  bucket(hp, canAffordSpecial) {
    if (canAffordSpecial) return 'canSpecial';
    return hp <= 45 ? 'lowHp' : 'normal';
  }

  predictTop(letter, hp, canAffordSpecial) {
    const b = this.bucket(hp, canAffordSpecial);
    const l = this.local[letter][b];
    const g = this.global[b === 'lowHp' ? 'lowHpNoAp' : b];
    const c = {
      SPECIAL: canAffordSpecial ? l.SPECIAL * 3 + g.SPECIAL : 0,
      ATTACK: l.ATTACK * 3 + g.ATTACK,
      DEFEND: l.DEFEND * 3 + g.DEFEND,
      GAMBLE: canAffordSpecial ? l.GAMBLE * 3 + g.GAMBLE : 0
    };
    return ['SPECIAL', 'ATTACK', 'DEFEND', 'GAMBLE'].reduce((best, m) => (c[m] > c[best] ? m : best), 'SPECIAL');
  }

  update(letter, hp, canAffordSpecial, move) {
    const b = this.bucket(hp, canAffordSpecial);
    this.local[letter][b][move] = (this.local[letter][b][move] || 0) + 1;
  }
}

// ---------------------------------------------------------------------------
// Bộ đếm số liệu
// ---------------------------------------------------------------------------
function newCounter() {
  return {
    rounds: 0,
    specialsSeen: 0,
    specialsBlocked: 0,
    bossDamage: 0,
    bossDamageTaken: 0,
    rewardSum: 0,
    predCorrect: 0,
    predTotal: 0,
    randomExpected: 0,
    oldCorrect: 0,
    knockdowns: 0,
    bossesDefeated: 0,
    actions: { NORMAL_STRIKE: 0, FORTIFY_GUARD: 0, BOSS_SPECIAL: 0 }
  };
}

function summarize(c) {
  const r = Math.max(1, c.rounds);
  return {
    rounds: c.rounds,
    blockRate: c.specialsSeen ? c.specialsBlocked / c.specialsSeen : 0,
    bossDamagePerRound: c.bossDamage / r,
    bossDamageTakenPerRound: c.bossDamageTaken / r,
    avgReward: c.rewardSum / r,
    predictionAccuracy: c.predTotal ? c.predCorrect / c.predTotal : 0,
    oldPredictionAccuracy: c.predTotal ? c.oldCorrect / c.predTotal : 0,
    randomGuessAccuracy: c.predTotal ? c.randomExpected / c.predTotal : 0,
    knockdownsPer100Rounds: (c.knockdowns / r) * 100,
    bossesDefeatedPer100Rounds: (c.bossesDefeated / r) * 100,
    actionShare: Object.fromEntries(Object.entries(c.actions).map(([k, v]) => [k, v / r]))
  };
}

// ---------------------------------------------------------------------------
// Mô phỏng nhiều trận cho tới khi đủ số hiệp
// ---------------------------------------------------------------------------
function runRounds({ totalRounds, memory, envSeed, bossSeed, learnQ, policy, epsilonAt, alphaAt, onRound }) {
  const env = mulberry32(envSeed);
  const bossRng = mulberry32(bossSeed);
  const pick = (arr) => arr[Math.floor(env() * arr.length)];
  let done = 0;
  let matches = 0;

  while (done < totalRounds) {
    matches += 1;
    const brain = new MatchDinoAiBrain({
      memory,
      training: true,
      rng: bossRng,
      learnQ,
      alpha: alphaAt ? alphaAt(done) : undefined
    });
    const oldPredictor = new OldStylePredictor(memory.globalMarkov);
    const creatures = { A: pick(REPRESENTATIVE_CREATURES), B: pick(REPRESENTATIVE_CREATURES) };
    const types = { A: pick(PLAYER_TYPES).id, B: pick(PLAYER_TYPES).id };
    const answerRate = { A: 0.35 + env() * 0.55, B: 0.35 + env() * 0.55 };
    const teamSize = { A: 2 + Math.floor(env() * 5), B: 2 + Math.floor(env() * 5) };
    const teams = {
      A: { hp: 100, maxHp: 100, ap: 1, score: 0 },
      B: { hp: 100, maxHp: 100, ap: 1, score: 0 }
    };
    const board = EXPEDITION_BOARD_20.map((t) => ({ ...t, currentHp: t.maxHp, defeatedBy: null }));
    let tileIdx = 0;
    let allCleared = false;
    const lastMove = { A: null, B: null };

    for (let r = 0; r < ROUNDS_PER_MATCH && !allCleared && done < totalRounds; r += 1) {
      // 1. Câu hỏi: mỗi người đúng với xác suất answerRate; đúng thì 500..1000 điểm (nhanh thì cao hơn)
      const quiz = {};
      for (const L of ['A', 'B']) {
        let correct = 0;
        let sumPts = 0;
        for (let i = 0; i < teamSize[L]; i += 1) {
          if (env() < answerRate[L]) {
            correct += 1;
            sumPts += 500 + Math.floor(env() * 500);
          }
        }
        quiz[L] = { correct, accuracy: correct / teamSize[L], average: sumPts / teamSize[L] };
      }
      const tie = Math.abs(quiz.A.average - quiz.B.average) < 0.01;
      for (const L of ['A', 'B']) {
        const other = L === 'A' ? 'B' : 'A';
        const faster = !tie && quiz[L].average > quiz[other].average;
        teams[L].ap = Math.min(16, teams[L].ap + rules.computeQuestionApGain(quiz[L].correct, quiz[L].accuracy, faster));
        teams[L].score += Math.round(quiz[L].average);
      }

      // 2. Boss quyết định trước (không biết 2 đội sẽ chọn gì)
      const boss = board[tileIdx];
      const infoOf = (L) => {
        const spec = creatures[L].skills.find((s) => s.isSpecial);
        return {
          hp: teams[L].hp,
          ap: teams[L].ap,
          canAffordSpecial: teams[L].ap >= (spec?.apCost || 4),
          allowedMoves: rules.getAllowedMoveCategories(creatures[L], teams[L].ap)
        };
      };
      const infoA = infoOf('A');
      const infoB = infoOf('B');
      const oldTop = {
        A: oldPredictor.predictTop('A', infoA.hp, infoA.canAffordSpecial),
        B: oldPredictor.predictTop('B', infoB.hp, infoB.canAffordSpecial)
      };
      const decision = brain.chooseBossMove(boss, infoA, infoB, { epsilon: epsilonAt(done), policy });

      // 3. Hai đội chọn chiêu theo kiểu người chơi
      const skills = {
        A: chooseSkill(types.A, creatures.A, teams.A, lastMove.A, env),
        B: chooseSkill(types.B, creatures.B, teams.B, lastMove.B, env)
      };

      // 4. Tính kết quả bằng luật chung của trận thật
      const nextTile = tileIdx + 1 < board.length ? board[tileIdx + 1] : null;
      const out = rules.resolveRoundRules({
        teams,
        skills,
        specialPower: {
          A: creatures.A.skills.find((s) => s.isSpecial)?.attackPower,
          B: creatures.B.skills.find((s) => s.isSpecial)?.attackPower
        },
        boss,
        nextBoss: nextTile,
        bossAction: decision.action,
        targetFocus: decision.targetFocus,
        rng: env
      });

      teams.A.ap = out.apAfter.A;
      teams.B.ap = out.apAfter.B;
      teams.A.hp = out.resA.hp;
      teams.B.hp = out.resB.hp;
      boss.currentHp = out.bossHpAfter;
      if (out.bossDefeated) {
        boss.defeatedBy = out.killWinner;
        if (nextTile) {
          tileIdx += 1;
          nextTile.currentHp = out.nextBossHpAfter;
        } else {
          allCleared = true;
        }
      }

      const moves = { A: out.evalA.moveCategory, B: out.evalB.moveCategory };
      oldPredictor.update('A', infoA.hp, infoA.canAffordSpecial, moves.A);
      oldPredictor.update('B', infoB.hp, infoB.canAffordSpecial, moves.B);
      lastMove.A = moves.A;
      lastMove.B = moves.B;

      // 5. Boss học từ kết quả
      const learn = brain.learnFromRoundOutcome(moves, out.reward.value, out.reward.reason);
      done += 1;
      onRound({ decision, out, moves, learn, oldTop, roundIndex: done });
    }
    brain.finalizeMatchLearning();
  }
  return { rounds: done, matches };
}

function recordRound(counter, { decision, out, moves, learn, oldTop }) {
  counter.rounds += 1;
  counter.actions[decision.action] += 1;
  const sawSpecial = moves.A === 'SPECIAL' || moves.B === 'SPECIAL';
  if (sawSpecial) {
    counter.specialsSeen += 1;
    if (decision.action === 'FORTIFY_GUARD') counter.specialsBlocked += 1;
  }
  counter.bossDamage += out.resA.damageTaken - out.resA.selfBacklash + (out.resB.damageTaken - out.resB.selfBacklash);
  counter.bossDamageTaken += out.totalDamageOnBoss;
  counter.rewardSum += out.reward.value;
  if (out.resA.knockedDownRecovered) counter.knockdowns += 1;
  if (out.resB.knockedDownRecovered) counter.knockdowns += 1;
  if (out.bossDefeated) counter.bossesDefeated += 1;
  for (const L of ['A', 'B']) {
    const check = learn.predictionCheck[L];
    const pred = decision.predictions[L === 'A' ? 'teamA' : 'teamB'];
    counter.predTotal += 1;
    counter.randomExpected += 1 / pred.allowed.length;
    if (check.correct) counter.predCorrect += 1;
    if (oldTop[L] === moves[L]) counter.oldCorrect += 1;
  }
}

// ---------------------------------------------------------------------------
// Chạy
// ---------------------------------------------------------------------------
const fmtPct = (x) => `${(x * 100).toFixed(1)}%`;
const fmt1 = (x) => x.toFixed(1);
const t0 = Date.now();

console.log('Tự luyện AI boss EvoLife');
console.log(`  ${TRAIN_ROUNDS.toLocaleString('vi-VN')} hiệp tự luyện, ${EVAL_ROUNDS.toLocaleString('vi-VN')} hiệp đánh giá mỗi bên, seed ${SEED}`);
console.log(`  Người chơi giả: ${PLAYER_TYPES.map((p) => p.label).join(', ')}`);
console.log('  Nhớ tắt server backend trước khi luyện, nếu không server sẽ ghi đè bảng Q mới.\n');

// Bộ nhớ tự luyện: thói quen chung lấy từ người chơi thật (chỉ đọc), bảng Q bắt đầu từ đầu
const realMemory = loadPersistentMemory();
const trainingMemory = createEmptyMemory();
trainingMemory.globalMarkov = JSON.parse(JSON.stringify(realMemory.globalMarkov));

const clone = (x) => JSON.parse(JSON.stringify(x));

// Bài thi: boss đánh 300 hiệp cố định (cùng seed), không thử ngẫu nhiên, không học
const runExam = (qTable, policy = 'learned') => {
  const memory = createEmptyMemory();
  memory.globalMarkov = clone(realMemory.globalMarkov);
  memory.qTable = clone(qTable);
  const counter = newCounter();
  runRounds({
    totalRounds: EXAM_ROUNDS,
    memory,
    envSeed: SEED + 500,
    bossSeed: SEED + 501,
    learnQ: false,
    policy,
    epsilonAt: () => 0,
    onRound: (info) => recordRound(counter, info)
  });
  return summarize(counter);
};
const examRandom = runExam({}, 'random');
const examBefore = runExam({});

const logRows = [
  {
    round: 0,
    epsilon: EPS_START,
    blockRate: null,
    bossDamage: null,
    bossDamageTaken: null,
    avgReward: null,
    predAccuracy: null,
    testReward: examBefore.avgReward,
    testBossDamage: examBefore.bossDamagePerRound,
    testBlockRate: examBefore.blockRate,
    testKnockdowns: examBefore.knockdownsPer100Rounds
  }
];
let windowCounter = newCounter();
const trainResult = runRounds({
  totalRounds: TRAIN_ROUNDS,
  memory: trainingMemory,
  envSeed: SEED,
  bossSeed: SEED + 1,
  learnQ: true,
  policy: 'learned',
  epsilonAt: trainingEpsilon,
  alphaAt: trainingAlpha,
  onRound: (info) => {
    recordRound(windowCounter, info);
    if (info.roundIndex % LOG_EVERY === 0) {
      const s = summarize(windowCounter);
      const exam = runExam(trainingMemory.qTable);
      logRows.push({
        round: info.roundIndex,
        epsilon: trainingEpsilon(info.roundIndex - 1),
        blockRate: s.blockRate,
        bossDamage: s.bossDamagePerRound,
        bossDamageTaken: s.bossDamageTakenPerRound,
        avgReward: s.avgReward,
        predAccuracy: s.predictionAccuracy,
        testReward: exam.avgReward,
        testBossDamage: exam.bossDamagePerRound,
        testBlockRate: exam.blockRate,
        testKnockdowns: exam.knockdownsPer100Rounds
      });
      if (info.roundIndex % (LOG_EVERY * 4) === 0) {
        console.log(
          `  Hiệp ${String(info.roundIndex).padStart(6)} | thử ngẫu nhiên ${fmtPct(trainingEpsilon(info.roundIndex - 1)).padStart(6)}` +
            ` | thưởng TB khi luyện ${fmt1(s.avgReward).padStart(5)} | điểm bài thi ${fmt1(exam.avgReward).padStart(5)}` +
            ` | đoán đúng ${fmtPct(s.predictionAccuracy).padStart(6)}`
        );
      }
      windowCounter = newCounter();
    }
  }
});

console.log(
  `  Bài thi ${EXAM_ROUNDS} hiệp: boss đánh bừa ${fmt1(examRandom.avgReward)} điểm, ` +
    `trước khi luyện ${fmt1(examBefore.avgReward)}, sau khi luyện ${fmt1(logRows[logRows.length - 1].testReward)}`
);

// Đánh giá: cùng môi trường (seed), bảng Q đóng băng
const evalMemory = createEmptyMemory();
evalMemory.globalMarkov = JSON.parse(JSON.stringify(realMemory.globalMarkov));
evalMemory.qTable = JSON.parse(JSON.stringify(trainingMemory.qTable));

const evaluate = (policy) => {
  const counter = newCounter();
  runRounds({
    totalRounds: EVAL_ROUNDS,
    memory: evalMemory,
    envSeed: SEED + 100,
    bossSeed: SEED + 101,
    learnQ: false,
    policy,
    epsilonAt: () => 0,
    onRound: (info) => recordRound(counter, info)
  });
  return summarize(counter);
};
const randomEval = evaluate('random');
const learnedEval = evaluate('learned');

// ---------------------------------------------------------------------------
// In kết quả
// ---------------------------------------------------------------------------
const rows = [
  ['Chặn trúng tuyệt kỹ của người chơi', fmtPct(randomEval.blockRate), fmtPct(learnedEval.blockRate)],
  ['Sát thương boss gây ra mỗi hiệp', fmt1(randomEval.bossDamagePerRound), fmt1(learnedEval.bossDamagePerRound)],
  ['Sát thương boss phải nhận mỗi hiệp', fmt1(randomEval.bossDamageTakenPerRound), fmt1(learnedEval.bossDamageTakenPerRound)],
  ['Phần thưởng trung bình mỗi hiệp', fmt1(randomEval.avgReward), fmt1(learnedEval.avgReward)],
  ['Số lần hạ gục 1 đội / 100 hiệp', fmt1(randomEval.knockdownsPer100Rounds), fmt1(learnedEval.knockdownsPer100Rounds)],
  ['Số boss bị hạ / 100 hiệp', fmt1(randomEval.bossesDefeatedPer100Rounds), fmt1(learnedEval.bossesDefeatedPer100Rounds)]
];
const w0 = Math.max(...rows.map((r) => r[0].length));
console.log(`\nSo sánh ${EVAL_ROUNDS.toLocaleString('vi-VN')} hiệp mỗi bên:`);
console.log(`  ${'Chỉ số'.padEnd(w0)} | Boss đánh bừa | Boss đã học`);
for (const r of rows) console.log(`  ${r[0].padEnd(w0)} | ${r[1].padStart(13)} | ${r[2].padStart(11)}`);
console.log('\nĐoán đúng nước đi của người chơi (cùng 2.000 hiệp với boss đã học):');
console.log(`  Đoán bừa:                       ${fmtPct(learnedEval.randomGuessAccuracy)}`);
console.log(`  Cách đoán cũ (chỉ xét hoàn cảnh): ${fmtPct(learnedEval.oldPredictionAccuracy)}`);
console.log(`  Chuỗi Markov mới:               ${fmtPct(learnedEval.predictionAccuracy)}`);

console.log('\nBảng Q sau khi luyện (nước đi tốt nhất ở từng tình huống):');
for (const row of describeQTable(trainingMemory)) {
  const vals = Object.entries(row.values)
    .map(([a, v]) => `${ACTION_LABELS[a]} ${v === null ? '—' : v.toFixed(1)}`)
    .join(' · ');
  console.log(`  ${row.stateLabel.padEnd(58)} → ${row.bestLabel.padEnd(13)} (${vals})`);
}

// ---------------------------------------------------------------------------
// Ghi file
// ---------------------------------------------------------------------------
const today = new Date().toISOString().slice(0, 10);
const round3 = (x) => Math.round(x * 1000) / 1000;

if (DRY_RUN) {
  console.log('\n(--dry) Không ghi file.');
} else {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const csvLines = [
    'round,epsilon,block_rate,boss_damage,boss_damage_taken,avg_reward,pred_accuracy,' +
      'test_reward,test_boss_damage,test_block_rate,test_knockdowns'
  ];
  for (const r of logRows) {
    csvLines.push(
      [
        r.round,
        r.epsilon,
        r.blockRate,
        r.bossDamage,
        r.bossDamageTaken,
        r.avgReward,
        r.predAccuracy,
        r.testReward,
        r.testBossDamage,
        r.testBlockRate,
        r.testKnockdowns
      ]
        .map((v, i) => (i === 0 ? v : v === null ? '' : round3(v)))
        .join(',')
    );
  }
  fs.writeFileSync(path.join(DATA_DIR, 'training_log.csv'), `${csvLines.join('\n')}\n`, 'utf8');

  const cleanEval = (e) =>
    Object.fromEntries(
      Object.entries(e).map(([k, v]) => [
        k,
        typeof v === 'number' ? round3(v) : Object.fromEntries(Object.entries(v).map(([a, b]) => [a, round3(b)]))
      ])
    );
  const evalOut = {
    date: today,
    seed: SEED,
    trainingRounds: trainResult.rounds,
    trainingMatches: trainResult.matches,
    evalRounds: EVAL_ROUNDS,
    playerTypes: PLAYER_TYPES.map((p) => p.label),
    epsilon: { start: EPS_START, end: EPS_END, decayRounds: EPS_DECAY_ROUNDS },
    alpha: { start: ALPHA_START, end: ALPHA_END, decayRounds: EPS_DECAY_ROUNDS },
    random: cleanEval(randomEval),
    learned: cleanEval(learnedEval),
    exam: {
      rounds: EXAM_ROUNDS,
      randomReward: round3(examRandom.avgReward),
      beforeTrainingReward: round3(examBefore.avgReward),
      afterTrainingReward: round3(logRows[logRows.length - 1].testReward)
    }
  };
  fs.writeFileSync(path.join(DATA_DIR, 'training_eval.json'), `${JSON.stringify(evalOut, null, 2)}\n`, 'utf8');

  // Bộ nhớ thật: chỉ thay bảng Q, giữ nguyên số trận thật, số lần quan sát, thói quen người thật
  const fileMemory = loadPersistentMemory();
  fileMemory.qTable = Object.fromEntries(
    Object.entries(trainingMemory.qTable).map(([k, v]) => [
      k,
      Object.fromEntries(Object.entries(v).map(([a, q]) => [a, round3(q)]))
    ])
  );
  fileMemory.selfPlay = {
    rounds: trainResult.rounds,
    matches: trainResult.matches,
    seed: SEED,
    date: today,
    playerTypes: PLAYER_TYPES.map((p) => p.label),
    blockRateRandom: round3(randomEval.blockRate),
    blockRateLearned: round3(learnedEval.blockRate)
  };
  fs.writeFileSync(MEMORY_FILE, JSON.stringify(fileMemory, null, 2), 'utf8');

  console.log('\nĐã ghi: data/ai_dino_memory.json, data/training_log.csv, data/training_eval.json');
}
console.log(`Xong sau ${((Date.now() - t0) / 1000).toFixed(1)} giây.`);
