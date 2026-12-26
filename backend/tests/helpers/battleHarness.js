'use strict';
// ============================================================================
// backend/tests/helpers/battleHarness.js
// Bộ khung chạy thử 1 hiệp đấu LAN với phòng giả (không mạng, không MySQL).
// Dùng để so khớp kết quả TRƯỚC và SAU khi tách luật tính hiệp ra battleRules.js.
// - makeScenarios(count, seed): sinh ngẫu nhiên (có seed) các tình huống đầu hiệp.
// - runScenario(server, scenario): dựng phòng giả, chạy resolveBattleRound với
//   Math.random được thay bằng bộ sinh số có seed, rồi trả về kết quả đã rút gọn.
// ============================================================================

const path = require('path');
const crypto = require('crypto');

const BACKEND_DIR = path.join(__dirname, '..', '..');
const { REPRESENTATIVE_CREATURES, EXPEDITION_BOARD_20 } = require(path.join(
  BACKEND_DIR,
  'lan',
  'lanCreaturesData'
));

const GAMBLE_SKILL_ID = 9999;
const BOSS_ACTIONS = ['NORMAL_STRIKE', 'FORTIFY_GUARD', 'BOSS_SPECIAL'];

// Bộ sinh số ngẫu nhiên có seed (mulberry32): cùng seed thì ra cùng dãy số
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

// Thay module MySQL và router câu hỏi bằng bản giả để nạp server mà không cần CSDL
function stubModule(absPath, exportsObj) {
  require.cache[absPath] = {
    id: absPath,
    filename: absPath,
    loaded: true,
    exports: exportsObj,
    children: [],
    paths: []
  };
}

function loadServerForTest() {
  stubModule(require.resolve(path.join(BACKEND_DIR, 'config', 'db')), {
    query: async () => [[]],
    end: async () => {}
  });
  const fakeQuizRouter = function fakeQuizRouter() {};
  fakeQuizRouter.getOrWarmupQuizPool = async () => ({ allQuestions: [] });
  stubModule(require.resolve(path.join(BACKEND_DIR, 'routes', 'quizzes')), fakeQuizRouter);
  return require(path.join(BACKEND_DIR, 'lan', 'kahootLanServer'));
}

function makeScenarios(count = 500, seed = 2026) {
  const rnd = mulberry32(seed);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const list = [];

  for (let i = 0; i < count; i += 1) {
    const tileIdx = rnd() < 0.15 ? EXPEDITION_BOARD_20.length - 1 : ri(0, EXPEDITION_BOARD_20.length - 1);
    const tile = EXPEDITION_BOARD_20[tileIdx];
    const bossHp = rnd() < 0.35 ? ri(1, Math.min(30, tile.maxHp)) : ri(1, tile.maxHp);

    const mkTeam = () => ({
      hp: rnd() < 0.25 ? ri(1, 30) : ri(1, 100),
      ap: ri(0, 16),
      score: ri(0, 3000),
      kills: ri(0, 6),
      totalDamageDealt: ri(0, 900),
      creatureId: pick(REPRESENTATIVE_CREATURES).maDaiDien
    });
    const teams = { A: mkTeam(), B: mkTeam() };
    if (rnd() < 0.1) teams.B.score = teams.A.score;

    const votes = {};
    for (const letter of ['A', 'B']) {
      const creature = REPRESENTATIVE_CREATURES.find(
        (c) => Number(c.maDaiDien) === Number(teams[letter].creatureId)
      );
      const ids = [...creature.skills.map((s) => s.maSkill), GAMBLE_SKILL_ID];
      const voters = ri(0, 3);
      votes[letter] = Array.from({ length: voters }, () => pick(ids));
    }

    list.push({
      id: i,
      diceSeed: ri(1, 2147483646),
      tileIdx,
      bossHp,
      currentIndex: rnd() < 0.15 ? 19 : ri(0, 19),
      questionCount: 20,
      teams,
      votes,
      decision: {
        action: pick(BOSS_ACTIONS),
        targetFocus: pick(['A', 'B']),
        reasoning: 'test',
        iqLevel: tile.iqLevel,
        aiTier: tile.aiTier,
        stateKey: 'TEST',
        predictions: { teamA: {}, teamB: {}, combinedSpecialThreat: 0, maxVulnerability: 0 },
        learnedSamples: 0
      }
    });
  }
  return list;
}

function buildRoom(scenario, hostWs, fakeBrain) {
  const board = EXPEDITION_BOARD_20.map((tile) => ({ ...tile, currentHp: tile.maxHp, defeatedBy: null }));
  board[scenario.tileIdx].currentHp = scenario.bossHp;

  const mkTeam = (letter) => ({
    key: letter,
    name: `Phe ${letter}`,
    hp: scenario.teams[letter].hp,
    maxHp: 100,
    ap: scenario.teams[letter].ap,
    score: scenario.teams[letter].score,
    kills: scenario.teams[letter].kills,
    totalDamageDealt: scenario.teams[letter].totalDamageDealt,
    defeatedMonsters: [],
    creatureId: scenario.teams[letter].creatureId
  });

  const players = new Map();
  const skillVotes = new Map();
  let order = 0;
  for (const letter of ['A', 'B']) {
    scenario.votes[letter].forEach((skillId, idx) => {
      const id = `p${letter}${idx}`;
      players.set(id, { id, nickname: id, avatar: '🧬', team: letter, isBot: false, ws: null, score: 0 });
      order += 1;
      skillVotes.set(id, { skillId, votedAt: 1000 + order * 10 });
    });
  }

  return {
    pin: '000000',
    title: 'test',
    topic: 'all',
    hostWs,
    timeLimitSec: 20,
    questions: Array.from({ length: scenario.questionCount }, () => ({})),
    players,
    departedPlayers: [],
    teams: { A: mkTeam('A'), B: mkTeam('B') },
    expedition: {
      board,
      currentTileIdx: scenario.tileIdx,
      allCleared: false,
      aiBrain: fakeBrain,
      lastAiTelemetry: null
    },
    teamHadHumans: { A: true, B: true },
    state: 'action_vote',
    phaseTimer: null,
    phaseCallback: null,
    botTimers: [],
    currentIndex: scenario.currentIndex,
    creatureVotes: new Map(),
    currentAnswers: new Map(),
    skillVotes,
    questionStartedAt: 0
  };
}

const pickTeamResult = (t) => ({
  action: t.action,
  skillId: t.skill ? t.skill.maSkill : null,
  votes: t.votes,
  voted: t.voted,
  total: t.total,
  reason: t.reason,
  hpBefore: t.hpBefore,
  hp: t.hp,
  damageToBoss: t.damageToBoss,
  blockedByBoss: t.blockedByBoss,
  damageTaken: t.damageTaken,
  counterTaken: t.counterTaken,
  selfBacklash: t.selfBacklash,
  blocked: t.blocked,
  healed: t.healed,
  knockedDownRecovered: t.knockedDownRecovered,
  diceResult: t.diceResult,
  apSpent: t.apSpent,
  kills: t.kills,
  totalDamageDealt: t.totalDamageDealt,
  ap: t.ap,
  score: t.score
});

// Chạy 1 tình huống và rút gọn kết quả (chỉ giữ những gì luật hiệp đấu quyết định)
function runScenario(server, scenario) {
  const sent = [];
  const hostWs = { readyState: 1, send: (raw) => sent.push(JSON.parse(raw)) };
  const fakeBrain = {
    calls: [],
    learned: [],
    chooseBossMove(boss, infoA, infoB) {
      this.calls.push({ tile: boss.tileIndex, infoA: { ...infoA }, infoB: { ...infoB } });
      return { ...scenario.decision };
    },
    learnFromRoundOutcome(moves, reward) {
      this.learned.push({ moves: { ...moves }, reward });
      return null;
    },
    finalizeMatchLearning() {
      return null;
    }
  };
  const room = buildRoom(scenario, hostWs, fakeBrain);

  const realRandom = Math.random;
  Math.random = mulberry32(scenario.diceSeed);
  try {
    server.__test__.resolveBattleRound(room);
  } finally {
    Math.random = realRandom;
    if (room.phaseTimer) clearTimeout(room.phaseTimer);
    room.phaseTimer = null;
  }

  const battle = sent.find((m) => m.type === 'BATTLE_RESOLVED');
  return {
    battle: battle
      ? {
          roundNumber: battle.roundNumber,
          totalRounds: battle.totalRounds,
          durationSec: battle.durationSec,
          finished: battle.finished,
          bossAfterHp: battle.bossAfterHp,
          bossDefeated: battle.bossDefeated,
          killWinner: battle.killWinner,
          marchToNextBoss: battle.marchToNextBoss,
          nextBoss: battle.nextBoss
            ? { tileIndex: battle.nextBoss.tileIndex, currentHp: battle.nextBoss.currentHp }
            : null,
          bossAction: battle.bossDecision ? battle.bossDecision.action : null,
          targetFocus: battle.bossDecision ? battle.bossDecision.targetFocus : null,
          expedition: battle.expedition
            ? { currentTileIdx: battle.expedition.currentTileIdx, allCleared: battle.expedition.allCleared }
            : null,
          teamA: pickTeamResult(battle.teamA),
          teamB: pickTeamResult(battle.teamB)
        }
      : null,
    // Phần thưởng cho AI cố ý đổi ở bản sau (xem tests/reward.test.js), nên chỉ so nước đi
    learned: fakeBrain.learned.map((l) => ({ moves: l.moves })),
    chooseArgs: fakeBrain.calls.map((c) => ({
      tile: c.tile,
      infoA: { hp: c.infoA.hp, ap: c.infoA.ap, canAffordSpecial: c.infoA.canAffordSpecial },
      infoB: { hp: c.infoB.hp, ap: c.infoB.ap, canAffordSpecial: c.infoB.canAffordSpecial }
    })),
    room: {
      state: room.state,
      teams: ['A', 'B'].map((letter) => {
        const t = room.teams[letter];
        return {
          hp: t.hp,
          ap: t.ap,
          score: t.score,
          kills: t.kills,
          totalDamageDealt: t.totalDamageDealt,
          defeatedMonsters: t.defeatedMonsters.map((m) => ({ tileIndex: m.tileIndex, creatureId: m.creatureId }))
        };
      }),
      currentTileIdx: room.expedition.currentTileIdx,
      allCleared: room.expedition.allCleared,
      board: room.expedition.board.map((tile) => [tile.currentHp, tile.defeatedBy])
    }
  };
}

function hashOutput(output) {
  return crypto.createHash('sha1').update(JSON.stringify(output)).digest('hex');
}

module.exports = {
  mulberry32,
  loadServerForTest,
  makeScenarios,
  buildRoom,
  runScenario,
  hashOutput
};
