'use strict';
// ============================================================================
// Test công thức phần thưởng của AI boss (backend/lan/battleRules.js → computeBossReward)
//   thưởng = 0,35 × sát thương gây ra − 0,25 × sát thương phải nhận
//            + 12 nếu hạ gục một đội; bật khiên: +10 nếu đúng lúc tuyệt kỹ, −6 nếu hụt
// Ba ví dụ dưới đây tính tay được (dùng lại trong báo cáo mục 3.6.2).
// ============================================================================

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveRoundRules, REWARD } = require('../lan/battleRules');

const BOSS = { currentHp: 100, guardPower: 20, counterDmg: 8, baseAtk: 20, specialAtk: 30 };
const SPECIAL = { maSkill: 1, loaiSkill: 'ATTACK', isSpecial: true, attackPower: 40, xuyenGiap: 14, apCost: 4 };
const BASIC = { maSkill: 2, loaiSkill: 'ATTACK', attackPower: 18, xuyenGiap: 0, apCost: 0 };
const GUARD = { maSkill: 3, loaiSkill: 'DEFEND', attackPower: 0, defensePower: 12, phanDon: 6, apCost: 0 };
const team = (hp = 100, ap = 6) => ({ hp, maxHp: 100, ap, score: 0 });
const round1 = (x) => Math.round(x * 10) / 10;

function play(bossAction, skillA, skillB, teams = { A: team(), B: team() }, targetFocus = 'A') {
  return resolveRoundRules({
    teams,
    skills: { A: skillA, B: skillB },
    specialPower: { A: 40, B: 40 },
    boss: { ...BOSS },
    nextBoss: null,
    bossAction,
    targetFocus
  });
}

test('Ví dụ 1: bật khiên đúng lúc Phe A tung tuyệt kỹ → 0,35×16 − 0,25×36 + 10 = 6,6', () => {
  const out = play('FORTIFY_GUARD', SPECIAL, BASIC);
  // Phe A: giáp boss 20 − xuyên giáp 14 = 6 → gây 34; Phe B: đòn 18 bị chặn còn 2; boss phản đòn 8 mỗi đội
  assert.equal(out.totalDamageOnBoss, 36);
  assert.equal(out.resA.damageTaken + out.resB.damageTaken, 16);
  assert.equal(round1(out.reward.value), 6.6);
  assert.equal(out.reward.reason, 'bật khiên đúng lúc tuyệt kỹ: gây 16, nhận 36 sát thương');
});

test('Ví dụ 2: bật khiên khi cả hai đội đều phòng thủ → hụt, −6', () => {
  const out = play('FORTIFY_GUARD', GUARD, GUARD);
  assert.equal(out.totalDamageOnBoss, 0);
  assert.equal(out.reward.value, REWARD.shieldWhiff);
  assert.equal(out.reward.reason, 'bật khiên hụt: gây 0, nhận 0 sát thương');
});

test('Ví dụ 3: tung tuyệt kỹ hạ gục Phe A → 0,35×52 − 0,25×36 + 12 = 21,2', () => {
  const out = play('BOSS_SPECIAL', BASIC, BASIC, { A: team(20), B: team() }, 'A');
  // Phe A nhận 30 (bị nhắm), Phe B nhận 30 × 0,72 ≈ 22; hai đội gây cho boss 18 + 18
  assert.equal(out.resA.knockedDownRecovered, true);
  assert.equal(out.totalDamageOnBoss, 36);
  assert.equal(round1(out.reward.value), 21.2);
  assert.equal(out.reward.reason, 'tung tuyệt kỹ: gây 52, nhận 36 sát thương, hạ gục Phe A');
});

test('Mọi nước đi dùng chung công thức gây − nhận', () => {
  for (const action of ['NORMAL_STRIKE', 'FORTIFY_GUARD', 'BOSS_SPECIAL']) {
    const out = play(action, BASIC, BASIC);
    const dealt =
      out.resA.damageTaken - out.resA.selfBacklash + (out.resB.damageTaken - out.resB.selfBacklash);
    let expected = REWARD.dealt * dealt - REWARD.taken * out.totalDamageOnBoss;
    if (out.resA.knockedDownRecovered || out.resB.knockedDownRecovered) expected += REWARD.knockdown;
    if (action === 'FORTIFY_GUARD' && out.evalA.blockedByBoss + out.evalB.blockedByBoss === 0) {
      expected += REWARD.shieldWhiff;
    }
    assert.equal(round1(out.reward.value), round1(expected), action);
  }
});
