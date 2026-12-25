// ============================================================================
// backend/lan/battleRules.js
// LUẬT TÍNH KẾT QUẢ 1 HIỆP ĐẤU (hàm thuần: không gửi mạng, không hẹn giờ, không ghi file)
// ----------------------------------------------------------------------------
// Dùng chung cho:
//   - Trận LAN thật: backend/lan/kahootLanServer.js (resolveBattleRound)
//   - Script tự luyện AI boss: backend/scripts/train-boss-ai.mjs
// Nhờ dùng chung nên boss tự luyện đúng luật của trận thật.
// Test so khớp với code cũ: backend/tests/battleRound.test.js
// ============================================================================

const GAMBLE_SKILL_ID = 9999;
const MOVE_CATEGORIES = ['SPECIAL', 'ATTACK', 'DEFEND', 'GAMBLE'];

// Tạo bộ kỹ năng đầy đủ của đội (4 chiêu gốc + lựa chọn thứ 5: XÚC XẮC tất tay AP)
function buildSkillsWithGambling(creature, currentTeamAp) {
  const specialSkill =
    creature.skills.find((s) => s.isSpecial) || creature.skills[creature.skills.length - 1];
  const minGambleAp = specialSkill ? specialSkill.apCost : 3;
  const effectiveApCost = Math.max(minGambleAp, currentTeamAp || 0);

  const gambleOption = {
    maSkill: GAMBLE_SKILL_ID,
    tenSkill: '🎲 Xúc Xắc Định Mệnh (GAMBLING)',
    loaiSkill: 'GAMBLE',
    apCost: effectiveApCost,
    minApRequired: minGambleAp,
    isGambling: true,
    isSpecial: false,
    attackPower: 0,
    defensePower: 0,
    xuyenGiap: 0,
    phanDon: 0,
    hoiMau: 0,
    animType: 'gamble_dice',
    moTa: `Cược tất tay toàn bộ AP hiện có (tối thiểu ${minGambleAp} AP) vào 3 viên xúc xắc bí ẩn — Có thể bùng nổ sát thương xuyên thủng cả khiên A.I hoặc gặp biến cố khó lường!`
  };

  return [...creature.skills, gambleOption];
}

function isSkillAffordableForTeam(skill, teamAp) {
  if (skill.isGambling) {
    return teamAp >= (skill.minApRequired || 3);
  }
  return skill.apCost <= teamAp;
}

// Nhóm nước đi của 1 chiêu: SPECIAL | ATTACK | DEFEND | GAMBLE
function skillMoveCategory(skill) {
  if (skill.isGambling) return 'GAMBLE';
  if (skill.isSpecial) return 'SPECIAL';
  if (skill.loaiSkill === 'DEFEND') return 'DEFEND';
  return 'ATTACK';
}

// Các nhóm nước đi đội đang đủ AP để chọn (để AI không đoán nước đi không thể xảy ra)
function getAllowedMoveCategories(creature, teamAp) {
  const allowed = new Set();
  for (const sk of buildSkillsWithGambling(creature, teamAp)) {
    if (isSkillAffordableForTeam(sk, teamAp)) allowed.add(skillMoveCategory(sk));
  }
  return MOVE_CATEGORIES.filter((m) => allowed.has(m));
}

// AP nhận được sau 1 câu hỏi: đúng càng nhiều càng nhiều AP, đội nhanh hơn +1 (tối đa 5)
function computeQuestionApGain(correctCount, accuracy, isFaster) {
  if (correctCount === 0) return 1; // Hồi 1 AP cơ bản
  let ap = accuracy >= 0.8 ? 4 : accuracy >= 0.5 ? 3 : 2;
  if (isFaster) ap += 1;
  return Math.min(5, ap);
}

// ============================================================================
// CƠ CHẾ 3 XÚC XẮC GAMBLING (ALL-IN TOÀN BỘ SỐ AP HIỆN TẠI >= AP CỦA SPECIAL)
// - Xúc xắc 1: Chẵn = May mắn | Lẻ = Xui xẻo
// - Xúc xắc 2: Chẵn = Uy lực bạo phát | Lẻ = Uy lực suy giảm
// - Xúc xắc 3: Chẵn = Đột biến xuyên 100% giáp Boss + Hồi máu | Lẻ = Phản phệ / Hở sườn
// (Tuyệt đối KHÔNG trả về chuỗi giải thích lộ luật "chẵn/lẻ" lên màn hình người chơi!)
// rng: hàm sinh số ngẫu nhiên 0..1 (trận thật dùng Math.random, tự luyện dùng bộ có seed)
// ============================================================================
function rollThreeGamblingDice(apSpent, baseSpecialPower = 34, rng = Math.random) {
  const d1 = Math.floor(rng() * 6) + 1;
  const d2 = Math.floor(rng() * 6) + 1;
  const d3 = Math.floor(rng() * 6) + 1;

  const isD1Even = d1 % 2 === 0;
  const isD2Even = d2 % 2 === 0;
  const isD3Even = d3 % 2 === 0;

  const apScale = Math.max(1, apSpent / 4);
  const rawBase = baseSpecialPower * (0.85 + 0.28 * apScale);

  const fortuneMult = isD1Even ? 1.25 : 0.58;
  const powerMult = isD2Even ? 1.32 + d2 * 0.04 : 0.62 + d2 * 0.03;

  let attackPower = Math.round(rawBase * fortuneMult * powerMult);
  let pierceAllArmor = false;
  let selfHeal = 0;
  let selfBacklash = 0;

  if (isD3Even) {
    pierceAllArmor = true;
    selfHeal = isD1Even ? 8 + d3 * 2 : 4;
  } else if (!isD1Even) {
    selfBacklash = 6 + d3;
    attackPower = Math.max(6, Math.round(attackPower * 0.75));
  }

  const evenCount = (isD1Even ? 1 : 0) + (isD2Even ? 1 : 0) + (isD3Even ? 1 : 0);
  if (evenCount === 3) {
    attackPower = Math.round(attackPower * 1.18);
  }

  return {
    dice: [d1, d2, d3],
    apSpent,
    attackPower: Math.max(5, attackPower),
    pierceAllArmor,
    selfHeal,
    selfBacklash,
    tierCode: evenCount // Chỉ dùng để chọn hiệu ứng nổ pháo sáng 3D, không lộ luật chẵn/lẻ!
  };
}

// ============================================================================
// TÍNH KẾT QUẢ 1 HIỆP
// Đầu vào (không bị sửa):
//   teams:  { A: { hp, maxHp, ap, score }, B: {...} }
//   skills: { A: chiêu Phe A chốt, B: chiêu Phe B chốt }
//   specialPower: { A, B } — sức mạnh Tuyệt kỹ gốc của sinh vật (dùng cho xúc xắc)
//   boss:   { currentHp, guardPower, counterDmg, baseAtk, specialAtk }
//   nextBoss: { maxHp, currentHp } | null (con ở ô kế tiếp, nếu còn)
//   bossAction: 'NORMAL_STRIKE' | 'FORTIFY_GUARD' | 'BOSS_SPECIAL', targetFocus: 'A' | 'B'
//   rng: hàm ngẫu nhiên (chỉ dùng cho xúc xắc)
// Đầu ra: kết quả từng đội, máu boss, đội hạ boss, AP còn lại và phần thưởng cho AI.
// ============================================================================
function resolveRoundRules(input) {
  const { teams, skills, specialPower, boss, nextBoss, bossAction, targetFocus } = input;
  const rng = input.rng || Math.random;

  // 1. Đòn của mỗi đội lên boss (nếu boss bật khiên sẽ chặn bớt, trừ khi xúc xắc xuyên 100% giáp)
  const evaluateTeamAttackOnBoss = (letter) => {
    const team = teams[letter];
    const sk = skills[letter];
    let apSpent = sk.isGambling ? team.ap : sk.apCost;
    apSpent = Math.min(team.ap, Math.max(0, apSpent));

    let rawAttack = sk.attackPower || 0;
    const pierce = sk.xuyenGiap || 0;
    let pierceAll = false;
    let selfHeal = sk.hoiMau || 0;
    let selfBacklash = 0;
    let diceResult = null;
    let moveCategory = 'ATTACK';

    if (sk.isGambling) {
      moveCategory = 'GAMBLE';
      diceResult = rollThreeGamblingDice(apSpent, specialPower[letter] || 36, rng);
      rawAttack = diceResult.attackPower;
      pierceAll = diceResult.pierceAllArmor;
      selfHeal += diceResult.selfHeal;
      selfBacklash = diceResult.selfBacklash;
    } else if (sk.isSpecial) {
      moveCategory = 'SPECIAL';
    } else if (sk.loaiSkill === 'DEFEND') {
      moveCategory = 'DEFEND';
    }

    let damageToBoss = 0;
    let blockedByBoss = 0;
    let counterFromBoss = 0;

    if (rawAttack > 0) {
      if (bossAction === 'FORTIFY_GUARD' && !pierceAll) {
        const effectiveBossGuard = Math.max(0, boss.guardPower - pierce);
        damageToBoss = Math.max(2, rawAttack - effectiveBossGuard);
        blockedByBoss = Math.max(0, rawAttack - damageToBoss);
        counterFromBoss = boss.counterDmg || 0;
      } else {
        damageToBoss = rawAttack;
      }
    } else if (sk.loaiSkill === 'DEFEND' && sk.phanDon > 0 && bossAction !== 'FORTIFY_GUARD') {
      // Đội bật Khiên Phản Đòn và boss lao vào tấn công -> boss ăn sát thương phản đòn
      damageToBoss = sk.phanDon;
    }

    return {
      letter,
      moveCategory,
      skill: sk,
      apSpent,
      damageToBoss,
      blockedByBoss,
      counterFromBoss,
      defensePower: sk.loaiSkill === 'DEFEND' ? sk.defensePower : 0,
      selfHeal,
      selfBacklash,
      diceResult
    };
  };

  // Giữ đúng thứ tự A rồi B (xúc xắc của A được gieo trước)
  const evalA = evaluateTeamAttackOnBoss('A');
  const evalB = evaluateTeamAttackOnBoss('B');

  const apAfterSpend = {
    A: Math.max(0, teams.A.ap - evalA.apSpent),
    B: Math.max(0, teams.B.ap - evalB.apSpent)
  };

  // 2. Máu boss, đội hạ gục và sát thương dư chuyển sang con kế tiếp
  const totalDamageOnBoss = evalA.damageToBoss + evalB.damageToBoss;
  let bossDefeated = false;
  let killWinner = null;
  let overkillDmg = 0;
  let bossHpAfter;
  let nextBossHpAfter = nextBoss ? nextBoss.currentHp : null;

  if (totalDamageOnBoss >= boss.currentHp && boss.currentHp > 0) {
    bossDefeated = true;
    overkillDmg = totalDamageOnBoss - boss.currentHp;
    bossHpAfter = 0;

    if (evalA.damageToBoss > evalB.damageToBoss) {
      killWinner = 'A';
    } else if (evalB.damageToBoss > evalA.damageToBoss) {
      killWinner = 'B';
    } else {
      killWinner = teams.A.score >= teams.B.score ? 'A' : 'B';
    }

    if (nextBoss && overkillDmg > 4) {
      // Sát thương dư chấn nhẹ (tối đa 35% máu quái sau)
      const carry = Math.min(Math.floor(nextBoss.maxHp * 0.35), Math.floor(overkillDmg * 0.35));
      nextBossHpAfter = Math.max(10, nextBoss.currentHp - carry);
    }
  } else {
    bossHpAfter = Math.max(0, boss.currentHp - totalDamageOnBoss);
  }

  // 3. Đòn của boss lên 2 đội (boss bị hạ ngay trong hiệp thì đòn quẫy cuối giảm 40%)
  const bossStrikeScale = bossDefeated ? 0.6 : 1.0;

  const applyBossDamageToTeam = (letter, evalSelf) => {
    const team = teams[letter];
    const hpBefore = team.hp;
    let incomingFromBoss = 0;

    if (bossAction === 'NORMAL_STRIKE') {
      incomingFromBoss = Math.round(boss.baseAtk * bossStrikeScale);
    } else if (bossAction === 'BOSS_SPECIAL') {
      const focusMult = targetFocus === letter ? 1.0 : 0.72;
      incomingFromBoss = Math.round(boss.specialAtk * focusMult * bossStrikeScale);
    }

    const blocked = Math.min(incomingFromBoss, evalSelf.defensePower);
    const netBossStrike = Math.max(0, incomingFromBoss - evalSelf.defensePower);
    const totalDamageTaken = netBossStrike + evalSelf.counterFromBoss + evalSelf.selfBacklash;

    let hpAfter = Math.max(0, hpBefore - totalDamageTaken);
    let knockedDownRecovered = false;
    let apAfter = apAfterSpend[letter];

    if (hpAfter === 0) {
      // Choáng hồi sức: mất sạch AP hiện tại, hồi lại 45 HP để đi tiếp
      knockedDownRecovered = true;
      apAfter = 0;
      hpAfter = 45;
    } else if (evalSelf.selfHeal > 0) {
      hpAfter = Math.min(team.maxHp, hpAfter + evalSelf.selfHeal);
    }

    return {
      result: {
        hpBefore,
        hp: hpAfter,
        damageToBoss: evalSelf.damageToBoss,
        blockedByBoss: evalSelf.blockedByBoss,
        damageTaken: totalDamageTaken,
        counterTaken: evalSelf.counterFromBoss,
        selfBacklash: evalSelf.selfBacklash,
        blocked,
        healed: knockedDownRecovered ? 0 : evalSelf.selfHeal,
        knockedDownRecovered,
        diceResult: evalSelf.diceResult,
        apSpent: evalSelf.apSpent
      },
      apAfter
    };
  };

  const strikeA = applyBossDamageToTeam('A', evalA);
  const strikeB = applyBossDamageToTeam('B', evalB);
  const resA = strikeA.result;
  const resB = strikeB.result;

  const reward = computeBossReward({ bossAction, evalA, evalB, resA, resB, totalDamageOnBoss });

  return {
    evalA,
    evalB,
    resA,
    resB,
    apAfter: { A: strikeA.apAfter, B: strikeB.apAfter },
    totalDamageOnBoss,
    bossDefeated,
    killWinner,
    overkillDmg,
    bossHpAfter,
    nextBossHpAfter,
    reward
  };
}

// ============================================================================
// PHẦN THƯỞNG (REWARD) CHO Q-LEARNING SAU 1 HIỆP + LÝ DO BẰNG LỜI
//   Bật khiên: chặn trúng Tuyệt kỹ +16 (cộng 0.3 × sát thương chặn), chặn đòn thường +5, hụt −8
//   Tuyệt kỹ boss: bị đỡ quá 22 sát thương −6, trúng thì +8 (cộng 0.35 × sát thương gây ra)
//   Đánh thường: 0.25 × sát thương gây ra − 0.1 × sát thương phải nhận
//   Hạ gục được 1 đội: +12
// ============================================================================
function computeBossReward({ bossAction, evalA, evalB, resA, resB, totalDamageOnBoss }) {
  let value = 0;
  let reason = '';

  if (bossAction === 'FORTIFY_GUARD') {
    const blockedTotal = evalA.blockedByBoss + evalB.blockedByBoss;
    const caughtSpecial = evalA.moveCategory === 'SPECIAL' || evalB.moveCategory === 'SPECIAL';
    if (caughtSpecial) {
      value = 16 + blockedTotal * 0.3;
      const counterTotal =
        (evalA.moveCategory !== 'DEFEND' ? evalA.counterFromBoss : 0) +
        (evalB.moveCategory !== 'DEFEND' ? evalB.counterFromBoss : 0);
      reason =
        blockedTotal > 0
          ? `bật khiên đúng lúc tuyệt kỹ, đỡ ${blockedTotal} sát thương`
          : `bật khiên đúng lúc tuyệt kỹ${counterTotal > 0 ? `, phản đòn ${counterTotal}` : ''}`;
    } else if (blockedTotal > 0) {
      value = 5;
      reason = `chặn được ${blockedTotal} sát thương đòn thường`;
    } else {
      value = -8;
      reason = 'bật khiên nhưng không chặn được gì';
    }
  } else if (bossAction === 'BOSS_SPECIAL') {
    const dealtTotal = resA.damageTaken + resB.damageTaken;
    const gotBlocked = resA.blocked + resB.blocked > 22;
    if (gotBlocked) {
      value = -6;
      reason = `tuyệt kỹ bị 2 đội thủ đỡ ${resA.blocked + resB.blocked} sát thương`;
    } else {
      value = 8 + dealtTotal * 0.35;
      reason = `tuyệt kỹ trúng, gây ${dealtTotal} sát thương`;
    }
  } else {
    const dealt = resA.damageTaken + resB.damageTaken;
    value = dealt * 0.25 - totalDamageOnBoss * 0.1;
    reason = `đánh thường gây ${dealt}, nhận ${totalDamageOnBoss} sát thương`;
  }

  const knocked = [resA.knockedDownRecovered ? 'A' : null, resB.knockedDownRecovered ? 'B' : null].filter(
    Boolean
  );
  if (knocked.length) {
    value += 12;
    reason += `, hạ gục Phe ${knocked.join(' và Phe ')}`;
  }

  return { value, reason };
}

module.exports = {
  GAMBLE_SKILL_ID,
  MOVE_CATEGORIES,
  buildSkillsWithGambling,
  isSkillAffordableForTeam,
  skillMoveCategory,
  getAllowedMoveCategories,
  computeQuestionApGain,
  rollThreeGamblingDice,
  resolveRoundRules,
  computeBossReward
};
