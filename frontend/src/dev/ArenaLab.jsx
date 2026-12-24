import React, { useEffect, useMemo, useRef, useState } from 'react';
import LanBattleArena3D from '../components/LanBattleArena3D';
import { API_BASE } from '../config/api';
import { evolifeSfx } from '../utils/evolifeSoundEngine';

const GAMBLE_SKILL_TEMPLATE = {
  maSkill: 9999,
  tenSkill: 'Xúc Xắc Định Mệnh',
  loaiSkill: 'GAMBLE',
  apCost: 4,
  minApRequired: 3,
  isGambling: true,
  isSpecial: false,
  attackPower: 0,
  defensePower: 0,
  xuyenGiap: 0,
  phanDon: 0,
  hoiMau: 0,
  animType: 'gamble_dice',
  moTa: 'Cược toàn bộ AP vào 3 viên xúc xắc.'
};

const SCENARIO_GROUPS = [
  {
    groupTitle: '6 đòn thường',
    items: [
      { id: 'bite', label: 'bite (Cắn)', canonicalCid: 8, animType: 'bite', kind: 'team_atk' },
      { id: 'heavy_bite', label: 'heavy_bite (Cắn mạnh)', canonicalCid: 8, animType: 'heavy_bite', kind: 'team_atk' },
      { id: 'claw', label: 'claw (Cào vuốt)', canonicalCid: 247, animType: 'claw', kind: 'team_atk' },
      { id: 'ram', label: 'ram (Húc sừng/ngà)', canonicalCid: 246, animType: 'ram', kind: 'team_atk' },
      { id: 'stomp', label: 'stomp (Dậm đất)', canonicalCid: 102, animType: 'stomp', kind: 'team_atk' },
      { id: 'tail', label: 'tail (Quật đuôi)', canonicalCid: 242, animType: 'tail', kind: 'team_atk' }
    ]
  },
  {
    groupTitle: 'Phòng thủ',
    items: [
      { id: 'guard', label: 'guard (Thủ thường)', canonicalCid: 246, animType: 'guard', kind: 'team_def' },
      { id: 'fortress', label: 'fortress (Pháo đài)', canonicalCid: 246, animType: 'fortress', kind: 'team_def' }
    ]
  },
  {
    groupTitle: 'Xúc xắc Gambling',
    items: [
      { id: 'dice_1', label: 'Xúc xắc bậc 1', canonicalCid: 8, animType: 'gamble_dice', tierCode: 1, kind: 'dice' },
      { id: 'dice_2', label: 'Xúc xắc bậc 2', canonicalCid: 8, animType: 'gamble_dice', tierCode: 2, kind: 'dice' },
      { id: 'dice_3', label: 'Xúc xắc bậc 3', canonicalCid: 8, animType: 'gamble_dice', tierCode: 3, kind: 'dice' }
    ]
  },
  {
    groupTitle: '7 chiêu Special',
    items: [
      { id: 'jpb_theropod_special', label: 'Theropod (T-rex)', canonicalCid: 8, animType: 'jpb_theropod_special', kind: 'special' },
      { id: 'jpb_spino_special', label: 'Spino (Spinosaurus)', canonicalCid: 100, animType: 'jpb_spino_special', kind: 'special' },
      { id: 'jpb_horn_special', label: 'Horn (Triceratops)', canonicalCid: 246, animType: 'jpb_horn_special', kind: 'special' },
      { id: 'jpb_raptor_special', label: 'Raptor (Velociraptor)', canonicalCid: 247, animType: 'jpb_raptor_special', kind: 'special' },
      { id: 'jpb_tail_special', label: 'Tail (Stegosaurus)', canonicalCid: 242, animType: 'jpb_tail_special', kind: 'special' },
      { id: 'jpb_stomp_special', label: 'Stomp (Brachiosaurus)', canonicalCid: 102, animType: 'jpb_stomp_special', kind: 'special' },
      { id: 'jpb_marine_special', label: 'Marine (Mosasaurus)', canonicalCid: 99, animType: 'jpb_marine_special', kind: 'special' }
    ]
  },
  {
    groupTitle: 'Đòn của Boss',
    items: [
      { id: 'boss_normal', label: 'Boss đánh thường', kind: 'boss_normal' },
      { id: 'boss_guard', label: 'Boss bật khiên', kind: 'boss_guard' },
      { id: 'boss_special', label: 'Tuyệt kỹ Boss', kind: 'boss_special' }
    ]
  },
  {
    groupTitle: 'Kết quả & hành quân',
    items: [
      { id: 'res_miss', label: 'Hụt', canonicalCid: 8, kind: 'res_miss' },
      { id: 'res_partial_block', label: 'Bị chặn một phần', canonicalCid: 8, kind: 'res_partial_block' },
      { id: 'res_full_block', label: 'Chặn hết', canonicalCid: 246, kind: 'res_full_block' },
      { id: 'res_crit', label: 'Chí mạng', canonicalCid: 8, kind: 'res_crit' },
      { id: 'res_counter', label: 'Phản đòn', canonicalCid: 8, kind: 'res_counter' },
      { id: 'res_heal', label: 'Hồi máu', canonicalCid: 102, kind: 'res_heal' },
      { id: 'res_stun', label: 'Choáng', canonicalCid: 8, kind: 'res_stun' },
      { id: 'res_boss_defeat_march', label: 'Boss gục + sang ô mới', canonicalCid: 8, kind: 'res_boss_defeat_march' }
    ]
  }
];

const ALL_SCENARIOS = SCENARIO_GROUPS.flatMap((g) => g.items);

function findSkillForAnimType(creatures, activeCreature, animType) {
  if (animType === 'gamble_dice') return { ...GAMBLE_SKILL_TEMPLATE };

  const direct = (activeCreature?.skills || []).find((s) => s.animType === animType);
  if (direct) return { ...direct };

  for (const c of creatures) {
    const found = (c.skills || []).find((s) => s.animType === animType);
    if (found) return { ...found };
  }

  const isDef = animType === 'guard' || animType === 'fortress';
  const isSpec = animType?.startsWith('jpb_');
  return {
    maSkill: 9001,
    tenSkill: animType || 'Đòn đánh',
    loaiSkill: isDef ? 'DEFEND' : 'ATTACK',
    apCost: isSpec ? 4 : 0,
    attackPower: isDef ? 0 : isSpec ? 40 : 16,
    defensePower: isDef ? (animType === 'fortress' ? 28 : 16) : 0,
    xuyenGiap: isSpec ? 12 : 0,
    phanDon: 0,
    hoiMau: 0,
    isSpecial: Boolean(isSpec),
    isGambling: false,
    animType: animType || 'bite',
    moTa: ''
  };
}

function makeEmptyTeamSide(creature, overrides = {}) {
  return {
    action: overrides.action || 'DEFEND',
    skill: overrides.skill ?? null,
    votes: [],
    voted: 1,
    total: 1,
    reason: 'LAB',
    hpBefore: 100,
    hp: 100,
    damageToBoss: 0,
    blockedByBoss: 0,
    damageTaken: 0,
    counterTaken: 0,
    selfBacklash: 0,
    blocked: 0,
    healed: 0,
    knockedDownRecovered: false,
    diceResult: null,
    pierceAllArmor: false,
    crit: false,
    apSpent: 0,
    kills: 0,
    totalDamageDealt: 0,
    ap: 5,
    score: 1200,
    creature,
    ...overrides
  };
}

export default function ArenaLab() {
  const [creatures, setCreatures] = useState([]);
  const [board, setBoard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [cidA, setCidA] = useState(8);
  const [cidB, setCidB] = useState(246);
  const [bossTileIdx, setBossTileIdx] = useState(8);
  const [actorTeam, setActorTeam] = useState('A');

  const [slowMo, setSlowMo] = useState(false);
  const [showPhaseDebug, setShowPhaseDebug] = useState(true);
  const [muted, setMuted] = useState(() => Boolean(evolifeSfx.muted));
  const [autoMatchCreature, setAutoMatchCreature] = useState(true);
  const [isolateMove, setIsolateMove] = useState(true);

  const [activeScenario, setActiveScenario] = useState(null);
  const [battleResult, setBattleResult] = useState(null);
  const [bossHp, setBossHp] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isRunningQueue, setIsRunningQueue] = useState(false);
  const [queueProgress, setQueueProgress] = useState('');
  const [timingModalData, setTimingModalData] = useState(null);
  const [phaseLogModalData, setPhaseLogModalData] = useState(null);

  const roundSeqRef = useRef(0);
  const arenaWrapRef = useRef(null);
  const recorderRef = useRef(null);
  const recRafRef = useRef(0);
  const activeLabelRef = useRef('Sẵn sàng');
  const pendingTimerRef = useRef(null);
  const marchSyncTimerRef = useRef(null);
  const stopQueueRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [creRes, boardRes] = await Promise.all([
          fetch(`${API_BASE}/api/lan/creatures`),
          fetch(`${API_BASE}/api/lan/expedition-board`)
        ]);
        if (!creRes.ok || !boardRes.ok) {
          throw new Error('Không tải được danh sách sinh vật hoặc bàn cờ từ máy chủ cổng 5000.');
        }
        const creJson = await creRes.json();
        const boardJson = await boardRes.json();
        if (cancelled) return;

        const creList = Array.isArray(creJson) ? creJson : [];
        const boardList = (boardJson?.board || []).map((t) => ({
          ...t,
          currentHp: t.maxHp,
          defeatedBy: null
        }));

        setCreatures(creList);
        setBoard(boardList);
        if (creList.length > 0) {
          setCidA(creList[0].maDaiDien);
          setCidB(creList[2]?.maDaiDien || creList[1]?.maDaiDien || creList[0].maDaiDien);
        }
        if (boardList.length > 0) {
          setBossTileIdx(boardList[0].tileIndex);
          setBossHp(boardList[0].maxHp);
        }
      } catch (err) {
        if (!cancelled) setLoadError(err.message || 'Lỗi kết nối API');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const creatureA = useMemo(
    () => creatures.find((c) => Number(c.maDaiDien) === Number(cidA)) || creatures[0] || null,
    [creatures, cidA]
  );

  const creatureB = useMemo(
    () => creatures.find((c) => Number(c.maDaiDien) === Number(cidB)) || creatures[1] || creatures[0] || null,
    [creatures, cidB]
  );

  const selectedBossBase = useMemo(
    () => board.find((t) => Number(t.tileIndex) === Number(bossTileIdx)) || board[0] || null,
    [board, bossTileIdx]
  );

  useEffect(() => {
    if (selectedBossBase) {
      setBossHp(selectedBossBase.maxHp);
    }
  }, [selectedBossBase?.tileIndex, selectedBossBase?.maxHp]);

  const currentBoss = useMemo(() => {
    if (!selectedBossBase) return null;
    return {
      ...selectedBossBase,
      currentHp: bossHp ?? selectedBossBase.maxHp
    };
  }, [selectedBossBase, bossHp]);

  const toggleSound = () => {
    const next = evolifeSfx.toggleMuted();
    setMuted(next);
  };

  const buildPayloadForScenario = (scenario, overrideCreA = null, overrideCreB = null, overrideBoss = null) => {
    const creA = overrideCreA || creatureA;
    const creB = overrideCreB || creatureB;
    const boss = overrideBoss || currentBoss;
    if (!creA || !creB || !boss) return null;

    roundSeqRef.current += 1;
    const roundNumber = roundSeqRef.current;
    const primaryKey = actorTeam === 'B' ? 'B' : 'A';
    const secondaryKey = primaryKey === 'A' ? 'B' : 'A';
    const primaryCre = primaryKey === 'A' ? creA : creB;
    const secondaryCre = secondaryKey === 'A' ? creA : creB;

    const startBossHp =
      boss.currentHp != null && boss.currentHp > 0 ? boss.currentHp : boss.maxHp;
    const bossBefore = {
      ...boss,
      currentHp: startBossHp
    };

    let bossAction = isolateMove ? 'PASS' : 'NORMAL_STRIKE';
    let bossDefeated = false;
    let killWinner = null;
    let nextBoss = null;
    let hasSpecialOrGamble = false;

    let primarySide = makeEmptyTeamSide(primaryCre, { skill: null });
    let secondarySide = makeEmptyTeamSide(secondaryCre, {
      skill: isolateMove ? null : findSkillForAnimType(creatures, secondaryCre, 'guard'),
      action: 'DEFEND'
    });

    const sk = scenario.animType
      ? findSkillForAnimType(creatures, primaryCre, scenario.animType)
      : null;

    if (scenario.kind === 'team_atk') {
      const dmg = sk.attackPower || 18;
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'ATTACK',
        skill: sk,
        damageToBoss: dmg,
        apSpent: sk.apCost || 0
      });
    } else if (scenario.kind === 'team_def') {
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'DEFEND',
        skill: sk,
        blocked: 0,
        healed: sk.hoiMau || 0,
        apSpent: sk.apCost || 0
      });
    } else if (scenario.kind === 'dice') {
      hasSpecialOrGamble = true;
      const tier = scenario.tierCode || 1;
      const diceMap = {
        1: { dice: [1, 3, 5], attackPower: 14, pierceAllArmor: false, selfHeal: 0, selfBacklash: 8 },
        2: { dice: [4, 6, 3], attackPower: 32, pierceAllArmor: false, selfHeal: 0, selfBacklash: 0 },
        3: { dice: [6, 6, 4], attackPower: 56, pierceAllArmor: true, selfHeal: 14, selfBacklash: 0 }
      };
      const cfg = diceMap[tier];
      const diceResult = {
        dice: cfg.dice,
        apSpent: 4,
        attackPower: cfg.attackPower,
        pierceAllArmor: cfg.pierceAllArmor,
        selfHeal: cfg.selfHeal,
        selfBacklash: cfg.selfBacklash,
        tierCode: tier
      };
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'ATTACK',
        skill: { ...GAMBLE_SKILL_TEMPLATE },
        damageToBoss: cfg.attackPower,
        healed: cfg.selfHeal,
        selfBacklash: cfg.selfBacklash,
        damageTaken: cfg.selfBacklash,
        hp: Math.max(1, 100 - cfg.selfBacklash + cfg.selfHeal),
        pierceAllArmor: cfg.pierceAllArmor,
        crit: tier === 3,
        diceResult,
        apSpent: 4
      });
    } else if (scenario.kind === 'special') {
      hasSpecialOrGamble = true;
      const dmg = sk.attackPower || 40;
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'ATTACK',
        skill: { ...sk, isSpecial: true, animType: scenario.animType },
        damageToBoss: dmg,
        healed: sk.hoiMau || 0,
        apSpent: sk.apCost || 4
      });
    } else if (scenario.kind === 'boss_normal') {
      bossAction = 'NORMAL_STRIKE';
      const hitDmg = boss.baseAtk || 16;
      primarySide = makeEmptyTeamSide(primaryCre, {
        skill: null,
        damageTaken: hitDmg,
        hp: Math.max(10, 100 - hitDmg)
      });
      secondarySide = makeEmptyTeamSide(secondaryCre, {
        skill: null,
        damageTaken: hitDmg,
        hp: Math.max(10, 100 - hitDmg)
      });
    } else if (scenario.kind === 'boss_guard') {
      bossAction = 'FORTIFY_GUARD';
      primarySide = makeEmptyTeamSide(primaryCre, { skill: null });
      secondarySide = makeEmptyTeamSide(secondaryCre, { skill: null });
    } else if (scenario.kind === 'boss_special') {
      hasSpecialOrGamble = true;
      bossAction = 'BOSS_SPECIAL';
      const spDmgA = boss.specialAtk || 32;
      const spDmgB = Math.round(spDmgA * 0.75);
      primarySide = makeEmptyTeamSide(primaryCre, {
        skill: null,
        damageTaken: spDmgA,
        hp: Math.max(10, 100 - spDmgA)
      });
      secondarySide = makeEmptyTeamSide(secondaryCre, {
        skill: null,
        damageTaken: spDmgB,
        hp: Math.max(10, 100 - spDmgB)
      });
    } else if (scenario.kind === 'res_miss') {
      const biteSk = findSkillForAnimType(creatures, primaryCre, 'bite');
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'ATTACK',
        skill: biteSk,
        damageToBoss: 0,
        blockedByBoss: 0
      });
    } else if (scenario.kind === 'res_partial_block') {
      bossAction = 'FORTIFY_GUARD';
      const heavySk = findSkillForAnimType(creatures, primaryCre, 'heavy_bite');
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'ATTACK',
        skill: heavySk,
        damageToBoss: 14,
        blockedByBoss: 12,
        apSpent: 2
      });
      secondarySide = makeEmptyTeamSide(secondaryCre, { skill: null });
    } else if (scenario.kind === 'res_full_block') {
      bossAction = 'NORMAL_STRIKE';
      const guardSk = findSkillForAnimType(creatures, primaryCre, 'guard');
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'DEFEND',
        skill: guardSk,
        damageTaken: 0,
        blocked: boss.baseAtk || 18
      });
      secondarySide = makeEmptyTeamSide(secondaryCre, {
        action: 'DEFEND',
        skill: findSkillForAnimType(creatures, secondaryCre, 'guard'),
        damageTaken: 0,
        blocked: boss.baseAtk || 18
      });
    } else if (scenario.kind === 'res_crit') {
      const heavySk = findSkillForAnimType(creatures, primaryCre, 'heavy_bite');
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'ATTACK',
        skill: heavySk,
        damageToBoss: 48,
        pierceAllArmor: true,
        crit: true,
        apSpent: 2
      });
    } else if (scenario.kind === 'res_counter') {
      bossAction = 'FORTIFY_GUARD';
      const biteSk = findSkillForAnimType(creatures, primaryCre, 'bite');
      const counterDmg = Math.max(8, boss.counterDmg || 10);
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'ATTACK',
        skill: biteSk,
        damageToBoss: 10,
        blockedByBoss: 8,
        counterTaken: counterDmg,
        damageTaken: counterDmg,
        hp: 100 - counterDmg
      });
      secondarySide = makeEmptyTeamSide(secondaryCre, { skill: null });
    } else if (scenario.kind === 'res_heal') {
      const healSk = {
        ...findSkillForAnimType(creatures, primaryCre, 'fortress'),
        tenSkill: 'Sức Sống Nguyên Sinh',
        hoiMau: 22
      };
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'DEFEND',
        skill: healSk,
        hpBefore: 68,
        hp: 90,
        healed: 22,
        apSpent: 2
      });
    } else if (scenario.kind === 'res_stun') {
      hasSpecialOrGamble = true;
      bossAction = 'BOSS_SPECIAL';
      primarySide = makeEmptyTeamSide(primaryCre, {
        skill: null,
        hpBefore: 24,
        hp: 45,
        damageTaken: 34,
        knockedDownRecovered: true
      });
      secondarySide = makeEmptyTeamSide(secondaryCre, {
        skill: null,
        damageTaken: 18,
        hp: 82
      });
    } else if (scenario.kind === 'res_boss_defeat_march') {
      bossDefeated = true;
      killWinner = primaryKey;
      const curIdx = board.findIndex((t) => Number(t.tileIndex) === Number(boss.tileIndex));
      const nextIdx = curIdx >= 0 && curIdx + 1 < board.length ? curIdx + 1 : 0;
      const candNext = board[nextIdx];
      nextBoss = candNext ? { ...candNext, currentHp: candNext.maxHp } : null;

      const heavySk = findSkillForAnimType(creatures, primaryCre, 'heavy_bite');
      primarySide = makeEmptyTeamSide(primaryCre, {
        action: 'ATTACK',
        skill: heavySk,
        damageToBoss: Math.max(startBossHp, boss.maxHp),
        kills: 1,
        apSpent: 2
      });
      bossAction = 'PASS';
    }

    if (!isolateMove && bossAction === 'NORMAL_STRIKE' && scenario.kind.startsWith('team_')) {
      const hitDmg = boss.baseAtk || 14;
      const defP = primarySide.action === 'DEFEND' ? primarySide.skill?.defensePower || 16 : 0;
      const blkP = Math.min(hitDmg, defP);
      const netP = Math.max(0, hitDmg - defP);
      primarySide.blocked = blkP;
      primarySide.damageTaken = (primarySide.damageTaken || 0) + netP;
      primarySide.hp = Math.max(10, 100 - primarySide.damageTaken + (primarySide.healed || 0));

      const defS = secondarySide.skill?.defensePower || 16;
      secondarySide.blocked = Math.min(hitDmg, defS);
      secondarySide.damageTaken = Math.max(0, hitDmg - defS);
    }

    const durationSec = 7 + (hasSpecialOrGamble ? 1.2 : 0) + (bossDefeated ? 2.2 : 0);
    const totalDmgToBoss = (primarySide.damageToBoss || 0) + (secondarySide.damageToBoss || 0);
    const bossAfterHp = bossDefeated ? 0 : Math.max(0, bossBefore.currentHp - totalDmgToBoss);

    const teamA = primaryKey === 'A' ? primarySide : secondarySide;
    const teamB = primaryKey === 'B' ? primarySide : secondarySide;

    return {
      type: 'BATTLE_RESOLVED',
      roundNumber,
      totalRounds: 20,
      durationSec,
      finished: false,
      bossBefore,
      bossAfterHp,
      bossDecision: {
        action: bossAction,
        specialName: bossBefore.specialName,
        targetFocus: primaryKey,
        reasoning: `Arena Lab: ${scenario.label}`,
        iqLevel: bossBefore.iqLevel,
        aiTier: bossBefore.aiTier,
        predictions: {
          A: { pSpecial: 0.42 },
          B: { pSpecial: 0.31 }
        }
      },
      bossDefeated,
      killWinner,
      marchToNextBoss: Boolean(bossDefeated && nextBoss),
      nextBoss,
      expedition: {
        currentTileIdx: Math.max(0, (bossBefore.tileIndex || 1) - 1),
        totalTiles: board.length || 20,
        allCleared: false,
        currentBoss: nextBoss || { ...bossBefore, currentHp: bossAfterHp },
        board: board.map((t) => ({
          tileIndex: t.tileIndex,
          name: t.name,
          icon: t.icon,
          era: t.era,
          aiTier: t.aiTier,
          iqLevel: t.iqLevel,
          maxHp: t.maxHp,
          currentHp: t.tileIndex === bossBefore.tileIndex ? bossAfterHp : t.maxHp,
          defeatedBy: bossDefeated && t.tileIndex === bossBefore.tileIndex ? killWinner : null,
          isCurrent: nextBoss ? t.tileIndex === nextBoss.tileIndex : t.tileIndex === bossBefore.tileIndex
        }))
      },
      teamA,
      teamB
    };
  };

  const triggerScenario = (scenario, forceCanonical = false) => {
    if (!scenario || !creatures.length || !board.length) return;
    clearTimeout(pendingTimerRef.current);
    clearTimeout(marchSyncTimerRef.current);

    let nextCreA = creatureA;
    let nextCreB = creatureB;
    let switchedModel = false;

    if ((autoMatchCreature || forceCanonical) && scenario.canonicalCid) {
      const targetCre = creatures.find((c) => Number(c.maDaiDien) === Number(scenario.canonicalCid));
      if (targetCre) {
        if (actorTeam === 'B') {
          if (Number(cidB) !== Number(targetCre.maDaiDien)) {
            setCidB(targetCre.maDaiDien);
            nextCreB = targetCre;
            switchedModel = true;
          }
        } else if (Number(cidA) !== Number(targetCre.maDaiDien)) {
          setCidA(targetCre.maDaiDien);
          nextCreA = targetCre;
          switchedModel = true;
        }
      }
    }

    setActiveScenario(scenario.id);
    activeLabelRef.current = scenario.label;

    const baseBoss = selectedBossBase || currentBoss;
    const effectiveStartHp =
      bossHp != null && bossHp > 0 ? bossHp : baseBoss?.maxHp || 100;
    const bossSnapshot = baseBoss ? { ...baseBoss, currentHp: effectiveStartHp } : null;

    const fire = () => {
      const payload = buildPayloadForScenario(scenario, nextCreA, nextCreB, bossSnapshot);
      if (!payload) return;
      setBattleResult(payload);
      setBossHp(payload.bossAfterHp);

      if (payload.marchToNextBoss && payload.nextBoss) {
        const waitMs = Math.round(((payload.durationSec || 9.2) / (slowMo ? 0.25 : 1)) * 1000);
        marchSyncTimerRef.current = setTimeout(() => {
          setBossTileIdx(payload.nextBoss.tileIndex);
          setBossHp(payload.nextBoss.maxHp);
          setBattleResult(null);
        }, waitMs);
      }
    };

    if (switchedModel) {
      setBattleResult(null);
      pendingTimerRef.current = setTimeout(fire, 380);
    } else {
      fire();
    }
  };

  const startRecording = (downloadName = 'arena-lab-recording.webm') => {
    if (isRecording || !arenaWrapRef.current) return false;
    const webglCanvas = arenaWrapRef.current.querySelector('canvas');
    if (!webglCanvas || typeof MediaRecorder === 'undefined') return false;

    const recCanvas = document.createElement('canvas');
    recCanvas.width = 960;
    recCanvas.height = 540;
    const ctx2d = recCanvas.getContext('2d');

    const drawCompositeFrame = () => {
      const wrap = arenaWrapRef.current;
      if (!wrap) return;
      const glCanvas = wrap.querySelector('canvas');
      ctx2d.fillStyle = '#070b14';
      ctx2d.fillRect(0, 0, recCanvas.width, recCanvas.height);

      if (glCanvas && glCanvas.width > 0 && glCanvas.height > 0) {
        ctx2d.drawImage(glCanvas, 0, 0, recCanvas.width, recCanvas.height);
      }

      const wrapRect = wrap.getBoundingClientRect();
      const scaleX = wrapRect.width > 0 ? recCanvas.width / wrapRect.width : 1;
      const scaleY = wrapRect.height > 0 ? recCanvas.height / wrapRect.height : 1;

      const phaseEl = wrap.querySelector('[data-arena-phase]');
      const phaseTxt = phaseEl ? phaseEl.textContent.trim() : `${slowMo ? '0.25×' : '1×'}`;
      const hudText = `Arena Lab · ${activeLabelRef.current}   |   ${phaseTxt}`;

      ctx2d.save();
      ctx2d.font = '600 14px ui-monospace, SFMono-Regular, Consolas, monospace';
      const padX = 12;
      const boxW = Math.min(recCanvas.width - 24, ctx2d.measureText(hudText).width + padX * 2);
      ctx2d.fillStyle = 'rgba(8, 13, 26, 0.82)';
      ctx2d.strokeStyle = 'rgba(34, 211, 238, 0.55)';
      ctx2d.lineWidth = 1;
      ctx2d.beginPath();
      ctx2d.roundRect(12, 12, boxW, 30, 8);
      ctx2d.fill();
      ctx2d.stroke();
      ctx2d.fillStyle = '#e0f2fe';
      ctx2d.textBaseline = 'middle';
      ctx2d.fillText(hudText, 12 + padX, 27);

      const overlayNodes = wrap.querySelectorAll(
        '[data-arena-popup], [data-arena-special], [data-arena-march], [data-arena-dice]'
      );
      overlayNodes.forEach((node) => {
        const r = node.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const cx = (r.left - wrapRect.left + r.width / 2) * scaleX;
        const cy = (r.top - wrapRect.top + r.height / 2) * scaleY;
        const lines = node.innerText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
        if (!lines.length) return;

        ctx2d.font = '700 16px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx2d.textAlign = 'center';
        lines.forEach((line, idx) => {
          const ly = cy + (idx - (lines.length - 1) / 2) * 20;
          ctx2d.fillStyle = 'rgba(0, 0, 0, 0.72)';
          ctx2d.fillText(line, cx + 1.5, ly + 1.5);
          ctx2d.fillStyle = idx === 0 ? '#f8fafc' : '#cbd5e1';
          ctx2d.fillText(line, cx, ly);
        });
      });
      ctx2d.restore();

      recRafRef.current = requestAnimationFrame(drawCompositeFrame);
    };

    drawCompositeFrame();

    const stream = recCanvas.captureStream(30);
    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const rec = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 2200000 } : undefined);
    const chunks = [];

    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    rec.onstop = () => {
      cancelAnimationFrame(recRafRef.current);
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      if (typeof window !== 'undefined' && window.__arenaLab) {
        window.__arenaLab.lastDownloadName = downloadName;
        window.__arenaLab.lastRecordingDoneAt = Date.now();
      }
    };

    rec.start(200);
    recorderRef.current = rec;
    setIsRecording(true);
    return true;
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    recorderRef.current = null;
    setIsRecording(false);
  };

  const estimateStepWaitMs = (scenario, useSlow) => {
    let baseMs = 1550;
    if (scenario.kind === 'team_def' || scenario.kind === 'boss_guard' || scenario.kind === 'res_heal') {
      baseMs = 1050;
    } else if (scenario.kind === 'dice') {
      baseMs = 2150;
    } else if (scenario.kind === 'special') {
      baseMs = 2200;
    } else if (scenario.kind === 'boss_special' || scenario.kind === 'res_stun') {
      baseMs = 1950;
    } else if (scenario.kind === 'res_boss_defeat_march') {
      baseMs = 3450;
    }
    return Math.round(baseMs / (useSlow ? 0.25 : 1));
  };

  const runAutomatedSequence = async (
    scenarioIds,
    { record = true, filename = 'arena-lab-showcase.webm', forceCanonical = true } = {}
  ) => {
    if (isRunningQueue || !creatures.length || !board.length) return;
    stopQueueRef.current = false;
    setIsRunningQueue(true);

    const list = scenarioIds
      .map((id) => ALL_SCENARIOS.find((s) => s.id === id))
      .filter(Boolean);

    if (record) {
      startRecording(filename);
      await new Promise((r) => setTimeout(r, 250));
    }

    for (let i = 0; i < list.length; i++) {
      if (stopQueueRef.current) break;
      const sc = list[i];
      setQueueProgress(`${i + 1}/${list.length}: ${sc.label}`);
      triggerScenario(sc, forceCanonical);
      const waitMs = estimateStepWaitMs(sc, slowMo) + (forceCanonical && sc.canonicalCid ? 400 : 80);
      await new Promise((r) => setTimeout(r, waitMs));
    }

    setQueueProgress('');
    setIsRunningQueue(false);
    if (record) {
      await new Promise((r) => setTimeout(r, 300));
      stopRecording();
    }
  };

  useEffect(() => {
    return () => {
      clearTimeout(pendingTimerRef.current);
      clearTimeout(marchSyncTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.__arenaLab = {
      ready: Boolean(!loading && creatures.length && board.length),
      scenarios: ALL_SCENARIOS.map((s) => s.id),
      setSlowMo,
      setAutoMatchCreature,
      setIsolateMove,
      setBossTile: (tileIdx) => {
        clearTimeout(pendingTimerRef.current);
        clearTimeout(marchSyncTimerRef.current);
        setBattleResult(null);
        const found = board.find((t) => Number(t.tileIndex) === Number(tileIdx));
        setBossTileIdx(Number(tileIdx));
        if (found) setBossHp(found.maxHp);
      },
      setCreaturesPair: (nextA, nextB) => {
        clearTimeout(pendingTimerRef.current);
        setBattleResult(null);
        if (nextA) setCidA(Number(nextA));
        if (nextB) setCidB(Number(nextB));
      },
      buildPayloadById: (id) => {
        const sc = ALL_SCENARIOS.find((s) => s.id === id);
        if (!sc) return null;
        const targetCre = sc.canonicalCid
          ? creatures.find((c) => Number(c.maDaiDien) === Number(sc.canonicalCid)) || creatureA
          : creatureA;
        return buildPayloadForScenario(sc, targetCre, creatureB, {
          ...(selectedBossBase || currentBoss),
          currentHp: (selectedBossBase || currentBoss)?.maxHp || 64
        });
      },
      printAllTimings: () => {
        if (!window.__arenaDebug?.measureScenarios) return [];
        const items = ALL_SCENARIOS.map((sc) => {
          const targetCre = sc.canonicalCid
            ? creatures.find((c) => Number(c.maDaiDien) === Number(sc.canonicalCid)) || creatureA
            : creatureA;
          const payload = buildPayloadForScenario(sc, targetCre, creatureB, {
            ...(selectedBossBase || currentBoss),
            currentHp: (selectedBossBase || currentBoss)?.maxHp || 64
          });
          return { id: sc.id, label: sc.label, payload };
        });
        return window.__arenaDebug.measureScenarios(items);
      },
      triggerById: (id, forceCanonical = false) => {
        const sc = ALL_SCENARIOS.find((s) => s.id === id);
        if (sc) triggerScenario(sc, forceCanonical);
      },
      getPhaseLog: () => window.__arenaDebug?.getPhaseLog?.() || [],
      clearPhaseLog: () => window.__arenaDebug?.clearPhaseLog?.() || [],
      recordAllBaseline: (filename = 'arena-lab-baseline-all.webm') =>
        runAutomatedSequence(
          ALL_SCENARIOS.map((s) => s.id),
          { record: true, filename, forceCanonical: true }
        ),
      recordCustomSequence: (ids, filename = 'arena-lab-sequence.webm', forceCanonical = true) =>
        runAutomatedSequence(ids, { record: true, filename, forceCanonical }),
      isRunningQueue,
      isRecording,
      lastDownloadName: window.__arenaLab?.lastDownloadName || null,
      lastRecordingDoneAt: window.__arenaLab?.lastRecordingDoneAt || 0
    };
  });

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[#080d1a] text-slate-100 flex items-center justify-center font-exo text-sm">
        Đang tải danh sách sinh vật và bàn cờ Arena Lab...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="fixed inset-0 bg-[#080d1a] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#11192c] border border-red-500/60 rounded-2xl p-5 space-y-3">
          <h1 className="font-orbitron font-bold text-base text-red-400">Không mở được Arena Lab</h1>
          <p className="font-exo text-sm text-slate-300">{loadError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-[#080d1a] text-slate-100 flex flex-col overflow-hidden">
      {/* Thanh đầu trang gọn cho 1366x768 */}
      <header className="px-4 py-2 bg-slate-950/90 border-b border-cyan-500/30 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="font-orbitron font-bold text-sm text-cyan-300">
            Arena Lab · Kiểm thử đòn đánh 3D (DEV)
          </h1>
          <span className="font-exo text-xs text-slate-400">
            {queueProgress ? `Đang chạy ${queueProgress}` : `Đòn gần nhất: ${activeLabelRef.current}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSlowMo((v) => !v)}
            className={`px-3 py-1 rounded-lg border text-xs font-exo font-semibold transition-colors ${
              slowMo
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            Tốc độ: {slowMo ? '0.25×' : '1×'}
          </button>

          <button
            type="button"
            onClick={() => setShowPhaseDebug((v) => !v)}
            className={`px-3 py-1 rounded-lg border text-xs font-exo font-semibold transition-colors ${
              showPhaseDebug
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            Pha ở góc: {showPhaseDebug ? 'Bật' : 'Tắt'}
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className={`px-3 py-1 rounded-lg border text-xs font-exo font-semibold transition-colors ${
              !muted
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
            }`}
          >
            Âm thanh: {muted ? 'Tắt' : 'Bật'}
          </button>

          <button
            type="button"
            onClick={() => {
              const rows = window.__arenaLab?.printAllTimings?.() || [];
              const diag = window.__arenaDebug?.getDiagnostics?.() || null;
              setTimingModalData({ rows, diag });
            }}
            className="px-3 py-1 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400 text-xs font-exo font-semibold text-slate-200 transition-colors"
          >
            Bảng thời gian
          </button>

          <button
            type="button"
            onClick={() => {
              const log = window.__arenaLab?.getPhaseLog?.() || [];
              setPhaseLogModalData(log);
            }}
            className="px-3 py-1 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400 text-xs font-exo font-semibold text-slate-200 transition-colors"
          >
            Nhật ký pha
          </button>

          <button
            type="button"
            onClick={() =>
              isRecording ? stopRecording() : startRecording(`arena-lab-${slowMo ? '025x' : '1x'}.webm`)
            }
            className={`px-3 py-1 rounded-lg border text-xs font-exo font-semibold transition-colors ${
              isRecording
                ? 'bg-red-500/25 border-red-400 text-red-200'
                : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400'
            }`}
          >
            {isRecording ? 'Dừng quay (.webm)' : 'Quay video (.webm)'}
          </button>

          <button
            type="button"
            disabled={isRunningQueue}
            onClick={() =>
              runAutomatedSequence(
                ALL_SCENARIOS.map((s) => s.id),
                { record: true, filename: 'arena-lab-baseline-all.webm', forceCanonical: true }
              )
            }
            className="px-3.5 py-1 rounded-lg bg-neonCyan hover:bg-white disabled:opacity-45 text-slate-950 font-exo font-bold text-xs transition-colors"
          >
            Quay toàn bộ 29 kịch bản
          </button>
        </div>
      </header>

      {/* Khung chính 2 cột vừa trọn 1366x768 */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 p-3">
        {/* Cột trái: Đấu trường 3D */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2">
          <div ref={arenaWrapRef} className="flex-1 min-h-[320px]">
            <LanBattleArena3D
              creatureA={creatureA}
              creatureB={creatureB}
              currentBoss={currentBoss}
              battleResult={battleResult}
              aiOverlay={
                currentBoss
                  ? {
                      badge: `IQ ${currentBoss.iqLevel}% · ${currentBoss.aiTier}`,
                      text: `${currentBoss.stageLabel} — Chế độ thử nghiệm Arena Lab`
                    }
                  : null
              }
              heightClass="h-full"
              timeScale={slowMo ? 0.25 : 1}
              showPhaseDebug={showPhaseDebug}
            />
          </div>

          {/* Hàng chọn nhanh Phe A, Phe B, Boss */}
          <div className="bg-[#11192c] border border-slate-800 rounded-xl p-2.5 grid grid-cols-1 md:grid-cols-4 gap-2 items-end shrink-0">
            <div>
              <label className="block text-[11px] font-exo text-red-300 mb-1">Phe A (trái)</label>
              <select
                value={cidA}
                onChange={(e) => {
                  setBattleResult(null);
                  setCidA(Number(e.target.value));
                }}
                className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-exo text-white outline-none focus:border-cyan-400"
              >
                {creatures.map((c) => (
                  <option key={c.maDaiDien} value={c.maDaiDien}>
                    {c.tenDaiDien} ({c.archetype})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-exo text-blue-300 mb-1">Phe B (phải)</label>
              <select
                value={cidB}
                onChange={(e) => {
                  setBattleResult(null);
                  setCidB(Number(e.target.value));
                }}
                className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-exo text-white outline-none focus:border-cyan-400"
              >
                {creatures.map((c) => (
                  <option key={c.maDaiDien} value={c.maDaiDien}>
                    {c.tenDaiDien} ({c.archetype})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-exo text-amber-300">Boss (20 ô bàn cờ)</label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setBattleResult(null);
                      setBossTileIdx(1);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-exo text-slate-200"
                  >
                    Ô 1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBattleResult(null);
                      setBossTileIdx(20);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-exo text-slate-200"
                  >
                    Ô 20
                  </button>
                </div>
              </div>
              <select
                value={bossTileIdx}
                onChange={(e) => {
                  setBattleResult(null);
                  setBossTileIdx(Number(e.target.value));
                }}
                className="w-full bg-[#090e1a] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-exo text-white outline-none focus:border-cyan-400"
              >
                {board.map((b) => (
                  <option key={b.tileIndex} value={b.tileIndex}>
                    Ô {b.tileIndex}: {b.name} ({b.archetype})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActorTeam('A')}
                  className={`flex-1 py-1 rounded border text-[11px] font-exo font-semibold ${
                    actorTeam === 'A'
                      ? 'bg-red-500/20 border-red-400 text-red-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  Phe A đánh
                </button>
                <button
                  type="button"
                  onClick={() => setActorTeam('B')}
                  className={`flex-1 py-1 rounded border text-[11px] font-exo font-semibold ${
                    actorTeam === 'B'
                      ? 'bg-blue-500/20 border-blue-400 text-blue-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  Phe B đánh
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearTimeout(pendingTimerRef.current);
                  clearTimeout(marchSyncTimerRef.current);
                  setBattleResult(null);
                  if (selectedBossBase) setBossHp(selectedBossBase.maxHp);
                }}
                className="w-full py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-exo text-slate-200"
              >
                Đặt lại tư thế
              </button>
            </div>
          </div>
        </div>

        {/* Cột phải: 29 nút kịch bản */}
        <aside className="w-full lg:w-[390px] shrink-0 min-h-0 bg-[#11192c] border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800 shrink-0">
            <label className="flex items-center gap-1.5 text-xs font-exo text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoMatchCreature}
                onChange={(e) => setAutoMatchCreature(e.target.checked)}
                className="accent-cyan-400"
              />
              <span>Tự đổi loài đúng chiêu</span>
            </label>

            <label className="flex items-center gap-1.5 text-xs font-exo text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isolateMove}
                onChange={(e) => setIsolateMove(e.target.checked)}
                className="accent-cyan-400"
              />
              <span>Cô lập đòn đang chọn</span>
            </label>
          </div>

          {/* Thanh nhảy nhanh tới đúng pha để kiểm tra tư thế xương & hit-stop */}
          <div className="flex flex-wrap items-center gap-1 pb-2 border-b border-slate-800 shrink-0">
            <span className="text-[11px] font-exo text-slate-400 mr-1">Dừng ở pha:</span>
            {[
              { phase: 'dice_lock', u: 0.5, label: 'dice_lock' },
              { phase: 'charge', u: 0.72, label: 'charge' },
              { phase: 'approach', u: 0.55, label: 'approach' },
              { phase: 'windup', u: 0.92, label: 'windup' },
              { phase: 'peak', u: 0.52, label: 'peak' },
              { phase: 'strike', u: 0.85, label: 'strike' },
              { phase: 'contact', u: 0, label: 'contact' },
              { phase: 'contact_2', u: 0, label: 'contact_2' },
              { phase: 'recoil', u: 0.45, label: 'recoil' },
              { phase: 'boss_fall', u: 0.12, label: 'boss_fall' },
              { phase: 'march_start', u: 0.65, label: 'march_start' }
            ].map((p) => (
              <button
                key={p.phase}
                type="button"
                onClick={() => window.__arenaDebug?.seekToPhase?.(p.phase, p.u)}
                className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-mono text-cyan-200"
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => window.__arenaDebug?.setPaused?.(false)}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-exo text-slate-200"
            >
              Chạy tiếp
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
            {SCENARIO_GROUPS.map((grp) => (
              <section key={grp.groupTitle} className="space-y-1.5">
                <h2 className="font-exo font-bold text-xs text-cyan-300">
                  {grp.groupTitle}
                </h2>
                <div className="grid grid-cols-2 gap-1.5">
                  {grp.items.map((item) => {
                    const active = activeScenario === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => triggerScenario(item, false)}
                        className={`px-2.5 py-1.5 rounded-lg border text-left text-xs font-exo transition-colors ${
                          active
                            ? 'bg-cyan-500/20 border-cyan-400 text-white font-semibold'
                            : 'bg-[#090e1a] border-slate-800 text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </aside>
      </div>
      {/* Hộp xem Nhật ký onPhase ({ t, phase, info }) của kịch bản vừa chạy */}
      {phaseLogModalData && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[88vh] bg-[#11192c] border border-cyan-500/40 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <h2 className="font-orbitron font-bold text-sm text-cyan-300">
                Nhật ký onPhase — {activeLabelRef.current} ({phaseLogModalData.length} sự kiện)
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    window.__arenaLab?.clearPhaseLog?.();
                    setPhaseLogModalData([]);
                  }}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-exo text-slate-200"
                >
                  Xoá nhật ký
                </button>
                <button
                  type="button"
                  onClick={() => setPhaseLogModalData(null)}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-exo text-slate-200"
                >
                  Đóng
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto rounded-xl bg-[#090e1a] border border-slate-800 p-3">
              <pre data-arena-phase-log="1" className="font-mono text-xs text-slate-200 whitespace-pre-wrap">
                {JSON.stringify(phaseLogModalData, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Hộp xem Bảng thời gian console & Chẩn đoán xương */}
      {timingModalData && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[88vh] bg-[#11192c] border border-cyan-500/40 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between shrink-0">
              <h2 className="font-orbitron font-bold text-sm text-cyan-300">
                Bảng thời lượng 29 kịch bản ({isolateMove ? 'Cô lập đòn' : 'Đủ cả hiệp A + B + Boss'})
              </h2>
              <button
                type="button"
                onClick={() => setTimingModalData(null)}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-exo text-slate-200"
              >
                Đóng
              </button>
            </div>

            {timingModalData.diag && (
              <div
                data-arena-diag="1"
                className="p-2.5 rounded-xl bg-[#090e1a] border border-slate-800 font-mono text-xs text-slate-300 space-y-1 shrink-0"
              >
                <div>
                  Slot A: jaw={timingModalData.diag.slotA.jawBone} | head={timingModalData.diag.slotA.headBone} | clip={timingModalData.diag.slotA.clip} | r={timingModalData.diag.slotA.radius}
                </div>
                <div>
                  Slot B: jaw={timingModalData.diag.slotB.jawBone} | head={timingModalData.diag.slotB.headBone} | clip={timingModalData.diag.slotB.clip} | r={timingModalData.diag.slotB.radius}
                </div>
                <div>
                  Slot BOSS: jaw={timingModalData.diag.slotBoss.jawBone} | head={timingModalData.diag.slotBoss.headBone} | clip={timingModalData.diag.slotBoss.clip} | r={timingModalData.diag.slotBoss.radius} | presenceMult=×{timingModalData.diag.slotBoss.presenceMult}
                </div>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto">
              <table data-arena-timing-table="1" className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-700 text-cyan-300">
                    <th className="py-1.5 pr-2">Kịch bản</th>
                    <th className="py-1.5 px-2">Hành động</th>
                    <th className="py-1.5 px-2">Gốc (s)</th>
                    <th className="py-1.5 px-2">Thực chạy (s)</th>
                    <th className="py-1.5 px-2">Trần (dur−0.5s)</th>
                    <th className="py-1.5 px-2">durationSec</th>
                    <th className="py-1.5 pl-2">Đạt</th>
                  </tr>
                </thead>
                <tbody>
                  {timingModalData.rows.map((r) => (
                    <tr key={r.id} className="border-b border-slate-800/70 text-slate-200">
                      <td className="py-1 pr-2">{r.scenario}</td>
                      <td className="py-1 px-2">{r.actions}</td>
                      <td className="py-1 px-2">{r.rawSec}</td>
                      <td className="py-1 px-2 font-bold text-white">{r.finalSec}</td>
                      <td className="py-1 px-2 text-amber-300">{r.budgetSec}</td>
                      <td className="py-1 px-2">{r.durationSec}</td>
                      <td className="py-1 pl-2 text-emerald-300">{r.ok ? 'OK' : 'VƯỢT'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
