// ============================================================================
// frontend/src/components/LanBattleArena3D.jsx
// ĐẤU TRƯỜNG 3D VIỄN CHINH BÀN CỜ 20 QUÁI THÚ A.I (Góc nhìn thứ ba từ sau lưng)
// ----------------------------------------------------------------------------
// P2 + P2b (Bước 2):
// - Camera sau lưng (~76° HFOV, chúc xuống ~20°), sàn + đèn + bóng đổ bám đội hình.
// - Hệ số hiện diện riêng cho slot BOSS trong đấu trường (BOSS_ARENA_PRESENCE_MULT)
//   để Boss ở khoảng cách gấp đôi vẫn lớn hơn một chiến thần cùng kích thước thật.
// - Hàng đợi hành động + timeline các pha chạy hoàn toàn trong animate() (0 setTimeout),
//   hỗ trợ hit-stop, nén ngân sách thời gian <= durationSec - 0.5s và timeScale (1x / 0.25x).
// - findPoseBones ưu tiên xương hàm dưới (Jaw.Lower_08 trên T-rex PS1, bỏ upper/end/target);
//   độ lệch xương áp bằng quaternion phụ sau mixer.update, không cộng dồn qua các frame.
// - Đứng yên chạy clip "idle" (hoặc dừng clip + thở nhẹ nếu thiếu idle), di chuyển chạy "walk"
//   chuyển bằng crossFadeTo 0.2s.
// - Dùng chung geometry cho từng loại hiệu ứng và dispose material khi xoá / khi ngắt lượt.
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { evolifeSfx } from '../utils/evolifeSoundEngine';
import { creaturesData } from '../data/creatures';
import {
  BOSS_SCALE_MULT,
  computeArenaTargetLength,
  normalizeAndOrientCreatureModel
} from '../utils/creature3dSizing';

// Tra cứu size.length_m và size.height_m từ catalog để tính sizeClass theo mục 5.4 của docs/sound-design.md
const CATALOG_SIZE_BY_ID = new Map();
for (const group of creaturesData) {
  for (const cre of group.creatures || []) {
    if (cre && cre.id != null) {
      CATALOG_SIZE_BY_ID.set(Number(cre.id), cre.size || null);
    }
  }
}

function computeSizeClassFromDimensions(lengthM = 0, heightM = 0) {
  const eff = Math.max(Number(lengthM) || 0, (Number(heightM) || 0) * 2);
  if (eff < 0.5) return 'tiny';
  if (eff <= 2) return 'small';
  if (eff <= 6) return 'medium';
  if (eff <= 16) return 'large';
  return 'colossal';
}

function resolveCreatureSizeClass(creatureId, fallbackLengthM = 5) {
  const catSize = creatureId != null ? CATALOG_SIZE_BY_ID.get(Number(creatureId)) : null;
  if (catSize && (catSize.length_m != null || catSize.height_m != null)) {
    return computeSizeClassFromDimensions(catSize.length_m, catSize.height_m);
  }
  return computeSizeClassFromDimensions(fallbackLengthM, 0);
}

const TILE_LEN = 1.6;
const MARCH_STEPS = 4;
const BOSS_DIST = TILE_LEN * MARCH_STEPS; // 6.4 đơn vị
const ROAD_WIDTH = 5.8;
const FENCE_X = 3.85;
const TILE_POOL_COUNT = 32;
const FENCE_STEP = 2.4;
const FENCE_POOL_COUNT = 26;

// Hệ số hiện diện chỉ trong đấu trường cho slot BOSS (khoảng x1.5–1.8 so với scale boss cũ)
// để bù phối cảnh đứng xa gấp đôi 2 chiến thần (13.65 vs 7.73 đơn vị tới camera).
const BOSS_ARENA_PRESENCE_MULT = 1.65;
const EFFECTIVE_BOSS_ARENA_MULT = BOSS_SCALE_MULT * BOSS_ARENA_PRESENCE_MULT;

const TARGET_HFOV_DEG = 76;
const ROLL_RAD = THREE.MathUtils.degToRad(6);
const PITCH_RAD = THREE.MathUtils.degToRad(5);

// Bản đồ vị trí chấm đen trên lưới 3x3 (0..8) cho xúc xắc vẽ bằng CSS (mục 8: bỏ ký tự Unicode xúc xắc và emoji)
const DICE_PIP_CELLS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

const DieFaceCSS = ({ value = 1, rolling = false, idx = 0 }) => {
  const safeVal = ((Math.max(1, Number(value) || 1) - 1) % 6) + 1;
  const activeCells = DICE_PIP_CELLS[safeVal] || DICE_PIP_CELLS[1];
  const tiltDeg = rolling ? (idx % 2 === 0 ? -7 : 7) : 0;
  return (
    <div
      style={{ transform: tiltDeg ? `rotate(${tiltDeg}deg)` : undefined }}
      className="w-7 h-7 rounded-[5px] bg-[#e7e5e4] p-[4px] grid grid-cols-3 grid-rows-3 place-items-center shadow-sm transition-transform duration-75"
    >
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((cell) => (
        <span
          key={cell}
          className={`w-[5px] h-[5px] rounded-full ${
            activeCells.includes(cell) ? 'bg-[#1c1917]' : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
};

const ARENA_COLORS = {
  A: '#ef4444',
  B: '#3b82f6',
  BOSS: '#f59e0b',
  NEUTRAL: '#e7e5e4',
  DUST: '#a8a29e',
  DUST_DARK: '#78716c',
  HEAL: '#4ade80',
  WATER: '#94a3b8' // Giọt nước màu xám xanh nhạt cho Spino & Marine Special (mục 4)
};

// Phụ đề bình luận viên A.I (P6): thời gian hiện, thời gian chờ dự phòng, màu viền theo không khí
const COMMENTARY_SHOW_MS = 5000;
const COMMENTARY_FALLBACK_MS = 6000;
const commentaryBorderHex = (c) => {
  if (!c) return ARENA_COLORS.BOSS;
  if (c.mood === 'hype') return c.leader === 'B' ? ARENA_COLORS.B : c.leader === 'A' ? ARENA_COLORS.A : ARENA_COLORS.BOSS;
  if (c.mood === 'funny') return '#9ca3af';
  return ARENA_COLORS.BOSS; // tense
};

// Đường cong chuyển động (combat-feel mục 2)
const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeInQuad = (t) => t * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

function lerpYaw(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function computeVerticalFovDeg(aspect) {
  const safeAspect = Math.max(0.65, aspect || 1.77);
  const hRad = THREE.MathUtils.degToRad(TARGET_HFOV_DEG);
  const vRad = 2 * Math.atan(Math.tan(hRad / 2) / safeAspect);
  return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vRad), 15, 52);
}

// Ưu tiên xương hàm dưới: tên có "lower" + "jaw", hoặc đúng "jaw"; bỏ "upper", "_end", "target".
// Trên T-rex PS1 chọn đúng Jaw.Lower_08 (không lấy Jaw.Upper_07 hay Jaw.Lower_end_046).
function findPoseBones(rootObj) {
  const map = { jaw: null, head: null, neck: null, chest: null };
  let exactJaw = null;
  let fallbackJaw = null;

  rootObj.traverse((node) => {
    if (!node.isBone) return;
    const raw = node.name || '';
    const n = raw.toLowerCase();

    if (/(?:_end\b|\.end\b|\bend\b|target)/i.test(n)) return;

    if (n.includes('jaw') && !n.includes('upper')) {
      if (!map.jaw && n.includes('lower')) {
        map.jaw = node;
      } else if (!exactJaw && (n === 'jaw' || /^jaw[_.\d]*$/.test(n))) {
        exactJaw = node;
      } else if (!fallbackJaw) {
        fallbackJaw = node;
      }
      return;
    }

    if (!map.head && n.includes('head') && !n.includes('jaw')) {
      map.head = node;
    } else if (!map.neck && n.includes('neck')) {
      map.neck = node;
    } else if (!map.chest && (n.includes('chest') || n.includes('torso') || n.includes('core1'))) {
      map.chest = node;
    }
  });

  if (!map.jaw) {
    map.jaw = exactJaw || fallbackJaw || null;
  }
  return map;
}

// Chọn clip walk và idle (không bao giờ lấy nhầm clip walk làm idle)
function pickWalkAndIdleClips(animations = []) {
  if (!animations.length) return { walkClip: null, idleClip: null, hasTrueIdle: false };

  const walkClip =
    animations.find((a) => a.name.toLowerCase().includes('walkcycle')) ||
    animations.find((a) => {
      const n = a.name.toLowerCase();
      return n.includes('walk') && !n.includes('roar');
    }) ||
    animations.find((a) => a.name.toLowerCase().includes('walk')) ||
    null;

  const trueIdle = animations.find((a) => a.name.toLowerCase().includes('idle')) || null;
  const poseIdle =
    trueIdle ||
    animations.find((a) => {
      const n = a.name.toLowerCase();
      return !n.includes('walk') && /static|pose|stand|rest/i.test(n);
    }) ||
    null;

  return {
    walkClip,
    idleClip: poseIdle,
    hasTrueIdle: Boolean(trueIdle)
  };
}

function inferBossNormalAnimType(bossInfo) {
  const arch = (bossInfo?.archetype || 'theropod').toLowerCase();
  const len = Number(bossInfo?.lengthM) || 5;
  if (arch === 'theropod') return len >= 6 ? 'heavy_bite' : 'bite';
  if (arch === 'spinosaurus' || arch === 'raptor') return 'claw';
  if (arch === 'ceratopsian' || arch === 'mammoth') return 'ram';
  if (arch === 'stegosaur') return 'tail';
  if (arch === 'sauropod') return 'stomp';
  return 'bite';
}

function inferBossSpecialAnimType(bossInfo) {
  const arch = (bossInfo?.archetype || 'theropod').toLowerCase();
  if (arch === 'spinosaurus' || arch === 'sprawler') return 'jpb_spino_special';
  if (arch === 'ceratopsian' || arch === 'mammoth') return 'jpb_horn_special';
  if (arch === 'raptor') return 'jpb_raptor_special';
  if (arch === 'stegosaur') return 'jpb_tail_special';
  if (arch === 'sauropod') return 'jpb_stomp_special';
  if (arch === 'marine') return 'jpb_marine_special';
  return 'jpb_theropod_special';
}

function formatSpecialPillText(actorLabel, skillName) {
  const cleanSkill = String(skillName || 'Tuyệt kỹ')
    .replace(/\s*\(special\)\s*$/i, '')
    .trim();
  const raw = `${actorLabel} · ${cleanSkill}`.trim();
  if (raw.length <= 32) return raw;
  return `${raw.slice(0, 31).trimEnd()}…`;
}

function formatMarchPillText(nextBoss) {
  const tileIdx = nextBoss?.tileIndex || 1;
  const rawName = String(nextBoss?.name || 'Quái thú')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .trim();
  const words = rawName.split(/\s+/).filter(Boolean);
  const isAsciiWord = (w) => /^[A-Za-z0-9-]+$/.test(w);

  let shortSpecies = rawName;
  if (words.length >= 2) {
    const first = words[0];
    const last = words[words.length - 1];
    const secondLast = words[words.length - 2];
    if (isAsciiWord(first) && first.length >= 7) {
      shortSpecies = first;
    } else if (isAsciiWord(secondLast) && isAsciiWord(last) && secondLast.length >= 4 && last.length >= 4) {
      shortSpecies = `${secondLast} ${last}`;
    } else if (isAsciiWord(last) && last.length >= 6) {
      shortSpecies = last;
    } else if (words.length > 3) {
      shortSpecies = words.slice(-3).join(' ');
    }
  }

  const text = `Tiến tới ô ${tileIdx} · ${shortSpecies}`;
  if (text.length <= 32) return text;
  return `${text.slice(0, 31).trimEnd()}…`;
}

function formatDiceResultSummary(diceArr = [], tierCode = 1) {
  const sum = (diceArr || []).reduce((acc, n) => acc + (Number(n) || 0), 0);
  const tierLabel = tierCode >= 3 ? 'Chí mạng' : tierCode === 2 ? 'Mạnh' : 'Yếu';
  return `Tổng ${sum} · ${tierLabel}`;
}

function disposeObjectMaterials(root) {
  if (!root) return;
  root.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    if (Array.isArray(child.material)) {
      child.material.forEach((m) => m && m.dispose && m.dispose());
    } else if (child.material.dispose) {
      child.material.dispose();
    }
  });
}

// ============================================================================
// Ô "BỘ NÃO A.I" (P5): thanh dự đoán nước đi của 2 phe, boss chọn gì và vì sao,
// đoán đúng/sai, thưởng/phạt. Không emoji, không màu tím (mục 1.8 & 8).
// ============================================================================
const AI_MOVE_ORDER = ['SPECIAL', 'ATTACK', 'DEFEND', 'GAMBLE'];
const AI_MOVE_STYLE = {
  SPECIAL: { label: 'Tuyệt kỹ', color: '#f59e0b' },
  ATTACK: { label: 'Đánh', color: '#fb7185' },
  DEFEND: { label: 'Thủ', color: '#38bdf8' },
  GAMBLE: { label: 'Xúc xắc', color: '#34d399' }
};
const AI_TEAM_COLOR = { A: '#ff6b6b', B: '#5271ff' };
const AI_NUM = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

function AiPredictionRow({ row }) {
  const probs = row.probs || {};
  const total = AI_MOVE_ORDER.reduce((sum, m) => sum + (probs[m] || 0), 0) || 1;
  const top =
    row.top && AI_MOVE_STYLE[row.top]
      ? row.top
      : AI_MOVE_ORDER.reduce((best, m) => ((probs[m] || 0) > (probs[best] || 0) ? m : best), 'ATTACK');
  return (
    <div className="flex items-center gap-2" data-ai-row={row.team}>
      <span className="w-10 shrink-0 font-exo font-semibold text-[12px]" style={{ color: AI_TEAM_COLOR[row.team] }}>
        Phe {row.team}
      </span>
      <div className="flex-1 h-2.5 rounded-full overflow-hidden bg-stone-800 flex">
        {AI_MOVE_ORDER.map((m) =>
          probs[m] > 0 ? (
            <div
              key={m}
              className="h-full border-r border-black/50 last:border-r-0"
              style={{ width: `${(probs[m] / total) * 100}%`, background: AI_MOVE_STYLE[m].color }}
            />
          ) : null
        )}
      </div>
      <span className="w-[92px] shrink-0 text-right font-exo text-[12px] text-[#e7e5e4] tabular-nums whitespace-nowrap">
        {AI_MOVE_STYLE[top].label} {Math.round((probs[top] || 0) * 100)}%
      </span>
    </div>
  );
}

function AiBrainOverlay({ data, outcomeReady }) {
  const mode = data.mode || 'idle'; // Kiểu cũ { badge, text } (ví dụ Arena Lab) hiện như 'idle'
  const showOutcome = !data.deferOutcome || outcomeReady;
  const stats = data.stats && data.stats.total > 0 ? data.stats : null;
  const checks = data.checks || null;
  const reward = data.reward || null;
  return (
    <div
      data-ai-overlay={mode}
      className="absolute top-2.5 left-2.5 z-10 w-[300px] md:w-[372px] bg-black/70 border border-stone-600/70 rounded-xl px-3 py-2 backdrop-blur-sm pointer-events-none"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-exo font-semibold text-[12px] text-[#e7e5e4] tracking-wide">Bộ não A.I</span>
        <span className="px-1.5 py-0.5 rounded bg-stone-800/90 border border-[#f59e0b]/50 font-exo font-semibold text-[11px] text-[#f59e0b] whitespace-nowrap">
          {data.badge}
        </span>
      </div>

      {mode === 'idle' && data.text && (
        <p className="mt-0.5 font-exo text-[12px] text-[#a8a29e] leading-snug line-clamp-2">{data.text}</p>
      )}

      {data.title && (
        <div className="mt-1 flex items-center justify-between gap-2 font-exo text-[11px] text-[#a8a29e]">
          <span>{data.title}</span>
          {stats && (
            <span className="tabular-nums whitespace-nowrap">
              Đã đoán đúng <strong className="text-[#e7e5e4]">{stats.correct}/{stats.total}</strong>
            </span>
          )}
        </div>
      )}

      {data.rows && data.rows.length > 0 && (
        <div className="mt-1 space-y-1">
          {data.rows.map((row) => (
            <AiPredictionRow key={row.team} row={row} />
          ))}
          {mode === 'predict' && (
            <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 pt-0.5 font-exo text-[10px] text-[#a8a29e]">
              {AI_MOVE_ORDER.map((m) => (
                <span key={m} className="inline-flex items-center gap-1 whitespace-nowrap">
                  <span className="inline-block w-2 h-2 rounded-sm" style={{ background: AI_MOVE_STYLE[m].color }} />
                  {AI_MOVE_STYLE[m].label}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {data.decision && (
        <div className="mt-1.5 pt-1.5 border-t border-stone-700/70">
          <p className="font-exo text-[12px] text-[#e7e5e4] leading-snug">
            <span className="text-[#a8a29e]">Boss chọn: </span>
            <strong className="text-[#f59e0b]">{data.decision.label}</strong>
            {data.decision.specialName ? <span className="text-[#e7e5e4]"> · {data.decision.specialName}</span> : null}
            {data.decision.explore ? <span className="text-[#a8a29e]"> (thử ngẫu nhiên)</span> : null}
          </p>
          <p className="font-exo text-[11px] text-[#a8a29e] leading-snug line-clamp-2">{data.decision.reasoning}</p>
        </div>
      )}

      {showOutcome && checks && (
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-exo text-[11px]" data-ai-checks="1">
          {['A', 'B'].map((letter) =>
            checks[letter] ? (
              <span key={letter} className="whitespace-nowrap text-[#e7e5e4]">
                <span style={{ color: AI_TEAM_COLOR[letter] }}>Phe {letter}</span>
                <span className="text-[#a8a29e]"> đoán </span>
                {checks[letter].predictedLabel}
                <span className="text-[#a8a29e]">, đi </span>
                {checks[letter].actualLabel}{' '}
                <span
                  className={`px-1 rounded text-[10px] font-semibold ${
                    checks[letter].correct ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {checks[letter].correct ? 'đúng' : 'sai'}
                </span>
              </span>
            ) : null
          )}
        </div>
      )}

      {showOutcome && reward && (
        <p className="mt-0.5 font-exo text-[11px] leading-snug" data-ai-reward="1">
          <strong className={reward.value >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
            {reward.value >= 0
              ? `Thưởng +${AI_NUM.format(reward.value)}`
              : `Phạt −${AI_NUM.format(Math.abs(reward.value))}`}
          </strong>
          <span className="text-[#a8a29e]">: {reward.reason}</span>
        </p>
      )}

      {data.deferOutcome && !showOutcome && (
        <p className="mt-1 font-exo text-[11px] text-[#a8a29e]">Đang chờ kết quả hiệp…</p>
      )}
    </div>
  );
}

const LanBattleArena3D = ({
  creatureA,
  creatureB,
  currentBoss = null,
  battleResult = null,
  winnerTeam = null,
  isForfeit = false,
  aiOverlay = null,
  commentary = null,
  heightClass = 'h-[320px] md:h-[370px]',
  timeScale = 1,
  showPhaseDebug = false
}) => {
  const mountRef = useRef(null);
  const ctxRef = useRef(null);
  const popupDomMapRef = useRef(new Map());
  const lastBattleKeyRef = useRef(null);
  const timeScaleRef = useRef(timeScale);
  const showPhaseDebugRef = useRef(showPhaseDebug);
  const lastPhaseDebugRef = useRef('');

  const [specialBanner, setSpecialBanner] = useState(null);
  const [marchBanner, setMarchBanner] = useState(null);
  const [diceRollCard, setDiceRollCard] = useState(null);
  const [popups, setPopups] = useState([]);
  const [phaseDebugLabel, setPhaseDebugLabel] = useState('idle · 1×');
  // Vòng hiệp đã chiếu xong chuỗi đòn (để ô Bộ não A.I chỉ hiện đúng/sai và thưởng/phạt sau khi đánh xong)
  const [sequenceDoneKey, setSequenceDoneKey] = useState(null);
  // Phụ đề bình luận viên A.I (P6): hiện khi chiếu xong chuỗi đòn của đúng hiệp đó, giữ 5 giây rồi mờ dần
  const [subtitle, setSubtitle] = useState(null);
  const [subtitleOn, setSubtitleOn] = useState(false);
  const shownCommentaryKeyRef = useRef(null);

  useEffect(() => {
    timeScaleRef.current = timeScale;
    if (ctxRef.current) {
      ctxRef.current.timeScale = timeScale;
    }
  }, [timeScale]);

  useEffect(() => {
    showPhaseDebugRef.current = showPhaseDebug;
  }, [showPhaseDebug]);

  useEffect(() => {
    if (!commentary || shownCommentaryKeyRef.current === commentary.key) return undefined;
    // Hiện ngay khi đã chiếu xong chuỗi đòn của đúng hiệp này; máy yếu chưa chiếu xong thì
    // vẫn hiện sau vài giây kể từ lúc nhận câu (dự phòng)
    const ready = sequenceDoneKey != null && sequenceDoneKey === commentary.roundNumber;
    const timer = setTimeout(
      () => {
        shownCommentaryKeyRef.current = commentary.key;
        setSubtitle(commentary);
        setSubtitleOn(true);
      },
      ready ? 0 : COMMENTARY_FALLBACK_MS
    );
    return () => clearTimeout(timer);
  }, [commentary, sequenceDoneKey]);

  useEffect(() => {
    if (!subtitleOn) return undefined;
    const timer = setTimeout(() => setSubtitleOn(false), COMMENTARY_SHOW_MS);
    return () => clearTimeout(timer);
  }, [subtitleOn, subtitle]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const normalSky = new THREE.Color('#102038');
    const dimSky = new THREE.Color('#0b1220');
    const tmpSkyColor = new THREE.Color('#102038');
    scene.background = normalSky.clone();
    scene.fog = new THREE.Fog('#102038', 18, 46);

    const initW = Math.max(1, container.clientWidth);
    const initH = Math.max(1, container.clientHeight);
    const initAspect = initW / initH;

    const camera = new THREE.PerspectiveCamera(
      computeVerticalFovDeg(initAspect),
      initAspect,
      0.1,
      110
    );
    camera.position.set(0, 3.8, 6.85);
    camera.lookAt(0, 0.56, -1.95);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: import.meta.env.DEV
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.25);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.95);
    sunLight.position.set(7.5, 16.5, 7.3);
    sunLight.target.position.set(0, 0, -BOSS_DIST * 0.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -11;
    sunLight.shadow.camera.right = 11;
    sunLight.shadow.camera.top = 14;
    sunLight.shadow.camera.bottom = -14;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 45;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.camera.updateProjectionMatrix();
    scene.add(sunLight);
    scene.add(sunLight.target);

    const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.5);
    fillLight.position.set(-4, 7, 10);
    fillLight.target.position.set(0, 0.5, -BOSS_DIST * 0.5);
    scene.add(fillLight);
    scene.add(fillLight.target);

    const specialSpotLight = new THREE.PointLight(0xfff7ed, 0, 18);
    specialSpotLight.position.set(0, 3.2, -2);
    scene.add(specialSpotLight);

    const floorGeo = new THREE.PlaneGeometry(120, 160);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#243428', roughness: 0.93 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -0.01, -16);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const tilePool = [];
    const tileGeo = new THREE.BoxGeometry(ROAD_WIDTH, 0.07, TILE_LEN - 0.08);
    const tileMatEven = new THREE.MeshStandardMaterial({ color: '#455945', roughness: 0.84 });
    const tileMatOdd = new THREE.MeshStandardMaterial({ color: '#5c4b37', roughness: 0.84 });
    const borderGeo = new THREE.BoxGeometry(ROAD_WIDTH + 0.08, 0.082, 0.07);
    const borderMat = new THREE.MeshBasicMaterial({ color: ARENA_COLORS.BOSS, transparent: true, opacity: 0.36 });
    const curbGeo = new THREE.BoxGeometry(0.18, 0.14, TILE_LEN);
    const curbMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.65 });

    for (let idx = 0; idx < TILE_POOL_COUNT; idx++) {
      const gridI = idx - 7;
      const seg = new THREE.Group();
      seg.position.set(0, 0, -gridI * TILE_LEN);

      const isEven = ((gridI % 2) + 2) % 2 === 0;
      const tile = new THREE.Mesh(tileGeo, isEven ? tileMatEven : tileMatOdd);
      tile.position.y = 0.015;
      tile.receiveShadow = true;
      seg.add(tile);

      const border = new THREE.Mesh(borderGeo, borderMat);
      border.position.set(0, 0.02, -TILE_LEN * 0.5);
      seg.add(border);

      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(curbGeo, curbMat);
        curb.position.set(side * (ROAD_WIDTH * 0.5 + 0.1), 0.05, 0);
        curb.receiveShadow = true;
        seg.add(curb);
      }

      scene.add(seg);
      tilePool.push(seg);
    }

    const fencePool = [];
    const postGeo = new THREE.BoxGeometry(0.26, 3.15, 0.26);
    const postMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.5, roughness: 0.45 });
    const hazardGeo = new THREE.BoxGeometry(0.08, 0.3, 0.44);
    const hazardMat = new THREE.MeshBasicMaterial({ color: ARENA_COLORS.BOSS });
    const lampCapGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.14, 10);
    const lampCapMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
    const lampBulbGeo = new THREE.SphereGeometry(0.13, 10, 10);
    const lampRedMat = new THREE.MeshBasicMaterial({ color: ARENA_COLORS.A });
    const lampWarmMat = new THREE.MeshBasicMaterial({ color: ARENA_COLORS.BOSS });
    const wireGeo = new THREE.CylinderGeometry(0.022, 0.022, FENCE_STEP, 6);
    wireGeo.rotateX(Math.PI / 2);
    const wireMat = new THREE.MeshBasicMaterial({ color: '#94a3b8' });

    for (let idx = 0; idx < FENCE_POOL_COUNT; idx++) {
      const gridI = idx - 5;
      const seg = new THREE.Group();
      seg.position.set(0, 0, -gridI * FENCE_STEP);
      const isWarmLamp = idx % 2 === 0;

      for (const side of [-1, 1]) {
        const xPos = side * FENCE_X;

        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(xPos, 1.575, 0);
        post.castShadow = true;
        seg.add(post);

        const hazard = new THREE.Mesh(hazardGeo, hazardMat);
        hazard.position.set(xPos - side * 0.16, 2.1, 0);
        seg.add(hazard);

        const cap = new THREE.Mesh(lampCapGeo, lampCapMat);
        cap.position.set(xPos, 3.2, 0);
        seg.add(cap);

        const bulb = new THREE.Mesh(lampBulbGeo, isWarmLamp ? lampWarmMat : lampRedMat);
        bulb.position.set(xPos, 3.33, 0);
        seg.add(bulb);

        for (const yWire of [0.65, 1.3, 1.95, 2.6]) {
          const wire = new THREE.Mesh(wireGeo, wireMat);
          wire.position.set(xPos, yWire, -FENCE_STEP * 0.5);
          seg.add(wire);
        }
      }

      scene.add(seg);
      fencePool.push(seg);
    }

    // Geometry dùng chung cho vòng đế, khiên cầu mịn và 3 loại hiệu ứng (không tạo mới mỗi lần)
    const sharedRingGeo = new THREE.RingGeometry(0.85, 1.0, 36);
    const sharedShieldGeo = new THREE.SphereGeometry(1.0, 32, 16);
    const sharedParticleGeo = new THREE.OctahedronGeometry(1.0, 0);
    const sharedShockwaveGeo = new THREE.RingGeometry(0.9, 1.0, 40);
    const sharedSlashGeo = new THREE.BoxGeometry(1.4, 0.04, 0.03);
    // Dùng chung đúng 1 material cho mỗi màu hạt (mục 7.3)
    const sharedParticleMats = new Map();
    const getSharedParticleMat = (colorHex) => {
      const key = String(colorHex);
      if (!sharedParticleMats.has(key)) {
        sharedParticleMats.set(
          key,
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.8
          })
        );
      }
      return sharedParticleMats.get(key);
    };

    const createPad = (pos, ringHex, shieldHex, radius = 1.12) => {
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.3
      });
      const ring = new THREE.Mesh(sharedRingGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.055, pos.z);
      ring.scale.setScalar(radius);
      scene.add(ring);

      const shieldMat = new THREE.MeshStandardMaterial({
        color: shieldHex,
        transparent: true,
        opacity: 0,
        roughness: 0.3,
        depthWrite: false
      });
      const shield = new THREE.Mesh(sharedShieldGeo, shieldMat);
      shield.position.set(pos.x, 1.2, pos.z);
      shield.scale.setScalar(radius * 1.15);
      shield.visible = false;
      scene.add(shield);
      return { ring, ringMat, shield, shieldMat };
    };

    const initialSep = 2.8;
    const initPosA = new THREE.Vector3(-initialSep * 0.5, 0.05, 0);
    const initPosB = new THREE.Vector3(initialSep * 0.5, 0.05, 0);
    const initPosBoss = new THREE.Vector3(0, 0.05, -BOSS_DIST);

    const padA = createPad(initPosA, ARENA_COLORS.A, ARENA_COLORS.A, 1.12);
    const padB = createPad(initPosB, ARENA_COLORS.B, ARENA_COLORS.B, 1.12);
    const padBoss = createPad(initPosBoss, ARENA_COLORS.BOSS, ARENA_COLORS.BOSS, 1.45);

    const loader = new GLTFLoader();
    const gltfCache = new Map();

    const makeSlot = (key, basePos, facingYaw, pad) => {
      const root = new THREE.Group();
      root.position.copy(basePos);
      root.rotation.set(0, facingYaw, 0);
      scene.add(root);

      const animPivot = new THREE.Group();
      root.add(animPivot);

      return {
        key,
        basePos: basePos.clone(),
        facingYaw,
        yawOverride: null,
        root,
        animPivot,
        mixer: null,
        walkAction: null,
        idleAction: null,
        hasTrueIdle: false,
        currentClipAction: null,
        activeClipType: null,
        walkSpeedScale: 1.0,
        bones: {},
        baseBoneQuats: {},
        jawAngle: 0,
        jawSnapFrom: 0,
        jawSnapElapsedMs: 0,
        jawSnapDurMs: 0,
        boneHeadPitch: 0,
        boneHeadYaw: 0,
        boneHeadRoll: 0,
        squashScale: new THREE.Vector3(1, 1, 1),
        flashMeshes: [],
        flashRemainingMs: 0,
        creatureId: null,
        sizeClass: key === 'BOSS' ? 'large' : 'medium',
        modelUrl: null,
        appliedTargetL: 0,
        modelWidth: 1.0,
        modelDepth: 1.4,
        modelHeight: 1.15,
        modelRadius: 0.9,
        combatFrontZ: key === 'BOSS' ? 1.35 : 0.85,
        combatClawZ: key === 'BOSS' ? 1.15 : 0.72,
        combatBodyFrontZ: key === 'BOSS' ? 0.82 : 0.52,
        combatBodyHalfW: key === 'BOSS' ? 0.36 : 0.24,
        combatTailZ: key === 'BOSS' ? 1.45 : 0.95,
        ringRadius: key === 'BOSS' ? 1.45 : 1.12,
        shieldRadius: key === 'BOSS' ? 1.75 : 1.34,
        archetype: 'theropod',
        shieldMesh: pad.shield,
        ringMesh: pad.ring,
        shieldActive: false,
        shieldTargetOpacity: 0.16,
        shieldCurrentOpacity: 0,
        shieldPulseMs: 0,
        shieldTimer: 0,
        mode: 'idle',
        modeTime: 0,
        modeDuration: 0,
        lungeOffset: new THREE.Vector3(),
        enterStartOffsetZ: 0,
        enterOffsetZ: 0,
        enterSpeedScale: 1.0,
        marchStartZ: 0,
        marchStepLen: TILE_LEN,
        marchTotalSteps: MARCH_STEPS,
        marchStepDur: 0.39,
        marchDelay: 0,
        marchLandedSteps: 0,
        marchZOverride: null,
        spinY: 0,
        rollZ: 0,
        hopY: 0,
        pitchX: 0
      };
    };

    const slots = {
      A: makeSlot('A', initPosA, Math.PI, padA),
      B: makeSlot('B', initPosB, Math.PI, padB),
      BOSS: makeSlot('BOSS', initPosBoss, 0, padBoss)
    };

    // Chuyển clip bằng crossFadeTo 0.2s (mục 1.7); nếu thiếu idle thì dừng clip để thở bằng tay
    const switchSlotAnimation = (slot, wantWalk, walkTimeScale = 1.0) => {
      const desired = wantWalk ? 'walk' : 'idle';
      if (wantWalk && slot.walkAction) {
        slot.walkAction.timeScale = walkTimeScale;
      }
      if (slot.activeClipType === desired) return;
      slot.activeClipType = desired;

      if (wantWalk) {
        const nextAct = slot.walkAction;
        if (!nextAct) return;
        nextAct.enabled = true;
        nextAct.setEffectiveWeight(1);
        nextAct.timeScale = walkTimeScale;
        if (slot.currentClipAction && slot.currentClipAction !== nextAct) {
          nextAct.reset().play();
          slot.currentClipAction.crossFadeTo(nextAct, 0.2, false);
        } else {
          nextAct.reset().fadeIn(0.2).play();
        }
        slot.currentClipAction = nextAct;
      } else {
        const nextAct = slot.idleAction;
        if (nextAct) {
          nextAct.enabled = true;
          nextAct.setEffectiveWeight(1);
          nextAct.timeScale = 1.0;
          if (slot.currentClipAction && slot.currentClipAction !== nextAct) {
            nextAct.reset().play();
            slot.currentClipAction.crossFadeTo(nextAct, 0.2, false);
          } else {
            nextAct.reset().fadeIn(0.2).play();
          }
          slot.currentClipAction = nextAct;
        } else if (slot.currentClipAction) {
          slot.currentClipAction.fadeOut(0.2);
          slot.currentClipAction = null;
        }
      }
    };

    const setSlotFlash = (slot, durationMs = 90, intensity = 0.35) => {
      slot.flashRemainingMs = durationMs;
      for (const entry of slot.flashMeshes) {
        const mats = Array.isArray(entry.mesh.material)
          ? entry.mesh.material
          : [entry.mesh.material];
        mats.forEach((m, idx) => {
          if (!m || !m.emissive) return;
          if (durationMs > 0) {
            m.emissive.setHex(0xffffff);
            m.emissiveIntensity = intensity;
          } else {
            const orig = entry.orig[idx];
            if (orig) {
              m.emissive.copy(orig.color);
              m.emissiveIntensity = orig.intensity;
            }
          }
        });
      }
    };

    const snapshotBaseBoneQuats = (slot) => {
      slot.baseBoneQuats = {};
      for (const [k, bone] of Object.entries(slot.bones || {})) {
        if (bone) {
          slot.baseBoneQuats[k] = bone.quaternion.clone();
        }
      }
    };

    const updateTeamLateralSpacing = () => {
      const maxWidth = Math.max(slots.A.modelWidth || 1.0, slots.B.modelWidth || 1.0);
      const sep = THREE.MathUtils.clamp(Math.max(2.8, 1.45 * maxWidth), 2.8, 4.1);
      slots.A.basePos.x = -sep * 0.5;
      slots.B.basePos.x = sep * 0.5;
    };

    const particles = [];
    const shockwaves = [];
    const activePopups = [];
    const tmpProjVec = new THREE.Vector3();

    const clearEffectArrays = () => {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        scene.remove(p.mesh);
        if (p.ownMaterial && p.mesh.material?.dispose) p.mesh.material.dispose();
      }
      particles.length = 0;

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        scene.remove(sw.mesh);
        if (sw.mesh.material?.dispose) sw.mesh.material.dispose();
      }
      shockwaves.length = 0;
    };

    const spawnParticles = (
      pos,
      colorHex = ARENA_COLORS.DUST,
      count = 6,
      speed = 3.6,
      opts = {}
    ) => {
      const {
        yOffset = 0.72,
        minSize = 0.06,
        maxSize = 0.11,
        lifeSec = 0.5,
        startOpacity = 0.8,
        biasVel = null,
        noGravity = false
      } = opts;
      // Mục 7.3: tốc độ x 0.6, kích thước 0.06–0.11, sống 0.5s, dùng chung 1 geometry và 1 material mỗi màu
      const effSpeed = speed * 0.6;
      const sharedMat = getSharedParticleMat(colorHex);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(sharedParticleGeo, sharedMat);
        const sz = minSize + Math.random() * Math.max(0.005, maxSize - minSize);
        m.scale.setScalar(sz);
        m.position.set(
          pos.x + (Math.random() - 0.5) * 0.3,
          pos.y + yOffset + (Math.random() - 0.5) * 0.14,
          pos.z + (Math.random() - 0.5) * 0.3
        );
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * effSpeed,
          noGravity
            ? 0.55 + Math.random() * 0.35
            : Math.random() * (effSpeed * 0.75) + 0.75,
          (Math.random() - 0.5) * effSpeed
        );
        if (biasVel) vel.addScaledVector(biasVel, 0.6);
        scene.add(m);
        particles.push({
          mesh: m,
          vel,
          baseSize: sz,
          life: lifeSec,
          maxLife: lifeSec,
          startOpacity,
          noGravity,
          ownMaterial: false
        });
      }
    };

    const spawnShockwave = (
      pos,
      colorHex = ARENA_COLORS.DUST,
      endRadius = 2.2,
      opts = {}
    ) => {
      const {
        startRadius = 0.6,
        durationSec = 0.45,
        maxOpacity = 0.35
      } = opts;
      const clampedEnd = Math.min(3.0, endRadius);
      const clampedOp = Math.min(0.35, maxOpacity);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: clampedOp
      });
      const mesh = new THREE.Mesh(sharedShockwaveGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, 0.06, pos.z);
      mesh.scale.setScalar(startRadius);
      scene.add(mesh);
      shockwaves.push({
        mesh,
        life: durationSec,
        maxLife: durationSec,
        startRadius,
        endRadius: clampedEnd,
        maxOpacity: clampedOp
      });
    };

    const spawnSlashArcs = (targetPos, colorHex = ARENA_COLORS.NEUTRAL, tilt = -0.48, yOffset = 0.75) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.5
      });
      const slash = new THREE.Mesh(sharedSlashGeo, mat);
      slash.scale.set(1, 1, 1);
      slash.position.copy(targetPos).add(new THREE.Vector3(0, yOffset, 0.08));
      slash.rotation.set(0, 0, tilt);
      scene.add(slash);
      particles.push({
        mesh: slash,
        vel: new THREE.Vector3(0, 0.12, 0),
        baseSize: 1,
        life: 0.14,
        maxLife: 0.14,
        startOpacity: 0.5,
        noGravity: true,
        noSpin: true,
        ownMaterial: true
      });
    };

    // Tính vị trí đỉnh hộp bao trên đầu sinh vật trong không gian 3D để neo popup số (mục 6)
    const getSlotHeadWorldPos = (slotKey) => {
      const s = slots[slotKey] || slots.BOSS;
      const yaw = s.yawOverride !== null ? s.yawOverride : s.facingYaw;
      const headLead = Math.min(0.45, (s.combatFrontZ || 0.7) * 0.22);
      const topY = Math.max(0.55, (s.modelHeight || 1.1) + 0.18);
      return new THREE.Vector3(
        s.root.position.x + Math.sin(yaw) * headLead,
        Math.max(0.3, s.basePos.y + topY),
        s.root.position.z + Math.cos(yaw) * headLead
      );
    };

    const projectPopupScreenPos = (p) => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.updateMatrixWorld();
      tmpProjVec.copy(p.anchorWorld).project(camera);
      const xPx = THREE.MathUtils.clamp((tmpProjVec.x * 0.5 + 0.5) * w, 42, Math.max(46, w - 42));
      const yBasePx = THREE.MathUtils.clamp((-tmpProjVec.y * 0.5 + 0.5) * h, 36, Math.max(40, h - 24));
      const progress = THREE.MathUtils.clamp(p.elapsedMs / p.durationMs, 0, 1);
      // Mục 6: bay lên 28 px và mờ dần trong 800 ms (ease-out)
      const floatUpPx = 28 * easeOutQuad(progress);
      const yPx = yBasePx - floatUpPx - p.stackOffsetPx;
      const opacity = 1 - easeInQuad(progress);
      return { xPx, yPx, opacity };
    };

    // Mục 6: Neo số trên đầu con vật, sống 800 ms, số sau đẩy số trước lên >= 22 px, tối đa 3 số mỗi con
    const pushPopup = (
      slotKey,
      mainText,
      subInline = '',
      color = ARENA_COLORS.NEUTRAL,
      isCrit = false
    ) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const pushStepPx = isCrit ? 28 : 22;

      const sameSlot = [];
      for (const existing of activePopups) {
        if (existing.slotKey === slotKey) {
          // Nếu popup trước là chữ lớn 26 px thì đẩy ít nhất 28 px để không bao giờ đè chữ (sửa lỗi "Hạ gục" đè số)
          existing.stackOffsetPx += Math.max(pushStepPx, existing.isCrit ? 28 : 22);
          sameSlot.push(existing);
        }
      }
      // Giữ tối đa 3 số trên cùng một con vật
      while (sameSlot.length >= 3) {
        const oldest = sameSlot.shift();
        const idx = activePopups.indexOf(oldest);
        if (idx !== -1) activePopups.splice(idx, 1);
      }

      const anchorWorld = getSlotHeadWorldPos(slotKey);
      const entry = {
        id,
        slotKey,
        anchorWorld,
        mainText: String(mainText || ''),
        subInline: String(subInline || ''),
        color,
        isCrit: Boolean(isCrit),
        elapsedMs: 0,
        durationMs: 800,
        stackOffsetPx: 0,
        initPos: { xPx: 0, yPx: 0, opacity: 1 }
      };
      entry.initPos = projectPopupScreenPos(entry);
      activePopups.push(entry);
      setPopups([...activePopups]);
    };

    const beginBossWalkEntrance = (s, durationSec = 1.9) => {
      s.root.visible = true;
      s.ringMesh.visible = true;
      s.enterStartOffsetZ = -6.2;
      s.enterOffsetZ = -6.2;
      s.mode = 'enter';
      s.modeTime = 0;
      s.modeDuration = durationSec;
      switchSlotAnimation(s, true, 1.5);
    };

    const clearSlotChildren = (s) => {
      while (s.animPivot.children.length > 0) {
        const ch = s.animPivot.children[0];
        s.animPivot.remove(ch);
        disposeObjectMaterials(ch);
      }
      s.flashMeshes = [];
      s.flashRemainingMs = 0;
      s.bones = {};
      s.baseBoneQuats = {};
    };

    // Đo hộp bao phần thân phía trước (z >= 0) và đuôi (z < 0) trong hệ quy chiếu local của modelRoot
    // sau khi đã áp tư thế đứng chuẩn, loại bỏ đuôi và mõm/sừng nhô cao khỏi phần thân mục tiêu.
    const measureSlotCombatMetrics = (modelRoot) => {
      modelRoot.updateMatrixWorld(true);
      const fullBox = new THREE.Box3().setFromObject(modelRoot, true);
      const H = Math.max(0.2, fullBox.max.y - fullBox.min.y);
      const fullHalfW = Math.max(0.15, (fullBox.max.x - fullBox.min.x) * 0.5);
      const frontMaxZ = Math.max(0.22, fullBox.max.z);
      const tailMaxZ = Math.max(0.25, -fullBox.min.z);

      const absX = [];
      const pts = [];
      const v = new THREE.Vector3();

      modelRoot.traverse((n) => {
        if (!n.isMesh || !n.geometry?.attributes?.position) return;
        const pos = n.geometry.attributes.position;
        const step = Math.max(1, Math.floor(pos.count / 1800));
        for (let i = 0; i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i);
          if (n.isSkinnedMesh) n.applyBoneTransform(i, v);
          v.applyMatrix4(n.matrixWorld);
          absX.push(Math.abs(v.x));
          if (v.z >= 0) {
            pts.push({
              ax: Math.abs(v.x),
              yn: (v.y - fullBox.min.y) / H,
              z: v.z
            });
          }
        }
      });

      absX.sort((a, b) => a - b);
      const bodyHalfW = absX.length
        ? THREE.MathUtils.clamp(
            absX[Math.floor(absX.length * 0.82)],
            0.14,
            Math.min(0.9, fullHalfW)
          )
        : Math.min(0.5, fullHalfW);

      let chestZArr = pts
        .filter((p) => p.ax <= bodyHalfW * 0.48 && p.yn >= 0.1 && p.yn <= 0.56)
        .map((p) => p.z);
      if (chestZArr.length < 8) {
        chestZArr = pts.filter((p) => p.yn <= 0.6).map((p) => p.z);
      }
      chestZArr.sort((a, b) => a - b);
      const rawChestZ = chestZArr.length
        ? chestZArr[Math.floor(chestZArr.length * 0.92)]
        : frontMaxZ * 0.55;
      const bodyFrontZ = THREE.MathUtils.clamp(
        rawChestZ,
        frontMaxZ * 0.34,
        frontMaxZ * 0.82
      );

      return {
        frontZ: frontMaxZ,
        clawZ: frontMaxZ * 0.86,
        bodyFrontZ,
        bodyHalfW,
        tailZ: tailMaxZ
      };
    };

    const loadCreatureIntoSlot = (slotKey, creatureInfo, withEntrance = false, entranceSec = 1.9) => {
      if (!creatureInfo || !creatureInfo.modelUrl) return;
      const s = slots[slotKey];
      const rawCid = creatureInfo.creatureId ?? creatureInfo.maDaiDien ?? creatureInfo.id ?? null;
      s.creatureId = rawCid != null ? Number(rawCid) : null;
      s.sizeClass = resolveCreatureSizeClass(s.creatureId, creatureInfo.lengthM);
      const isBossSlot = slotKey === 'BOSS';
      const baseTargetL = computeArenaTargetLength(creatureInfo, isBossSlot);
      const expectedTargetL = isBossSlot ? baseTargetL * BOSS_ARENA_PRESENCE_MULT : baseTargetL;

      if (
        s.modelUrl === creatureInfo.modelUrl &&
        Math.abs(s.appliedTargetL - expectedTargetL) < 1e-4 &&
        !withEntrance
      ) {
        s.root.visible = true;
        s.ringMesh.visible = true;
        return;
      }
      s.modelUrl = creatureInfo.modelUrl;
      s.appliedTargetL = expectedTargetL;
      s.archetype = creatureInfo.archetype || 'theropod';

      const attachModel = (gltf) => {
        if (s.modelUrl !== creatureInfo.modelUrl) return;
        clearSlotChildren(s);

        const cloned = SkeletonUtils.clone(gltf.scene);
        const normInfo = normalizeAndOrientCreatureModel(cloned, {
          creatureInfo,
          modelUrl: creatureInfo.modelUrl,
          multiplier: isBossSlot ? EFFECTIVE_BOSS_ARENA_MULT : 1.0,
          allowUprightY: false,
          logFlip: true
        });

        if (normInfo?.scaledSize) {
          s.modelWidth = Math.max(0.45, normInfo.scaledSize.x);
          s.modelDepth = Math.max(0.45, normInfo.scaledSize.z);
          s.modelHeight = Math.max(0.25, normInfo.scaledSize.y);
          s.modelRadius = Math.max(s.modelWidth, s.modelDepth) * 0.5;
          s.ringRadius = THREE.MathUtils.clamp(
            Math.max(0.85, s.modelRadius * (isBossSlot ? 0.86 : 0.96)),
            0.85,
            2.45
          );
          s.shieldRadius = THREE.MathUtils.clamp(
            Math.max(s.ringRadius * 1.15, s.modelHeight * 0.68),
            1.05,
            2.85
          );
          s.ringMesh.scale.setScalar(s.ringRadius);
          s.shieldMesh.scale.setScalar(s.shieldRadius);
          if (!isBossSlot) updateTeamLateralSpacing();
        }

        const flashMeshes = [];
        cloned.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if (child.material) {
              child.material = Array.isArray(child.material)
                ? child.material.map((m) => (m && m.clone ? m.clone() : m))
                : child.material.clone
                ? child.material.clone()
                : child.material;
              const mats = Array.isArray(child.material) ? child.material : [child.material];
              flashMeshes.push({
                mesh: child,
                orig: mats.map((m) =>
                  m && m.emissive
                    ? { color: m.emissive.clone(), intensity: m.emissiveIntensity ?? 0 }
                    : null
                )
              });
            }
          }
        });
        s.flashMeshes = flashMeshes;

        s.animPivot.scale.set(1, 1, 1);
        s.squashScale.set(1, 1, 1);
        s.animPivot.add(cloned);
        s.bones = findPoseBones(cloned);
        snapshotBaseBoneQuats(s);
        s.root.visible = true;
        s.ringMesh.visible = true;

        const mixer = new THREE.AnimationMixer(cloned);
        s.mixer = mixer;
        const { walkClip, idleClip, hasTrueIdle } = pickWalkAndIdleClips(gltf.animations || []);
        s.walkAction = walkClip ? mixer.clipAction(walkClip) : null;
        s.idleAction = idleClip ? mixer.clipAction(idleClip) : null;
        s.hasTrueIdle = hasTrueIdle;
        s.currentClipAction = null;
        s.activeClipType = null;

        // Áp frame 0 của clip đứng yên trước khi đo hộp bao chiến đấu để SkinnedMesh ở đúng tư thế thực
        const poseRefAction = s.idleAction || s.walkAction;
        if (poseRefAction) {
          poseRefAction.reset().play();
          mixer.update(0.001);
          poseRefAction.stop();
        }

        // Đo trong không gian gốc của cloned (tách tạm thời khỏi root đang có dịch chuyển/xoay)
        s.animPivot.remove(cloned);
        const cm = measureSlotCombatMetrics(cloned);
        s.animPivot.add(cloned);
        s.combatFrontZ = cm.frontZ;
        s.combatClawZ = cm.clawZ;
        s.combatBodyFrontZ = cm.bodyFrontZ;
        s.combatBodyHalfW = cm.bodyHalfW;
        s.combatTailZ = cm.tailZ;
        snapshotBaseBoneQuats(s);

        if (withEntrance && isBossSlot) {
          beginBossWalkEntrance(s, entranceSec);
        } else {
          s.enterOffsetZ = 0;
          switchSlotAnimation(s, s.mode === 'march' || s.mode === 'enter', 1.0);
        }
      };

      const attachFallbackBox = (err) => {
        console.warn(
          `[LanBattleArena3D] Lỗi tải model 3D (${creatureInfo.modelUrl}):`,
          err?.message || err || 'Unknown error'
        );
        if (s.modelUrl !== creatureInfo.modelUrl) return;
        clearSlotChildren(s);

        const boxLen = expectedTargetL || (isBossSlot ? 2.8 : 2.0);
        const boxHeight = boxLen * 0.45;
        const boxWidth = boxLen * 0.38;
        const fallbackColor = slotKey === 'A' ? 0xff6b6b : slotKey === 'B' ? 0x5271ff : 0xf59e0b;

        const fallbackMat = new THREE.MeshStandardMaterial({
          color: fallbackColor,
          roughness: 0.45,
          emissive: fallbackColor,
          emissiveIntensity: 0.18
        });
        const fallbackMesh = new THREE.Mesh(
          new THREE.BoxGeometry(boxWidth, boxHeight, boxLen),
          fallbackMat
        );
        fallbackMesh.position.set(0, boxHeight / 2, 0);
        fallbackMesh.castShadow = true;
        fallbackMesh.receiveShadow = true;

        s.modelWidth = boxWidth;
        s.modelDepth = boxLen;
        s.modelHeight = boxHeight;
        s.modelRadius = Math.max(boxWidth, boxLen) * 0.5;
        s.combatFrontZ = boxLen * 0.5;
        s.combatClawZ = boxLen * 0.44;
        s.combatBodyFrontZ = boxLen * 0.42;
        s.combatBodyHalfW = boxWidth * 0.5;
        s.combatTailZ = boxLen * 0.5;
        s.ringRadius = THREE.MathUtils.clamp(s.modelRadius * 0.9, 0.85, 2.4);
        s.shieldRadius = s.ringRadius * 1.2;
        s.ringMesh.scale.setScalar(s.ringRadius);
        s.shieldMesh.scale.setScalar(s.shieldRadius);
        s.flashMeshes = [
          {
            mesh: fallbackMesh,
            orig: [{ color: fallbackMat.emissive.clone(), intensity: 0.18 }]
          }
        ];
        if (!isBossSlot) updateTeamLateralSpacing();

        s.animPivot.scale.set(1, 1, 1);
        s.squashScale.set(1, 1, 1);
        s.animPivot.add(fallbackMesh);
        s.mixer = null;
        s.walkAction = null;
        s.idleAction = null;
        s.hasTrueIdle = false;
        s.currentClipAction = null;
        s.activeClipType = null;
        s.root.visible = true;
        s.ringMesh.visible = true;

        if (withEntrance && isBossSlot) {
          beginBossWalkEntrance(s, entranceSec);
        } else {
          s.enterOffsetZ = 0;
        }
      };

      if (gltfCache.has(creatureInfo.modelUrl)) {
        attachModel(gltfCache.get(creatureInfo.modelUrl));
      } else {
        loader.load(
          creatureInfo.modelUrl,
          (gltf) => {
            gltfCache.set(creatureInfo.modelUrl, gltf);
            attachModel(gltf);
          },
          undefined,
          attachFallbackBox
        );
      }
    };

    const camState = {
      viewMode: 'followBack',
      targetPos: new THREE.Vector3(0, 3.8, 6.85),
      targetLook: new THREE.Vector3(0, 0.56, -1.95),
      currentLook: new THREE.Vector3(0, 0.56, -1.95),
      shake: 0,
      dimTarget: 0,
      dimCurrent: 0,
      dimElapsedMs: 0,
      nudgeActor: null,
      nudgeAmount: 0,
      combatActor: null,
      combatMidpoint: null,
      specialBannerMs: 0,
      marchBannerMs: 0
    };

    const boardState = {
      anchorZ: 0,
      tileIndex: 1
    };

    const timelineState = {
      queue: [],
      actionIdx: 0,
      phaseIdx: 0,
      phaseElapsedMs: 0,
      phaseEntered: false,
      hitStopRemainingMs: 0,
      clockMs: 0,
      currentActionRoarPlayed: false,
      pendingPhaseEvents: [],
      phaseLog: [],
      paused: false,
      currentLabel: 'idle'
    };

    // ========================================================================
    // MỤC 5.3 & 5.4 (docs/sound-design.md): ĐIỂM ĐÓN ÂM THANH THEO PHA (onPhase)
    // Mọi âm thanh giao tranh đều phát qua hàm này từ timeline trong animate(),
    // tuyệt đối không dùng setTimeout riêng cho âm. P3b sẽ gắn các lớp âm mới tại đây.
    // ========================================================================
    const buildPhaseInfo = (action, overrides = {}) => {
      const actorKey = overrides.actor || action?.actor || 'BOSS';
      const actorSlot = slots[actorKey] || slots.BOSS;
      const actorCid =
        overrides.creatureId !== undefined
          ? overrides.creatureId
          : action?.creatureId ?? actorSlot.creatureId ?? null;
      const actorSizeClass =
        overrides.sizeClass ||
        resolveCreatureSizeClass(actorCid, action?.bossInfo?.lengthM);

      const rawTargets = overrides.targets || action?.targets || [];
      const targetKey =
        overrides.target !== undefined
          ? overrides.target
          : rawTargets.length > 1
          ? 'AB'
          : rawTargets[0] || null;

      const targetSlot =
        targetKey && (targetKey === 'A' || targetKey === 'B' || targetKey === 'BOSS')
          ? slots[targetKey]
          : null;
      const targetCid = targetSlot ? targetSlot.creatureId ?? null : null;
      const targetSizeClass = targetSlot
        ? targetSlot.sizeClass || resolveCreatureSizeClass(targetCid, 5)
        : null;

      const baseRes =
        (targetSlot && action?.perTargetResults?.[targetKey]) ||
        action?.result ||
        {};

      const dmg = Number(overrides.dmg !== undefined ? overrides.dmg : baseRes.damage ?? 0);
      const blk = Number(overrides.blk !== undefined ? overrides.blk : baseRes.blocked ?? 0);
      const crit = Boolean(overrides.crit !== undefined ? overrides.crit : baseRes.crit);
      const miss = Boolean(
        overrides.miss !== undefined
          ? overrides.miss
          : baseRes.miss !== undefined
          ? baseRes.miss
          : dmg === 0 && blk === 0 && Boolean(targetKey)
      );
      const healed = Number(
        overrides.healed !== undefined
          ? overrides.healed
          : action?.result?.healed ?? baseRes.healed ?? 0
      );
      const counterTaken = Number(
        overrides.counterTaken !== undefined
          ? overrides.counterTaken
          : action?.result?.counterTaken ?? baseRes.counterTaken ?? 0
      );

      const info = {
        actor: actorKey,
        target: targetKey,
        animType: overrides.animType || action?.animType || 'bite',
        creatureId: actorCid != null ? Number(actorCid) : null,
        sizeClass: actorSizeClass,
        dmg,
        blk,
        crit,
        miss,
        healed,
        counterTaken
      };
      if (targetSlot) {
        info.targetCreatureId = targetCid != null ? Number(targetCid) : null;
        info.targetSizeClass = targetSizeClass;
      }
      return info;
    };

    const onPhase = (phase, info) => {
      if (import.meta.env.DEV) {
        timelineState.phaseLog.push({
          t: Math.round(timelineState.clockMs),
          phase,
          info: { ...info }
        });
      }

      // Tạm thời ánh xạ vào các hàm âm thanh hiện có (mỗi âm phát đúng 1 lần, chờ P3b gắn lớp âm mới)
      switch (phase) {
        case 'charge':
        case 'boss_charge':
          // Chỉ tiếng tụ lực; tiếng gầm tách sang pha 'call' ở mốc 200 ms của pha gồng
          timelineState.currentActionRoarPlayed = true;
          evolifeSfx.special(null);
          break;
        case 'call':
          timelineState.currentActionRoarPlayed = true;
          if (info.creatureId) {
            evolifeSfx.playCreatureRoar(info.creatureId, 0.92);
          }
          break;
        case 'strike': {
          const roarCid = timelineState.currentActionRoarPlayed ? null : info.creatureId;
          if (roarCid) timelineState.currentActionRoarPlayed = true;
          evolifeSfx.attack(roarCid);
          break;
        }
        case 'contact':
          if (!info.miss && info.dmg > 0) {
            evolifeSfx.playSlashImpact(info.crit ? 0.88 : 0.75);
          }
          if (info.blk > 0) {
            evolifeSfx.shield();
          }
          break;
        case 'shield':
          evolifeSfx.shield();
          break;
        case 'heal':
          evolifeSfx.heal();
          break;
        case 'counter':
          evolifeSfx.counter();
          break;
        case 'dice':
          evolifeSfx.diceRoll();
          break;
        case 'march':
          evolifeSfx.marchStep();
          break;
        case 'boss_appear':
          if (info.creatureId) {
            evolifeSfx.playCreatureRoar(info.creatureId, 0.88);
          }
          break;
        case 'approach':
        case 'windup':
        case 'hurt':
        case 'return':
        case 'boss_fall':
        default:
          break;
      }
    };

    const computeViewTargets = (mode, leadZ) => {
      const maxHeadH = Math.max(1.25, slots.A.modelHeight || 1.15, slots.B.modelHeight || 1.15);
      const backCamY = Math.max(3.75, maxHeadH + 1.95);

      if (mode === 'closeupBoss') {
        const p = slots.BOSS.basePos;
        const bossH = slots.BOSS.modelHeight || 1.2;
        const bossFront = slots.BOSS.combatFrontZ || 1.4;
        const camZDist = Math.max(4.1, bossFront + 2.55);
        const camY = Math.max(2.2, Math.min(3.55, bossH * 0.88 + 0.8));
        return {
          pos: new THREE.Vector3(p.x + 1.5, camY, p.z + camZDist),
          look: new THREE.Vector3(p.x, Math.max(0.65, bossH * 0.58), p.z + bossFront * 0.25)
        };
      }
      if (mode === 'winA' || mode === 'winB') {
        const key = mode === 'winA' ? 'A' : 'B';
        const p = slots[key].basePos;
        return {
          pos: new THREE.Vector3(p.x + (key === 'A' ? 1.45 : -1.45), 2.15, p.z + 4.25),
          look: new THREE.Vector3(p.x, 1.05, p.z)
        };
      }
      const basePos = new THREE.Vector3(0, backCamY, leadZ + 6.85);
      const baseLook = new THREE.Vector3(0, 0.56, leadZ - 1.95);
      if (camState.nudgeActor && slots[camState.nudgeActor] && camState.nudgeAmount > 0) {
        // Mục 4 & 9: Special của người chơi chỉ nhích camera vào 8% về phía người đánh lúc gồng (không cắt cận cảnh)
        const ap = slots[camState.nudgeActor].basePos;
        basePos.lerp(new THREE.Vector3(ap.x, backCamY * 0.9, ap.z + 2.4), camState.nudgeAmount);
        baseLook.lerp(new THREE.Vector3(ap.x, 0.85, ap.z - 0.9), camState.nudgeAmount * 1.4);
      } else if (camState.combatActor && slots[camState.combatActor]) {
        // Mục 9: Khi một phe ra đòn, camera dời 15% về phía bên phe đó, nhìn vào điểm giữa strikePoint và mục tiêu
        const ap = slots[camState.combatActor].basePos;
        const sideAnchor = new THREE.Vector3(ap.x * 1.65, backCamY * 0.96, leadZ + 6.25);
        basePos.lerp(sideAnchor, 0.15);
        if (camState.combatMidpoint) {
          const mp = camState.combatMidpoint;
          baseLook.lerp(new THREE.Vector3(mp.x * 0.65, 0.68, mp.z), 0.45);
        }
      }
      return { pos: basePos, look: baseLook };
    };

    const resetSlotPose = (s) => {
      s.mode = 'idle';
      s.modeTime = 0;
      s.modeDuration = 0;
      s.lungeOffset.set(0, 0, 0);
      s.enterOffsetZ = 0;
      s.marchZOverride = null;
      s.yawOverride = null;
      s.pitchX = 0;
      s.spinY = 0;
      s.rollZ = 0;
      s.hopY = 0;
      s.jawAngle = 0;
      s.jawSnapDurMs = 0;
      s.jawSnapElapsedMs = 0;
      s.boneHeadPitch = 0;
      s.boneHeadYaw = 0;
      s.boneHeadRoll = 0;
      s.squashScale.set(1, 1, 1);
      s.animPivot.scale.set(1, 1, 1);
      setSlotFlash(s, 0, 0);
      switchSlotAnimation(s, false, 1.0);
    };

    const syncFormationToTile = (tileIdx, snapCamera = false) => {
      const safeTile = Math.max(1, Number(tileIdx) || 1);
      const expectedZ = -((safeTile - 1) * BOSS_DIST);
      boardState.tileIndex = safeTile;
      boardState.anchorZ = expectedZ;
      slots.A.basePos.z = expectedZ;
      slots.B.basePos.z = expectedZ;
      slots.BOSS.basePos.set(0, 0.05, expectedZ - BOSS_DIST);

      for (const k of ['A', 'B', 'BOSS']) {
        resetSlotPose(slots[k]);
        slots[k].root.visible = true;
        slots[k].ringMesh.visible = true;
      }

      if (snapCamera) {
        const v = computeViewTargets('followBack', expectedZ);
        camera.position.copy(v.pos);
        camState.targetPos.copy(v.pos);
        camState.targetLook.copy(v.look);
        camState.currentLook.copy(v.look);
        camera.lookAt(v.look);
      }
    };

    // Dọn sạch toàn bộ hiệu ứng của lượt cũ khi lượt mới đến hoặc chủ phòng bấm qua câu (ghi chú 2)
    const resetActiveCombatEffects = ({ snapFormation = true } = {}) => {
      timelineState.queue = [];
      timelineState.actionIdx = 0;
      timelineState.phaseIdx = 0;
      timelineState.phaseElapsedMs = 0;
      timelineState.phaseEntered = false;
      timelineState.hitStopRemainingMs = 0;
      timelineState.currentActionRoarPlayed = false;
      timelineState.pendingPhaseEvents.length = 0;
      timelineState.paused = false;
      timelineState.currentLabel = 'idle';

      clearEffectArrays();
      activePopups.length = 0;
      setPopups([]);
      setSpecialBanner(null);
      setDiceRollCard(null);
      setMarchBanner(null);

      camState.dimTarget = 0;
      camState.dimCurrent = 0;
      camState.dimElapsedMs = 0;
      camState.nudgeActor = null;
      camState.nudgeAmount = 0;
      camState.combatActor = null;
      camState.combatMidpoint = null;
      camState.specialBannerMs = 0;
      camState.marchBannerMs = 0;
      camState.shake = 0;
      camState.viewMode = 'followBack';

      for (const k of ['A', 'B', 'BOSS']) {
        const s = slots[k];
        s.shieldActive = false;
        s.shieldCurrentOpacity = 0;
        s.shieldPulseMs = 0;
        s.shieldTimer = 0;
        s.shieldMesh.visible = false;
        s.shieldMesh.material.opacity = 0;
        s.shieldMesh.scale.setScalar(s.shieldRadius);
        resetSlotPose(s);
        s.root.visible = true;
        s.ringMesh.visible = true;
      }

      if (snapFormation) {
        slots.A.basePos.z = boardState.anchorZ;
        slots.B.basePos.z = boardState.anchorZ;
        slots.BOSS.basePos.set(0, 0.05, boardState.anchorZ - BOSS_DIST);
      }
    };

    // Chiếu hộp bao phần thân phía trước của slot lên vector đơn vị dirVec trên mặt phẳng XZ:
    // - weapon_head: đầu / hàm / sừng / ngà (combatFrontZ)
    // - weapon_claw: vuốt / tay trước (combatClawZ)
    // - weapon_tail: đuôi quét (combatTailZ)
    // - body: phần thân phía trước của mục tiêu (combatBodyFrontZ, không tính đuôi và mõm/sừng cao)
    const projectForwardBoxOntoDir = (slot, dirVec, part = 'body', yawArg = null) => {
      const yaw =
        yawArg !== null
          ? yawArg
          : slot.yawOverride !== null
          ? slot.yawOverride
          : slot.facingYaw;
      const fwdX = Math.sin(yaw);
      const fwdZ = Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      const fz = fwdX * dirVec.x + fwdZ * dirVec.z;
      const rx = Math.abs(rightX * dirVec.x + rightZ * dirVec.z);
      const halfW = slot.combatBodyHalfW || 0.28;

      let frontExt = slot.combatBodyFrontZ || 0.52;
      let backExt = halfW;
      if (part === 'weapon_head') {
        frontExt = slot.combatFrontZ || 0.85;
      } else if (part === 'weapon_claw') {
        frontExt = slot.combatClawZ || 0.72;
      } else if (part === 'weapon_tail') {
        frontExt = slot.combatTailZ || 0.95;
        backExt = frontExt;
      }

      const longExt = fz >= 0 ? frontExt * fz : backExt * -fz;
      return Math.max(0.18, Math.hypot(longExt, halfW * rx));
    };

    // Tính vị trí contactOffset sao cho cuối pha strike đầu/sừng/vuốt chạm đúng thân mục tiêu
    // với độ lấn (overlap) 0.08 (nằm trong khoảng 0.05–0.1). Dùng chung cho đòn thường, Special & Boss.
    const computeStrikeGeometry = (
      attackerSlot,
      targetKeys,
      weaponPart = 'weapon_head',
      overlap = 0.08
    ) => {
      const validTargets = (targetKeys || ['BOSS']).map((k) => slots[k]).filter(Boolean);
      const primaryTarget = validTargets[0] || slots.BOSS;
      const targetCenter =
        validTargets.length > 1
          ? slots.A.basePos.clone().add(slots.B.basePos).multiplyScalar(0.5)
          : primaryTarget.basePos.clone();

      const delta = targetCenter.clone().sub(attackerSlot.basePos);
      delta.y = 0;
      const totalDist = Math.max(0.001, delta.length());
      const dir = delta.clone().divideScalar(totalDist);
      const negDir = dir.clone().negate();
      const sideVec = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
      const attackerYaw = Math.atan2(dir.x, dir.z);

      // Hệ số 1.07 bù giãn thân squashScale.z (1.06..1.08) + chúi đầu pitchX ở cuối pha strike
      const stretchMult = weaponPart === 'weapon_tail' ? 1.02 : 1.07;
      const atkReach =
        projectForwardBoxOntoDir(attackerSlot, dir, weaponPart, attackerYaw) * stretchMult;

      let tgtBodyReach = 0.5;
      let tgtBodyHalfW = 0.3;
      if (validTargets.length === 1) {
        const ts = validTargets[0];
        const toAtk = attackerSlot.basePos.clone().sub(ts.basePos);
        toAtk.y = 0;
        const tsYaw = toAtk.lengthSq() > 1e-6 ? Math.atan2(toAtk.x, toAtk.z) : ts.facingYaw;
        tgtBodyReach = projectForwardBoxOntoDir(ts, negDir, 'body', tsYaw);
        tgtBodyHalfW = ts.combatBodyHalfW || 0.3;
      } else {
        tgtBodyReach = Math.max(
          ...validTargets.map((ts) =>
            projectForwardBoxOntoDir(ts, negDir, 'body', ts.facingYaw)
          )
        );
        tgtBodyHalfW = Math.max(...validTargets.map((ts) => ts.combatBodyHalfW || 0.3));
      }

      const contactStopDist = Math.max(0.28, atkReach + tgtBodyReach - overlap);
      const contactTravelDist = THREE.MathUtils.clamp(
        totalDist - contactStopDist,
        0.18,
        Math.max(0.24, totalDist - 0.28)
      );
      const contactOffset = dir.clone().multiplyScalar(contactTravelDist);

      const getImpactPos = (ts) => {
        const toAtk = attackerSlot.basePos.clone().sub(ts.basePos);
        toAtk.y = 0;
        const uToAtk = toAtk.lengthSq() > 1e-6 ? toAtk.normalize() : negDir;
        const tsYaw = Math.atan2(uToAtk.x, uToAtk.z);
        const surfDist = Math.max(
          0.14,
          projectForwardBoxOntoDir(ts, uToAtk, 'body', tsYaw) - overlap * 0.5
        );
        return ts.basePos.clone().addScaledVector(uToAtk, surfDist);
      };

      return {
        dir,
        negDir,
        sideVec,
        totalDist,
        contactOffset,
        contactTravelDist,
        contactStopDist,
        atkReach,
        tgtBodyReach,
        tgtBodyHalfW,
        attackerYaw,
        getImpactPos
      };
    };

    // Xử lý va chạm tại pha contact (dùng chung cho mọi đòn cận chiến, hỗ trợ nhiều nhát như claw / Special)
    const emitContactOutcome = (action, targetKeys, state, opts = {}) => {
      const {
        hitStopMs = 70,
        shake = 0.05,
        showPopups = true,
        effectFn = null
      } = opts;
      const atkSlot = slots[action.actor];
      const res = action.result || {};

      const anyConnected = targetKeys.some((tk) => {
        const pt = (action.perTargetResults && action.perTargetResults[tk]) || res;
        return (pt.damage || 0) > 0 || (pt.blocked || 0) > 0;
      });
      const anyCrit = targetKeys.some((tk) => {
        const pt = (action.perTargetResults && action.perTargetResults[tk]) || res;
        return Boolean(pt.crit);
      });

      camState.dimTarget = 0;
      camState.nudgeAmount = 0;
      camState.nudgeActor = null;
      timelineState.hitStopRemainingMs = anyConnected ? hitStopMs : 0;
      camState.shake = anyConnected ? shake + (anyCrit ? 0.03 : 0) : 0;

      for (const tk of targetKeys) {
        const ts = slots[tk];
        if (!ts) continue;
        const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
        const dmg = perTarget.damage || 0;
        const blk = perTarget.blocked || 0;
        const isMiss = dmg === 0 && blk === 0;
        const isFullBlock = dmg === 0 && blk > 0;
        const impactPos = state?.getImpactPos ? state.getImpactPos(ts) : ts.basePos;

        if (blk > 0 && ts.shieldActive) {
          ts.shieldPulseMs = 180;
        }

        if (!isMiss && !isFullBlock) {
          setSlotFlash(ts, 90, 0.35);
          if (effectFn) {
            effectFn(ts, atkSlot, state, impactPos);
          } else {
            spawnParticles(impactPos, ARENA_COLORS.DUST, 6, 3.6);
          }
        } else if (
          isFullBlock &&
          effectFn &&
          (action.animType === 'claw' ||
            action.animType === 'jpb_raptor_special' ||
            action.animType === 'jpb_spino_special')
        ) {
          effectFn(ts, atkSlot, state, impactPos);
        }

        // Frame đầu tiên của hit-stop: phát sự kiện contact qua onPhase (mục 5.3)
        const targetInfo = buildPhaseInfo(action, { target: tk });
        onPhase('contact', targetInfo);

        // Hết hit-stop + 90 ms: phát sự kiện hurt qua timeline trong animate() (không dùng setTimeout)
        if (showPopups && dmg > 0) {
          timelineState.pendingPhaseEvents.push({
            waitAfterHitStopMs: 90,
            phase: 'hurt',
            info: buildPhaseInfo(action, { target: tk })
          });
        }

        if (!showPopups) continue;

        if (isMiss) {
          pushPopup(tk, 'Hụt', '', ARENA_COLORS.DUST, false);
        } else if (isFullBlock) {
          pushPopup(tk, 'Chặn', '', ARENA_COLORS.DUST, false);
        } else if (blk > 0) {
          // Mục 6: Bị chặn một phần -> "-60" trắng kèm "(chặn 40)" nhỏ màu xám cùng 1 dòng
          pushPopup(tk, `-${dmg}`, `(chặn ${blk})`, ARENA_COLORS.NEUTRAL, false);
        } else {
          // Mục 6: Trúng -> 20px semibold trắng; Chí mạng / xuyên giáp -> 26px bold hổ phách
          const critHit = Boolean(perTarget.crit);
          pushPopup(
            tk,
            `-${dmg}`,
            '',
            critHit ? ARENA_COLORS.BOSS : ARENA_COLORS.NEUTRAL,
            critHit
          );
        }

        if (perTarget.stun) {
          pushPopup(tk, 'Choáng', '', ARENA_COLORS.BOSS, false);
        }
      }

      if (showPopups && (!state || !state.actorSelfPopupsShown)) {
        if (state) state.actorSelfPopupsShown = true;
        if (res.healed > 0) {
          // Mục 6: Hồi máu -> 4 hạt xanh lá nhỏ bay lên chậm + "+45" xanh lá
          onPhase('heal', buildPhaseInfo(action, { target: action.actor }));
          const healPos = atkSlot.basePos.clone().add(atkSlot.lungeOffset);
          spawnParticles(healPos, ARENA_COLORS.HEAL, 4, 1.1, {
            yOffset: 0.45,
            minSize: 0.05,
            maxSize: 0.08,
            lifeSec: 0.75,
            noGravity: true
          });
          pushPopup(action.actor, `+${res.healed}`, '', ARENA_COLORS.HEAL, false);
        }
        if (res.counterTaken > 0) {
          onPhase('counter', buildPhaseInfo(action, { target: action.actor }));
          pushPopup(action.actor, `-${res.counterTaken}`, '', ARENA_COLORS.A, false);
        }
        if (res.selfBacklash > 0) {
          pushPopup(action.actor, `-${res.selfBacklash}`, '', ARENA_COLORS.A, false);
        }
      }
    };

    // Pha gồng chung cho 7 chiêu Special (650 ms), tuyệt kỹ Boss (800 ms) và xúc xắc bậc 3 (400 ms) – mục 4, 7.6, 8, 9
    const buildCommonChargePhase = (action, atkSlot, state, chargeMs, { showBanner = true, isBossUlt = false } = {}) => ({
      name: 'charge',
      ms: chargeMs,
      hitStopMs: 0,
      compressible: null,
      onEnter: () => {
        atkSlot.mode = 'timeline';
        switchSlotAnimation(atkSlot, false, 1.0);
        state.chargeRoarFired = false;

        camState.dimTarget = 1;
        camState.dimElapsedMs = 0;

        // Đèn chiếu viền (rim light <= 2.0) từ sau lưng người đánh (mục 7.6)
        const behindZ = action.actor === 'BOSS' ? -1.8 : 1.8;
        specialSpotLight.position
          .copy(atkSlot.basePos)
          .add(new THREE.Vector3(action.actor === 'B' ? 0.5 : -0.5, 2.5, behindZ));

        if (isBossUlt) {
          camState.viewMode = 'closeupBoss';
        } else if (action.actor === 'A' || action.actor === 'B') {
          camState.nudgeActor = action.actor;
          camState.nudgeAmount = 0.08;
        }

        if (showBanner) {
          const borderHex =
            action.actor === 'BOSS'
              ? ARENA_COLORS.BOSS
              : action.actor === 'B'
              ? ARENA_COLORS.B
              : ARENA_COLORS.A;
          const labelPrefix = action.actor === 'BOSS' ? 'Boss' : `Phe ${action.actor}`;
          setSpecialBanner({
            borderHex,
            text: formatSpecialPillText(labelPrefix, action.skillName)
          });
          camState.specialBannerMs = 900;
        }

        // Phát âm tụ lực / gồng tuyệt kỹ qua onPhase (mục 5.1 & 6 của sound-design.md)
        onPhase(isBossUlt ? 'boss_charge' : 'charge', buildPhaseInfo(action));
      },
      onUpdate: (u, elapsedMs) => {
        const e = easeOutQuad(u);
        atkSlot.pitchX = -0.22 * e;
        atkSlot.boneHeadPitch = -0.1 * e;
        atkSlot.jawAngle = 0.45 * e;
        atkSlot.rollZ = Math.sin(elapsedMs * 0.001 * Math.PI * 2 * 18) * 0.03;
        atkSlot.squashScale.set(1 + 0.02 * e, 1 - 0.04 * e, 1 - 0.02 * e);

        // Mốc 200 ms của pha gồng: tiếng gầm cre.<id>.call (combat-feel mục 4, sound-design mục 5.1)
        if (!state.chargeRoarFired && elapsedMs >= Math.min(200, chargeMs * 0.6)) {
          state.chargeRoarFired = true;
          onPhase('call', buildPhaseInfo(action));
        }
      },
      onExit: () => {
        atkSlot.rollZ = 0;
        atkSlot.boneHeadPitch = 0;
        camState.dimTarget = 0;
        camState.nudgeAmount = 0;
        camState.nudgeActor = null;
        if (isBossUlt) {
          camState.viewMode = 'followBack';
        }
      }
    });

    // Sinh timeline riêng theo từng skill.animType (mục 3: bite, heavy_bite, claw, ram, stomp, tail, gamble_dice)
    const createMeleePhases = (action) => {
      const atkSlot = slots[action.actor];
      const targetKeys = action.targets || ['BOSS'];
      const cid = action.creatureId;
      const res = action.result || {};
      const isDice = action.kind === 'gamble';
      const diceTier = res.dice?.tierCode || 1;
      const isDiceTier3 = isDice && diceTier >= 3;

      // Xúc xắc bậc 1 đánh như bite, bậc 2 như heavy_bite, bậc 3 gồng ngắn 400ms + đánh chí mạng (mục 3)
      let baseStyle = action.animType || 'bite';
      if (isDice) {
        baseStyle = diceTier >= 2 ? 'heavy_bite' : 'bite';
      }

      const weaponPart =
        baseStyle === 'claw'
          ? 'weapon_claw'
          : baseStyle === 'tail'
          ? 'weapon_tail'
          : 'weapon_head';
      const contactOverlap = baseStyle === 'ram' || baseStyle === 'heavy_bite' ? 0.09 : 0.08;

      const state = {
        dir: new THREE.Vector3(0, 0, -1),
        negDir: new THREE.Vector3(0, 0, 1),
        sideVec: new THREE.Vector3(1, 0, 0),
        swingSign: action.actor === 'B' ? -1 : 1,
        contactOffset: new THREE.Vector3(),
        approachDest: new THREE.Vector3(),
        windupOffset: new THREE.Vector3(),
        lungePeakOffset: new THREE.Vector3(),
        returnFromOffset: new THREE.Vector3(),
        attackerYaw: atkSlot.facingYaw,
        approachSteps: 0,
        returnSteps: 0,
        pawDustStep: 0,
        chargeRoarFired: false,
        getImpactPos: null
      };

      const phases = [];

      // 1. Thẻ xúc xắc 900 ms (650 ms lăn + 250 ms chốt; mục 8: vẽ bằng CSS ở phía đội cược)
      if (isDice && res.dice) {
        phases.push({
          name: 'dice_roll',
          ms: 650,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('dice', buildPhaseInfo(action, { animType: 'gamble_dice' }));
            state.lastDiceTick = -1;
            setDiceRollCard({
              team: action.actor,
              rolling: true,
              dice: [2, 5, 3],
              tierCode: diceTier
            });
          },
          onUpdate: (_u, elapsedMs) => {
            const tick = Math.floor(elapsedMs / 90);
            if (tick !== state.lastDiceTick) {
              state.lastDiceTick = tick;
              setDiceRollCard({
                team: action.actor,
                rolling: true,
                dice: [
                  ((tick * 2) % 6) + 1,
                  ((tick * 3 + 2) % 6) + 1,
                  ((tick * 5 + 4) % 6) + 1
                ],
                tierCode: diceTier
              });
            }
          }
        });
        phases.push({
          name: 'dice_lock',
          ms: 250,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            setDiceRollCard({
              team: action.actor,
              rolling: false,
              dice: res.dice.dice,
              tierCode: diceTier
            });
          }
        });
      }

      // 2. Xúc xắc bậc 3 có gồng rút gọn 400 ms (mục 3)
      if (isDiceTier3) {
        phases.push(
          buildCommonChargePhase(action, atkSlot, state, 400, {
            showBanner: false,
            isBossUlt: false
          })
        );
      }

      // 3. Pha approach: tính từ contactOffset để cuối pha strike đầu/sừng/vuốt chạm thân mục tiêu (lấn 0.08–0.09)
      const approachMs =
        baseStyle === 'stomp' ? 300 : baseStyle === 'ram' ? 340 : baseStyle === 'claw' ? 360 : 380;

      phases.push({
        name: 'approach',
        ms: approachMs,
        hitStopMs: 0,
        compressible: 'move',
        onEnter: () => {
          atkSlot.mode = 'timeline';
          const g = computeStrikeGeometry(atkSlot, targetKeys, weaponPart, contactOverlap);
          state.dir.copy(g.dir);
          state.negDir.copy(g.negDir);
          state.sideVec.copy(g.sideVec);
          state.swingSign = action.actor === 'B' ? -1 : 1;
          state.contactOffset.copy(g.contactOffset);
          state.getImpactPos = g.getImpactPos;
          state.attackerYaw = g.attackerYaw;

          if (baseStyle === 'stomp') {
            state.approachDest.copy(g.contactOffset).multiplyScalar(0.72);
          } else if (baseStyle === 'tail') {
            // Đứng lệch sang hông-trước mục tiêu và xoay hông để cú quét đuôi +1.2 rad quệt trúng thân mục tiêu
            const tailSideDist = g.tgtBodyHalfW + (atkSlot.combatTailZ || 0.9) * 0.58 - 0.08;
            const tailForwardDist = Math.max(0.2, g.totalDist - (g.tgtBodyReach + (atkSlot.combatBodyHalfW || 0.28) * 0.55));
            state.approachDest
              .copy(g.dir)
              .multiplyScalar(tailForwardDist)
              .addScaledVector(g.sideVec, -state.swingSign * tailSideDist);
          } else if (baseStyle === 'ram') {
            // windup sẽ lùi thêm 0.4, rồi strike lao 1.0 tới đúng contactOffset (-0.6 - 0.4 + 1.0 = 0)
            const backDist = Math.min(0.6, g.contactTravelDist * 0.55);
            state.ramStrikeLen = backDist + 0.4;
            state.approachDest.copy(g.contactOffset).addScaledVector(g.dir, -backDist);
          } else if (baseStyle === 'claw') {
            const backDist = Math.min(0.26, g.contactTravelDist * 0.4);
            state.approachDest.copy(g.contactOffset).addScaledVector(g.dir, -backDist);
          } else {
            const isHeavyBite = baseStyle === 'heavy_bite' || isDiceTier3;
            const backDist = Math.min(isHeavyBite ? 0.4 : 0.35, g.contactTravelDist * 0.45);
            state.approachDest.copy(g.contactOffset).addScaledVector(g.dir, -backDist);
          }

          state.approachSteps = 0;
          atkSlot.yawOverride = state.attackerYaw;
          switchSlotAnimation(atkSlot, true, 1.6);

          // Mục 9: Dời camera 15% về phía phe ra đòn, nhìn vào điểm giữa strikePoint và mục tiêu
          if (action.actor === 'A' || action.actor === 'B') {
            const strikeWorld = atkSlot.basePos.clone().add(state.contactOffset);
            const tgtSlot = slots[targetKeys[0]] || slots.BOSS;
            camState.combatActor = action.actor;
            camState.combatMidpoint = strikeWorld.add(tgtSlot.basePos).multiplyScalar(0.5);
          }

          for (const tk of targetKeys) {
            const ts = slots[tk];
            if (!ts) continue;
            const toAtk = atkSlot.basePos.clone().sub(ts.basePos);
            ts.yawOverride = Math.atan2(toAtk.x, toAtk.z);
          }
        },
        onUpdate: (u) => {
          const e = easeInOutQuad(u);
          atkSlot.lungeOffset.copy(state.approachDest).multiplyScalar(e);
          const hopAmp = baseStyle === 'stomp' ? 0.12 : 0.18;
          atkSlot.hopY = Math.abs(Math.sin(u * Math.PI * 2)) * hopAmp;
          atkSlot.pitchX = Math.sin(u * Math.PI * 4) * 0.06;
          if (baseStyle === 'tail') {
            atkSlot.yawOverride = state.attackerYaw + state.swingSign * 1.32 * e;
          }
          if (state.approachSteps < 1 && u >= 0.5) {
            state.approachSteps = 1;
            onPhase('approach', buildPhaseInfo(action));
          }
          if (state.approachSteps < 2 && u >= 0.96) {
            state.approachSteps = 2;
            onPhase('approach', buildPhaseInfo(action));
          }
        },
        onExit: () => {
          atkSlot.hopY = 0;
          atkSlot.pitchX = 0;
        }
      });

      // ======================================================================
      // NHÁNH RIÊNG CHO TỪNG ANIMTYPE (MỤC 3)
      // ======================================================================
      if (baseStyle === 'claw') {
        // claw: 200ms nghiêng người (rollZ -0.12, spinY -0.2) -> nhát 1 (spinY +0.25, stop 40ms, rung 0.04)
        //       -> 140ms sau nhát 2 (spinY -0.25, stop 70ms, rung 0.06), mục tiêu lắc 2 lần, mỗi nhát 1 vệt chém mảnh
        phases.push({
          name: 'windup',
          ms: 200,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            state.windupOffset.copy(state.approachDest).addScaledVector(state.dir, -0.16);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.lungeOffset.lerpVectors(state.approachDest, state.windupOffset, e);
            atkSlot.rollZ = -0.12 * e;
            atkSlot.spinY = -0.2 * e;
            atkSlot.pitchX = -0.06 * e;
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1, 1.02, e),
              THREE.MathUtils.lerp(1, 0.96, e),
              THREE.MathUtils.lerp(1, 0.98, e)
            );
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 90,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action));
            state.lungePeakOffset.copy(state.contactOffset).addScaledVector(state.dir, -0.02);
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            atkSlot.lungeOffset.lerpVectors(state.windupOffset, state.lungePeakOffset, e);
            atkSlot.spinY = THREE.MathUtils.lerp(-0.2, 0.25, e);
            atkSlot.rollZ = THREE.MathUtils.lerp(-0.12, 0.1, e);
            atkSlot.pitchX = THREE.MathUtils.lerp(-0.06, 0.1, e);
            atkSlot.squashScale.set(0.98, 1.02, 1.06);
          }
        });

        phases.push({
          name: 'contact_1',
          ms: 0,
          hitStopMs: res.miss ? 0 : 40,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, targetKeys, state, {
              hitStopMs: 40,
              shake: 0.04,
              showPopups: false,
              effectFn: (ts, _as, _st, impactPos) => {
                const ySlash = Math.min(ts.modelHeight * 0.58, Math.max(0.45, atkSlot.modelHeight * 0.72));
                spawnSlashArcs(impactPos, ARENA_COLORS.NEUTRAL, -0.48, ySlash);
                spawnParticles(impactPos, ARENA_COLORS.DUST, 3, 2.8, { yOffset: ySlash * 0.85 });
              }
            });
          }
        });

        phases.push({
          name: 'strike_2',
          ms: 140,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            const secondPeak = state.contactOffset.clone().addScaledVector(state.dir, 0.02);
            atkSlot.lungeOffset.lerpVectors(state.lungePeakOffset, secondPeak, e);
            atkSlot.spinY = THREE.MathUtils.lerp(0.25, -0.25, e);
            atkSlot.rollZ = THREE.MathUtils.lerp(0.1, -0.12, e);

            // Lắc mục tiêu lần 1 theo chiều nhát chém đầu
            const shake1 = Math.sin(u * Math.PI);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts || res.miss || (res.damage === 0 && res.blocked > 0)) continue;
              ts.rollZ = 0.15 * shake1;
              ts.lungeOffset.copy(state.dir).multiplyScalar(0.11 * shake1);
            }
          }
        });

        phases.push({
          name: 'contact_2',
          ms: 0,
          hitStopMs: res.miss ? 0 : 70,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, targetKeys, state, {
              hitStopMs: 70,
              shake: 0.06,
              showPopups: true,
              effectFn: (ts, _as, _st, impactPos) => {
                const ySlash = Math.min(ts.modelHeight * 0.56, Math.max(0.42, atkSlot.modelHeight * 0.68));
                spawnSlashArcs(impactPos, ARENA_COLORS.NEUTRAL, 0.48, ySlash);
                spawnParticles(impactPos, ARENA_COLORS.DUST, 4, 3.2, { yOffset: ySlash * 0.85 });
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 200,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            state.returnFromOffset.copy(atkSlot.lungeOffset);
          },
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(0.98, 1, scT),
              THREE.MathUtils.lerp(1.02, 1, scT),
              THREE.MathUtils.lerp(1.06, 1, scT)
            );
            atkSlot.spinY = THREE.MathUtils.lerp(-0.25, 0, easeOutQuad(u));
            atkSlot.rollZ = THREE.MathUtils.lerp(-0.12, 0, easeOutQuad(u));
            atkSlot.pitchX = THREE.MathUtils.lerp(0.1, 0, easeOutQuad(u));

            // Lắc mục tiêu lần 2 ngược chiều
            const shake2 = Math.sin(easeOutQuad(u) * Math.PI);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
              if ((perTarget.damage || 0) === 0) continue;
              const pushDist = (perTarget.blocked || 0) > 0 ? 0.11 : 0.22;
              ts.lungeOffset.copy(state.dir).multiplyScalar(pushDist * shake2);
              ts.rollZ = -0.18 * shake2;
              ts.pitchX = -0.09 * shake2;
            }
          },
          onExit: () => {
            atkSlot.spinY = 0;
            atkSlot.rollZ = 0;
            atkSlot.squashScale.set(1, 1, 1);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              ts.lungeOffset.set(0, 0, 0);
              ts.rollZ = 0;
              ts.pitchX = 0;
            }
          }
        });
      } else if (baseStyle === 'ram') {
        // ram: 320ms lùi 0.4, cúi đầu (pitchX +0.2), 2 cụm bụi nhỏ sau chân -> 160ms lao 1.0 -> đẩy 0.45, bụi ở chân, rung 0.08
        phases.push({
          name: 'windup',
          ms: 320,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            state.windupOffset.copy(state.approachDest).addScaledVector(state.dir, -0.4);
            state.pawDustStep = 0;
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.lungeOffset.lerpVectors(state.approachDest, state.windupOffset, e);
            atkSlot.pitchX = 0.2 * e;
            atkSlot.boneHeadPitch = 0.1 * e;
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1, 1.04, e),
              THREE.MathUtils.lerp(1, 0.94, e),
              THREE.MathUtils.lerp(1, 0.95, e)
            );

            // 2 cụm bụi nhỏ cào đất sau chân lúc lấy đà
            const backVel = state.dir.clone().multiplyScalar(-1.6);
            const footPos = atkSlot.basePos.clone().add(atkSlot.lungeOffset);
            if (state.pawDustStep < 1 && u >= 0.24) {
              state.pawDustStep = 1;
              spawnParticles(footPos, ARENA_COLORS.DUST, 3, 2.0, {
                yOffset: 0.12,
                biasVel: backVel,
                lifeSec: 0.42
              });
            }
            if (state.pawDustStep < 2 && u >= 0.64) {
              state.pawDustStep = 2;
              spawnParticles(footPos, ARENA_COLORS.DUST, 3, 2.2, {
                yOffset: 0.12,
                biasVel: backVel,
                lifeSec: 0.42
              });
            }
          }
        });

        phases.push({
          name: 'strike',
          ms: 160,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action));
            // Lao trọn tới đúng contactOffset (~1.0 đơn vị từ windupOffset) để sừng/ngà chạm thân mục tiêu
            state.lungePeakOffset.copy(state.contactOffset);
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            atkSlot.lungeOffset.lerpVectors(state.windupOffset, state.lungePeakOffset, e);
            atkSlot.pitchX = THREE.MathUtils.lerp(0.2, 0.12, e);
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1.04, 0.96, e),
              THREE.MathUtils.lerp(0.94, 1.01, e),
              THREE.MathUtils.lerp(0.95, 1.08, e)
            );
          }
        });

        phases.push({
          name: 'contact',
          ms: 0,
          hitStopMs: res.miss ? 0 : 80,
          compressible: null,
          onEnter: () => {
            atkSlot.boneHeadPitch = 0;
            emitContactOutcome(action, targetKeys, state, {
              hitStopMs: 80,
              shake: 0.08,
              showPopups: true,
              effectFn: (_ts, as, _st, impactPos) => {
                const footHitPos = as.basePos.clone().add(as.lungeOffset);
                spawnParticles(footHitPos, ARENA_COLORS.DUST, 6, 3.2, { yOffset: 0.14 });
                spawnParticles(impactPos, ARENA_COLORS.DUST, 4, 2.8, { yOffset: 0.25 });
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 240,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            state.returnFromOffset.copy(atkSlot.lungeOffset);
          },
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(0.96, 1, scT),
              THREE.MathUtils.lerp(1.01, 1, scT),
              THREE.MathUtils.lerp(1.08, 1, scT)
            );
            atkSlot.pitchX = THREE.MathUtils.lerp(0.12, -0.05, Math.sin(u * Math.PI));

            const recoilCurve = Math.sin(easeOutQuad(u) * Math.PI);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
              if ((perTarget.damage || 0) === 0) continue;
              const pushDist = (perTarget.blocked || 0) > 0 ? 0.225 : 0.45;
              ts.lungeOffset.copy(state.dir).multiplyScalar(pushDist * recoilCurve);
              ts.pitchX = -0.15 * recoilCurve;
            }
          },
          onExit: () => {
            atkSlot.pitchX = 0;
            atkSlot.squashScale.set(1, 1, 1);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              ts.lungeOffset.set(0, 0, 0);
              ts.pitchX = 0;
            }
          }
        });
      } else if (baseStyle === 'stomp') {
        // stomp: approach 40% quãng đường; 360ms chồm lên (pitchX -0.35, hopY 0.35) -> 100ms dập xuống
        //        -> mục tiêu nảy hopY 0.12; vòng bụi mặt đất r: 0.6 -> 2.2 trong 450ms, opacity 0.35; rung 0.10
        phases.push({
          name: 'windup',
          ms: 360,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.pitchX = -0.35 * e;
            atkSlot.hopY = 0.35 * e;
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1, 0.98, e),
              THREE.MathUtils.lerp(1, 1.06, e),
              THREE.MathUtils.lerp(1, 0.98, e)
            );
          }
        });

        phases.push({
          name: 'strike',
          ms: 100,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeInQuad(u);
            atkSlot.hopY = THREE.MathUtils.lerp(0.35, 0, e);
            atkSlot.pitchX = THREE.MathUtils.lerp(-0.35, 0.08, e);
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(0.98, 1.05, e),
              THREE.MathUtils.lerp(1.06, 0.93, e),
              THREE.MathUtils.lerp(0.98, 1.03, e)
            );
          }
        });

        phases.push({
          name: 'contact',
          ms: 0,
          hitStopMs: res.miss ? 0 : 90,
          compressible: null,
          onEnter: () => {
            atkSlot.hopY = 0;
            const stompGroundPos = atkSlot.basePos
              .clone()
              .add(atkSlot.lungeOffset)
              .addScaledVector(state.dir, (atkSlot.combatBodyFrontZ || 0.6) * 0.82);
            spawnShockwave(stompGroundPos, ARENA_COLORS.DUST, 2.5, {
              startRadius: 0.6,
              durationSec: 0.48,
              maxOpacity: 0.35
            });
            emitContactOutcome(action, targetKeys, state, {
              hitStopMs: 90,
              shake: 0.1,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(stompGroundPos, ARENA_COLORS.DUST, 6, 3.2, { yOffset: 0.12 });
                spawnParticles(impactPos, ARENA_COLORS.DUST, 4, 2.6, { yOffset: 0.12 });
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 240,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            state.returnFromOffset.copy(atkSlot.lungeOffset);
          },
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1.05, 1, scT),
              THREE.MathUtils.lerp(0.93, 1, scT),
              THREE.MathUtils.lerp(1.03, 1, scT)
            );
            atkSlot.pitchX = THREE.MathUtils.lerp(0.08, 0, easeOutQuad(u));

            const bounceCurve = Math.sin(u * Math.PI);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
              if ((perTarget.damage || 0) === 0) continue;
              const amp = (perTarget.blocked || 0) > 0 ? 0.06 : 0.12;
              ts.hopY = amp * bounceCurve;
              ts.rollZ = 0.06 * Math.sin(u * Math.PI * 2);
            }
          },
          onExit: () => {
            atkSlot.pitchX = 0;
            atkSlot.squashScale.set(1, 1, 1);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              ts.hopY = 0;
              ts.rollZ = 0;
            }
          }
        });
      } else if (baseStyle === 'tail') {
        // tail: strikePoint lệch hông; 250ms quay lưng (spinY -0.6) -> 150ms quét spinY +1.2, contact ở giữa cú quét;
        //       mục tiêu lùi ngang 0.3, 6 hạt bụi, rung 0.06; return xoay spinY về 0 trong 300ms
        const sw = state.swingSign;
        phases.push({
          name: 'windup',
          ms: 250,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.spinY = -0.6 * state.swingSign * e;
            atkSlot.rollZ = -0.06 * state.swingSign * e;
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1, 1.03, e),
              THREE.MathUtils.lerp(1, 0.96, e),
              THREE.MathUtils.lerp(1, 0.98, e)
            );
          }
        });

        phases.push({
          name: 'strike_in',
          ms: 75,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            // Nửa đầu cú quét 150ms: từ -0.6 rad tới 0 rad (contact ngay giữa cú quét)
            atkSlot.spinY = THREE.MathUtils.lerp(-0.6 * state.swingSign, 0, u);
            atkSlot.squashScale.set(1.04, 0.98, 1.04);
          }
        });

        phases.push({
          name: 'contact',
          ms: 0,
          hitStopMs: res.miss ? 0 : 70,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, targetKeys, state, {
              hitStopMs: 70,
              shake: 0.06,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, 6, 3.5);
              }
            });
          }
        });

        phases.push({
          name: 'strike_out',
          ms: 75,
          hitStopMs: 0,
          compressible: null,
          onUpdate: (u) => {
            // Nửa sau cú quét 150ms: quét tiếp từ 0 tới +0.6 rad (tổng +1.2 rad)
            const e = easeOutCubic(u);
            atkSlot.spinY = THREE.MathUtils.lerp(0, 0.6 * state.swingSign, e);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
              if ((perTarget.damage || 0) === 0) continue;
              const latDist = ((perTarget.blocked || 0) > 0 ? 0.15 : 0.3) * e * 0.65;
              ts.lungeOffset.copy(state.sideVec).multiplyScalar(state.swingSign * latDist);
              ts.rollZ = 0.14 * state.swingSign * e;
            }
          }
        });

        phases.push({
          name: 'recoil',
          ms: 180,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            state.returnFromOffset.copy(atkSlot.lungeOffset);
          },
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1.04, 1, scT),
              THREE.MathUtils.lerp(0.98, 1, scT),
              THREE.MathUtils.lerp(1.04, 1, scT)
            );
            const curve = Math.sin((0.35 + 0.65 * easeOutQuad(u)) * Math.PI);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
              if ((perTarget.damage || 0) === 0) continue;
              const latDist = (perTarget.blocked || 0) > 0 ? 0.15 : 0.3;
              ts.lungeOffset.copy(state.sideVec).multiplyScalar(state.swingSign * latDist * curve);
              ts.rollZ = 0.16 * state.swingSign * curve;
            }
          },
          onExit: () => {
            atkSlot.squashScale.set(1, 1, 1);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              ts.lungeOffset.set(0, 0, 0);
              ts.rollZ = 0;
            }
          }
        });
        void sw;
      } else {
        // bite & heavy_bite (cũng dùng cho xúc xắc bậc 1/2/3)
        const isHeavy = baseStyle === 'heavy_bite' || isDiceTier3;
        const windupMs = isHeavy ? 420 : 260;
        const strikeMs = isHeavy ? 140 : 120;
        const jawOpenRad = isHeavy ? 0.6 : 0.45;
        const hitStopMs = isHeavy ? 110 : 70;
        const recoilPush = isHeavy ? 0.35 : 0.25;
        const recoilTiltDeg = isHeavy ? 12 : 8;
        const shakeAmt = isHeavy ? 0.08 : 0.05;

        phases.push({
          name: 'windup',
          ms: windupMs,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            state.windupOffset
              .copy(state.approachDest)
              .addScaledVector(state.dir, isHeavy ? -0.32 : -0.25);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.lungeOffset.lerpVectors(state.approachDest, state.windupOffset, e);
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1, isHeavy ? 1.05 : 1.03, e),
              THREE.MathUtils.lerp(1, isHeavy ? 0.93 : 0.95, e),
              THREE.MathUtils.lerp(1, isHeavy ? 0.96 : 0.97, e)
            );
            atkSlot.pitchX = (isHeavy ? -0.14 : -0.18) * e;
            atkSlot.hopY = isHeavy ? -0.06 * e : 0;
            atkSlot.jawAngle = jawOpenRad * e;
            if (isHeavy) {
              // heavy_bite: lắc đầu nhẹ khi nghiến lấy đà
              atkSlot.boneHeadRoll = Math.sin(u * Math.PI * 4) * 0.14;
              atkSlot.boneHeadYaw = Math.sin(u * Math.PI * 2) * 0.08;
            }
          },
          onExit: () => {
            atkSlot.boneHeadRoll = 0;
            atkSlot.boneHeadYaw = 0;
          }
        });

        phases.push({
          name: 'strike',
          ms: strikeMs,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action));
            // Lao tới đúng contactOffset để hàm chạm thân mục tiêu (lấn 0.08–0.09)
            state.lungePeakOffset.copy(state.contactOffset);
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            atkSlot.lungeOffset.lerpVectors(state.windupOffset, state.lungePeakOffset, e);
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(isHeavy ? 1.05 : 1.03, 0.97, e),
              THREE.MathUtils.lerp(isHeavy ? 0.93 : 0.95, 1.02, e),
              THREE.MathUtils.lerp(isHeavy ? 0.96 : 0.97, 1.08, e)
            );
            atkSlot.pitchX = THREE.MathUtils.lerp(isHeavy ? -0.14 : -0.18, isHeavy ? 0.25 : 0.22, e);
            atkSlot.hopY = THREE.MathUtils.lerp(isHeavy ? -0.06 : 0, 0, e);
            atkSlot.jawAngle = jawOpenRad;
          }
        });

        phases.push({
          name: 'contact',
          ms: 0,
          hitStopMs: res.miss ? 0 : hitStopMs,
          compressible: null,
          onEnter: () => {
            // Đóng hàm dứt khoát trong 40 ms đầu của contact (mục 3)
            atkSlot.jawSnapFrom = atkSlot.jawAngle;
            atkSlot.jawSnapElapsedMs = 0;
            atkSlot.jawSnapDurMs = 40;

            emitContactOutcome(action, targetKeys, state, {
              hitStopMs,
              shake: shakeAmt,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                if (isHeavy) {
                  spawnParticles(impactPos, ARENA_COLORS.DUST, 8, 3.8);
                  spawnParticles(impactPos, ARENA_COLORS.DUST_DARK, 4, 4.2, {
                    minSize: 0.08,
                    maxSize: 0.11
                  });
                } else {
                  spawnParticles(impactPos, ARENA_COLORS.DUST, 6, 3.4);
                }
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 220,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            state.returnFromOffset.copy(atkSlot.lungeOffset);
          },
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(0.97, 1, scT),
              THREE.MathUtils.lerp(1.02, 1, scT),
              THREE.MathUtils.lerp(1.08, 1, scT)
            );
            atkSlot.pitchX = THREE.MathUtils.lerp(isHeavy ? 0.25 : 0.22, 0.04, easeOutQuad(u));

            if (res.counterTaken > 0) {
              const backAmt = Math.sin(u * Math.PI) * 0.2;
              atkSlot.lungeOffset.copy(state.returnFromOffset).addScaledVector(state.dir, -backAmt);
            }

            const recoilCurve = Math.sin(easeOutQuad(u) * Math.PI);
            const tiltRad = THREE.MathUtils.degToRad(recoilTiltDeg);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
              const dmg = perTarget.damage || 0;
              const blk = perTarget.blocked || 0;
              if (dmg === 0) continue;

              const pushDist = blk > 0 ? recoilPush * 0.5 : recoilPush;
              ts.lungeOffset.copy(state.dir).multiplyScalar(pushDist * recoilCurve);
              if (perTarget.stun) {
                ts.rollZ = THREE.MathUtils.degToRad(15) * Math.sin(u * Math.PI * 2);
              } else {
                ts.pitchX = -tiltRad * recoilCurve;
                ts.rollZ = tiltRad * 0.55 * recoilCurve;
              }
            }
          },
          onExit: () => {
            atkSlot.jawAngle = 0;
            atkSlot.squashScale.set(1, 1, 1);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              ts.lungeOffset.set(0, 0, 0);
              ts.pitchX = 0;
              ts.rollZ = 0;
            }
          }
        });
      }

      // Pha return chung (stomp đi về ngắn hơn; tail xoay spinY từ +0.6 về 0 trong 300ms đầu)
      const returnMs = baseStyle === 'stomp' ? 340 : baseStyle === 'tail' || baseStyle === 'claw' ? 400 : 420;
      phases.push({
        name: 'return',
        ms: returnMs,
        hitStopMs: 0,
        compressible: 'move',
        onEnter: () => {
          // Mục 9: Trở về camera mặc định ở pha return
          camState.combatActor = null;
          camState.combatMidpoint = null;
          state.returnFromOffset.copy(atkSlot.lungeOffset);
          state.returnStartSpinY = atkSlot.spinY;
          state.returnStartYaw = atkSlot.yawOverride ?? atkSlot.facingYaw;
          state.returnSteps = 0;
          switchSlotAnimation(atkSlot, true, 1.35);
          for (const tk of targetKeys) {
            const ts = slots[tk];
            if (ts) ts.yawOverride = null;
          }
        },
        onUpdate: (u, elapsedMs) => {
          const e = easeInOutSine(u);
          atkSlot.lungeOffset.copy(state.returnFromOffset).multiplyScalar(1 - e);
          atkSlot.hopY = Math.abs(Math.sin(u * Math.PI * 2)) * 0.14;
          atkSlot.pitchX = THREE.MathUtils.lerp(0.04, 0, e);
          if (baseStyle === 'tail') {
            const spinT = Math.min(1, elapsedMs / 300);
            atkSlot.spinY = THREE.MathUtils.lerp(state.returnStartSpinY || 0, 0, easeOutQuad(spinT));
            atkSlot.yawOverride = lerpYaw(
              state.returnStartYaw,
              atkSlot.facingYaw,
              easeOutQuad(spinT)
            );
          }
          if (state.returnSteps < 1 && u >= 0.5) {
            state.returnSteps = 1;
            onPhase('return', buildPhaseInfo(action));
          }
          if (state.returnSteps < 2 && u >= 0.96) {
            state.returnSteps = 2;
            onPhase('return', buildPhaseInfo(action));
          }
        },
        onExit: () => {
          atkSlot.lungeOffset.set(0, 0, 0);
          atkSlot.hopY = 0;
          atkSlot.pitchX = 0;
          atkSlot.spinY = 0;
          atkSlot.rollZ = 0;
          atkSlot.yawOverride = null;
          atkSlot.mode = 'idle';
          switchSlotAnimation(atkSlot, false, 1.0);
          if (isDice) {
            setDiceRollCard(null);
          }
        }
      });

      return phases;
    };

    // ========================================================================
    // MỤC 4 & 5: BẢY CHIÊU SPECIAL (650 ms gồng người chơi / 800 ms gồng Boss;
    // khi Boss dùng tuyệt kỹ thì đánh Phe A trước rồi 150 ms sau đánh Phe B)
    // ========================================================================
    const createSpecialPhases = (action) => {
      const atkSlot = slots[action.actor];
      const targetKeys = action.targets || ['BOSS'];
      const isMulti = targetKeys.length > 1;
      const firstTargets = isMulti ? [targetKeys[0]] : targetKeys;
      const secondTargets = isMulti ? [targetKeys[1]] : targetKeys;
      const res = action.result || {};
      const perFirst = (isMulti && action.perTargetResults?.[firstTargets[0]]) || res;
      const perSecond = (isMulti && action.perTargetResults?.[secondTargets[0]]) || res;
      const missFirst = (perFirst.damage || 0) === 0 && (perFirst.blocked || 0) === 0;
      const missSecond = (perSecond.damage || 0) === 0 && (perSecond.blocked || 0) === 0;

      const isBossUlt = action.kind === 'boss_special';
      const spType =
        action.animType && action.animType.startsWith('jpb_')
          ? action.animType
          : isBossUlt
          ? inferBossSpecialAnimType(action.bossInfo)
          : 'jpb_theropod_special';

      const state = {
        dir: new THREE.Vector3(0, 0, -1),
        negDir: new THREE.Vector3(0, 0, 1),
        sideVec: new THREE.Vector3(1, 0, 0),
        swingSign: action.actor === 'B' ? -1 : 1,
        contactOffset: new THREE.Vector3(),
        contactOffsetA: new THREE.Vector3(),
        contactOffsetB: new THREE.Vector3(),
        clawContactOffset: new THREE.Vector3(),
        clawContactOffsetB: new THREE.Vector3(),
        headContactOffset: new THREE.Vector3(),
        headContactOffsetB: new THREE.Vector3(),
        approachDest: new THREE.Vector3(),
        windupOffset: new THREE.Vector3(),
        lungePeakOffset: new THREE.Vector3(),
        returnFromOffset: new THREE.Vector3(),
        attackerYaw: atkSlot.facingYaw,
        yawA: atkSlot.facingYaw,
        yawB: atkSlot.facingYaw,
        chargeRoarFired: false,
        actorSelfPopupsShown: false,
        trailStep: 0,
        breachSplashFired: false,
        getImpactPos: null
      };

      const orientCombatants = (g, weaponPart = 'weapon_head', overlap = 0.09) => {
        state.dir.copy(g.dir);
        state.negDir.copy(g.negDir);
        state.sideVec.copy(g.sideVec);
        state.swingSign = action.actor === 'B' ? -1 : 1;
        state.contactOffset.copy(g.contactOffset);
        state.getImpactPos = g.getImpactPos;
        state.attackerYaw = g.attackerYaw;
        atkSlot.yawOverride = g.attackerYaw;

        if (isMulti) {
          const gA = computeStrikeGeometry(atkSlot, firstTargets, weaponPart, overlap);
          const gB = computeStrikeGeometry(atkSlot, secondTargets, weaponPart, overlap);
          state.contactOffsetA.copy(gA.contactOffset);
          state.contactOffsetB.copy(gB.contactOffset);
          state.yawA = gA.attackerYaw;
          state.yawB = gB.attackerYaw;
        } else {
          state.contactOffsetA.copy(g.contactOffset);
          state.contactOffsetB.copy(g.contactOffset);
          state.yawA = g.attackerYaw;
          state.yawB = g.attackerYaw;
          if (action.actor === 'A' || action.actor === 'B') {
            const strikeWorld = atkSlot.basePos.clone().add(g.contactOffset);
            const tgtSlot = slots[targetKeys[0]] || slots.BOSS;
            camState.combatActor = action.actor;
            camState.combatMidpoint = strikeWorld.add(tgtSlot.basePos).multiplyScalar(0.5);
          }
        }

        for (const tk of targetKeys) {
          const ts = slots[tk];
          if (!ts) continue;
          const toAtk = atkSlot.basePos.clone().sub(ts.basePos);
          ts.yawOverride = Math.atan2(toAtk.x, toAtk.z);
        }
      };

      const applySingleTargetRecoil = (tk, pushDist, tiltDeg, curve, uRaw = 0.5) => {
        const ts = slots[tk];
        if (!ts) return;
        const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
        if ((perTarget.damage || 0) === 0) return;
        const effPush = (perTarget.blocked || 0) > 0 ? pushDist * 0.5 : pushDist;
        ts.lungeOffset.copy(state.dir).multiplyScalar(effPush * curve);
        if (perTarget.stun) {
          // Mục 6: Choáng -> nghiêng 15° rồi lắc 2 lần
          ts.rollZ = THREE.MathUtils.degToRad(15) * Math.sin(uRaw * Math.PI * 4);
        } else {
          const tiltRad = THREE.MathUtils.degToRad(tiltDeg);
          ts.pitchX = -tiltRad * curve;
          ts.rollZ = tiltRad * 0.55 * curve;
        }
      };

      const makeStandardRecoil = (ms, pushDist, tiltDeg, recoilTargets = targetKeys) => ({
        name: 'recoil',
        ms,
        hitStopMs: 0,
        compressible: 'move',
        onEnter: () => {
          state.returnFromOffset.copy(atkSlot.lungeOffset);
        },
        onUpdate: (u, elapsedMs) => {
          const scT = Math.min(1, elapsedMs / 120);
          atkSlot.squashScale.lerp(new THREE.Vector3(1, 1, 1), scT);
          atkSlot.pitchX = THREE.MathUtils.lerp(atkSlot.pitchX, 0, easeOutQuad(u) * 0.4);
          atkSlot.hopY = THREE.MathUtils.lerp(atkSlot.hopY, 0, easeOutQuad(u));

          if (res.counterTaken > 0) {
            const backAmt = Math.sin(u * Math.PI) * 0.22;
            atkSlot.lungeOffset.copy(state.returnFromOffset).addScaledVector(state.dir, -backAmt);
          }

          const curve = Math.sin(easeOutQuad(u) * Math.PI);
          for (const tk of recoilTargets) {
            applySingleTargetRecoil(tk, pushDist, tiltDeg, curve, u);
          }
        },
        onExit: () => {
          atkSlot.jawAngle = 0;
          atkSlot.hopY = 0;
          atkSlot.spinY = 0;
          atkSlot.rollZ = 0;
          atkSlot.squashScale.set(1, 1, 1);
          for (const tk of targetKeys) {
            const ts = slots[tk];
            if (!ts) continue;
            ts.lungeOffset.set(0, 0, 0);
            ts.pitchX = 0;
            ts.rollZ = 0;
          }
        }
      });

      const makeStandardReturn = (ms) => ({
        name: 'return',
        ms,
        hitStopMs: 0,
        compressible: 'move',
        onEnter: () => {
          camState.combatActor = null;
          camState.combatMidpoint = null;
          state.returnFromOffset.copy(atkSlot.lungeOffset);
          state.returnStartYaw = atkSlot.yawOverride ?? atkSlot.facingYaw;
          state.returnSteps = 0;
          switchSlotAnimation(atkSlot, true, 1.45);
          for (const tk of targetKeys) {
            const ts = slots[tk];
            if (ts) ts.yawOverride = null;
          }
        },
        onUpdate: (u) => {
          const e = easeInOutSine(u);
          atkSlot.lungeOffset.copy(state.returnFromOffset).multiplyScalar(1 - e);
          atkSlot.hopY = Math.abs(Math.sin(u * Math.PI * 2)) * 0.14;
          atkSlot.pitchX = THREE.MathUtils.lerp(atkSlot.pitchX, 0, e);
          atkSlot.yawOverride = lerpYaw(state.returnStartYaw, atkSlot.facingYaw, Math.min(1, u * 1.8));
          if (state.returnSteps < 1 && u >= 0.5) {
            state.returnSteps = 1;
            onPhase('return', buildPhaseInfo(action));
          }
          if (state.returnSteps < 2 && u >= 0.96) {
            state.returnSteps = 2;
            onPhase('return', buildPhaseInfo(action));
          }
        },
        onExit: () => {
          atkSlot.lungeOffset.set(0, 0, 0);
          atkSlot.hopY = 0;
          atkSlot.pitchX = 0;
          atkSlot.spinY = 0;
          atkSlot.rollZ = 0;
          atkSlot.yawOverride = null;
          atkSlot.mode = 'idle';
          switchSlotAnimation(atkSlot, false, 1.0);
        }
      });

      const phases = [
        buildCommonChargePhase(action, atkSlot, state, isBossUlt ? 800 : 650, {
          showBanner: true,
          isBossUlt
        })
      ];

      if (spType === 'jpb_spino_special') {
        // 2. jpb_spino_special (Cuồng Nộ Đầm Lầy): claw, claw, bite; 6 giọt nước màu xám xanh nhạt;
        //    khi Boss dùng: cào 2 nhát Phe A rồi 150ms sau quật sang đớp Phe B
        phases.push({
          name: 'approach',
          ms: 320,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            const gClawMid = computeStrikeGeometry(atkSlot, targetKeys, 'weapon_claw', 0.08);
            orientCombatants(gClawMid, 'weapon_claw', 0.08);
            const gClawA = isMulti
              ? computeStrikeGeometry(atkSlot, firstTargets, 'weapon_claw', 0.08)
              : gClawMid;
            const gHeadEnd = isMulti
              ? computeStrikeGeometry(atkSlot, secondTargets, 'weapon_head', 0.09)
              : computeStrikeGeometry(atkSlot, targetKeys, 'weapon_head', 0.09);
            state.clawContactOffset.copy(gClawA.contactOffset);
            state.headContactOffset.copy(gHeadEnd.contactOffset);
            state.yawA = gClawA.attackerYaw;
            state.yawB = gHeadEnd.attackerYaw;
            state.approachDest.copy(gClawA.contactOffset).addScaledVector(gClawMid.dir, -0.24);
            state.approachSteps = 0;
            switchSlotAnimation(atkSlot, true, 1.7);
          },
          onUpdate: (u) => {
            const e = easeInOutQuad(u);
            atkSlot.lungeOffset.copy(state.approachDest).multiplyScalar(e);
            atkSlot.hopY = Math.abs(Math.sin(u * Math.PI * 2)) * 0.17;
            atkSlot.yawOverride = lerpYaw(state.attackerYaw, state.yawA, e);
            if (state.approachSteps < 1 && u >= 0.5) {
              state.approachSteps = 1;
              onPhase('approach', buildPhaseInfo(action));
            }
            if (state.approachSteps < 2 && u >= 0.96) {
              state.approachSteps = 2;
              onPhase('approach', buildPhaseInfo(action));
            }
          },
          onExit: () => {
            atkSlot.hopY = 0;
          }
        });

        phases.push({
          name: 'windup',
          ms: 165,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            state.windupOffset.copy(state.approachDest).addScaledVector(state.dir, -0.14);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.lungeOffset.lerpVectors(state.approachDest, state.windupOffset, e);
            atkSlot.rollZ = -0.14 * e;
            atkSlot.spinY = -0.24 * e;
            atkSlot.jawAngle = 0.25 * e;
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 90,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: firstTargets[0] }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            atkSlot.lungeOffset.lerpVectors(state.windupOffset, state.clawContactOffset, e);
            atkSlot.spinY = THREE.MathUtils.lerp(-0.24, 0.28, e);
            atkSlot.rollZ = THREE.MathUtils.lerp(-0.14, 0.12, e);
            atkSlot.pitchX = 0.1 * e;
            atkSlot.squashScale.set(0.98, 1.02, 1.06);
          }
        });

        phases.push({
          name: 'contact_1',
          ms: 0,
          hitStopMs: missFirst ? 0 : 60,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, firstTargets, state, {
              hitStopMs: 60,
              shake: 0.06,
              showPopups: false,
              effectFn: (ts, _as, _st, impactPos) => {
                const ySlash = Math.min(ts.modelHeight * 0.58, Math.max(0.45, atkSlot.modelHeight * 0.65));
                spawnSlashArcs(impactPos, ARENA_COLORS.NEUTRAL, -0.5, ySlash);
                spawnParticles(impactPos, ARENA_COLORS.WATER, 2, 3.4, { yOffset: ySlash });
                spawnParticles(impactPos, ARENA_COLORS.DUST, 2, 2.8, { yOffset: ySlash * 0.8 });
              }
            });
          }
        });

        phases.push({
          name: 'strike_2',
          ms: 120,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: firstTargets[0] }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            atkSlot.spinY = THREE.MathUtils.lerp(0.28, -0.28, e);
            atkSlot.rollZ = THREE.MathUtils.lerp(0.12, -0.14, e);
            const rock = Math.sin(u * Math.PI);
            for (const tk of firstTargets) {
              const ts = slots[tk];
              if (!ts || missFirst) continue;
              ts.rollZ = 0.15 * rock;
              ts.lungeOffset.copy(state.dir).multiplyScalar(0.12 * rock);
            }
          }
        });

        phases.push({
          name: 'contact_2',
          ms: 0,
          hitStopMs: missFirst ? 0 : 60,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, firstTargets, state, {
              hitStopMs: 60,
              shake: 0.06,
              showPopups: isMulti,
              effectFn: (ts, _as, _st, impactPos) => {
                const ySlash = Math.min(ts.modelHeight * 0.56, Math.max(0.42, atkSlot.modelHeight * 0.62));
                spawnSlashArcs(impactPos, ARENA_COLORS.NEUTRAL, 0.5, ySlash);
                spawnParticles(impactPos, ARENA_COLORS.WATER, 2, 3.5, { yOffset: ySlash });
                spawnParticles(impactPos, ARENA_COLORS.DUST, 2, 2.9, { yOffset: ySlash * 0.8 });
              }
            });
          }
        });

        phases.push({
          name: 'strike_3',
          ms: isMulti ? 150 : 120,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: secondTargets[0] }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            atkSlot.lungeOffset.lerpVectors(state.clawContactOffset, state.headContactOffset, e);
            atkSlot.yawOverride = lerpYaw(state.yawA, state.yawB, e);
            atkSlot.spinY = THREE.MathUtils.lerp(-0.28, 0, e);
            atkSlot.rollZ = THREE.MathUtils.lerp(-0.14, 0, e);
            atkSlot.pitchX = THREE.MathUtils.lerp(-0.16, 0.24, e);
            atkSlot.jawAngle = THREE.MathUtils.lerp(0.25, 0.6, Math.min(1, u * 1.4));
            atkSlot.squashScale.set(0.97, 1.02, 1.08);
            if (isMulti) {
              applySingleTargetRecoil(firstTargets[0], 0.34, 11, Math.sin(u * Math.PI));
            }
          },
          onExit: () => {
            if (isMulti && slots[firstTargets[0]]) {
              slots[firstTargets[0]].lungeOffset.set(0, 0, 0);
              slots[firstTargets[0]].pitchX = 0;
              slots[firstTargets[0]].rollZ = 0;
            }
          }
        });

        phases.push({
          name: 'contact_3',
          ms: 0,
          hitStopMs: missSecond ? 0 : 110,
          compressible: null,
          onEnter: () => {
            atkSlot.jawSnapFrom = atkSlot.jawAngle;
            atkSlot.jawSnapElapsedMs = 0;
            atkSlot.jawSnapDurMs = 40;
            emitContactOutcome(action, secondTargets, state, {
              hitStopMs: 110,
              shake: isMulti ? 0.12 : 0.1,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.WATER, 2, 3.8);
                spawnParticles(impactPos, ARENA_COLORS.DUST, 4, 3.6);
              }
            });
          }
        });

        phases.push(makeStandardRecoil(205, 0.38, 12, secondTargets));
        phases.push(makeStandardReturn(390));
      } else if (spType === 'jpb_horn_special') {
        // 3. jpb_horn_special (Thiết Giáp Xung Kích / Bão Tuyết Ngà Khổng Lồ):
        //    ram chạy thẳng từ vị trí gốc, 2 bước tăng tốc; mục tiêu bị đẩy 0.6; vệt bụi; stop 120ms; rung 0.12
        phases.push({
          name: 'windup',
          ms: 290,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            const g = computeStrikeGeometry(atkSlot, targetKeys, 'weapon_head', 0.09);
            orientCombatants(g, 'weapon_head', 0.09);
            atkSlot.yawOverride = state.yawA;
            switchSlotAnimation(atkSlot, false, 1.0);
            state.windupOffset.copy(g.dir).multiplyScalar(-0.32);
            state.pawDustStep = 0;
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.lungeOffset.copy(state.windupOffset).multiplyScalar(e);
            atkSlot.pitchX = 0.22 * e;
            atkSlot.boneHeadPitch = 0.12 * e;
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1, 1.05, e),
              THREE.MathUtils.lerp(1, 0.93, e),
              THREE.MathUtils.lerp(1, 0.95, e)
            );
            const backVel = state.dir.clone().multiplyScalar(-1.8);
            const footPos = atkSlot.basePos.clone().add(atkSlot.lungeOffset);
            if (state.pawDustStep < 1 && u >= 0.28) {
              state.pawDustStep = 1;
              spawnParticles(footPos, ARENA_COLORS.DUST, 2, 2.2, { yOffset: 0.12, biasVel: backVel });
            }
            if (state.pawDustStep < 2 && u >= 0.68) {
              state.pawDustStep = 2;
              spawnParticles(footPos, ARENA_COLORS.DUST, 2, 2.4, { yOffset: 0.12, biasVel: backVel });
            }
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 440,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: firstTargets[0] }));
            state.trailStep = 0;
            switchSlotAnimation(atkSlot, true, 1.8);
          },
          onUpdate: (u) => {
            const accel = Math.pow(u, 1.72);
            atkSlot.lungeOffset.lerpVectors(state.windupOffset, state.contactOffsetA, accel);
            const stepFreq = u < 0.52 ? u / 0.52 : 1 + (u - 0.52) / 0.48;
            atkSlot.hopY = Math.abs(Math.sin(stepFreq * Math.PI)) * (u < 0.52 ? 0.14 : 0.19);
            if (atkSlot.walkAction) {
              atkSlot.walkAction.timeScale = u < 0.52 ? 1.7 : 2.6;
            }
            atkSlot.pitchX = THREE.MathUtils.lerp(0.22, 0.14, u);
            atkSlot.squashScale.set(0.96, 1.01, 1.08);

            const footPos = atkSlot.basePos.clone().add(atkSlot.lungeOffset);
            const backVel = state.dir.clone().multiplyScalar(-2.2);
            if (state.trailStep < 1 && u >= 0.25) {
              state.trailStep = 1;
              spawnParticles(footPos, ARENA_COLORS.DUST, 2, 2.3, { yOffset: 0.12, biasVel: backVel });
            }
            if (state.trailStep < 2 && u >= 0.55) {
              state.trailStep = 2;
              spawnParticles(footPos, ARENA_COLORS.DUST, 2, 2.6, { yOffset: 0.12, biasVel: backVel });
            }
            if (state.trailStep < 3 && u >= 0.82) {
              state.trailStep = 3;
              spawnParticles(footPos, ARENA_COLORS.DUST, 2, 2.8, { yOffset: 0.12, biasVel: backVel });
            }
          },
          onExit: () => {
            atkSlot.hopY = 0;
            switchSlotAnimation(atkSlot, false, 1.0);
          }
        });

        phases.push({
          name: isMulti ? 'contact_1' : 'contact',
          ms: 0,
          hitStopMs: missFirst ? 0 : isMulti ? 80 : 120,
          compressible: null,
          onEnter: () => {
            atkSlot.boneHeadPitch = 0;
            emitContactOutcome(action, firstTargets, state, {
              hitStopMs: isMulti ? 80 : 120,
              shake: isMulti ? 0.1 : 0.12,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, isMulti ? 3 : 6, 3.8, { yOffset: 0.3 });
              }
            });
          }
        });

        if (isMulti) {
          phases.push({
            name: 'strike_2',
            ms: 150,
            hitStopMs: 0,
            compressible: null,
            onEnter: () => {
              onPhase('strike', buildPhaseInfo(action, { target: secondTargets[0] }));
            },
            onUpdate: (u) => {
              const e = easeOutCubic(u);
              atkSlot.lungeOffset.lerpVectors(state.contactOffsetA, state.contactOffsetB, e);
              atkSlot.yawOverride = lerpYaw(state.yawA, state.yawB, e);
              atkSlot.spinY = Math.sin(u * Math.PI) * 0.24;
              atkSlot.pitchX = THREE.MathUtils.lerp(0.18, 0.1, u);
              applySingleTargetRecoil(firstTargets[0], 0.6, 15, Math.sin(u * Math.PI));
            },
            onExit: () => {
              atkSlot.spinY = 0;
              if (slots[firstTargets[0]]) {
                slots[firstTargets[0]].lungeOffset.set(0, 0, 0);
                slots[firstTargets[0]].pitchX = 0;
                slots[firstTargets[0]].rollZ = 0;
              }
            }
          });

          phases.push({
            name: 'contact_2',
            ms: 0,
            hitStopMs: missSecond ? 0 : 120,
            compressible: null,
            onEnter: () => {
              emitContactOutcome(action, secondTargets, state, {
                hitStopMs: 120,
                shake: 0.12,
                showPopups: true,
                effectFn: (_ts, _as, _st, impactPos) => {
                  spawnParticles(impactPos, ARENA_COLORS.DUST, 3, 3.8, { yOffset: 0.3 });
                }
              });
            }
          });
        }

        phases.push(makeStandardRecoil(260, 0.6, 15, secondTargets));
        phases.push(makeStandardReturn(440));
      } else if (spType === 'jpb_raptor_special') {
        // 4. jpb_raptor_special (Đột Kích Bầy Đàn):
        //    tăng độ cao phóng vòng cung hopY đỉnh 1.75 (380 ms) để nhìn thật rõ từ camera máy chiếu;
        //    đáp xuống mục tiêu + claw 2 nhát (Boss: vồ Phe A rồi 150ms sau bật ngang vồ Phe B)
        phases.push({
          name: 'approach',
          ms: 220,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            const g = computeStrikeGeometry(atkSlot, targetKeys, 'weapon_claw', 0.09);
            orientCombatants(g, 'weapon_claw', 0.09);
            state.clawContactOffset.copy(state.contactOffsetA);
            state.clawContactOffsetB.copy(state.contactOffsetB);
            state.approachDest.copy(state.contactOffsetA).multiplyScalar(0.34);
            atkSlot.yawOverride = state.yawA;
            state.approachSteps = 0;
            switchSlotAnimation(atkSlot, true, 1.9);
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.lungeOffset.copy(state.approachDest).multiplyScalar(e);
            atkSlot.hopY = Math.abs(Math.sin(u * Math.PI)) * 0.12;
            if (state.approachSteps < 1 && u >= 0.85) {
              state.approachSteps = 1;
              onPhase('approach', buildPhaseInfo(action));
            }
          },
          onExit: () => {
            atkSlot.hopY = 0;
          }
        });

        phases.push({
          name: 'windup_pounce',
          ms: 380,
          hitStopMs: 0,
          compressible: null,
          isArcPhase: true,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            // Quỹ đạo parabol cao hopY đỉnh 1.75 trong 380ms đáp thẳng lên thân mục tiêu
            atkSlot.lungeOffset.lerpVectors(state.approachDest, state.clawContactOffset, easeInOutSine(u));
            atkSlot.hopY = 4 * u * (1 - u) * 1.75;
            atkSlot.pitchX = THREE.MathUtils.lerp(-0.42, 0.3, u);
            atkSlot.jawAngle = 0.48 * Math.sin(u * Math.PI);
            atkSlot.squashScale.set(0.96, 1.05, 1.07);
          },
          onExit: () => {
            atkSlot.hopY = 0;
            atkSlot.jawAngle = 0;
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 70,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: firstTargets[0] }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            atkSlot.spinY = THREE.MathUtils.lerp(-0.26, 0.3, e);
            atkSlot.rollZ = THREE.MathUtils.lerp(-0.14, 0.14, e);
            atkSlot.pitchX = 0.14;
          }
        });

        phases.push({
          name: 'contact_1',
          ms: 0,
          hitStopMs: missFirst ? 0 : 70,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, firstTargets, state, {
              hitStopMs: 70,
              shake: 0.06,
              showPopups: isMulti,
              effectFn: (ts, _as, _st, impactPos) => {
                const ySlash = Math.min(ts.modelHeight * 0.58, Math.max(0.45, atkSlot.modelHeight * 0.75));
                spawnSlashArcs(impactPos, ARENA_COLORS.NEUTRAL, -0.52, ySlash);
                spawnParticles(impactPos, ARENA_COLORS.DUST, 6, 3.3, { yOffset: ySlash * 0.85 });
              }
            });
          }
        });

        phases.push({
          name: 'strike_2',
          ms: isMulti ? 150 : 130,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: secondTargets[0] }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            if (isMulti) {
              atkSlot.lungeOffset.lerpVectors(state.clawContactOffset, state.clawContactOffsetB, e);
              atkSlot.yawOverride = lerpYaw(state.yawA, state.yawB, e);
              atkSlot.hopY = Math.sin(u * Math.PI) * 0.55;
            }
            atkSlot.spinY = THREE.MathUtils.lerp(0.3, -0.3, e);
            atkSlot.rollZ = THREE.MathUtils.lerp(0.14, -0.14, e);
            const shake1 = Math.sin(u * Math.PI);
            for (const tk of firstTargets) {
              const ts = slots[tk];
              if (!ts || missFirst) continue;
              ts.rollZ = 0.16 * shake1;
              ts.lungeOffset.copy(state.dir).multiplyScalar(0.18 * shake1);
            }
          },
          onExit: () => {
            atkSlot.hopY = 0;
            if (isMulti && slots[firstTargets[0]]) {
              slots[firstTargets[0]].lungeOffset.set(0, 0, 0);
              slots[firstTargets[0]].rollZ = 0;
            }
          }
        });

        phases.push({
          name: 'contact_2',
          ms: 0,
          hitStopMs: missSecond ? 0 : 110,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, secondTargets, state, {
              hitStopMs: 110,
              shake: isMulti ? 0.12 : 0.1,
              showPopups: true,
              effectFn: (ts, _as, _st, impactPos) => {
                const ySlash = Math.min(ts.modelHeight * 0.55, Math.max(0.42, atkSlot.modelHeight * 0.7));
                spawnSlashArcs(impactPos, ARENA_COLORS.NEUTRAL, 0.52, ySlash);
                spawnParticles(impactPos, ARENA_COLORS.DUST, 8, 3.6, { yOffset: ySlash * 0.85 });
              }
            });
          }
        });

        phases.push(makeStandardRecoil(205, 0.34, 11, secondTargets));
        phases.push(makeStandardReturn(410));
      } else if (spType === 'jpb_tail_special') {
        // 5. jpb_tail_special (Xoáy Đuôi Thagomizer):
        //    xoay trọn 360° trong 450 ms; contact ở 180° (Phe A / Boss) và 360° (Phe B / Boss); stop 70 / 110 ms
        phases.push({
          name: 'approach',
          ms: 340,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            const gTail = computeStrikeGeometry(atkSlot, targetKeys, 'weapon_tail', 0.09);
            orientCombatants(gTail, 'weapon_tail', 0.09);
            state.approachDest
              .copy(isMulti ? state.contactOffsetA : gTail.contactOffset)
              .addScaledVector(gTail.sideVec, -state.swingSign * (isMulti ? 0.05 : 0.18));
            state.approachSteps = 0;
            switchSlotAnimation(atkSlot, true, 1.65);
          },
          onUpdate: (u) => {
            const e = easeInOutQuad(u);
            atkSlot.lungeOffset.copy(state.approachDest).multiplyScalar(e);
            atkSlot.hopY = Math.abs(Math.sin(u * Math.PI * 2)) * 0.15;
            if (state.approachSteps < 1 && u >= 0.5) {
              state.approachSteps = 1;
              onPhase('approach', buildPhaseInfo(action));
            }
            if (state.approachSteps < 2 && u >= 0.96) {
              state.approachSteps = 2;
              onPhase('approach', buildPhaseInfo(action));
            }
          },
          onExit: () => {
            atkSlot.hopY = 0;
          }
        });

        phases.push({
          name: 'windup',
          ms: 150,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.spinY = -0.32 * state.swingSign * e;
            atkSlot.squashScale.set(1.03, 0.95, 0.98);
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 225,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: firstTargets[0] }));
          },
          onUpdate: (u) => {
            atkSlot.spinY = THREE.MathUtils.lerp(-0.32 * state.swingSign, Math.PI * state.swingSign, u);
            atkSlot.hopY = Math.sin(u * Math.PI) * 0.08;
            atkSlot.squashScale.set(1.04, 0.98, 1.04);
          }
        });

        phases.push({
          name: 'contact_1',
          ms: 0,
          hitStopMs: missFirst ? 0 : 70,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, firstTargets, state, {
              hitStopMs: 70,
              shake: 0.06,
              showPopups: isMulti,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, 6, 3.6);
              }
            });
          }
        });

        phases.push({
          name: 'strike_2',
          ms: 225,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: secondTargets[0] }));
          },
          onUpdate: (u) => {
            if (isMulti) {
              atkSlot.lungeOffset.lerpVectors(state.approachDest, state.contactOffsetB, easeInOutSine(u));
            }
            atkSlot.spinY = THREE.MathUtils.lerp(Math.PI * state.swingSign, Math.PI * 2 * state.swingSign, u);
            atkSlot.hopY = Math.sin(u * Math.PI) * 0.1;
            const rock = Math.sin(u * Math.PI);
            for (const tk of firstTargets) {
              const ts = slots[tk];
              if (!ts || missFirst) continue;
              ts.lungeOffset.copy(state.sideVec).multiplyScalar(state.swingSign * 0.24 * rock);
              ts.rollZ = 0.14 * state.swingSign * rock;
            }
          },
          onExit: () => {
            if (isMulti && slots[firstTargets[0]]) {
              slots[firstTargets[0]].lungeOffset.set(0, 0, 0);
              slots[firstTargets[0]].rollZ = 0;
            }
          }
        });

        phases.push({
          name: 'contact_2',
          ms: 0,
          hitStopMs: missSecond ? 0 : 110,
          compressible: null,
          onEnter: () => {
            atkSlot.spinY = 0;
            emitContactOutcome(action, secondTargets, state, {
              hitStopMs: 110,
              shake: isMulti ? 0.12 : 0.1,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, 8, 3.9);
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 215,
          hitStopMs: 0,
          compressible: 'move',
          onUpdate: (u) => {
            const curve = Math.sin(easeOutQuad(u) * Math.PI);
            atkSlot.squashScale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, u * 2));
            for (const tk of secondTargets) {
              const ts = slots[tk];
              if (!ts) continue;
              const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
              if ((perTarget.damage || 0) === 0) continue;
              const mult = (perTarget.blocked || 0) > 0 ? 0.5 : 1;
              ts.lungeOffset
                .copy(state.sideVec)
                .multiplyScalar(state.swingSign * 0.36 * mult * curve)
                .addScaledVector(state.dir, 0.2 * mult * curve);
              ts.rollZ = 0.18 * state.swingSign * curve;
            }
          },
          onExit: () => {
            atkSlot.squashScale.set(1, 1, 1);
            for (const tk of targetKeys) {
              const ts = slots[tk];
              if (!ts) continue;
              ts.lungeOffset.set(0, 0, 0);
              ts.rollZ = 0;
            }
          }
        });
        phases.push(makeStandardReturn(395));
      } else if (spType === 'jpb_stomp_special') {
        // 6. jpb_stomp_special (Địa Chấn Huỷ Diệt):
        //    chồm thật cao (pitchX -0.5, hopY 0.5, 500 ms), dập; vòng bụi bán kính 3; mọi con trên sân nảy 0.08
        phases.push({
          name: 'approach',
          ms: 290,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            const g = computeStrikeGeometry(atkSlot, targetKeys, 'weapon_head', 0.08);
            orientCombatants(g, 'weapon_head', 0.08);
            if (isMulti) {
              // Sửa lỗi Boss Brachiosaurus (ô 14) dậm quá xa: tiến ~75% quãng đường để chân trước áp sát (~1.15 đơn vị trước hàng A-B) và vòng bụi r=3 lan qua chân cả 2 phe
              const frontFootLead = (atkSlot.combatBodyFrontZ || 1.1) * 0.82;
              const stompTravel = THREE.MathUtils.clamp(
                g.totalDist - frontFootLead - 1.15,
                g.totalDist * 0.58,
                g.totalDist - 0.9
              );
              state.approachDest.copy(g.dir).multiplyScalar(stompTravel);
            } else {
              state.approachDest.copy(g.contactOffset).multiplyScalar(0.72);
            }
            state.approachSteps = 0;
            switchSlotAnimation(atkSlot, true, 1.55);
          },
          onUpdate: (u) => {
            const e = easeInOutQuad(u);
            atkSlot.lungeOffset.copy(state.approachDest).multiplyScalar(e);
            atkSlot.hopY = Math.abs(Math.sin(u * Math.PI * 2)) * 0.12;
            if (state.approachSteps < 1 && u >= 0.5) {
              state.approachSteps = 1;
              onPhase('approach', buildPhaseInfo(action));
            }
            if (state.approachSteps < 2 && u >= 0.96) {
              state.approachSteps = 2;
              onPhase('approach', buildPhaseInfo(action));
            }
          },
          onExit: () => {
            atkSlot.hopY = 0;
          }
        });

        phases.push({
          name: 'windup',
          ms: 500,
          hitStopMs: 0,
          compressible: null,
          isArcPhase: true,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.pitchX = -0.5 * e;
            atkSlot.hopY = 0.5 * e;
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1, 0.97, e),
              THREE.MathUtils.lerp(1, 1.08, e),
              THREE.MathUtils.lerp(1, 0.97, e)
            );
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 120,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: firstTargets[0] }));
          },
          onUpdate: (u) => {
            const e = easeInQuad(u);
            atkSlot.hopY = THREE.MathUtils.lerp(0.5, 0, e);
            atkSlot.pitchX = THREE.MathUtils.lerp(-0.5, 0.1, e);
            atkSlot.squashScale.set(1.06, 0.92, 1.04);
          }
        });

        phases.push({
          name: isMulti ? 'contact_1' : 'contact',
          ms: 0,
          hitStopMs: missFirst ? 0 : isMulti ? 80 : 130,
          compressible: null,
          onEnter: () => {
            atkSlot.hopY = 0;
            const slamPos = atkSlot.basePos
              .clone()
              .add(atkSlot.lungeOffset)
              .addScaledVector(state.dir, (atkSlot.combatBodyFrontZ || 1.0) * 0.82);
            spawnShockwave(slamPos, ARENA_COLORS.DUST, 3.0, {
              startRadius: 0.7,
              durationSec: 0.55,
              maxOpacity: 0.35
            });
            emitContactOutcome(action, firstTargets, state, {
              hitStopMs: isMulti ? 80 : 130,
              shake: 0.14,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(slamPos, ARENA_COLORS.DUST, isMulti ? 6 : 10, 3.6, { yOffset: 0.14 });
                spawnParticles(impactPos, ARENA_COLORS.DUST_DARK, isMulti ? 4 : 6, 3.2, { yOffset: 0.16 });
              }
            });
          }
        });

        if (isMulti) {
          phases.push({
            name: 'strike_2',
            ms: 150,
            hitStopMs: 0,
            compressible: null,
            onUpdate: (u) => {
              const bA = Math.sin(u * Math.PI);
              if (slots[firstTargets[0]] && !missFirst) {
                slots[firstTargets[0]].hopY = 0.14 * bA;
                slots[firstTargets[0]].rollZ = 0.07 * Math.sin(u * Math.PI * 2);
              }
            },
            onExit: () => {
              if (slots[firstTargets[0]]) {
                slots[firstTargets[0]].hopY = 0;
                slots[firstTargets[0]].rollZ = 0;
              }
            }
          });

          phases.push({
            name: 'contact_2',
            ms: 0,
            hitStopMs: missSecond ? 0 : 105,
            compressible: null,
            onEnter: () => {
              emitContactOutcome(action, secondTargets, state, {
                hitStopMs: 105,
                shake: 0.12,
                showPopups: true,
                effectFn: (_ts, _as, _st, impactPos) => {
                  spawnParticles(impactPos, ARENA_COLORS.DUST_DARK, 4, 3.2, { yOffset: 0.16 });
                }
              });
            }
          });
        }

        phases.push({
          name: 'recoil',
          ms: 240,
          hitStopMs: 0,
          compressible: 'move',
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            atkSlot.squashScale.lerp(new THREE.Vector3(1, 1, 1), scT);
            atkSlot.pitchX = THREE.MathUtils.lerp(0.1, 0, easeOutQuad(u));

            const bounce = Math.sin(u * Math.PI);
            for (const k of ['A', 'B', 'BOSS']) {
              if (k === action.actor) continue;
              if (isMulti && k === firstTargets[0]) continue;
              const s = slots[k];
              if (!s || !s.root.visible) continue;
              const isTarget = secondTargets.includes(k);
              const amp = isTarget && !missSecond ? 0.14 : 0.08;
              s.hopY = amp * bounce;
              if (isTarget && !missSecond) {
                s.rollZ = 0.07 * Math.sin(u * Math.PI * 2);
              }
            }
          },
          onExit: () => {
            atkSlot.pitchX = 0;
            atkSlot.squashScale.set(1, 1, 1);
            for (const k of ['A', 'B', 'BOSS']) {
              if (k === action.actor) continue;
              slots[k].hopY = 0;
              slots[k].rollZ = 0;
            }
          }
        });
        phases.push(makeStandardReturn(350));
      } else if (spType === 'jpb_marine_special') {
        // 7. jpb_marine_special (Vực Thẳm Tử Thần):
        //    chìm xuống -0.6 trong 200 ms, trồi lên theo vòng cung 1.0 và cắn; 10 giọt nước
        phases.push({
          name: 'windup_dive',
          ms: 200,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            const g = computeStrikeGeometry(atkSlot, targetKeys, 'weapon_head', 0.09);
            orientCombatants(g, 'weapon_head', 0.09);
            atkSlot.yawOverride = state.yawA;
            switchSlotAnimation(atkSlot, false, 1.0);
            spawnParticles(atkSlot.basePos, ARENA_COLORS.WATER, 4, 2.8, { yOffset: 0.18 });
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeInQuad(u);
            atkSlot.hopY = -0.6 * e;
            atkSlot.pitchX = 0.24 * e;
          }
        });

        phases.push({
          name: 'approach_glide',
          ms: 250,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            const glideBack = Math.min(0.95, state.contactOffsetA.length() * 0.45);
            state.approachDest.copy(state.contactOffsetA).addScaledVector(state.dir, -glideBack);
            state.approachSteps = 0;
          },
          onUpdate: (u) => {
            atkSlot.lungeOffset.copy(state.approachDest).multiplyScalar(easeInOutQuad(u));
            atkSlot.hopY = -0.6;
            atkSlot.pitchX = 0.1;
            if (state.approachSteps < 1 && u >= 0.65) {
              state.approachSteps = 1;
              onPhase('approach', buildPhaseInfo(action));
            }
          }
        });

        phases.push({
          name: 'strike_breach',
          ms: 330,
          hitStopMs: 0,
          compressible: null,
          isArcPhase: true,
          onEnter: () => {
            state.breachSplashFired = false;
            onPhase('strike', buildPhaseInfo(action, { target: firstTargets[0] }));
          },
          onUpdate: (u) => {
            atkSlot.lungeOffset.lerpVectors(state.approachDest, state.contactOffsetA, easeOutCubic(u));
            const baseRise = THREE.MathUtils.lerp(-0.6, 0, easeOutQuad(u));
            const arcBump = Math.sin(u * Math.PI) * 0.72;
            atkSlot.hopY = baseRise + arcBump;
            atkSlot.pitchX = THREE.MathUtils.lerp(-0.42, 0.26, u);
            atkSlot.jawAngle = 0.62;
            atkSlot.squashScale.set(0.96, 1.03, 1.08);

            if (!state.breachSplashFired && u >= 0.18) {
              state.breachSplashFired = true;
              const emergePos = atkSlot.basePos.clone().add(atkSlot.lungeOffset);
              spawnParticles(emergePos, ARENA_COLORS.WATER, 6, 3.8, { yOffset: 0.22 });
            }
          }
        });

        phases.push({
          name: isMulti ? 'contact_1' : 'contact',
          ms: 0,
          hitStopMs: missFirst ? 0 : isMulti ? 80 : 120,
          compressible: null,
          onEnter: () => {
            atkSlot.hopY = 0;
            atkSlot.jawSnapFrom = atkSlot.jawAngle;
            atkSlot.jawSnapElapsedMs = 0;
            atkSlot.jawSnapDurMs = 40;
            emitContactOutcome(action, firstTargets, state, {
              hitStopMs: isMulti ? 80 : 120,
              shake: isMulti ? 0.1 : 0.12,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, isMulti ? 3 : 6, 3.5);
              }
            });
          }
        });

        if (isMulti) {
          phases.push({
            name: 'strike_2',
            ms: 150,
            hitStopMs: 0,
            compressible: null,
            onEnter: () => {
              onPhase('strike', buildPhaseInfo(action, { target: secondTargets[0] }));
            },
            onUpdate: (u) => {
              const e = easeOutCubic(u);
              atkSlot.lungeOffset.lerpVectors(state.contactOffsetA, state.contactOffsetB, e);
              atkSlot.yawOverride = lerpYaw(state.yawA, state.yawB, e);
              atkSlot.hopY = Math.sin(u * Math.PI) * 0.26;
              atkSlot.jawAngle = THREE.MathUtils.lerp(0.15, 0.58, Math.min(1, u * 1.4));
              atkSlot.pitchX = THREE.MathUtils.lerp(-0.14, 0.24, u);
              applySingleTargetRecoil(firstTargets[0], 0.42, 13, Math.sin(u * Math.PI));
            },
            onExit: () => {
              atkSlot.hopY = 0;
              if (slots[firstTargets[0]]) {
                slots[firstTargets[0]].lungeOffset.set(0, 0, 0);
                slots[firstTargets[0]].pitchX = 0;
                slots[firstTargets[0]].rollZ = 0;
              }
            }
          });

          phases.push({
            name: 'contact_2',
            ms: 0,
            hitStopMs: missSecond ? 0 : 115,
            compressible: null,
            onEnter: () => {
              atkSlot.jawSnapFrom = atkSlot.jawAngle;
              atkSlot.jawSnapElapsedMs = 0;
              atkSlot.jawSnapDurMs = 40;
              emitContactOutcome(action, secondTargets, state, {
                hitStopMs: 115,
                shake: 0.12,
                showPopups: true,
                effectFn: (_ts, _as, _st, impactPos) => {
                  spawnParticles(impactPos, ARENA_COLORS.DUST, 3, 3.5);
                }
              });
            }
          });
        }

        phases.push(makeStandardRecoil(220, 0.42, 13, secondTargets));
        phases.push(makeStandardReturn(420));
      } else {
        // 1. jpb_theropod_special (Cú Cắn Bạo Chúa – T-rex):
        //    tăng cú nhảy lên hopY 0.6 (270 ms) để nhìn rõ từ camera máy chiếu rồi cắn bổ xuống;
        //    khi Boss dùng: cắn bổ Phe A rồi 150 ms sau táp sang Phe B
        phases.push({
          name: 'approach',
          ms: 330,
          hitStopMs: 0,
          compressible: 'move',
          onEnter: () => {
            const g = computeStrikeGeometry(atkSlot, targetKeys, 'weapon_head', 0.09);
            orientCombatants(g, 'weapon_head', 0.09);
            const backDist = Math.min(0.52, g.contactTravelDist * 0.45);
            state.approachDest.copy(state.contactOffsetA).addScaledVector(g.dir, -backDist);
            atkSlot.yawOverride = state.yawA;
            state.approachSteps = 0;
            switchSlotAnimation(atkSlot, true, 1.65);
          },
          onUpdate: (u) => {
            const e = easeInOutQuad(u);
            atkSlot.lungeOffset.copy(state.approachDest).multiplyScalar(e);
            atkSlot.hopY = Math.abs(Math.sin(u * Math.PI * 2)) * 0.18;
            if (state.approachSteps < 1 && u >= 0.5) {
              state.approachSteps = 1;
              onPhase('approach', buildPhaseInfo(action));
            }
            if (state.approachSteps < 2 && u >= 0.96) {
              state.approachSteps = 2;
              onPhase('approach', buildPhaseInfo(action));
            }
          },
          onExit: () => {
            atkSlot.hopY = 0;
          }
        });

        phases.push({
          name: 'windup',
          ms: isMulti ? 290 : 320,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(atkSlot, false, 1.0);
            state.windupOffset.copy(state.approachDest).addScaledVector(state.dir, -0.26);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            atkSlot.lungeOffset.lerpVectors(state.approachDest, state.windupOffset, e);
            atkSlot.hopY = -0.08 * e;
            atkSlot.pitchX = -0.18 * e;
            atkSlot.jawAngle = 0.64 * e;
            atkSlot.boneHeadRoll = Math.sin(u * Math.PI * 4) * 0.15;
            atkSlot.boneHeadYaw = Math.sin(u * Math.PI * 2) * 0.09;
            atkSlot.squashScale.set(
              THREE.MathUtils.lerp(1, 1.06, e),
              THREE.MathUtils.lerp(1, 0.92, e),
              THREE.MathUtils.lerp(1, 0.95, e)
            );
          },
          onExit: () => {
            atkSlot.boneHeadRoll = 0;
            atkSlot.boneHeadYaw = 0;
          }
        });

        phases.push({
          name: 'strike_leap',
          ms: 270,
          hitStopMs: 0,
          compressible: null,
          isArcPhase: true,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: firstTargets[0] }));
          },
          onUpdate: (u) => {
            // Nhảy vọt lên hopY 0.6 rồi cắn bổ xuống đúng contactOffsetA
            const e = easeOutCubic(u);
            atkSlot.lungeOffset.lerpVectors(state.windupOffset, state.contactOffsetA, e);
            atkSlot.hopY = Math.sin(u * Math.PI) * 0.6;
            atkSlot.pitchX = THREE.MathUtils.lerp(-0.3, 0.3, u);
            atkSlot.jawAngle = 0.64;
            atkSlot.squashScale.set(0.96, 1.03, 1.08);
          },
          onExit: () => {
            atkSlot.hopY = 0;
          }
        });

        phases.push({
          name: isMulti ? 'contact_1' : 'contact',
          ms: 0,
          hitStopMs: missFirst ? 0 : isMulti ? 85 : 130,
          compressible: null,
          onEnter: () => {
            atkSlot.jawSnapFrom = atkSlot.jawAngle;
            atkSlot.jawSnapElapsedMs = 0;
            atkSlot.jawSnapDurMs = 40;
            emitContactOutcome(action, firstTargets, state, {
              hitStopMs: isMulti ? 85 : 130,
              shake: isMulti ? 0.1 : 0.12,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, isMulti ? 5 : 10, 3.9);
                spawnParticles(impactPos, ARENA_COLORS.DUST_DARK, isMulti ? 3 : 6, 4.2, {
                  minSize: 0.08,
                  maxSize: 0.11
                });
              }
            });
          }
        });

        if (isMulti) {
          phases.push({
            name: 'strike_2',
            ms: 150,
            hitStopMs: 0,
            compressible: null,
            onEnter: () => {
              onPhase('strike', buildPhaseInfo(action, { target: secondTargets[0] }));
            },
            onUpdate: (u) => {
              const e = easeOutCubic(u);
              atkSlot.lungeOffset.lerpVectors(state.contactOffsetA, state.contactOffsetB, e);
              atkSlot.yawOverride = lerpYaw(state.yawA, state.yawB, e);
              atkSlot.hopY = Math.sin(u * Math.PI) * 0.24;
              atkSlot.pitchX = THREE.MathUtils.lerp(-0.18, 0.28, u);
              atkSlot.jawAngle = THREE.MathUtils.lerp(0.18, 0.62, Math.min(1, u * 1.45));
              applySingleTargetRecoil(firstTargets[0], 0.44, 14, Math.sin(u * Math.PI));
            },
            onExit: () => {
              atkSlot.hopY = 0;
              if (slots[firstTargets[0]]) {
                slots[firstTargets[0]].lungeOffset.set(0, 0, 0);
                slots[firstTargets[0]].pitchX = 0;
                slots[firstTargets[0]].rollZ = 0;
              }
            }
          });

          phases.push({
            name: 'contact_2',
            ms: 0,
            hitStopMs: missSecond ? 0 : 120,
            compressible: null,
            onEnter: () => {
              atkSlot.jawSnapFrom = atkSlot.jawAngle;
              atkSlot.jawSnapElapsedMs = 0;
              atkSlot.jawSnapDurMs = 40;
              emitContactOutcome(action, secondTargets, state, {
                hitStopMs: 120,
                shake: 0.12,
                showPopups: true,
                effectFn: (_ts, _as, _st, impactPos) => {
                  spawnParticles(impactPos, ARENA_COLORS.DUST, 5, 3.9);
                  spawnParticles(impactPos, ARENA_COLORS.DUST_DARK, 3, 4.2, {
                    minSize: 0.08,
                    maxSize: 0.11
                  });
                }
              });
            }
          });
        }

        phases.push(makeStandardRecoil(210, 0.44, 14, secondTargets));
        phases.push(makeStandardReturn(390));
      }

      return phases;
    };

    // ========================================================================
    // MỤC 5: ĐÒN ĐÁNH THƯỜNG CỦA BOSS (NORMAL_STRIKE)
    // Boss tiến tới điểm trước khoảng giữa Phe A và Phe B; đánh Phe A rồi 150 ms sau đánh Phe B
    // (bite/heavy_bite: 2 cú đớp; claw: 2 nhát cào A->B; ram: húc A rồi quệt B; tail & stomp: 1 cú quét/dập, 2 contact)
    // ========================================================================
    const createBossNormalPhases = (action) => {
      const bs = slots.BOSS;
      const cid = action.creatureId;
      const style = action.animType || inferBossNormalAnimType(action.bossInfo);
      const weaponPart =
        style === 'claw'
          ? 'weapon_claw'
          : style === 'tail'
          ? 'weapon_tail'
          : 'weapon_head';
      const overlap = style === 'ram' || style === 'heavy_bite' ? 0.09 : 0.08;

      const perA = action.perTargetResults?.A || action.result || {};
      const perB = action.perTargetResults?.B || action.result || {};
      const missA = (perA.damage || 0) === 0 && (perA.blocked || 0) === 0;
      const missB = (perB.damage || 0) === 0 && (perB.blocked || 0) === 0;

      const state = {
        dir: new THREE.Vector3(0, 0, 1),
        sideVec: new THREE.Vector3(-1, 0, 0),
        midApproach: new THREE.Vector3(),
        windupOffset: new THREE.Vector3(),
        contactA: new THREE.Vector3(),
        contactB: new THREE.Vector3(),
        returnFromOffset: new THREE.Vector3(),
        midYaw: 0,
        yawA: 0,
        yawB: 0,
        pawDustStep: 0,
        actorSelfPopupsShown: false,
        getImpactPos: null
      };

      const applyRecoilOne = (tk, pushDist, tiltDeg, curve, uRaw = 0.5) => {
        const ts = slots[tk];
        const pt = tk === 'A' ? perA : perB;
        if (!ts || (pt.damage || 0) === 0) return;
        const eff = (pt.blocked || 0) > 0 ? pushDist * 0.5 : pushDist;
        ts.lungeOffset.copy(state.dir).multiplyScalar(eff * curve);
        if (pt.stun) {
          ts.rollZ = THREE.MathUtils.degToRad(15) * Math.sin(uRaw * Math.PI * 4);
        } else {
          const tiltRad = THREE.MathUtils.degToRad(tiltDeg);
          ts.pitchX = -tiltRad * curve;
          ts.rollZ = (tk === 'A' ? -1 : 1) * tiltRad * 0.55 * curve;
        }
      };

      const phases = [];
      const approachMs = style === 'stomp' ? 300 : 340;

      phases.push({
        name: 'approach',
        ms: approachMs,
        hitStopMs: 0,
        compressible: 'move',
        onEnter: () => {
          bs.mode = 'timeline';
          const gMid = computeStrikeGeometry(bs, ['A', 'B'], weaponPart, overlap);
          const gA = computeStrikeGeometry(bs, ['A'], weaponPart, overlap);
          const gB = computeStrikeGeometry(bs, ['B'], weaponPart, overlap);
          state.dir.copy(gMid.dir);
          state.sideVec.copy(gMid.sideVec);
          state.getImpactPos = gMid.getImpactPos;
          state.midYaw = gMid.attackerYaw;
          state.yawA = gA.attackerYaw;
          state.yawB = gB.attackerYaw;
          state.contactA.copy(gA.contactOffset);
          state.contactB.copy(gB.contactOffset);

          if (style === 'stomp') {
            // Sửa lỗi Boss loài cổ dài (Brachiosaurus ô 14) dậm từ quá xa:
            // cho Boss tiến ~75% quãng đường để chân trước đặt sát (~1.15 đơn vị trước hàng A-B, cách chân mỗi phe ~1.81 đơn vị) và vòng bụi r=2.5 lan trọn qua chân cả 2 phe
            const frontFootLead = (bs.combatBodyFrontZ || 1.1) * 0.82;
            const stompTravel = THREE.MathUtils.clamp(
              gMid.totalDist - frontFootLead - 1.15,
              gMid.totalDist * 0.58,
              gMid.totalDist - 0.9
            );
            state.midApproach.copy(gMid.dir).multiplyScalar(stompTravel);
          } else if (style === 'tail') {
            state.midApproach.copy(gMid.contactOffset);
          } else if (style === 'ram') {
            const back = Math.min(0.55, gMid.contactTravelDist * 0.5);
            state.midApproach.copy(gMid.contactOffset).addScaledVector(gMid.dir, -back);
          } else if (style === 'claw') {
            const back = Math.min(0.28, gMid.contactTravelDist * 0.4);
            state.midApproach.copy(gMid.contactOffset).addScaledVector(gMid.dir, -back);
          } else {
            const back = Math.min(style === 'heavy_bite' ? 0.38 : 0.32, gMid.contactTravelDist * 0.42);
            state.midApproach.copy(gMid.contactOffset).addScaledVector(gMid.dir, -back);
          }

          bs.yawOverride = state.midYaw;
          state.approachSteps = 0;
          switchSlotAnimation(bs, true, 1.6);

          for (const tk of ['A', 'B']) {
            const ts = slots[tk];
            const toBoss = bs.basePos.clone().sub(ts.basePos);
            ts.yawOverride = Math.atan2(toBoss.x, toBoss.z);
          }
        },
        onUpdate: (u) => {
          const e = easeInOutQuad(u);
          bs.lungeOffset.copy(state.midApproach).multiplyScalar(e);
          bs.hopY = Math.abs(Math.sin(u * Math.PI * 2)) * (style === 'stomp' ? 0.12 : 0.17);
          bs.pitchX = Math.sin(u * Math.PI * 4) * 0.05;
          if (style === 'tail') {
            // Xoay lưng 180° ở cuối pha tiến vào để quét đuôi qua cả Phe A lẫn Phe B
            bs.yawOverride = lerpYaw(state.midYaw, state.midYaw + Math.PI, e);
          }
          if (state.approachSteps < 1 && u >= 0.5) {
            state.approachSteps = 1;
            onPhase('approach', buildPhaseInfo(action));
          }
          if (state.approachSteps < 2 && u >= 0.96) {
            state.approachSteps = 2;
            onPhase('approach', buildPhaseInfo(action));
          }
        },
        onExit: () => {
          bs.hopY = 0;
          bs.pitchX = 0;
        }
      });

      if (style === 'claw') {
        phases.push({
          name: 'windup',
          ms: 190,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(bs, false, 1.0);
            state.windupOffset.copy(state.midApproach).addScaledVector(state.dir, -0.16);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            bs.lungeOffset.lerpVectors(state.midApproach, state.windupOffset, e);
            bs.yawOverride = lerpYaw(state.midYaw, state.yawA, e);
            bs.rollZ = -0.12 * e;
            bs.spinY = -0.22 * e;
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 95,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: 'A' }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            bs.lungeOffset.lerpVectors(state.windupOffset, state.contactA, e);
            bs.spinY = THREE.MathUtils.lerp(-0.22, 0.26, e);
            bs.rollZ = THREE.MathUtils.lerp(-0.12, 0.11, e);
            bs.pitchX = 0.1 * e;
            bs.squashScale.set(0.98, 1.02, 1.06);
          }
        });

        phases.push({
          name: 'contact_1',
          ms: 0,
          hitStopMs: missA ? 0 : 50,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, ['A'], state, {
              hitStopMs: 50,
              shake: 0.04,
              showPopups: true,
              effectFn: (ts, _as, _st, impactPos) => {
                const ySlash = Math.min(ts.modelHeight * 0.62, 0.85);
                spawnSlashArcs(impactPos, ARENA_COLORS.NEUTRAL, -0.48, ySlash);
                spawnParticles(impactPos, ARENA_COLORS.DUST, 3, 2.9, { yOffset: ySlash * 0.85 });
              }
            });
          }
        });

        phases.push({
          name: 'strike_2',
          ms: 150,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: 'B' }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            bs.lungeOffset.lerpVectors(state.contactA, state.contactB, e);
            bs.yawOverride = lerpYaw(state.yawA, state.yawB, e);
            bs.spinY = THREE.MathUtils.lerp(0.26, -0.26, e);
            bs.rollZ = THREE.MathUtils.lerp(0.11, -0.12, e);
            applyRecoilOne('A', 0.24, 9, Math.sin(u * Math.PI));
          },
          onExit: () => {
            slots.A.lungeOffset.set(0, 0, 0);
            slots.A.pitchX = 0;
            slots.A.rollZ = 0;
          }
        });

        phases.push({
          name: 'contact_2',
          ms: 0,
          hitStopMs: missB ? 0 : 70,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, ['B'], state, {
              hitStopMs: 70,
              shake: 0.06,
              showPopups: true,
              effectFn: (ts, _as, _st, impactPos) => {
                const ySlash = Math.min(ts.modelHeight * 0.62, 0.85);
                spawnSlashArcs(impactPos, ARENA_COLORS.NEUTRAL, 0.48, ySlash);
                spawnParticles(impactPos, ARENA_COLORS.DUST, 4, 3.2, { yOffset: ySlash * 0.85 });
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 195,
          hitStopMs: 0,
          compressible: 'move',
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            bs.squashScale.lerp(new THREE.Vector3(1, 1, 1), scT);
            bs.spinY = THREE.MathUtils.lerp(-0.26, 0, easeOutQuad(u));
            bs.rollZ = THREE.MathUtils.lerp(-0.12, 0, easeOutQuad(u));
            bs.pitchX = THREE.MathUtils.lerp(0.1, 0, easeOutQuad(u));
            applyRecoilOne('B', 0.24, 9, Math.sin(easeOutQuad(u) * Math.PI));
          },
          onExit: () => {
            bs.spinY = 0;
            bs.rollZ = 0;
            bs.squashScale.set(1, 1, 1);
            slots.B.lungeOffset.set(0, 0, 0);
            slots.B.pitchX = 0;
            slots.B.rollZ = 0;
          }
        });
      } else if (style === 'ram') {
        phases.push({
          name: 'windup',
          ms: 300,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(bs, false, 1.0);
            state.windupOffset.copy(state.midApproach).addScaledVector(state.dir, -0.38);
            state.pawDustStep = 0;
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            bs.lungeOffset.lerpVectors(state.midApproach, state.windupOffset, e);
            bs.yawOverride = lerpYaw(state.midYaw, state.yawA, e);
            bs.pitchX = 0.2 * e;
            bs.boneHeadPitch = 0.1 * e;
            bs.squashScale.set(1.04, 0.94, 0.95);
            const backVel = state.dir.clone().multiplyScalar(-1.6);
            const footPos = bs.basePos.clone().add(bs.lungeOffset);
            if (state.pawDustStep < 1 && u >= 0.25) {
              state.pawDustStep = 1;
              spawnParticles(footPos, ARENA_COLORS.DUST, 3, 2.0, { yOffset: 0.12, biasVel: backVel });
            }
            if (state.pawDustStep < 2 && u >= 0.65) {
              state.pawDustStep = 2;
              spawnParticles(footPos, ARENA_COLORS.DUST, 3, 2.2, { yOffset: 0.12, biasVel: backVel });
            }
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 150,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: 'A' }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            bs.lungeOffset.lerpVectors(state.windupOffset, state.contactA, e);
            bs.pitchX = THREE.MathUtils.lerp(0.2, 0.12, e);
            bs.squashScale.set(0.96, 1.01, 1.08);
          }
        });

        phases.push({
          name: 'contact_1',
          ms: 0,
          hitStopMs: missA ? 0 : 65,
          compressible: null,
          onEnter: () => {
            bs.boneHeadPitch = 0;
            emitContactOutcome(action, ['A'], state, {
              hitStopMs: 65,
              shake: 0.07,
              showPopups: true,
              effectFn: (_ts, as, _st, impactPos) => {
                const footHitPos = as.basePos.clone().add(as.lungeOffset);
                spawnParticles(footHitPos, ARENA_COLORS.DUST, 4, 3.0, { yOffset: 0.14 });
                spawnParticles(impactPos, ARENA_COLORS.DUST, 3, 2.8, { yOffset: 0.25 });
              }
            });
          }
        });

        phases.push({
          name: 'strike_2',
          ms: 150,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: 'B' }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            bs.lungeOffset.lerpVectors(state.contactA, state.contactB, e);
            bs.yawOverride = lerpYaw(state.yawA, state.yawB, e);
            bs.spinY = Math.sin(u * Math.PI) * 0.22;
            applyRecoilOne('A', 0.45, 11, Math.sin(u * Math.PI));
          },
          onExit: () => {
            bs.spinY = 0;
            slots.A.lungeOffset.set(0, 0, 0);
            slots.A.pitchX = 0;
            slots.A.rollZ = 0;
          }
        });

        phases.push({
          name: 'contact_2',
          ms: 0,
          hitStopMs: missB ? 0 : 80,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, ['B'], state, {
              hitStopMs: 80,
              shake: 0.08,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, 4, 3.0, { yOffset: 0.25 });
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 220,
          hitStopMs: 0,
          compressible: 'move',
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            bs.squashScale.lerp(new THREE.Vector3(1, 1, 1), scT);
            bs.pitchX = THREE.MathUtils.lerp(0.12, 0, easeOutQuad(u));
            applyRecoilOne('B', 0.45, 11, Math.sin(easeOutQuad(u) * Math.PI));
          },
          onExit: () => {
            bs.pitchX = 0;
            bs.squashScale.set(1, 1, 1);
            slots.B.lungeOffset.set(0, 0, 0);
            slots.B.pitchX = 0;
            slots.B.rollZ = 0;
          }
        });
      } else if (style === 'stomp') {
        // stomp: 1 cú dập xuống giữa sân, 2 contact cách nhau 150 ms (Phe A rồi Phe B)
        phases.push({
          name: 'windup',
          ms: 360,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(bs, false, 1.0);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            bs.pitchX = -0.35 * e;
            bs.hopY = 0.35 * e;
            bs.squashScale.set(0.98, 1.06, 0.98);
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 100,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: 'A' }));
          },
          onUpdate: (u) => {
            const e = easeInQuad(u);
            bs.hopY = THREE.MathUtils.lerp(0.35, 0, e);
            bs.pitchX = THREE.MathUtils.lerp(-0.35, 0.08, e);
            bs.squashScale.set(1.05, 0.93, 1.03);
          }
        });

        phases.push({
          name: 'contact_1',
          ms: 0,
          hitStopMs: missA ? 0 : 70,
          compressible: null,
          onEnter: () => {
            bs.hopY = 0;
            const stompPos = bs.basePos
              .clone()
              .add(bs.lungeOffset)
              .addScaledVector(state.dir, (bs.combatBodyFrontZ || 1.0) * 0.82);
            spawnShockwave(stompPos, ARENA_COLORS.DUST, 2.5, {
              startRadius: 0.65,
              durationSec: 0.5,
              maxOpacity: 0.35
            });
            emitContactOutcome(action, ['A'], state, {
              hitStopMs: 70,
              shake: 0.1,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(stompPos, ARENA_COLORS.DUST, 5, 3.2, { yOffset: 0.12 });
                spawnParticles(impactPos, ARENA_COLORS.DUST, 3, 2.6, { yOffset: 0.12 });
              }
            });
          }
        });

        phases.push({
          name: 'strike_2',
          ms: 150,
          hitStopMs: 0,
          compressible: null,
          onUpdate: (u) => {
            if (!missA && (perA.damage || 0) > 0) {
              const amp = (perA.blocked || 0) > 0 ? 0.06 : 0.12;
              slots.A.hopY = amp * Math.sin(u * Math.PI);
              slots.A.rollZ = -0.06 * Math.sin(u * Math.PI * 2);
            }
          },
          onExit: () => {
            slots.A.hopY = 0;
            slots.A.rollZ = 0;
          }
        });

        phases.push({
          name: 'contact_2',
          ms: 0,
          hitStopMs: missB ? 0 : 75,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, ['B'], state, {
              hitStopMs: 75,
              shake: 0.08,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, 4, 2.6, { yOffset: 0.12 });
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 200,
          hitStopMs: 0,
          compressible: 'move',
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            bs.squashScale.lerp(new THREE.Vector3(1, 1, 1), scT);
            bs.pitchX = THREE.MathUtils.lerp(0.08, 0, easeOutQuad(u));
            if (!missB && (perB.damage || 0) > 0) {
              const amp = (perB.blocked || 0) > 0 ? 0.06 : 0.12;
              slots.B.hopY = amp * Math.sin(u * Math.PI);
              slots.B.rollZ = 0.06 * Math.sin(u * Math.PI * 2);
            }
          },
          onExit: () => {
            bs.pitchX = 0;
            bs.squashScale.set(1, 1, 1);
            slots.B.hopY = 0;
            slots.B.rollZ = 0;
          }
        });
      } else if (style === 'tail') {
        // tail: 1 cú quét đuôi rộng liền mạch qua trước cả 2 đội, 2 contact cách nhau 150 ms (Phe A rồi Phe B)
        phases.push({
          name: 'windup',
          ms: 240,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(bs, false, 1.0);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            bs.spinY = 0.62 * e;
            bs.squashScale.set(1.03, 0.96, 0.98);
          }
        });

        phases.push({
          name: 'strike_1',
          ms: 75,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: 'A' }));
          },
          onUpdate: (u) => {
            bs.spinY = THREE.MathUtils.lerp(0.62, 0.25, u);
            bs.lungeOffset.x = THREE.MathUtils.lerp(state.midApproach.x, state.contactA.x * 0.45, u);
            bs.squashScale.set(1.04, 0.98, 1.04);
          }
        });

        phases.push({
          name: 'contact_1',
          ms: 0,
          hitStopMs: missA ? 0 : 60,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, ['A'], state, {
              hitStopMs: 60,
              shake: 0.06,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, 4, 3.4);
              }
            });
          }
        });

        phases.push({
          name: 'strike_2',
          ms: 150,
          hitStopMs: 0,
          compressible: null,
          onUpdate: (u) => {
            // Tiếp tục cùng 1 cú quét sang phải quệt trúng Phe B sau 150 ms
            bs.spinY = THREE.MathUtils.lerp(0.25, -0.28, u);
            bs.lungeOffset.x = THREE.MathUtils.lerp(state.contactA.x * 0.45, state.contactB.x * 0.45, u);
            if (!missA && (perA.damage || 0) > 0) {
              const lat = ((perA.blocked || 0) > 0 ? 0.15 : 0.3) * Math.sin(u * Math.PI);
              slots.A.lungeOffset.set(-lat, 0, 0);
              slots.A.rollZ = -0.15 * Math.sin(u * Math.PI);
            }
          },
          onExit: () => {
            slots.A.lungeOffset.set(0, 0, 0);
            slots.A.rollZ = 0;
          }
        });

        phases.push({
          name: 'contact_2',
          ms: 0,
          hitStopMs: missB ? 0 : 70,
          compressible: null,
          onEnter: () => {
            emitContactOutcome(action, ['B'], state, {
              hitStopMs: 70,
              shake: 0.06,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, 4, 3.4);
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 180,
          hitStopMs: 0,
          compressible: 'move',
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            bs.squashScale.lerp(new THREE.Vector3(1, 1, 1), scT);
            bs.spinY = THREE.MathUtils.lerp(-0.28, -0.45, easeOutQuad(u));
            if (!missB && (perB.damage || 0) > 0) {
              const lat = ((perB.blocked || 0) > 0 ? 0.15 : 0.3) * Math.sin(easeOutQuad(u) * Math.PI);
              slots.B.lungeOffset.set(lat, 0, 0);
              slots.B.rollZ = 0.15 * Math.sin(easeOutQuad(u) * Math.PI);
            }
          },
          onExit: () => {
            bs.squashScale.set(1, 1, 1);
            slots.B.lungeOffset.set(0, 0, 0);
            slots.B.rollZ = 0;
          }
        });
      } else {
        // bite & heavy_bite: 2 cú đớp liên tiếp cách nhau 150 ms (Phe A rồi Phe B)
        const isHeavy = style === 'heavy_bite';
        const jawOpenRad = isHeavy ? 0.6 : 0.45;
        const pushDist = isHeavy ? 0.35 : 0.25;
        const tiltDeg = isHeavy ? 12 : 8;

        phases.push({
          name: 'windup',
          ms: isHeavy ? 360 : 250,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            switchSlotAnimation(bs, false, 1.0);
            state.windupOffset.copy(state.midApproach).addScaledVector(state.dir, isHeavy ? -0.3 : -0.24);
            onPhase('windup', buildPhaseInfo(action));
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            bs.lungeOffset.lerpVectors(state.midApproach, state.windupOffset, e);
            bs.yawOverride = lerpYaw(state.midYaw, state.yawA, e);
            bs.pitchX = (isHeavy ? -0.14 : -0.18) * e;
            bs.hopY = isHeavy ? -0.06 * e : 0;
            bs.jawAngle = jawOpenRad * e;
            bs.squashScale.set(isHeavy ? 1.05 : 1.03, isHeavy ? 0.93 : 0.95, 0.96);
            if (isHeavy) {
              bs.boneHeadRoll = Math.sin(u * Math.PI * 4) * 0.13;
              bs.boneHeadYaw = Math.sin(u * Math.PI * 2) * 0.08;
            }
          },
          onExit: () => {
            bs.boneHeadRoll = 0;
            bs.boneHeadYaw = 0;
          }
        });

        phases.push({
          name: 'strike_1',
          ms: isHeavy ? 130 : 115,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: 'A' }));
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            bs.lungeOffset.lerpVectors(state.windupOffset, state.contactA, e);
            bs.pitchX = THREE.MathUtils.lerp(isHeavy ? -0.14 : -0.18, isHeavy ? 0.25 : 0.22, e);
            bs.hopY = THREE.MathUtils.lerp(isHeavy ? -0.06 : 0, 0, e);
            bs.jawAngle = jawOpenRad;
            bs.squashScale.set(0.97, 1.02, 1.08);
          }
        });

        phases.push({
          name: 'contact_1',
          ms: 0,
          hitStopMs: missA ? 0 : isHeavy ? 85 : 65,
          compressible: null,
          onEnter: () => {
            bs.jawSnapFrom = bs.jawAngle;
            bs.jawSnapElapsedMs = 0;
            bs.jawSnapDurMs = 40;
            emitContactOutcome(action, ['A'], state, {
              hitStopMs: isHeavy ? 85 : 65,
              shake: isHeavy ? 0.07 : 0.05,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, isHeavy ? 5 : 4, 3.6);
                if (isHeavy) {
                  spawnParticles(impactPos, ARENA_COLORS.DUST_DARK, 2, 4.0, {
                    minSize: 0.08,
                    maxSize: 0.11
                  });
                }
              }
            });
          }
        });

        phases.push({
          name: 'strike_2',
          ms: 150,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase('strike', buildPhaseInfo(action, { target: 'B' }));
          },
          onUpdate: (u) => {
            // Cú đớp thứ 2 cách cú đầu đúng 150 ms, xoay cổ và lao hàm sang chạm thân Phe B
            const e = easeOutCubic(u);
            bs.lungeOffset.lerpVectors(state.contactA, state.contactB, e);
            bs.yawOverride = lerpYaw(state.yawA, state.yawB, e);
            bs.hopY = Math.sin(u * Math.PI) * 0.12;
            bs.pitchX = THREE.MathUtils.lerp(-0.12, isHeavy ? 0.25 : 0.22, u);
            bs.jawAngle = THREE.MathUtils.lerp(0.14, jawOpenRad, Math.min(1, u * 1.5));
            applyRecoilOne('A', pushDist, tiltDeg, Math.sin(u * Math.PI));
          },
          onExit: () => {
            bs.hopY = 0;
            slots.A.lungeOffset.set(0, 0, 0);
            slots.A.pitchX = 0;
            slots.A.rollZ = 0;
          }
        });

        phases.push({
          name: 'contact_2',
          ms: 0,
          hitStopMs: missB ? 0 : isHeavy ? 105 : 70,
          compressible: null,
          onEnter: () => {
            bs.jawSnapFrom = bs.jawAngle;
            bs.jawSnapElapsedMs = 0;
            bs.jawSnapDurMs = 40;
            emitContactOutcome(action, ['B'], state, {
              hitStopMs: isHeavy ? 105 : 70,
              shake: isHeavy ? 0.08 : 0.05,
              showPopups: true,
              effectFn: (_ts, _as, _st, impactPos) => {
                spawnParticles(impactPos, ARENA_COLORS.DUST, isHeavy ? 5 : 4, 3.6);
                if (isHeavy) {
                  spawnParticles(impactPos, ARENA_COLORS.DUST_DARK, 2, 4.0, {
                    minSize: 0.08,
                    maxSize: 0.11
                  });
                }
              }
            });
          }
        });

        phases.push({
          name: 'recoil',
          ms: 210,
          hitStopMs: 0,
          compressible: 'move',
          onUpdate: (u, elapsedMs) => {
            const scT = Math.min(1, elapsedMs / 120);
            bs.squashScale.lerp(new THREE.Vector3(1, 1, 1), scT);
            bs.pitchX = THREE.MathUtils.lerp(isHeavy ? 0.25 : 0.22, 0.03, easeOutQuad(u));
            applyRecoilOne('B', pushDist, tiltDeg, Math.sin(easeOutQuad(u) * Math.PI));
          },
          onExit: () => {
            bs.jawAngle = 0;
            bs.squashScale.set(1, 1, 1);
            slots.B.lungeOffset.set(0, 0, 0);
            slots.B.pitchX = 0;
            slots.B.rollZ = 0;
          }
        });
      }

      phases.push({
        name: 'return',
        ms: style === 'stomp' ? 340 : 400,
        hitStopMs: 0,
        compressible: 'move',
        onEnter: () => {
          state.returnFromOffset.copy(bs.lungeOffset);
          state.returnStartSpinY = bs.spinY;
          state.returnStartYaw = bs.yawOverride ?? bs.facingYaw;
          state.returnSteps = 0;
          switchSlotAnimation(bs, true, 1.4);
          slots.A.yawOverride = null;
          slots.B.yawOverride = null;
        },
        onUpdate: (u, elapsedMs) => {
          const e = easeInOutSine(u);
          bs.lungeOffset.copy(state.returnFromOffset).multiplyScalar(1 - e);
          bs.hopY = Math.abs(Math.sin(u * Math.PI * 2)) * 0.14;
          bs.pitchX = THREE.MathUtils.lerp(bs.pitchX, 0, e);
          const rotT = Math.min(1, elapsedMs / 300);
          bs.spinY = THREE.MathUtils.lerp(state.returnStartSpinY || 0, 0, easeOutQuad(rotT));
          bs.yawOverride = lerpYaw(state.returnStartYaw, bs.facingYaw, easeOutQuad(rotT));
          if (state.returnSteps < 1 && u >= 0.5) {
            state.returnSteps = 1;
            onPhase('return', buildPhaseInfo(action));
          }
          if (state.returnSteps < 2 && u >= 0.96) {
            state.returnSteps = 2;
            onPhase('return', buildPhaseInfo(action));
          }
        },
        onExit: () => {
          bs.lungeOffset.set(0, 0, 0);
          bs.hopY = 0;
          bs.pitchX = 0;
          bs.spinY = 0;
          bs.rollZ = 0;
          bs.yawOverride = null;
          bs.mode = 'idle';
          switchSlotAnimation(bs, false, 1.0);
        }
      });

      return phases;
    };

    const createGuardPhases = (action) => {
      const s = slots[action.actor];
      const res = action.result || {};
      const isFortress = action.animType === 'fortress';
      return [
        {
          name: 'guard',
          ms: 200,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            s.mode = 'timeline';
            switchSlotAnimation(s, false, 1.0);
            onPhase('shield', buildPhaseInfo(action, { target: null }));
            s.shieldActive = true;
            s.shieldTargetOpacity = isFortress ? 0.24 : 0.16;
            if (isFortress) {
              // fortress: thêm 1 vòng bụi thấp quanh chân lúc dựng (mục 3)
              spawnShockwave(s.basePos, ARENA_COLORS.DUST, s.ringRadius * 1.45, {
                startRadius: s.ringRadius * 0.65,
                durationSec: 0.38,
                maxOpacity: 0.3
              });
            }
            if (res.healed > 0) {
              onPhase('heal', buildPhaseInfo(action, { target: action.actor }));
              spawnParticles(s.basePos, ARENA_COLORS.HEAL, 4, 1.1, {
                yOffset: 0.45,
                minSize: 0.05,
                maxSize: 0.08,
                lifeSec: 0.75,
                noGravity: true
              });
              pushPopup(action.actor, `+${res.healed}`, '', ARENA_COLORS.HEAL, false);
            }
          },
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            s.squashScale.set(1, THREE.MathUtils.lerp(1, 0.94, e), 1);
            s.pitchX = 0.1 * e;
          }
        },
        {
          name: 'recover',
          ms: 180,
          hitStopMs: 0,
          compressible: 'move',
          onUpdate: (u) => {
            const e = easeOutQuad(u);
            s.squashScale.set(1, THREE.MathUtils.lerp(0.94, 1, e), 1);
            s.pitchX = THREE.MathUtils.lerp(0.1, 0, e);
          },
          onExit: () => {
            s.squashScale.set(1, 1, 1);
            s.pitchX = 0;
            s.mode = 'idle';
          }
        }
      ];
    };

    const createBossDefeatAndMarchPhases = (br) => {
      const phases = [
        {
          name: 'boss_fall',
          ms: 600,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            // Mục 5: Boss gục không bắn hạt lúc đầu; đổ nghiêng rollZ -> 1.25 trong 600ms (easeInQuad), lún 0.25
            const bs = slots.BOSS;
            bs.mode = 'timeline';
            switchSlotAnimation(bs, false, 1.0);
            bs.shieldActive = false;
            bs.shieldTimer = 0;
            bs.shieldMesh.visible = false;
            camState.shake = 0.08;
            onPhase(
              'boss_fall',
              buildPhaseInfo(null, {
                actor: 'BOSS',
                target: null,
                animType: 'defeat',
                creatureId: br.bossBefore?.creatureId ?? bs.creatureId,
                sizeClass: resolveCreatureSizeClass(
                  br.bossBefore?.creatureId ?? bs.creatureId,
                  br.bossBefore?.lengthM
                )
              })
            );
            pushPopup('BOSS', 'Hạ gục', '', ARENA_COLORS.BOSS, false);
          },
          onUpdate: (u) => {
            const e = easeInQuad(u);
            slots.BOSS.rollZ = 1.25 * e;
            slots.BOSS.hopY = -0.25 * e;
          },
          onExit: () => {
            // 10 hạt bụi + vòng bụi mỏng mặt đất đúng lúc Boss chạm đất (mục 5 & 7.4)
            spawnParticles(slots.BOSS.basePos, ARENA_COLORS.DUST, 10, 2.8, { yOffset: 0.14 });
            spawnShockwave(slots.BOSS.basePos, ARENA_COLORS.DUST, 2.1, {
              startRadius: 0.6,
              durationSec: 0.45,
              maxOpacity: 0.32
            });
          }
        },
        {
          name: 'boss_fade',
          ms: 500,
          hitStopMs: 0,
          compressible: null,
          onUpdate: (u) => {
            // Thu nhỏ dần trong 500 ms trước khi sang ô mới (mục 5)
            const s = THREE.MathUtils.lerp(1, 0.04, easeInQuad(u));
            slots.BOSS.squashScale.set(s, s, s);
            slots.BOSS.hopY = -0.25 - 0.18 * easeInQuad(u);
          },
          onExit: () => {
            slots.BOSS.squashScale.set(1, 1, 1);
            slots.BOSS.mode = 'defeated';
            slots.BOSS.root.visible = false;
            slots.BOSS.ringMesh.visible = false;
          }
        }
      ];

      if (br.marchToNextBoss && br.nextBoss) {
        // Giữ nguyên 100% đoạn hành quân 4 bước nhảy của P2 (mỗi lần đáp gọi evolifeSfx.marchStep())
        // và boss mới đi bộ từ xa vào (ghi chú 1)
        const marchPhaseRef = {
          stepDurSec: 0.39,
          bossWalkSec: 1.9
        };

        phases.push({
          name: 'march_start',
          ms: 420,
          hitStopMs: 0,
          compressible: 'march',
          marchPhaseRef,
          onEnter: (phaseObj) => {
            const scaleK = phaseObj._marchScale || 1;
            marchPhaseRef.stepDurSec = 0.39 * scaleK;
            marchPhaseRef.bossWalkSec = 1.9 * scaleK;

            camState.viewMode = 'followBack';
            slots.BOSS.root.visible = false;
            slots.BOSS.ringMesh.visible = false;

            const startZ = boardState.anchorZ;
            const nextTileIdx = br.nextBoss.tileIndex || boardState.tileIndex + 1;
            const destZ = startZ - BOSS_DIST;
            boardState.anchorZ = destZ;
            boardState.tileIndex = nextTileIdx;

            for (const key of ['A', 'B']) {
              const s = slots[key];
              s.marchStartZ = startZ;
              s.marchStepLen = TILE_LEN;
              s.marchTotalSteps = MARCH_STEPS;
              s.marchStepDur = marchPhaseRef.stepDurSec;
              s.marchDelay = (key === 'A' ? 0 : 0.11) * scaleK;
              s.marchLandedSteps = 0;
              s.marchZOverride = startZ;
              s.basePos.z = destZ;
              s.mode = 'march';
              s.modeTime = 0;
              s.modeDuration = s.marchDelay + MARCH_STEPS * s.marchStepDur + 0.05;
            }

            setMarchBanner({
              text: formatMarchPillText(br.nextBoss)
            });
            // Mục 8: Nhãn hành quân hiện tối đa 1.2 s
            camState.marchBannerMs = 1150;
          }
        });

        phases.push({
          name: 'next_boss_walk',
          ms: 1920,
          hitStopMs: 0,
          compressible: 'march',
          onEnter: (phaseObj) => {
            const scaleK = phaseObj._marchScale || 1;
            const destZ = boardState.anchorZ;
            slots.BOSS.basePos.set(0, 0.05, destZ - BOSS_DIST);
            slots.BOSS.rollZ = 0;
            slots.BOSS.hopY = 0;
            slots.BOSS.animPivot.scale.set(1, 1, 1);
            loadCreatureIntoSlot('BOSS', br.nextBoss, true, 1.9 * scaleK);
          }
        });

        phases.push({
          name: 'next_boss_arrive',
          ms: 120,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            onPhase(
              'boss_appear',
              buildPhaseInfo(null, {
                actor: 'BOSS',
                target: null,
                animType: 'enter',
                creatureId: br.nextBoss.creatureId ?? null,
                sizeClass: resolveCreatureSizeClass(
                  br.nextBoss.creatureId,
                  br.nextBoss.lengthM
                )
              })
            );
            setMarchBanner(null);
          }
        });
      }

      return phases;
    };

    // Dựng danh sách hành động & nén ngân sách thời gian <= durationSec - 0.5s (mục 1.1 & 1.4)
    const buildBattleActionQueue = (br, dryRun = false) => {
      if (!br) return { queue: [], report: null };
      const actions = [];

      // 1. Boss bật khiên nếu FORTIFY_GUARD
      if (br.bossDecision?.action === 'FORTIFY_GUARD') {
        actions.push({
          actor: 'BOSS',
          actorLabel: 'Boss',
          targets: [],
          kind: 'guard',
          animType: 'fortress',
          result: { healed: 0 },
          phases: null
        });
      }

      // 2. Phe A rồi Phe B
      for (const teamKey of ['A', 'B']) {
        const side = teamKey === 'A' ? br.teamA : br.teamB;
        if (!side || !side.skill) continue;
        const sk = side.skill;
        const cid = side.creature?.creatureId || side.creature?.maDaiDien;
        const actorName = side.creature?.tenDaiDien || `Phe ${teamKey}`;

        if (sk.loaiSkill === 'DEFEND') {
          actions.push({
            actor: teamKey,
            actorLabel: `Phe ${teamKey}`,
            targets: [],
            kind: 'guard',
            animType: sk.animType || 'guard',
            creatureId: cid,
            result: {
              damage: side.damageToBoss || 0,
              blocked: side.blocked || 0,
              healed: side.healed || 0
            },
            phases: null
          });
        } else {
          const dmg = side.damageToBoss || 0;
          const blk = side.blockedByBoss || 0;
          const isCrit = Boolean(
            side.pierceAllArmor ||
              side.crit ||
              side.diceResult?.pierceAllArmor ||
              side.diceResult?.tierCode === 3
          );
          actions.push({
            actor: teamKey,
            actorLabel: `Phe ${teamKey}`,
            actorName,
            skillName: sk.tenSkill,
            targets: ['BOSS'],
            kind: sk.isGambling ? 'gamble' : sk.isSpecial ? 'special' : 'melee',
            animType: sk.animType || 'bite',
            creatureId: cid,
            result: {
              damage: dmg,
              blocked: blk,
              crit: isCrit,
              miss: dmg === 0 && blk === 0,
              healed: side.healed || 0,
              counterTaken: side.counterTaken || 0,
              selfBacklash: side.selfBacklash || 0,
              stun: false,
              dice: side.diceResult || null
            },
            phases: null
          });
        }
      }

      // 3. Boss đánh thường hoặc tuyệt kỹ Boss
      const bossAct = br.bossDecision?.action;
      if (bossAct === 'NORMAL_STRIKE' || bossAct === 'BOSS_SPECIAL') {
        const isUlt = bossAct === 'BOSS_SPECIAL';
        const bossAnim = isUlt
          ? inferBossSpecialAnimType(br.bossBefore)
          : inferBossNormalAnimType(br.bossBefore);

        const makeTeamHitRes = (side) => {
          const netBossDmg = Math.max(
            0,
            (side?.damageTaken || 0) - (side?.counterTaken || 0) - (side?.selfBacklash || 0)
          );
          const blk = side?.blocked || 0;
          return {
            damage: netBossDmg,
            blocked: blk,
            crit: false,
            miss: netBossDmg === 0 && blk === 0,
            stun: Boolean(side?.knockedDownRecovered)
          };
        };

        const perA = makeTeamHitRes(br.teamA);
        const perB = makeTeamHitRes(br.teamB);

        actions.push({
          actor: 'BOSS',
          actorLabel: 'Boss',
          actorName: br.bossBefore?.name || 'Boss',
          skillName: br.bossDecision?.specialName || 'Tuyệt kỹ Boss',
          iqLevel: br.bossDecision?.iqLevel || 80,
          targets: ['A', 'B'],
          kind: isUlt ? 'boss_special' : 'melee',
          animType: bossAnim,
          bossInfo: br.bossBefore,
          creatureId: br.bossBefore?.creatureId,
          result: {
            damage: Math.max(perA.damage, perB.damage),
            blocked: Math.max(perA.blocked, perB.blocked),
            crit: false,
            miss: perA.miss && perB.miss,
            healed: 0,
            counterTaken: 0,
            stun: perA.stun || perB.stun,
            dice: null
          },
          perTargetResults: { A: perA, B: perB },
          phases: null
        });
      }

      // 4. Boss gục -> hành quân -> Boss mới
      if (br.bossDefeated) {
        actions.push({
          actor: 'BOSS',
          actorLabel: 'Hành quân',
          targets: [],
          kind: 'defeat_and_march',
          animType: br.marchToNextBoss ? 'march' : 'defeat',
          result: {},
          phases: createBossDefeatAndMarchPhases(br)
        });
      }

      for (const act of actions) {
        if (!act.phases) {
          if (act.kind === 'guard') {
            act.phases = createGuardPhases(act);
          } else if (act.kind === 'special' || act.kind === 'boss_special') {
            act.phases = createSpecialPhases(act);
          } else if (act.actor === 'BOSS' && act.kind === 'melee') {
            act.phases = createBossNormalPhases(act);
          } else {
            act.phases = createMeleePhases(act);
          }
        }
      }

      const sumTotalMs = () =>
        actions.reduce(
          (acc, a) =>
            acc + a.phases.reduce((s, p) => s + (p.ms || 0) + (p.hitStopMs || 0), 0),
          0
        );

      const rawTotalMs = sumTotalMs();
      const durationSec = Number(br.durationSec) || 7;
      const budgetMs = Math.max(1000, Math.round((durationSec - 0.5) * 1000));

      let kMove = 1.0;
      let kMarch = 1.0;

      if (rawTotalMs > budgetMs) {
        const moveMs = actions.reduce(
          (acc, a) =>
            acc +
            a.phases.reduce((s, p) => s + (p.compressible === 'move' ? p.ms || 0 : 0), 0),
          0
        );
        if (moveMs > 0) {
          const neededSave = rawTotalMs - budgetMs;
          kMove = THREE.MathUtils.clamp(1 - neededSave / moveMs, 0.6, 1.0);
          for (const a of actions) {
            for (const p of a.phases) {
              if (p.compressible === 'move') {
                p.ms = Math.round(p.ms * kMove);
              }
            }
          }
        }

        const afterMoveMs = sumTotalMs();
        if (afterMoveMs > budgetMs) {
          const marchMs = actions.reduce(
            (acc, a) =>
              acc +
              a.phases.reduce((s, p) => s + (p.compressible === 'march' ? p.ms || 0 : 0), 0),
            0
          );
          if (marchMs > 0) {
            const stillOver = afterMoveMs - budgetMs;
            kMarch = THREE.MathUtils.clamp(1 - stillOver / marchMs, 0.5, 1.0);
            for (const a of actions) {
              for (const p of a.phases) {
                if (p.compressible === 'march') {
                  p.ms = Math.round(p.ms * kMarch);
                  p._marchScale = kMarch;
                }
              }
            }
          }
        }
      }

      const finalTotalMs = sumTotalMs();
      const report = {
        roundNumber: br.roundNumber || 1,
        actionCount: actions.length,
        rawSec: Number((rawTotalMs / 1000).toFixed(3)),
        finalSec: Number((finalTotalMs / 1000).toFixed(3)),
        budgetSec: Number((budgetMs / 1000).toFixed(3)),
        durationSec,
        kMove: Number(kMove.toFixed(2)),
        kMarch: Number(kMarch.toFixed(2)),
        withinBudget: finalTotalMs <= budgetMs + 1
      };

      if (import.meta.env.DEV && !dryRun) {
        console.info(
          `[ArenaTimeline] round=${report.roundNumber} actions=${report.actionCount} raw=${report.rawSec}s final=${report.finalSec}s <= budget=${report.budgetSec}s (durationSec=${report.durationSec}s, kMove=${report.kMove}, kMarch=${report.kMarch})`
        );
      }

      return { queue: actions, report };
    };

    const advanceClockAndPendingEvents = (stepMs) => {
      if (stepMs <= 0) return;
      const startClock = timelineState.clockMs;
      if (timelineState.pendingPhaseEvents.length > 0) {
        timelineState.pendingPhaseEvents.sort(
          (a, b) => a.waitAfterHitStopMs - b.waitAfterHitStopMs
        );
        for (let i = 0; i < timelineState.pendingPhaseEvents.length; i++) {
          const ev = timelineState.pendingPhaseEvents[i];
          if (ev.waitAfterHitStopMs <= stepMs) {
            timelineState.clockMs = startClock + Math.max(0, ev.waitAfterHitStopMs);
            onPhase(ev.phase, ev.info);
            ev.fired = true;
          } else {
            ev.waitAfterHitStopMs -= stepMs;
          }
        }
        timelineState.pendingPhaseEvents = timelineState.pendingPhaseEvents.filter(
          (ev) => !ev.fired
        );
      }
      timelineState.clockMs = startClock + stepMs;
    };

    const startBattleTimeline = (br) => {
      resetActiveCombatEffects({ snapFormation: false });
      timelineState.clockMs = 0;
      timelineState.currentActionRoarPlayed = false;
      timelineState.pendingPhaseEvents.length = 0;
      if (import.meta.env.DEV) {
        timelineState.phaseLog.length = 0;
      }
      if (br.teamA?.creature) {
        const cidA = br.teamA.creature.creatureId ?? br.teamA.creature.maDaiDien ?? null;
        if (cidA != null) {
          slots.A.creatureId = Number(cidA);
          slots.A.sizeClass = resolveCreatureSizeClass(slots.A.creatureId, br.teamA.creature.lengthM);
        }
      }
      if (br.teamB?.creature) {
        const cidB = br.teamB.creature.creatureId ?? br.teamB.creature.maDaiDien ?? null;
        if (cidB != null) {
          slots.B.creatureId = Number(cidB);
          slots.B.sizeClass = resolveCreatureSizeClass(slots.B.creatureId, br.teamB.creature.lengthM);
        }
      }
      if (br.bossBefore) {
        syncFormationToTile(br.bossBefore.tileIndex || 1, false);
        loadCreatureIntoSlot('BOSS', br.bossBefore, false);
      }
      const { queue, report } = buildBattleActionQueue(br, false);
      timelineState.queue = queue;
      timelineState.actionIdx = 0;
      timelineState.phaseIdx = 0;
      timelineState.phaseElapsedMs = 0;
      timelineState.phaseEntered = false;
      timelineState.lastReport = report;
      timelineState.battleRoundKey = br.roundNumber ?? null;
      timelineState.doneReported = false;
    };

    const advanceTimeline = (simDt) => {
      if (!timelineState.queue.length || timelineState.actionIdx >= timelineState.queue.length) {
        if (timelineState.pendingPhaseEvents.length > 0 && !timelineState.paused && timelineState.hitStopRemainingMs <= 0) {
          advanceClockAndPendingEvents(simDt * 1000);
        }
        if (timelineState.currentLabel !== 'idle') {
          timelineState.currentLabel = 'idle';
          // Hết hiệp: hạ dần bong bóng khiên của các slot trong 200ms (mục 3 & 7.8)
          for (const k of ['A', 'B', 'BOSS']) {
            slots[k].shieldActive = false;
          }
        }
        return;
      }

      if (timelineState.paused || timelineState.hitStopRemainingMs > 0) {
        return;
      }

      let remainingMs = simDt * 1000;
      // Bảo vệ vòng lặp tối đa 16 bước chuyển pha trong 1 frame
      for (let guard = 0; guard < 16; guard++) {
        if (timelineState.actionIdx >= timelineState.queue.length) {
          timelineState.currentLabel = 'idle';
          break;
        }
        const action = timelineState.queue[timelineState.actionIdx];
        const phase = action.phases[timelineState.phaseIdx];
        if (!phase) {
          timelineState.actionIdx += 1;
          timelineState.phaseIdx = 0;
          timelineState.phaseElapsedMs = 0;
          timelineState.phaseEntered = false;
          timelineState.currentActionRoarPlayed = false;
          continue;
        }

        timelineState.currentLabel = `${action.actorLabel} · ${action.animType} · ${phase.name}`;

        if (!timelineState.phaseEntered) {
          timelineState.phaseEntered = true;
          timelineState.phaseElapsedMs = 0;
          if (phase.onEnter) phase.onEnter(phase);
          // Nếu pha vừa kích hoạt hit-stop (như contact), dừng ngay phần còn lại của frame này
          if (timelineState.hitStopRemainingMs > 0) {
            break;
          }
        }

        const dur = Math.max(0, phase.ms || 0);
        if (dur === 0) {
          if (phase.onExit) phase.onExit(phase);
          timelineState.phaseIdx += 1;
          timelineState.phaseElapsedMs = 0;
          timelineState.phaseEntered = false;
          continue;
        }

        const need = dur - timelineState.phaseElapsedMs;
        if (remainingMs < need) {
          const stepMs = remainingMs;
          timelineState.phaseElapsedMs += remainingMs;
          remainingMs = 0;
          advanceClockAndPendingEvents(stepMs);
          const u = THREE.MathUtils.clamp(timelineState.phaseElapsedMs / dur, 0, 1);
          if (phase.onUpdate) phase.onUpdate(u, timelineState.phaseElapsedMs, simDt);
          break;
        } else {
          const stepMs = need;
          timelineState.phaseElapsedMs = dur;
          remainingMs -= need;
          advanceClockAndPendingEvents(stepMs);
          if (phase.onUpdate) phase.onUpdate(1, dur, simDt);
          if (phase.onExit) phase.onExit(phase);
          timelineState.phaseIdx += 1;
          timelineState.phaseElapsedMs = 0;
          timelineState.phaseEntered = false;
        }
      }
    };

    ctxRef.current = {
      slots,
      camState,
      boardState,
      timelineState,
      specialSpotLight,
      timeScale: timeScaleRef.current,
      loadCreatureIntoSlot,
      switchSlotAnimation,
      syncFormationToTile,
      resetActiveCombatEffects,
      startBattleTimeline,
      previewBattleBudget: (br) => buildBattleActionQueue(br, true).report,
      spawnParticles,
      spawnShockwave,
      spawnSlashArcs
    };

    if (import.meta.env.DEV && typeof window !== 'undefined') {
      const stepSeekVisuals = (stepSec) => {
        if (stepSec <= 0) return;
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life -= stepSec;
          if (p.life <= 0) {
            scene.remove(p.mesh);
            if (p.ownMaterial && p.mesh.material?.dispose) p.mesh.material.dispose();
            particles.splice(i, 1);
            continue;
          }
          if (!p.noGravity) p.vel.y -= 9.8 * stepSec;
          p.mesh.position.addScaledVector(p.vel, stepSec);
          const lifeRatio = Math.max(0, p.life / p.maxLife);
          if (p.ownMaterial) {
            p.mesh.material.opacity = lifeRatio * (p.startOpacity ?? 0.5);
          } else {
            p.mesh.scale.setScalar((p.baseSize || 0.08) * Math.pow(lifeRatio, 0.55));
          }
        }
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life -= stepSec;
          if (sw.life <= 0) {
            scene.remove(sw.mesh);
            if (sw.mesh.material?.dispose) sw.mesh.material.dispose();
            shockwaves.splice(i, 1);
            continue;
          }
          const progress = 1 - sw.life / sw.maxLife;
          const r = THREE.MathUtils.lerp(
            sw.startRadius ?? 0.6,
            sw.endRadius ?? 2.2,
            easeOutQuad(progress)
          );
          sw.mesh.scale.setScalar(r);
          sw.mesh.material.opacity = (1 - progress) * (sw.maxOpacity ?? 0.35);
        }
        if (activePopups.length > 0) {
          let removed = false;
          for (let i = activePopups.length - 1; i >= 0; i--) {
            activePopups[i].elapsedMs += stepSec * 1000;
            if (activePopups[i].elapsedMs >= activePopups[i].durationMs) {
              activePopups.splice(i, 1);
              removed = true;
            }
          }
          if (removed) setPopups([...activePopups]);
        }
        for (const key of ['A', 'B']) {
          const s = slots[key];
          if (s.mode === 'march') {
            s.modeTime += stepSec;
            const localT = s.modeTime - s.marchDelay;
            const totalWalkTime = s.marchTotalSteps * s.marchStepDur;
            if (localT <= 0) {
              s.marchZOverride = s.marchStartZ;
              s.hopY = 0;
            } else if (localT < totalWalkTime) {
              const rawStep = localT / s.marchStepDur;
              const stepIdx = Math.floor(rawStep);
              const u = rawStep - stepIdx;
              const smoothU = u * u * (3 - 2 * u);
              s.marchZOverride = s.marchStartZ - (stepIdx + smoothU) * s.marchStepLen;
              s.hopY = Math.sin(u * Math.PI) * 0.25;
            } else {
              s.marchZOverride = null;
              s.hopY = 0;
            }
          }
        }
      };

      const syncSlotTransformsNow = () => {
        for (const key of ['A', 'B', 'BOSS']) {
          const s = slots[key];
          s.root.position.copy(s.basePos);
          if (s.marchZOverride !== null) s.root.position.z = s.marchZOverride;
          s.root.position.add(s.lungeOffset);
          s.root.position.z += s.enterOffsetZ;
          s.root.position.y += s.hopY;
          const targetYaw = s.yawOverride !== null ? s.yawOverride : s.facingYaw;
          s.root.rotation.set(0, targetYaw, 0);
          s.animPivot.rotation.set(s.pitchX, s.spinY, s.rollZ);
          s.animPivot.scale.copy(s.squashScale);
        }
      };

      const seekToPhase = (targetPhaseName, progressU = 0.85) => {
        if (!timelineState.queue.length) return false;
        timelineState.paused = false;
        timelineState.hitStopRemainingMs = 0;

        // Đi qua tuần tự từng pha từ hiện tại tới đúng pha cần chụp
        for (let safety = 0; safety < 64; safety++) {
          if (timelineState.actionIdx >= timelineState.queue.length) break;
          const act = timelineState.queue[timelineState.actionIdx];
          const ph = act.phases[timelineState.phaseIdx];
          if (!ph) {
            timelineState.actionIdx += 1;
            timelineState.phaseIdx = 0;
            timelineState.phaseEntered = false;
            timelineState.phaseElapsedMs = 0;
            timelineState.currentActionRoarPlayed = false;
            continue;
          }

          if (!timelineState.phaseEntered) {
            timelineState.phaseEntered = true;
            timelineState.phaseElapsedMs = 0;
            syncSlotTransformsNow();
            if (ph.onEnter) ph.onEnter(ph);
          }

          timelineState.currentLabel = `${act.actorLabel} · ${act.animType} · ${ph.name}`;

          const matchPhase =
            ph.name === targetPhaseName ||
            ph.name.startsWith(`${targetPhaseName}_`) ||
            (targetPhaseName === 'peak' && ph.isArcPhase);
          if (matchPhase) {
            const dur = Math.max(0, ph.ms || 0);
            if (dur > 0) {
              const clampedU = THREE.MathUtils.clamp(progressU, 0, 1);
              timelineState.phaseElapsedMs = dur * clampedU;
              advanceClockAndPendingEvents(dur * clampedU);
              if (ph.onUpdate) ph.onUpdate(clampedU, timelineState.phaseElapsedMs, 0.016);
              stepSeekVisuals((dur * clampedU) / 1000);
            }
            syncSlotTransformsNow();
            // Đồng bộ tức thì camera & ánh sáng của pha vừa nhảy tới trước khi đóng băng frame
            camState.dimCurrent = camState.dimTarget;
            const snapLeadZ = 0.5 * (slots.A.root.position.z + slots.B.root.position.z);
            floorMesh.position.z = snapLeadZ - 16;
            const snapView = computeViewTargets(camState.viewMode, snapLeadZ);
            camera.position.copy(snapView.pos);
            camState.targetPos.copy(snapView.pos);
            camState.targetLook.copy(snapView.look);
            camState.currentLook.copy(snapView.look);
            camera.lookAt(snapView.look);
            timelineState.paused = true;
            return true;
          }

          if (timelineState.hitStopRemainingMs > 0) {
            timelineState.clockMs += timelineState.hitStopRemainingMs;
            timelineState.hitStopRemainingMs = 0;
          }
          const dur = Math.max(0, ph.ms || 0);
          if (dur > 0) {
            advanceClockAndPendingEvents(dur);
            if (ph.onUpdate) ph.onUpdate(1, dur, 0.016);
            stepSeekVisuals(dur / 1000);
          }
          if (ph.onExit) ph.onExit(ph);
          timelineState.hitStopRemainingMs = 0;
          timelineState.phaseIdx += 1;
          timelineState.phaseElapsedMs = 0;
          timelineState.phaseEntered = false;
        }
        return false;
      };

      window.__arenaDebug = {
        getSlots: () => slots,
        getTimelineState: () => timelineState,
        setPaused: (flag) => {
          timelineState.paused = Boolean(flag);
        },
        seekToPhase,
        getPhaseLog: () =>
          timelineState.phaseLog.map((entry) => ({
            t: entry.t,
            phase: entry.phase,
            info: { ...entry.info }
          })),
        clearPhaseLog: () => {
          timelineState.phaseLog.length = 0;
          return [];
        },
        getDiagnostics: () => ({
          slotA: {
            jawBone: slots.A.bones.jaw?.name || '(none)',
            headBone: slots.A.bones.head?.name || '(none)',
            clip: slots.A.activeClipType || '(none)',
            hasTrueIdle: slots.A.hasTrueIdle,
            radius: Number((slots.A.modelRadius || 0).toFixed(2))
          },
          slotB: {
            jawBone: slots.B.bones.jaw?.name || '(none)',
            headBone: slots.B.bones.head?.name || '(none)',
            clip: slots.B.activeClipType || '(none)',
            radius: Number((slots.B.modelRadius || 0).toFixed(2))
          },
          slotBoss: {
            jawBone: slots.BOSS.bones.jaw?.name || '(none)',
            headBone: slots.BOSS.bones.head?.name || '(none)',
            clip: slots.BOSS.activeClipType || '(none)',
            radius: Number((slots.BOSS.modelRadius || 0).toFixed(2)),
            presenceMult: BOSS_ARENA_PRESENCE_MULT
          }
        }),
        previewBattleBudget: (br) => buildBattleActionQueue(br, true).report,
        measureScenarios: (payloadList = []) => {
          const rows = payloadList.map(({ id, label, payload }) => {
            const rep = buildBattleActionQueue(payload, true).report;
            return {
              id,
              scenario: label || id,
              actions: rep.actionCount,
              rawSec: rep.rawSec,
              finalSec: rep.finalSec,
              budgetSec: rep.budgetSec,
              durationSec: rep.durationSec,
              kMove: rep.kMove,
              kMarch: rep.kMarch,
              ok: rep.withinBudget
            };
          });
          console.table(rows);
          return rows;
        }
      };
    }

    const clock = new THREE.Clock();
    const tmpQuat = new THREE.Quaternion();
    const tmpEuler = new THREE.Euler();
    const reducedMotionQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let simElapsed = 0;
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const rawDt = Math.min(clock.getDelta(), 0.12);
      const ts = timelineState.paused ? 0 : Math.max(0.05, timeScaleRef.current || 1);
      // Mọi chuyển động (camera, hit-stop, hạt, mixer, timeline) đều nhân timeScale (ghi chú 1)
      const dt = rawDt * ts;

      let simDt = dt;
      if (timelineState.hitStopRemainingMs > 0) {
        const consumedHitStopMs = Math.min(timelineState.hitStopRemainingMs, dt * 1000);
        timelineState.clockMs += consumedHitStopMs;
        timelineState.hitStopRemainingMs = Math.max(
          0,
          timelineState.hitStopRemainingMs - dt * 1000
        );
        simDt = 0;
      }

      simElapsed += simDt;

      // 1. Chạy hàng đợi hành động & các pha của timeline bằng simDt (đứng hình khi hit-stop)
      advanceTimeline(simDt);
      if (
        !timelineState.doneReported &&
        timelineState.queue.length > 0 &&
        timelineState.actionIdx >= timelineState.queue.length
      ) {
        timelineState.doneReported = true;
        setSequenceDoneKey(timelineState.battleRoundKey ?? null);
      }

      // 2. Làm tối cảnh còn 55% khi gồng Special (mục 4 & 7.6: bầu trời ngả 40% về #0b1220, spot <= 2.0, tối đa 0.8s)
      if (camState.dimTarget > 0) {
        camState.dimElapsedMs += dt * 1000;
        if (camState.dimElapsedMs >= 800) {
          camState.dimTarget = 0;
        }
      } else {
        camState.dimElapsedMs = 0;
      }
      camState.dimCurrent = THREE.MathUtils.lerp(camState.dimCurrent, camState.dimTarget, Math.min(1, dt * 10));
      const dim = camState.dimCurrent;
      tmpSkyColor.copy(normalSky).lerp(dimSky, 0.4 * dim);
      scene.background.copy(tmpSkyColor);
      scene.fog.color.copy(scene.background);
      const lightDimFactor = 1 - 0.45 * dim;
      hemiLight.intensity = 1.25 * lightDimFactor;
      sunLight.intensity = 1.95 * lightDimFactor;
      fillLight.intensity = 0.5 * lightDimFactor;
      specialSpotLight.intensity = 2.0 * dim;

      if (camState.specialBannerMs > 0) {
        camState.specialBannerMs = Math.max(0, camState.specialBannerMs - dt * 1000);
        if (camState.specialBannerMs <= 0) {
          setSpecialBanner(null);
        }
      }

      if (camState.marchBannerMs > 0) {
        camState.marchBannerMs = Math.max(0, camState.marchBannerMs - dt * 1000);
        if (camState.marchBannerMs <= 0) {
          setMarchBanner(null);
        }
      }

      // 3. Cập nhật 3 slot sinh vật
      for (const key of ['A', 'B', 'BOSS']) {
        const s = slots[key];
        s.modeTime += simDt;

        // Chớp trắng 90ms khi trúng đòn (đếm theo dt đã nhân timeScale)
        if (s.flashRemainingMs > 0) {
          s.flashRemainingMs = Math.max(0, s.flashRemainingMs - dt * 1000);
          if (s.flashRemainingMs <= 0) {
            setSlotFlash(s, 0, 0);
          }
        }

        // Khép hàm trong 40ms đầu của contact (mục 3: bite / heavy_bite)
        if (s.jawSnapDurMs > 0) {
          s.jawSnapElapsedMs = Math.min(s.jawSnapDurMs, s.jawSnapElapsedMs + dt * 1000);
          const jt = s.jawSnapElapsedMs / s.jawSnapDurMs;
          s.jawAngle = THREE.MathUtils.lerp(s.jawSnapFrom, 0, jt);
          if (s.jawSnapElapsedMs >= s.jawSnapDurMs) {
            s.jawSnapDurMs = 0;
          }
        }

        if (s.mode === 'march') {
          // Giữ nguyên 4 bước nhảy kiểu cờ tỷ phú từ P2 (mỗi lần đáp gọi evolifeSfx.marchStep())
          const localT = s.modeTime - s.marchDelay;
          const totalWalkTime = s.marchTotalSteps * s.marchStepDur;

          if (localT <= 0) {
            s.marchZOverride = s.marchStartZ;
            s.hopY = 0;
            s.rollZ = 0;
            s.pitchX = 0;
            s.spinY = 0;
          } else if (localT < totalWalkTime) {
            switchSlotAnimation(s, true, 2.1);
            const rawStep = localT / s.marchStepDur;
            const stepIdx = Math.floor(rawStep);
            const u = rawStep - stepIdx;

            while (s.marchLandedSteps < stepIdx) {
              s.marchLandedSteps += 1;
              onPhase(
                'march',
                buildPhaseInfo(null, {
                  actor: key,
                  target: null,
                  animType: 'march',
                  creatureId: s.creatureId,
                  sizeClass: s.sizeClass
                })
              );
            }

            const smoothU = u * u * (3 - 2 * u);
            s.marchZOverride = s.marchStartZ - (stepIdx + smoothU) * s.marchStepLen;
            s.hopY = Math.sin(u * Math.PI) * 0.25;

            const rollSide = stepIdx % 2 === 0 ? 1 : -1;
            s.rollZ = rollSide * ROLL_RAD * Math.sin(u * Math.PI);
            s.pitchX = PITCH_RAD * Math.sin(u * Math.PI * 2);
            s.spinY = 0;
          } else {
            while (s.marchLandedSteps < s.marchTotalSteps) {
              s.marchLandedSteps += 1;
              onPhase(
                'march',
                buildPhaseInfo(null, {
                  actor: key,
                  target: null,
                  animType: 'march',
                  creatureId: s.creatureId,
                  sizeClass: s.sizeClass
                })
              );
            }
            s.marchZOverride = null;
            s.hopY = 0;
            s.rollZ = 0;
            s.pitchX = 0;
            s.spinY = 0;
            s.mode = 'idle';
            switchSlotAnimation(s, false, 1.0);
          }
        } else if (s.mode === 'enter') {
          const p = Math.min(1, s.modeTime / Math.max(0.2, s.modeDuration));
          const eased = 1 - Math.pow(1 - p, 1.55);
          const prevZ = s.enterOffsetZ;
          s.enterOffsetZ = s.enterStartOffsetZ * (1 - eased);
          const groundVel =
            simDt > 1e-4 ? Math.abs(s.enterOffsetZ - prevZ) / simDt : 0;
          s.enterSpeedScale = THREE.MathUtils.clamp(0.85 + groundVel * 0.48, 1.0, 2.7);
          switchSlotAnimation(s, true, s.enterSpeedScale);
          s.hopY = 0;
          s.pitchX = 0.04 * Math.sin(s.modeTime * 9);
          s.spinY = 0;
          s.rollZ = 0;
          if (p >= 1) {
            s.enterOffsetZ = 0;
            s.pitchX = 0;
            s.mode = 'idle';
            switchSlotAnimation(s, false, 1.0);
          }
        } else if (s.mode === 'victory') {
          // Mục 7.13: Đội thắng cuối trận nhảy 2 lần (0.35 rồi 0.2), gầm 1 lần, rồi đứng yên (không nhảy mãi)
          const vt = s.modeTime;
          switchSlotAnimation(s, false, 1.0);
          if (vt < 0.45) {
            const u1 = vt / 0.45;
            const h1 = Math.sin(u1 * Math.PI);
            s.hopY = 0.35 * h1;
            s.pitchX = -0.18 * h1;
            s.jawAngle = 0;
          } else if (vt < 0.82) {
            const u2 = (vt - 0.45) / 0.37;
            const h2 = Math.sin(u2 * Math.PI);
            s.hopY = 0.2 * h2;
            s.pitchX = -0.12 * h2;
            s.jawAngle = 0;
          } else if (vt < 1.48) {
            const ur = (vt - 0.82) / 0.66;
            const rCurve = Math.sin(ur * Math.PI);
            s.hopY = 0;
            s.pitchX = -0.22 * rCurve;
            s.jawAngle = 0.5 * rCurve;
          } else {
            s.hopY = 0;
            s.pitchX = 0;
            s.jawAngle = 0;
            s.mode = 'idle';
          }
        } else if (s.mode === 'team_defeated') {
          // Mục 7.12: Đội thua cuối trận gục đầu (pitchX 0.3, hopY -0.1), không bóp dẹt model
          switchSlotAnimation(s, false, 1.0);
          s.squashScale.set(1, 1, 1);
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.3, simDt * 5);
          s.hopY = THREE.MathUtils.lerp(s.hopY, -0.1, simDt * 5);
          s.rollZ = THREE.MathUtils.lerp(s.rollZ, 0, simDt * 5);
          s.jawAngle = THREE.MathUtils.lerp(s.jawAngle, 0, simDt * 8);
        } else if (s.mode === 'defeated') {
          // Boss đổ gục không bóp dẹt model
          s.rollZ = THREE.MathUtils.lerp(s.rollZ, 1.25, simDt * 5);
          s.hopY = THREE.MathUtils.lerp(s.hopY, -0.25, simDt * 5);
        } else if (s.mode === 'idle') {
          s.enterOffsetZ = THREE.MathUtils.lerp(s.enterOffsetZ, 0, simDt * 8);
          s.spinY = THREE.MathUtils.lerp(s.spinY, 0, simDt * 8);
          s.rollZ = THREE.MathUtils.lerp(s.rollZ, 0, simDt * 8);
          s.jawAngle = THREE.MathUtils.lerp(s.jawAngle, 0, simDt * 12);
          s.squashScale.lerp(new THREE.Vector3(1, 1, 1), simDt * 10);

          const phaseOff = key === 'A' ? 0 : key === 'B' ? 1.3 : 2.5;
          const breath = Math.sin(simElapsed * 2.2 + phaseOff);
          // Model không có clip idle chuyển động (ví dụ StaticPose1 của T-rex) thở nhẹ bằng tay (mục 1.7)
          s.hopY = breath * 0.02;
          s.pitchX = s.hasTrueIdle
            ? THREE.MathUtils.lerp(s.pitchX, 0, simDt * 7)
            : breath * 0.01;
          switchSlotAnimation(s, false, 1.0);
        }

        // Khôi phục quaternion thuần trước mixer.update -> chạy mixer -> chụp lại -> nhân qOffset mới (mục 1.6)
        for (const [bk, bone] of Object.entries(s.bones)) {
          if (bone && s.baseBoneQuats[bk]) {
            bone.quaternion.copy(s.baseBoneQuats[bk]);
          }
        }

        if (s.mixer && simDt > 0) {
          s.mixer.update(simDt);
          for (const [bk, bone] of Object.entries(s.bones)) {
            if (bone) {
              if (!s.baseBoneQuats[bk]) s.baseBoneQuats[bk] = bone.quaternion.clone();
              else s.baseBoneQuats[bk].copy(bone.quaternion);
            }
          }
        }

        if (s.bones.jaw && Math.abs(s.jawAngle) > 1e-4) {
          tmpEuler.set(s.jawAngle, 0, 0);
          tmpQuat.setFromEuler(tmpEuler);
          s.bones.jaw.quaternion.multiply(tmpQuat);
        }
        if (
          s.bones.head &&
          (Math.abs(s.boneHeadPitch) > 1e-4 ||
            Math.abs(s.boneHeadYaw) > 1e-4 ||
            Math.abs(s.boneHeadRoll) > 1e-4)
        ) {
          tmpEuler.set(s.boneHeadPitch, s.boneHeadYaw, s.boneHeadRoll);
          tmpQuat.setFromEuler(tmpEuler);
          s.bones.head.quaternion.multiply(tmpQuat);
        }

        s.root.position.copy(s.basePos);
        if (s.marchZOverride !== null) {
          s.root.position.z = s.marchZOverride;
        }
        s.root.position.add(s.lungeOffset);
        s.root.position.z += s.enterOffsetZ;
        s.root.position.y += s.hopY;

        const targetYaw = s.yawOverride !== null ? s.yawOverride : s.facingYaw;
        s.root.rotation.set(0, targetYaw, 0);
        s.animPivot.rotation.set(s.pitchX, s.spinY, s.rollZ);
        s.animPivot.scale.copy(s.squashScale);

        s.ringMesh.position.set(s.root.position.x, 0.055, s.root.position.z);
        s.shieldMesh.position.set(
          s.root.position.x,
          Math.max(0.75, s.modelHeight * 0.5),
          s.root.position.z
        );

        // Khiên bong bóng màu đội: hiện/ẩn dần 200ms, không xoay; bị đánh thì phồng 1 -> 1.06 -> 1 trong 180ms (mục 3 & 7.8)
        const targetOp = s.shieldActive ? s.shieldTargetOpacity : 0;
        const fadeStep = (Math.max(0.16, s.shieldTargetOpacity) / 0.2) * dt;
        if (s.shieldCurrentOpacity < targetOp) {
          s.shieldCurrentOpacity = Math.min(targetOp, s.shieldCurrentOpacity + fadeStep);
        } else if (s.shieldCurrentOpacity > targetOp) {
          s.shieldCurrentOpacity = Math.max(targetOp, s.shieldCurrentOpacity - fadeStep);
        }

        let pulseMult = 1;
        if (s.shieldPulseMs > 0) {
          s.shieldPulseMs = Math.max(0, s.shieldPulseMs - dt * 1000);
          const pu = 1 - s.shieldPulseMs / 180;
          pulseMult = 1 + 0.06 * Math.sin(pu * Math.PI);
        }

        if (s.shieldCurrentOpacity > 0.004) {
          s.shieldMesh.visible = true;
          s.shieldMesh.material.opacity = s.shieldCurrentOpacity;
          s.shieldMesh.scale.setScalar(s.shieldRadius * pulseMult);
        } else {
          s.shieldMesh.visible = false;
          s.shieldMesh.scale.setScalar(s.shieldRadius);
        }
      }

      // 4. Bám sàn và đèn theo đội hình
      const leadZ = 0.5 * (slots.A.root.position.z + slots.B.root.position.z);
      floorMesh.position.z = leadZ - 16;
      const focusZ = leadZ - BOSS_DIST * 0.5;
      sunLight.target.position.set(0, 0, focusZ);
      sunLight.target.updateMatrixWorld();
      sunLight.position.set(7.5, 16.5, focusZ + 10.5);

      fillLight.target.position.set(0, 0.5, focusZ);
      fillLight.target.updateMatrixWorld();
      fillLight.position.set(-4, 7, leadZ + 10);

      if (camState.dimCurrent <= 0.05) {
        specialSpotLight.position.set(0, 3.2, leadZ - 2.0);
      }

      // 5. Camera & rung camera (mục 7.7 & 9: lerp vị trí 3.5, hướng nhìn 4.5; tắt nhanh 0.0005^dt; không rung khi lướt nhanh hoặc reduced-motion)
      const desiredView = computeViewTargets(camState.viewMode, leadZ);
      camState.targetPos.copy(desiredView.pos);
      camState.targetLook.copy(desiredView.look);

      const posRate = camState.viewMode === 'closeupBoss' ? 6.5 : 3.5;
      const lookRate = camState.viewMode === 'closeupBoss' ? 7.5 : 4.5;
      const posAlpha = 1 - Math.exp(-posRate * dt);
      const lookAlpha = 1 - Math.exp(-lookRate * dt);
      camera.position.lerp(camState.targetPos, posAlpha);
      camState.currentLook.lerp(camState.targetLook, lookAlpha);

      const prefersReducedMotion = Boolean(reducedMotionQuery?.matches);
      const isCameraPanningFast = camera.position.distanceTo(camState.targetPos) > 1.65;
      if (prefersReducedMotion) {
        camState.shake = 0;
      } else if (camState.shake > 0.002) {
        if (!isCameraPanningFast) {
          camera.position.x += (Math.random() - 0.5) * camState.shake;
          camera.position.y += (Math.random() - 0.5) * camState.shake;
        }
        camState.shake *= Math.pow(0.0005, dt);
      }
      camera.lookAt(camState.currentLook);

      // 6. Tái sử dụng tuần hoàn ô bàn cờ và hàng rào
      const tileSpan = TILE_POOL_COUNT * TILE_LEN;
      for (const seg of tilePool) {
        while (seg.position.z > camera.position.z + 3.5) {
          seg.position.z -= tileSpan;
        }
        while (seg.position.z < camera.position.z - tileSpan + 3.5) {
          seg.position.z += tileSpan;
        }
      }

      const fenceSpan = FENCE_POOL_COUNT * FENCE_STEP;
      for (const seg of fencePool) {
        while (seg.position.z > camera.position.z + 4.5) {
          seg.position.z -= fenceSpan;
        }
        while (seg.position.z < camera.position.z - fenceSpan + 4.5) {
          seg.position.z += fenceSpan;
        }
      }

      // 7. Hạt & vòng bụi mặt đất (dùng simDt -> đứng hình trong hit-stop, dùng chung 1 material/màu)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= simDt;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          if (p.ownMaterial && p.mesh.material?.dispose) p.mesh.material.dispose();
          particles.splice(i, 1);
          continue;
        }
        if (!p.noGravity) p.vel.y -= 9.8 * simDt;
        p.mesh.position.addScaledVector(p.vel, simDt);
        if (!p.noSpin) p.mesh.rotation.x += simDt * 3.5;
        const lifeRatio = Math.max(0, p.life / p.maxLife);
        if (p.ownMaterial) {
          p.mesh.material.opacity = lifeRatio * (p.startOpacity ?? 0.5);
        } else {
          p.mesh.scale.setScalar((p.baseSize || 0.08) * Math.pow(lifeRatio, 0.55));
        }
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= simDt;
        if (sw.life <= 0) {
          scene.remove(sw.mesh);
          if (sw.mesh.material?.dispose) sw.mesh.material.dispose();
          shockwaves.splice(i, 1);
          continue;
        }
        const progress = 1 - sw.life / sw.maxLife;
        const r = THREE.MathUtils.lerp(sw.startRadius ?? 0.6, sw.endRadius ?? 2.2, easeOutQuad(progress));
        sw.mesh.scale.setScalar(r);
        sw.mesh.material.opacity = (1 - progress) * (sw.maxOpacity ?? 0.35);
      }

      // 8. Popup số neo trên đầu sinh vật (800 ms, bay lên 28 px ease-out, chiếu toạ độ 3D lúc tạo qua camera mỗi frame)
      if (activePopups.length > 0) {
        let removedAny = false;
        for (let i = activePopups.length - 1; i >= 0; i--) {
          const p = activePopups[i];
          p.elapsedMs += dt * 1000;
          if (p.elapsedMs >= p.durationMs) {
            activePopups.splice(i, 1);
            removedAny = true;
            continue;
          }
          const { xPx, yPx, opacity } = projectPopupScreenPos(p);
          const domEl = popupDomMapRef.current.get(p.id);
          if (domEl) {
            domEl.style.transform = `translate3d(${xPx.toFixed(1)}px, ${yPx.toFixed(1)}px, 0) translate(-50%, -100%)`;
            domEl.style.opacity = opacity.toFixed(3);
          } else {
            p.initPos = { xPx, yPx, opacity };
          }
        }
        if (removedAny) {
          setPopups([...activePopups]);
        }
      }

      if (showPhaseDebugRef.current) {
        const hs =
          timelineState.hitStopRemainingMs > 0
            ? ` [HIT-STOP ${Math.ceil(timelineState.hitStopRemainingMs)}ms]`
            : '';
        const pauseTag = timelineState.paused ? ' [PAUSED]' : '';
        const dispScale = Math.max(0.05, timeScaleRef.current || 1);
        const nextLabel = `${timelineState.currentLabel}${hs}${pauseTag} · ${dispScale}×`;
        if (nextLabel !== lastPhaseDebugRef.current) {
          lastPhaseDebugRef.current = nextLabel;
          setPhaseDebugLabel(nextLabel);
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = computeVerticalFovDeg(aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (resizeObserver) resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      clearEffectArrays();
      for (const k of ['A', 'B', 'BOSS']) {
        clearSlotChildren(slots[k]);
      }
      [
        floorGeo,
        tileGeo,
        borderGeo,
        curbGeo,
        postGeo,
        hazardGeo,
        lampCapGeo,
        lampBulbGeo,
        wireGeo,
        sharedRingGeo,
        sharedShieldGeo,
        sharedParticleGeo,
        sharedShockwaveGeo,
        sharedSlashGeo
      ].forEach((g) => g.dispose());
      [
        floorMat,
        tileMatEven,
        tileMatOdd,
        borderMat,
        curbMat,
        postMat,
        hazardMat,
        lampCapMat,
        lampRedMat,
        lampWarmMat,
        wireMat,
        padA.ringMat,
        padA.shieldMat,
        padB.ringMat,
        padB.shieldMat,
        padBoss.ringMat,
        padBoss.shieldMat,
        ...sharedParticleMats.values()
      ].forEach((m) => m.dispose());
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Cập nhật model Phe A & Phe B
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    if (creatureA) ctx.loadCreatureIntoSlot('A', creatureA, false);
    if (creatureB) ctx.loadCreatureIntoSlot('B', creatureB, false);
  }, [
    creatureA?.modelUrl,
    creatureA?.creatureId,
    creatureA?.lengthM,
    creatureB?.modelUrl,
    creatureB?.creatureId,
    creatureB?.lengthM
  ]);

  // Đồng bộ Boss & vị trí ô bàn cờ khi không ở giữa chuỗi diễn hoạt giao tranh
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || !currentBoss) return;
    if (!battleResult) {
      ctx.resetActiveCombatEffects({ snapFormation: false });
      ctx.syncFormationToTile(currentBoss.tileIndex || 1, currentBoss.tileIndex === 1);
      ctx.loadCreatureIntoSlot('BOSS', currentBoss, false);
      if (!winnerTeam) {
        ctx.camState.viewMode = 'followBack';
      }
    }
  }, [
    currentBoss?.modelUrl,
    currentBoss?.tileIndex,
    currentBoss?.creatureId,
    currentBoss?.lengthM,
    battleResult,
    winnerTeam
  ]);

  // Khởi chạy hàng đợi hành động khi nhận battleResult mới (hoặc dọn sạch khi huỷ lượt)
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    if (!battleResult) {
      lastBattleKeyRef.current = null;
      ctx.resetActiveCombatEffects({ snapFormation: true });
      return;
    }

    const bKey = `${battleResult.roundNumber}_${battleResult.bossBefore?.tileIndex}_${battleResult.bossAfterHp}_${battleResult.teamA?.hp}_${battleResult.teamB?.hp}`;
    if (lastBattleKeyRef.current === bKey) return;
    lastBattleKeyRef.current = bKey;

    ctx.startBattleTimeline(battleResult);
  }, [battleResult]);

  // Màn ăn mừng vinh danh Đội Chiến Thắng cuối trận
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    if (winnerTeam === 'A' || winnerTeam === 'B') {
      ctx.resetActiveCombatEffects({ snapFormation: true });
      const otherKey = winnerTeam === 'A' ? 'B' : 'A';
      ctx.slots[winnerTeam].mode = 'victory';
      ctx.slots[winnerTeam].modeTime = 0;
      ctx.slots[otherKey].mode = 'team_defeated';
      ctx.slots[otherKey].modeTime = 0;
      ctx.slots.BOSS.mode = 'defeated';

      ctx.camState.viewMode = winnerTeam === 'A' ? 'winA' : 'winB';

      const winCid =
        winnerTeam === 'A'
          ? creatureA?.creatureId || creatureA?.maDaiDien
          : creatureB?.creatureId || creatureB?.maDaiDien;
      evolifeSfx.victory(winCid);
    } else if (!battleResult) {
      ctx.camState.viewMode = 'followBack';
    }
  }, [winnerTeam, isForfeit]);

  const bossDisplay = currentBoss;
  const bossHpPct = bossDisplay
    ? Math.max(0, Math.min(100, (bossDisplay.currentHp / Math.max(1, bossDisplay.maxHp)) * 100))
    : 100;

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-stone-700/70 bg-[#070b14] shadow-lg`}>
      <div ref={mountRef} className="w-full h-full" />

      {/* Ô "Bộ não A.I" ở góc trên-trái đấu trường (P5): dự đoán, lý do, đúng/sai, thưởng/phạt */}
      {aiOverlay && !winnerTeam && (
        <AiBrainOverlay
          data={aiOverlay}
          outcomeReady={aiOverlay.roundKey != null && sequenceDoneKey === aiOverlay.roundKey}
        />
      )}

      {/* Thanh Máu & Chỉ số IQ của Boss A.I ở góc trên-phải sân 3D (mục 1.8 & 8: không màu tím, không emoji) */}
      {bossDisplay && !winnerTeam && (
        <div className="absolute top-2.5 right-2.5 z-10 w-56 md:w-64 bg-black/65 border border-[#f59e0b]/60 rounded-xl px-2.5 py-1.5 backdrop-blur-sm pointer-events-none">
          <div className="flex items-center justify-between gap-1.5 text-[11px] font-exo font-semibold">
            <span className="text-[#f59e0b] truncate">
              Ô {bossDisplay.tileIndex} · {bossDisplay.name}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-stone-800/90 border border-stone-600 text-[10px] text-[#e7e5e4] whitespace-nowrap tabular-nums">
              IQ {bossDisplay.iqLevel}%
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] font-exo text-[#a8a29e]">
            <span className="truncate">{bossDisplay.stageLabel}</span>
            <span className="font-semibold text-[#e7e5e4] whitespace-nowrap tabular-nums">
              {bossDisplay.currentHp}/{bossDisplay.maxHp} HP
            </span>
          </div>
          <div className="mt-1 w-full h-2 rounded-full bg-stone-900 border border-white/10 overflow-hidden">
            <div
              style={{ width: `${bossHpPct}%` }}
              className="h-full bg-[#f59e0b] transition-all duration-300"
            />
          </div>
        </div>
      )}

      {showPhaseDebug && (
        <div
          data-arena-phase="1"
          className="absolute bottom-9 left-2.5 z-30 px-2.5 py-1 rounded-lg bg-black/75 border border-stone-600 font-mono text-[11px] text-[#e7e5e4] pointer-events-none"
        >
          {phaseDebugLabel}
        </div>
      )}

      {/* Thẻ 3 mặt xúc xắc vẽ bằng CSS ở phía đội đang cược (mục 8) */}
      {diceRollCard && (
        <div
          data-arena-dice="1"
          style={{
            borderColor: diceRollCard.team === 'B' ? ARENA_COLORS.B : ARENA_COLORS.A
          }}
          className={`absolute bottom-[4.5rem] z-30 ${
            diceRollCard.team === 'B' ? 'right-3' : 'left-3'
          } px-3 py-2 rounded-xl bg-black/70 border backdrop-blur-sm pointer-events-none flex flex-col items-center gap-1.5`}
        >
          <div className="flex items-center gap-1.5">
            {diceRollCard.dice.map((val, idx) => (
              <DieFaceCSS key={idx} value={val} rolling={diceRollCard.rolling} idx={idx} />
            ))}
          </div>
          <div className="font-exo font-semibold text-xs text-[#e7e5e4] tabular-nums whitespace-nowrap">
            {diceRollCard.rolling
              ? `Phe ${diceRollCard.team} đang gieo…`
              : formatDiceResultSummary(diceRollCard.dice, diceRollCard.tierCode)}
          </div>
        </div>
      )}

      {/* Nhãn Special dạng viên thuốc nhỏ ở giữa mép trên (mục 4 & 8) */}
      {specialBanner && (
        <div data-arena-special="1" className="absolute inset-x-0 top-2.5 z-20 flex justify-center px-4 pointer-events-none">
          <div
            style={{ borderColor: specialBanner.borderHex || ARENA_COLORS.A }}
            className="px-3.5 py-1 rounded-full bg-black/60 border backdrop-blur-sm text-center"
          >
            <span className="font-exo font-semibold text-xs md:text-sm text-[#e7e5e4] tracking-wide whitespace-nowrap">
              {specialBanner.text}
            </span>
          </div>
        </div>
      )}

      {/* Nhãn Hành quân dạng viên thuốc gọn <= 1.2s (mục 8: "Tiến tới ô 7 · Stegosaurus") */}
      {marchBanner && (
        <div data-arena-march="1" className="absolute inset-x-0 top-2.5 z-20 flex justify-center px-4 pointer-events-none">
          <div className="px-3.5 py-1 rounded-full bg-black/60 border border-[#f59e0b] backdrop-blur-sm text-center">
            <span className="font-exo font-semibold text-xs md:text-sm text-[#e7e5e4] tracking-wide whitespace-nowrap">
              {marchBanner.text}
            </span>
          </div>
        </div>
      )}

      {/* Phụ đề bình luận viên A.I (P6): giữa mép dưới, 1-2 dòng, không âm thanh.
          commentary = null (giáo viên tắt, hoặc sang trận mới) thì ẩn ngay */}
      {subtitle && commentary && !winnerTeam && (
        <div
          role="status"
          aria-live="polite"
          data-commentary={subtitleOn ? 'on' : 'off'}
          data-commentary-mood={subtitle.mood}
          data-commentary-source={subtitle.source}
          className={`absolute inset-x-0 bottom-9 z-30 flex justify-center px-4 md:px-10 pointer-events-none transition-all duration-500 ${
            subtitleOn ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
          }`}
        >
          <div
            style={{ borderColor: commentaryBorderHex(subtitle) }}
            className="max-w-[min(94%,60rem)] px-4 py-1.5 rounded-xl bg-black/60 border-2 backdrop-blur-sm text-center"
          >
            <div
              style={{ color: commentaryBorderHex(subtitle) }}
              className="font-exo font-semibold text-[11px] md:text-xs tracking-wide"
            >
              Bình luận viên A.I
            </div>
            <p className="font-exo font-semibold text-[17px] md:text-[24px] leading-snug text-[#f5f5f4] line-clamp-2">
              {subtitle.text}
            </p>
          </div>
        </div>
      )}

      {/* Nhãn định danh vị trí Phe A bên trái, Phe B bên phải (không dùng emoji) */}
      <div className="absolute bottom-2 left-2.5 z-10 pointer-events-none">
        <div className="px-2.5 py-0.5 rounded-lg bg-black/65 border border-[#ef4444]/60 text-[11px] font-exo font-semibold text-[#e7e5e4] flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-[#ef4444]" />
          <span>Phe A · {creatureA?.tenDaiDien || 'Đang chọn'}</span>
        </div>
      </div>
      <div className="absolute bottom-2 right-2.5 z-10 pointer-events-none">
        <div className="px-2.5 py-0.5 rounded-lg bg-black/65 border border-[#3b82f6]/60 text-[11px] font-exo font-semibold text-[#e7e5e4] flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-[#3b82f6]" />
          <span>Phe B · {creatureB?.tenDaiDien || 'Đang chọn'}</span>
        </div>
      </div>

      {/* Popup số sát thương neo trên đầu sinh vật (mục 6: 20px semibold / crit 26px bold, tabular-nums, không chữ in hoa, không dòng phụ) */}
      {popups.map((p) => (
        <div
          key={p.id}
          ref={(el) => {
            if (el) popupDomMapRef.current.set(p.id, el);
            else popupDomMapRef.current.delete(p.id);
          }}
          data-arena-popup="1"
          style={{
            left: 0,
            top: 0,
            transform: `translate3d(${p.initPos.xPx.toFixed(1)}px, ${p.initPos.yPx.toFixed(1)}px, 0) translate(-50%, -100%)`,
            opacity: p.initPos.opacity,
            textShadow: '0 1px 2px rgba(0,0,0,0.6)',
            fontVariantNumeric: 'tabular-nums'
          }}
          className="absolute z-20 pointer-events-none whitespace-nowrap select-none"
        >
          <span
            style={{ color: p.color }}
            className={
              p.isCrit
                ? 'font-exo text-[26px] leading-[28px] font-bold'
                : 'font-exo text-[20px] leading-[22px] font-semibold'
            }
          >
            {p.mainText}
          </span>
          {p.subInline && (
            <span
              style={{ color: ARENA_COLORS.DUST }}
              className="ml-1.5 font-exo text-[14px] leading-[20px] font-medium"
            >
              {p.subInline}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};

export default LanBattleArena3D;
