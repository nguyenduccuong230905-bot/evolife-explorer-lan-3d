'use strict';
// ============================================================================
// Test bình luận viên A.I (backend/lan/aiCommentator.js)
// Không gọi Gemini thật: thay fetch bằng hàm giả để thử mọi trường hợp
// (câu đạt, câu bịa số, câu quá dài, lỗi mạng, quá giờ, không có khóa).
// ============================================================================

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveRoundRules } = require('../lan/battleRules');
const { EXPEDITION_BOARD_20 } = require('../lan/lanCreaturesData');
const C = require('../lan/aiCommentator');

const BOSS = { name: 'Trilobite Trinh Sát', tileIndex: 1, currentHp: 100, guardPower: 20, counterDmg: 8, baseAtk: 20, specialAtk: 30 };
const SPECIAL = { maSkill: 1, tenSkill: 'Cú Cắn Bạo Chúa (SPECIAL)', loaiSkill: 'ATTACK', isSpecial: true, attackPower: 40, xuyenGiap: 14, apCost: 4 };
const BASIC = { maSkill: 2, tenSkill: 'Cắn Xé', loaiSkill: 'ATTACK', attackPower: 18, xuyenGiap: 0, apCost: 0 };
const GUARD = { maSkill: 3, tenSkill: 'Gầm Uy Hiếp', loaiSkill: 'DEFEND', attackPower: 0, defensePower: 12, phanDon: 6, apCost: 0 };
const mkTeam = (letter, over = {}) => ({ name: `Phe ${letter}`, hp: 100, maxHp: 100, ap: 6, score: 0, kills: 0, ...over });

// Dựng ngữ cảnh 1 hiệp giống hệt máy chủ (dùng luật thật trong battleRules.js)
function makeCtx({ bossAction = 'NORMAL_STRIKE', skillA = BASIC, skillB = BASIC, teamA = {}, teamB = {}, boss = {}, quiz } = {}) {
  const teams = { A: mkTeam('A', teamA), B: mkTeam('B', teamB) };
  const bossObj = { ...BOSS, ...boss };
  const out = resolveRoundRules({
    teams,
    skills: { A: skillA, B: skillB },
    specialPower: { A: 40, B: 40 },
    boss: bossObj,
    nextBoss: null,
    bossAction,
    targetFocus: 'A'
  });
  if (out.bossDefeated) teams[out.killWinner].kills += 1;
  return {
    roundNumber: 3,
    totalRounds: 10,
    teams,
    creatureNames: { A: 'Tyrannosaurus rex', B: 'Mammuthus (Voi Ma Mút)' },
    quiz: quiz || { A: { correct: 2, total: 3 }, B: { correct: 1, total: 2 }, faster: 'A' },
    evals: { A: out.evalA, B: out.evalB },
    results: { A: out.resA, B: out.resB },
    boss: bossObj,
    bossAction,
    bossReason: 'Đoán Phe A 71% sẽ tung tuyệt kỹ, boss đủ nộ → bật khiên (điểm 7,2, cao nhất).',
    bossHpAfter: out.bossHpAfter,
    bossDefeated: out.bossDefeated,
    killWinner: out.killWinner,
    totalDamageOnBoss: out.totalDamageOnBoss
  };
}

// fetch giả: trả về đúng dạng phản hồi generateContent của Gemini
function fakeFetch(payload, { status = 200, calls } = {}) {
  return async (url, init) => {
    if (calls) calls.push({ url, init });
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] })
    };
  };
}

const KEY = 'khoa-gia-chi-de-test';

test('Tóm tắt hiệp: chỉ số liệu cấp đội, không có tên học sinh, lý do boss bỏ phần điểm Q', () => {
  const s = C.buildRoundSummary(makeCtx({ bossAction: 'FORTIFY_GUARD', skillA: SPECIAL }));
  assert.equal(s.hiep, 3);
  assert.equal(s.boss.ten, 'Trilobite Trinh Sát');
  assert.equal(s.boss.nuoc_di, 'Bật khiên');
  assert.equal(s.boss.ly_do, 'Đoán Phe A 71% sẽ tung tuyệt kỹ, boss đủ nộ nên bật khiên');
  assert.equal(s.boss.nhan_sat_thuong, 36);
  assert.equal(s.phe_A.sinh_vat, 'Tyrannosaurus rex');
  assert.equal(s.phe_B.sinh_vat, 'Mammuthus');
  assert.equal(s.phe_A.chieu, 'Tuyệt kỹ');
  assert.equal(s.phe_A.ten_chieu, 'Cú Cắn Bạo Chúa');
  assert.equal(s.phe_A.tra_loi_dung, '2/3');
  assert.equal(s.phe_A.thang_cau_hoi, true);
  assert.equal(s.phe_A.gay_cho_boss, 34);
  assert.equal(s.phe_A.mat_mau, 8);
  const json = JSON.stringify(s);
  assert.ok(!/nickname|HunterBot|p[AB]\d/.test(json));
});

test('Gemini trả câu đạt yêu cầu → dùng câu của Gemini; khóa nằm ở header, không nằm trong URL', async () => {
  const calls = [];
  const summary = C.buildRoundSummary(makeCtx({ bossAction: 'FORTIFY_GUARD', skillA: SPECIAL }));
  const res = await C.generateCommentary(summary, {
    apiKey: KEY,
    fetchImpl: fakeFetch({ text: 'Trilobite Trinh Sát bắt bài, khiên chặn đứng tuyệt kỹ của Phe A!', mood: 'tense' }, { calls })
  });
  assert.equal(res.source, 'gemini');
  assert.equal(res.mood, 'tense');
  assert.equal(res.text, 'Trilobite Trinh Sát bắt bài, khiên chặn đứng tuyệt kỹ của Phe A!');
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.endsWith(`/models/${C.DEFAULT_MODEL}:generateContent`));
  assert.ok(!calls[0].url.includes(KEY));
  assert.equal(calls[0].init.headers['x-goog-api-key'], KEY);
  const body = JSON.parse(calls[0].init.body);
  assert.ok(body.systemInstruction.parts[0].text.includes('tối đa 20 chữ'));
  assert.ok(!body.contents[0].parts[0].text.includes('_meta'));
});

test('Câu có số không có trong dữ liệu (bịa số) → bỏ, dùng câu mẫu', async () => {
  const summary = C.buildRoundSummary(makeCtx());
  const res = await C.generateCommentary(summary, {
    apiKey: KEY,
    fetchImpl: fakeFetch({ text: 'Phe A giáng đòn 999 sát thương!', mood: 'hype' })
  });
  assert.equal(res.source, 'fallback');
  assert.equal(res.reason, 'invalid');
});

test('Câu quá dài hoặc sai định dạng → bỏ, dùng câu mẫu', async () => {
  const summary = C.buildRoundSummary(makeCtx());
  const long = Array.from({ length: 30 }, () => 'chữ').join(' ');
  const r1 = await C.generateCommentary(summary, { apiKey: KEY, fetchImpl: fakeFetch({ text: long, mood: 'hype' }) });
  assert.equal(r1.source, 'fallback');
  const r2 = await C.generateCommentary(summary, { apiKey: KEY, fetchImpl: fakeFetch({ khong_phai: 'json đúng dạng' }) });
  assert.equal(r2.source, 'fallback');
});

test('Gemini lỗi (mã 500), mất mạng, quá giờ hoặc không có khóa → luôn có câu mẫu', async () => {
  const summary = C.buildRoundSummary(makeCtx());
  const silent = console.warn;
  console.warn = () => {};
  try {
    const r500 = await C.generateCommentary(summary, { apiKey: KEY, fetchImpl: fakeFetch({}, { status: 500 }) });
    assert.equal(r500.source, 'fallback');
    const rNet = await C.generateCommentary(summary, {
      apiKey: KEY,
      fetchImpl: async () => {
        throw new TypeError('fetch failed');
      }
    });
    assert.equal(rNet.source, 'fallback');
  } finally {
    console.warn = silent;
  }

  // fetch treo mãi cho tới khi bị hủy: phải trả câu mẫu ngay khi hết giờ
  const hanging = (url, init) =>
    new Promise((resolve, reject) => {
      init.signal.addEventListener('abort', () => {
        const err = new Error('aborted');
        err.name = 'AbortError';
        reject(err);
      });
    });
  const t0 = Date.now();
  const rTimeout = await C.generateCommentary(summary, { apiKey: KEY, fetchImpl: hanging, timeoutMs: 60 });
  assert.equal(rTimeout.source, 'fallback');
  assert.equal(rTimeout.reason, 'timeout');
  assert.ok(Date.now() - t0 < 1000);

  let called = false;
  const rNoKey = await C.generateCommentary(summary, {
    apiKey: '',
    fetchImpl: async () => {
      called = true;
    }
  });
  assert.equal(rNoKey.source, 'fallback');
  assert.equal(called, false);
});

test('Câu mẫu chọn đúng tình huống nổi bật của hiệp', () => {
  const pick = (ctx, state) => C.detectSituation(C.buildRoundSummary(ctx), state).key;
  assert.equal(pick(makeCtx({ boss: { currentHp: 20 } })), 'boss_defeated');
  assert.equal(pick(makeCtx({ bossAction: 'FORTIFY_GUARD', skillA: SPECIAL })), 'shield_caught');
  assert.equal(pick(makeCtx({ bossAction: 'FORTIFY_GUARD', skillA: GUARD, skillB: GUARD })), 'shield_whiff');
  assert.equal(pick(makeCtx({ bossAction: 'BOSS_SPECIAL', teamA: { hp: 20 } })), 'special_knock');
  assert.equal(
    pick(makeCtx({ quiz: { A: { correct: 0, total: 2 }, B: { correct: 0, total: 2 }, faster: null } })),
    'both_wrong'
  );
  assert.equal(
    pick(makeCtx({ quiz: { A: { correct: 3, total: 3 }, B: { correct: 1, total: 2 }, faster: 'A' } })),
    'perfect'
  );
  // Đội dẫn đầu đổi so với hiệp trước → lật ngược thế cờ
  assert.equal(pick(makeCtx({ teamB: { score: 900 } }), { lastLeader: 'Phe A' }), 'comeback');

  const fb = C.pickFallback(C.buildRoundSummary(makeCtx({ boss: { currentHp: 20 } })), { rng: () => 0 });
  assert.equal(fb.mood, 'hype');
  assert.ok(fb.text.includes('Trilobite Trinh Sát'));
  assert.ok(/Phe [AB]/.test(fb.text));
});

test('Câu mẫu không lặp lại 3 câu gần nhất; câu hạ boss chèn chiêu, sát thương, chiến công thật', async () => {
  const summary = C.buildRoundSummary(makeCtx({ boss: { currentHp: 20 } }));
  const state = {};
  const texts = [];
  for (let i = 0; i < 4; i += 1) {
    texts.push((await C.generateCommentary(summary, { apiKey: '', rng: () => 0, state })).text);
  }
  assert.equal(new Set(texts).size, 4);
  const killer = summary.phe_A.gay_cho_boss >= summary.phe_B.gay_cho_boss ? summary.phe_A : summary.phe_B;
  assert.ok(texts[0].startsWith(`${killer.ten} tung ${killer.ten_chieu}`), texts[0]);
  assert.ok(texts[3].includes(`${killer.gay_cho_boss} sát thương`), texts[3]);
  // Đội mới hạ boss đầu tiên: không dùng câu "nâng tổng số chiến công lên 1"
  assert.equal(killer.so_boss_da_ha, 1);
  for (let i = 0; i < 12; i += 1) {
    const r = await C.generateCommentary(summary, { apiKey: '', state: {} });
    assert.ok(!r.text.includes('chiến công lên'), r.text);
  }
});

test('Có 34 câu mẫu; điền tên boss dài nhất vẫn ngắn, không còn chỗ trống {…}', () => {
  assert.equal(C.TEMPLATE_COUNT, 34);
  const longestBoss = EXPEDITION_BOARD_20.map((t) => t.name).sort((x, y) => y.split(' ').length - x.split(' ').length)[0];
  for (const group of Object.values(C.TEMPLATES)) {
    assert.ok(['hype', 'tense', 'funny'].includes(group.mood));
    for (const line of group.lines) {
      const text = line
        .replace(/\{doi\}/g, 'Phe A')
        .replace(/\{boss\}/g, longestBoss)
        .replace(/\{chieu\}/g, 'Cú Cắn Bạo Chúa')
        .replace(/\{dmg\}/g, '48')
        .replace(/\{kills\}/g, '5')
        .replace(/\{hp\}/g, '20');
      assert.ok(!text.includes('{'), text);
      assert.ok(text.split(' ').length <= C.MAX_WORDS_ACCEPTED, `${text} (${text.split(' ').length} chữ)`);
    }
  }
});

// ----------------------------------------------------------------------------
// Ghép vào máy chủ LAN: sau BATTLE_RESOLVED, màn hình giáo viên nhận COMMENTARY_READY
// ----------------------------------------------------------------------------
const { loadServerForTest, makeScenarios, buildRoom } = require('./helpers/battleHarness');

function runRoundWithCommentator(enabled) {
  const server = loadServerForTest();
  const scenario = makeScenarios(1, 77)[0];
  const hostMsgs = [];
  const playerMsgs = [];
  const hostWs = { readyState: 1, send: (raw) => hostMsgs.push(JSON.parse(raw)) };
  const brain = {
    chooseBossMove: () => ({ ...scenario.decision }),
    learnFromRoundOutcome: () => null
  };
  const room = buildRoom(scenario, hostWs, brain);
  room.pin = enabled ? '777001' : '777002';
  room.commentatorEnabled = enabled;
  room.lastRevealStats = { A: { correct: 1, total: 2 }, B: { correct: 0, total: 1 }, faster: 'A' };
  for (const p of room.players.values()) p.ws = { readyState: 1, send: (raw) => playerMsgs.push(JSON.parse(raw)) };
  server.__test__.rooms.set(room.pin, room);
  server.__test__.resolveBattleRound(room);
  clearTimeout(room.phaseTimer);
  return { server, room, hostMsgs, playerMsgs };
}

const waitFor = async (cond, ms = 1500) => {
  const t0 = Date.now();
  while (!cond() && Date.now() - t0 < ms) await new Promise((r) => setTimeout(r, 10));
};

test('Máy chủ gửi COMMENTARY_READY cho riêng màn hình giáo viên sau mỗi hiệp', async () => {
  const saved = { g: process.env.GEMINI_API_KEY, k: process.env.GOOGLE_API_KEY };
  delete process.env.GEMINI_API_KEY;
  delete process.env.GOOGLE_API_KEY;
  try {
    const { server, room, hostMsgs, playerMsgs } = runRoundWithCommentator(true);
    await waitFor(() => hostMsgs.some((m) => m.type === 'COMMENTARY_READY'));
    const battle = hostMsgs.find((m) => m.type === 'BATTLE_RESOLVED');
    const c = hostMsgs.find((m) => m.type === 'COMMENTARY_READY');
    assert.ok(battle && c);
    assert.equal(c.roundNumber, battle.roundNumber);
    assert.equal(c.source, 'fallback'); // không có khóa Gemini trong lúc test
    assert.ok(['hype', 'tense', 'funny'].includes(c.mood));
    assert.ok(c.text.length > 10 && !c.text.includes('{'));
    assert.ok(hostMsgs.indexOf(battle) < hostMsgs.indexOf(c));
    assert.ok(!playerMsgs.some((m) => m.type === 'COMMENTARY_READY'));
    server.__test__.rooms.delete(room.pin);
  } finally {
    if (saved.g !== undefined) process.env.GEMINI_API_KEY = saved.g;
    if (saved.k !== undefined) process.env.GOOGLE_API_KEY = saved.k;
  }
});

test('Giáo viên tắt bình luận viên → không gửi phụ đề', async () => {
  const { server, room, hostMsgs } = runRoundWithCommentator(false);
  await new Promise((r) => setTimeout(r, 100));
  assert.ok(hostMsgs.some((m) => m.type === 'BATTLE_RESOLVED'));
  assert.ok(!hostMsgs.some((m) => m.type === 'COMMENTARY_READY'));
  server.__test__.rooms.delete(room.pin);
});
