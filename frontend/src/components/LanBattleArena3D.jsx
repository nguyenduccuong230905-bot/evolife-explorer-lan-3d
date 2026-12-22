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
import {
  BOSS_SCALE_MULT,
  computeArenaTargetLength,
  normalizeAndOrientCreatureModel
} from '../utils/creature3dSizing';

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

const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

const ARENA_COLORS = {
  A: '#ef4444',
  B: '#3b82f6',
  BOSS: '#f59e0b',
  NEUTRAL: '#e7e5e4',
  DUST: '#a8a29e',
  DUST_DARK: '#78716c',
  HEAL: '#4ade80'
};

// Đường cong chuyển động (combat-feel mục 2)
const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeInQuad = (t) => t * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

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

const LanBattleArena3D = ({
  creatureA,
  creatureB,
  currentBoss = null,
  battleResult = null,
  winnerTeam = null,
  isForfeit = false,
  aiOverlay = null,
  heightClass = 'h-[320px] md:h-[370px]',
  timeScale = 1,
  showPhaseDebug = false
}) => {
  const mountRef = useRef(null);
  const ctxRef = useRef(null);
  const lastBattleKeyRef = useRef(null);
  const timeScaleRef = useRef(timeScale);
  const showPhaseDebugRef = useRef(showPhaseDebug);
  const lastPhaseDebugRef = useRef('');

  const [specialBanner, setSpecialBanner] = useState(null);
  const [marchBanner, setMarchBanner] = useState(null);
  const [diceRollCard, setDiceRollCard] = useState(null);
  const [popups, setPopups] = useState([]);
  const [phaseDebugLabel, setPhaseDebugLabel] = useState('idle · 1×');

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
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const normalSky = new THREE.Color('#102038');
    const blackoutSky = new THREE.Color('#040208');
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

    const specialSpotLight = new THREE.PointLight(0xff4500, 0, 18);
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
    const borderMat = new THREE.MeshBasicMaterial({ color: '#eab308', transparent: true, opacity: 0.44 });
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
    const hazardMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    const lampCapGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.14, 10);
    const lampCapMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
    const lampBulbGeo = new THREE.SphereGeometry(0.13, 10, 10);
    const lampRedMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const lampWarmMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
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
    const sharedShockwaveGeo = new THREE.RingGeometry(0.84, 1.0, 36);
    const sharedSlashGeo = new THREE.BoxGeometry(1.4, 0.04, 0.03);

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
        modelUrl: null,
        appliedTargetL: 0,
        modelWidth: 1.0,
        modelDepth: 1.4,
        modelHeight: 1.15,
        modelRadius: 0.9,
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

    const clearEffectArrays = () => {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        scene.remove(p.mesh);
        if (p.mesh.material?.dispose) p.mesh.material.dispose();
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
        biasVel = null
      } = opts;
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: startOpacity
        });
        const m = new THREE.Mesh(sharedParticleGeo, mat);
        const sz = minSize + Math.random() * Math.max(0.005, maxSize - minSize);
        m.scale.setScalar(sz);
        m.position.set(
          pos.x + (Math.random() - 0.5) * 0.35,
          pos.y + yOffset + (Math.random() - 0.5) * 0.15,
          pos.z + (Math.random() - 0.5) * 0.35
        );
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * speed,
          Math.random() * (speed * 0.65) + 0.85,
          (Math.random() - 0.5) * speed
        );
        if (biasVel) vel.add(biasVel);
        scene.add(m);
        particles.push({
          mesh: m,
          vel,
          life: lifeSec,
          maxLife: lifeSec,
          startOpacity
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
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: maxOpacity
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
        endRadius,
        maxOpacity
      });
    };

    const spawnSlashArcs = (targetPos, colorHex = ARENA_COLORS.NEUTRAL, tilt = -0.48, yOffset = 1.05) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.5
      });
      const slash = new THREE.Mesh(sharedSlashGeo, mat);
      slash.scale.set(1, 1, 1);
      slash.position.copy(targetPos).add(new THREE.Vector3(0, yOffset, 0.38));
      slash.rotation.set(0, 0, tilt);
      scene.add(slash);
      particles.push({
        mesh: slash,
        vel: new THREE.Vector3(0, 0.12, 0),
        life: 0.14,
        maxLife: 0.14,
        startOpacity: 0.5,
        noGravity: true,
        noSpin: true
      });
    };

    const pushPopup = (slotKey, title, subtitle = '', color = '#facc15', big = false) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const leftPct = slotKey === 'A' ? 31 : slotKey === 'B' ? 69 : 50;
      const topPct = (slotKey === 'BOSS' ? 24 : 52) + Math.random() * 5;
      activePopups.push({
        id,
        leftPct,
        topPct,
        title,
        subtitle,
        color,
        big,
        remainingMs: 1450
      });
      if (activePopups.length > 8) {
        activePopups.splice(0, activePopups.length - 8);
      }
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

    const loadCreatureIntoSlot = (slotKey, creatureInfo, withEntrance = false, entranceSec = 1.9) => {
      if (!creatureInfo || !creatureInfo.modelUrl) return;
      const s = slots[slotKey];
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
      blackout: 0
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
      paused: false,
      currentLabel: 'idle'
    };

    const computeViewTargets = (mode, leadZ) => {
      const maxHeadH = Math.max(1.25, slots.A.modelHeight || 1.15, slots.B.modelHeight || 1.15);
      const backCamY = Math.max(3.75, maxHeadH + 1.95);

      if (mode === 'closeupA') {
        const p = slots.A.basePos;
        return {
          pos: new THREE.Vector3(p.x + 1.75, 1.95, p.z + 3.2),
          look: new THREE.Vector3(p.x, 1.05, p.z - 0.25)
        };
      }
      if (mode === 'closeupB') {
        const p = slots.B.basePos;
        return {
          pos: new THREE.Vector3(p.x - 1.75, 1.95, p.z + 3.2),
          look: new THREE.Vector3(p.x, 1.05, p.z - 0.25)
        };
      }
      if (mode === 'closeupBoss') {
        const p = slots.BOSS.basePos;
        return {
          pos: new THREE.Vector3(p.x + 1.45, 2.25, p.z + 4.1),
          look: new THREE.Vector3(p.x, Math.max(0.65, (slots.BOSS.modelHeight || 1.2) * 0.62), p.z)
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
      return {
        pos: new THREE.Vector3(0, backCamY, leadZ + 6.85),
        look: new THREE.Vector3(0, 0.56, leadZ - 1.95)
      };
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
      timelineState.paused = false;
      timelineState.currentLabel = 'idle';

      clearEffectArrays();
      activePopups.length = 0;
      setPopups([]);
      setSpecialBanner(null);
      setDiceRollCard(null);
      setMarchBanner(null);

      camState.blackout = 0;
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

    // Tính điểm dừng trước mục tiêu theo mục 1.5:
    // dir = normalize(target.basePos - attacker.basePos)
    // strikePoint = target.basePos - dir * (rTarget + rAttacker + 0.25)
    const computeStrikeGeometry = (attackerSlot, targetPos, rTarget) => {
      const delta = targetPos.clone().sub(attackerSlot.basePos);
      delta.y = 0;
      const totalDist = Math.max(0.001, delta.length());
      const dir = delta.clone().divideScalar(totalDist);
      const stopGap = (rTarget || 0.9) + (attackerSlot.modelRadius || 0.9) + 0.25;
      const travelDist = THREE.MathUtils.clamp(totalDist - stopGap, 0.35, Math.max(0.45, totalDist - 0.5));
      const strikeOffset = dir.clone().multiplyScalar(travelDist);
      const yawToTarget = Math.atan2(-dir.x, -dir.z) + Math.PI;
      return { dir, strikeOffset, travelDist, yawToTarget };
    };

    // Xử lý va chạm tại pha contact (dùng chung cho mọi đòn cận chiến, hỗ trợ nhiều nhát như claw)
    const emitContactOutcome = (action, targetKeys, state, opts = {}) => {
      const {
        hitStopMs = 70,
        shake = 0.05,
        showPopups = true,
        effectFn = null
      } = opts;
      const atkSlot = slots[action.actor];
      const res = action.result || {};

      camState.blackout = 0;
      setSpecialBanner(null);
      timelineState.hitStopRemainingMs = res.miss ? 0 : hitStopMs;
      camState.shake = res.miss ? 0 : shake + (res.crit ? 0.03 : 0);

      for (const tk of targetKeys) {
        const ts = slots[tk];
        if (!ts) continue;
        const perTarget = (action.perTargetResults && action.perTargetResults[tk]) || res;
        const dmg = perTarget.damage || 0;
        const blk = perTarget.blocked || 0;
        const isMiss = dmg === 0 && blk === 0;
        const isFullBlock = dmg === 0 && blk > 0;

        if (blk > 0 && ts.shieldActive) {
          ts.shieldPulseMs = 180;
        }

        if (!isMiss && !isFullBlock) {
          setSlotFlash(ts, 90, 0.35);
          if (effectFn) {
            effectFn(ts, atkSlot, state);
          } else {
            spawnParticles(ts.basePos, ARENA_COLORS.DUST, 6, 3.6);
          }
        } else if (isFullBlock && effectFn && action.animType === 'claw') {
          effectFn(ts, atkSlot, state);
        }

        if (!showPopups) continue;

        if (perTarget.stun) {
          pushPopup(tk, 'Choáng', '', ARENA_COLORS.BOSS, false);
        } else if (isMiss) {
          pushPopup(tk, 'Hụt', '', ARENA_COLORS.DUST, false);
        } else if (isFullBlock) {
          evolifeSfx.shield();
          pushPopup(tk, 'Chặn', '', ARENA_COLORS.DUST, false);
        } else if (blk > 0) {
          evolifeSfx.shield();
          pushPopup(tk, `-${dmg} (chặn ${blk})`, '', ARENA_COLORS.NEUTRAL, false);
        } else {
          pushPopup(
            tk,
            `-${dmg}`,
            '',
            perTarget.crit ? ARENA_COLORS.BOSS : ARENA_COLORS.NEUTRAL,
            Boolean(perTarget.crit || action.kind === 'special' || action.kind === 'boss_special')
          );
        }
      }

      if (showPopups) {
        if (res.healed > 0) {
          evolifeSfx.heal();
          pushPopup(action.actor, `+${res.healed}`, '', ARENA_COLORS.HEAL, false);
        }
        if (res.counterTaken > 0) {
          evolifeSfx.counter();
          pushPopup(action.actor, `-${res.counterTaken}`, '', ARENA_COLORS.A, false);
        }
        if (res.selfBacklash > 0) {
          pushPopup(action.actor, `-${res.selfBacklash}`, '', ARENA_COLORS.A, false);
        }
      }
    };

    // Sinh timeline riêng theo từng skill.animType (mục 3: bite, heavy_bite, claw, ram, stomp, tail, gamble_dice)
    const createMeleePhases = (action) => {
      const atkSlot = slots[action.actor];
      const targetKeys = action.targets || ['BOSS'];
      const primaryTarget = slots[targetKeys[0]] || slots.BOSS;
      const cid = action.creatureId;
      const res = action.result || {};
      const isDice = action.kind === 'gamble';
      const diceTier = res.dice?.tierCode || 1;
      const isDiceTier3 = isDice && diceTier >= 3;
      const isSpecial = action.kind === 'special' || action.kind === 'boss_special';
      const isBossUlt = action.kind === 'boss_special';

      // Xúc xắc bậc 1 đánh như bite, bậc 2 như heavy_bite, bậc 3 gồng ngắn 400ms + đánh chí mạng (mục 3)
      let baseStyle = action.animType || 'bite';
      if (isDice) {
        baseStyle = diceTier >= 2 ? 'heavy_bite' : 'bite';
      }

      const targetCenter =
        targetKeys.length > 1
          ? slots.A.basePos.clone().add(slots.B.basePos).multiplyScalar(0.5)
          : primaryTarget.basePos.clone();
      const targetRadius =
        targetKeys.length > 1
          ? Math.max(slots.A.modelRadius || 0.9, slots.B.modelRadius || 0.9)
          : primaryTarget.modelRadius || 0.9;

      const state = {
        dir: new THREE.Vector3(0, 0, -1),
        sideVec: new THREE.Vector3(1, 0, 0),
        swingSign: action.actor === 'B' ? -1 : 1,
        strikeOffset: new THREE.Vector3(),
        approachDest: new THREE.Vector3(),
        windupOffset: new THREE.Vector3(),
        lungePeakOffset: new THREE.Vector3(),
        returnFromOffset: new THREE.Vector3(),
        attackerYaw: atkSlot.facingYaw,
        approachSteps: 0,
        returnSteps: 0,
        pawDustStep: 0
      };

      const phases = [];

      // 1. Thẻ xúc xắc 900 ms (650 ms lăn + 250 ms chốt)
      if (isDice && res.dice) {
        phases.push({
          name: 'dice_roll',
          ms: 650,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            evolifeSfx.diceRoll();
            setDiceRollCard({
              team: action.actor,
              rolling: true,
              dice: [1, 4, 6],
              apSpent: res.dice.apSpent,
              damage: res.damage
            });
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
              apSpent: res.dice.apSpent,
              damage: res.damage
            });
          }
        });
      }

      // 2. Phần gồng cho Special hoặc xúc xắc bậc 3 (charge rút gọn 400 ms)
      if (isSpecial || isDiceTier3) {
        const chargeMs = isDiceTier3 ? 400 : isBossUlt ? 800 : 650;
        phases.push({
          name: 'charge',
          ms: chargeMs,
          hitStopMs: 0,
          compressible: null,
          onEnter: () => {
            atkSlot.mode = 'timeline';
            switchSlotAnimation(atkSlot, false, 1.0);
            camState.blackout = 1;
            specialSpotLight.position
              .copy(atkSlot.basePos)
              .add(new THREE.Vector3(0.4, 2.4, action.actor === 'BOSS' ? -1.4 : 1.4));
            if (isBossUlt) {
              camState.viewMode = 'closeupBoss';
            }
            if (!isDiceTier3) {
              setSpecialBanner({
                tone: isBossUlt ? 'purple' : action.actor === 'A' ? 'red' : 'blue',
                sub: isBossUlt
                  ? `BOSS · IQ ${action.iqLevel || 80}%`
                  : `PHE ${action.actor} · SPECIAL`,
                title: `${action.actorName}: ${action.skillName}`
              });
            }
            evolifeSfx.special(cid);
          },
          onUpdate: (u, elapsedMs) => {
            const e = easeOutQuad(u);
            atkSlot.pitchX = -0.24 * e;
            atkSlot.jawAngle = 0.5 * e;
            atkSlot.rollZ = Math.sin(elapsedMs * 0.001 * Math.PI * 2 * 18) * 0.03;
            atkSlot.squashScale.set(1 + 0.02 * e, 1 - 0.04 * e, 1 - 0.02 * e);
          },
          onExit: () => {
            atkSlot.rollZ = 0;
            if (isBossUlt) {
              camState.viewMode = 'followBack';
            }
          }
        });
      }

      // 3. Pha approach (stomp chỉ đi 40% quãng đường; tail lệch sang hông mục tiêu; ram dừng sớm 0.2 để lấy đà lao 1.0)
      const approachMs =
        baseStyle === 'stomp' ? 300 : baseStyle === 'ram' ? 340 : baseStyle === 'claw' ? 360 : 380;

      phases.push({
        name: 'approach',
        ms: approachMs,
        hitStopMs: 0,
        compressible: 'move',
        onEnter: () => {
          atkSlot.mode = 'timeline';
          const g = computeStrikeGeometry(atkSlot, targetCenter, targetRadius);
          state.dir.copy(g.dir);
          state.sideVec.set(-g.dir.z, 0, g.dir.x).normalize();
          state.swingSign = action.actor === 'B' ? -1 : 1;
          state.strikeOffset.copy(g.strikeOffset);

          if (baseStyle === 'stomp') {
            state.approachDest.copy(g.strikeOffset).multiplyScalar(0.4);
          } else if (baseStyle === 'tail') {
            state.approachDest
              .copy(g.strikeOffset)
              .addScaledVector(state.sideVec, -state.swingSign * 0.72)
              .addScaledVector(g.dir, 0.15);
          } else if (baseStyle === 'ram') {
            state.approachDest.copy(g.strikeOffset).addScaledVector(g.dir, -0.25);
          } else {
            state.approachDest.copy(g.strikeOffset);
          }

          state.attackerYaw = Math.atan2(g.dir.x, g.dir.z);
          state.approachSteps = 0;
          atkSlot.yawOverride = state.attackerYaw;
          switchSlotAnimation(atkSlot, true, 1.6);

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
          if (state.approachSteps < 1 && u >= 0.5) state.approachSteps = 1;
          if (state.approachSteps < 2 && u >= 0.96) state.approachSteps = 2;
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
            evolifeSfx.attack(cid);
            state.lungePeakOffset.copy(state.approachDest).addScaledVector(state.dir, 0.28);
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
              effectFn: (ts) => {
                spawnSlashArcs(ts.basePos, ARENA_COLORS.NEUTRAL, -0.48, Math.max(0.85, ts.modelHeight * 0.58));
                spawnParticles(ts.basePos, ARENA_COLORS.DUST, 3, 2.8);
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
            evolifeSfx.playSlashImpact(0.75);
          },
          onUpdate: (u) => {
            const e = easeOutCubic(u);
            const secondPeak = state.approachDest.clone().addScaledVector(state.dir, 0.36);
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
              effectFn: (ts) => {
                spawnSlashArcs(ts.basePos, ARENA_COLORS.NEUTRAL, 0.48, Math.max(0.85, ts.modelHeight * 0.54));
                spawnParticles(ts.basePos, ARENA_COLORS.DUST, 4, 3.2);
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
            evolifeSfx.attack(cid);
            state.lungePeakOffset.copy(state.windupOffset).addScaledVector(state.dir, 1.0);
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
              effectFn: (ts, as) => {
                const footHitPos = as.basePos.clone().add(as.lungeOffset);
                spawnParticles(footHitPos, ARENA_COLORS.DUST, 6, 3.2, { yOffset: 0.14 });
                spawnParticles(ts.basePos, ARENA_COLORS.DUST, 4, 2.8, { yOffset: 0.16 });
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
            evolifeSfx.attack(cid);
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
            const stompGroundPos = atkSlot.basePos.clone().add(atkSlot.lungeOffset);
            spawnShockwave(stompGroundPos, ARENA_COLORS.DUST, 2.2, {
              startRadius: 0.6,
              durationSec: 0.45,
              maxOpacity: 0.35
            });
            emitContactOutcome(action, targetKeys, state, {
              hitStopMs: 90,
              shake: 0.1,
              showPopups: true,
              effectFn: (ts) => {
                spawnParticles(stompGroundPos, ARENA_COLORS.DUST, 6, 3.2, { yOffset: 0.12 });
                spawnParticles(ts.basePos, ARENA_COLORS.DUST, 4, 2.6, { yOffset: 0.12 });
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
            evolifeSfx.attack(cid);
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
              effectFn: (ts) => {
                spawnParticles(ts.basePos, ARENA_COLORS.DUST, 6, 3.5);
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
        // bite & heavy_bite (cũng dùng cho xúc xắc bậc 1/2/3 và fallback Special trước Bước 3b)
        const isHeavy = baseStyle === 'heavy_bite' || isDiceTier3 || isSpecial;
        const windupMs = isHeavy ? 420 : 260;
        const strikeMs = isHeavy ? 140 : 120;
        const jawOpenRad = isHeavy ? 0.6 : 0.45;
        const hitStopMs = isSpecial ? 110 : isHeavy ? 110 : 70;
        const recoilPush = isHeavy ? 0.35 : 0.25;
        const recoilTiltDeg = isHeavy ? 12 : 8;
        const shakeAmt = isSpecial ? 0.12 : isHeavy ? 0.08 : 0.05;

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
            if (!isSpecial && !isDiceTier3) {
              evolifeSfx.attack(cid);
            } else {
              evolifeSfx.playSlashImpact(0.85);
            }
            state.lungePeakOffset
              .copy(state.windupOffset)
              .addScaledVector(state.dir, isHeavy ? 0.72 : 0.6);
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
              effectFn: (ts) => {
                if (isHeavy) {
                  spawnParticles(ts.basePos, ARENA_COLORS.DUST, 8, 3.8);
                  spawnParticles(ts.basePos, ARENA_COLORS.DUST_DARK, 4, 4.2, {
                    minSize: 0.08,
                    maxSize: 0.11
                  });
                } else {
                  spawnParticles(ts.basePos, ARENA_COLORS.DUST, 6, 3.4);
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
          state.returnFromOffset.copy(atkSlot.lungeOffset);
          state.returnStartSpinY = atkSlot.spinY;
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
          }
          if (state.returnSteps < 1 && u >= 0.5) state.returnSteps = 1;
          if (state.returnSteps < 2 && u >= 0.96) state.returnSteps = 2;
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
            evolifeSfx.shield();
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
              evolifeSfx.heal();
              spawnParticles(s.basePos, ARENA_COLORS.HEAL, 4, 1.4, {
                yOffset: 0.45,
                lifeSec: 0.65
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
            const bs = slots.BOSS;
            bs.mode = 'defeated';
            bs.modeTime = 0;
            bs.shieldActive = false;
            bs.shieldTimer = 0;
            bs.shieldMesh.visible = false;
            spawnParticles(bs.basePos, 0xa8a29e, 10, 3.6);
            pushPopup('BOSS', 'Hạ gục', '', '#f59e0b', false);
          },
          onUpdate: (u) => {
            const e = u * u;
            slots.BOSS.rollZ = 1.25 * e;
            slots.BOSS.hopY = -0.25 * e;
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
              killWinner: br.killWinner,
              nextBoss: br.nextBoss
            });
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
            evolifeSfx.playCreatureRoar(br.nextBoss.creatureId, 0.88);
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
          ? 'boss_special'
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
          act.phases =
            act.kind === 'guard' ? createGuardPhases(act) : createMeleePhases(act);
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

    const startBattleTimeline = (br) => {
      resetActiveCombatEffects({ snapFormation: false });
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
    };

    const advanceTimeline = (simDt) => {
      if (!timelineState.queue.length || timelineState.actionIdx >= timelineState.queue.length) {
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
          timelineState.phaseElapsedMs += remainingMs;
          remainingMs = 0;
          const u = THREE.MathUtils.clamp(timelineState.phaseElapsedMs / dur, 0, 1);
          if (phase.onUpdate) phase.onUpdate(u, timelineState.phaseElapsedMs, simDt);
          break;
        } else {
          timelineState.phaseElapsedMs = dur;
          remainingMs -= need;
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
            continue;
          }

          if (!timelineState.phaseEntered) {
            timelineState.phaseEntered = true;
            timelineState.phaseElapsedMs = 0;
            if (ph.onEnter) ph.onEnter(ph);
          }

          timelineState.currentLabel = `${act.actorLabel} · ${act.animType} · ${ph.name}`;

          const matchPhase =
            ph.name === targetPhaseName || ph.name.startsWith(`${targetPhaseName}_`);
          if (matchPhase) {
            const dur = Math.max(0, ph.ms || 0);
            if (dur > 0) {
              const clampedU = THREE.MathUtils.clamp(progressU, 0, 1);
              timelineState.phaseElapsedMs = dur * clampedU;
              if (ph.onUpdate) ph.onUpdate(clampedU, timelineState.phaseElapsedMs, 0.016);
            }
            timelineState.paused = true;
            return true;
          }

          const dur = Math.max(0, ph.ms || 0);
          if (dur > 0 && ph.onUpdate) ph.onUpdate(1, dur, 0.016);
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
        timelineState.hitStopRemainingMs = Math.max(
          0,
          timelineState.hitStopRemainingMs - dt * 1000
        );
        simDt = 0;
      }

      simElapsed += simDt;

      // 1. Chạy hàng đợi hành động & các pha của timeline bằng simDt (đứng hình khi hit-stop)
      advanceTimeline(simDt);

      // 2. Đèn & nền cảnh
      scene.background.lerp(camState.blackout > 0.5 ? blackoutSky : normalSky, dt * 6);
      scene.fog.color.copy(scene.background);
      hemiLight.intensity = THREE.MathUtils.lerp(
        hemiLight.intensity,
        camState.blackout > 0.5 ? 0.18 : 1.25,
        dt * 6
      );
      sunLight.intensity = THREE.MathUtils.lerp(
        sunLight.intensity,
        camState.blackout > 0.5 ? 0.24 : 1.95,
        dt * 6
      );
      fillLight.intensity = THREE.MathUtils.lerp(
        fillLight.intensity,
        camState.blackout > 0.5 ? 0.08 : 0.5,
        dt * 6
      );
      specialSpotLight.intensity = THREE.MathUtils.lerp(
        specialSpotLight.intensity,
        camState.blackout > 0.5 ? 7.2 : 0,
        dt * 7
      );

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
              evolifeSfx.marchStep();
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
              evolifeSfx.marchStep();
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
          const bounce = Math.abs(Math.sin(simElapsed * 4.2));
          s.hopY = bounce * 0.32;
          s.pitchX = -0.2 * bounce;
          s.spinY = Math.sin(simElapsed * 2.4) * 0.2;
          s.rollZ = Math.sin(simElapsed * 4.2) * 0.08;
          s.jawAngle = 0.4 * bounce;
        } else if (s.mode === 'defeated') {
          // Giữ tư thế đổ gục mà không bóp dẹt model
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

      if (camState.blackout <= 0.05) {
        specialSpotLight.position.set(0, 3.2, leadZ - 2.0);
      }

      // 5. Camera & rung camera (vẫn rung trong lúc hit-stop, và chậm theo timeScale)
      const desiredView = computeViewTargets(camState.viewMode, leadZ);
      camState.targetPos.copy(desiredView.pos);
      camState.targetLook.copy(desiredView.look);

      const posAlpha = 1 - Math.exp(-7.5 * dt);
      const lookAlpha = 1 - Math.exp(-8.5 * dt);
      camera.position.lerp(camState.targetPos, posAlpha);
      camState.currentLook.lerp(camState.targetLook, lookAlpha);

      if (camState.shake > 0.003) {
        camera.position.x += (Math.random() - 0.5) * camState.shake;
        camera.position.y += (Math.random() - 0.5) * camState.shake;
        camState.shake *= Math.pow(0.005, dt);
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

      // 7. Hạt & vòng bụi mặt đất (dùng simDt -> đứng hình trong hit-stop, dispose material khi xoá)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= simDt;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          if (p.mesh.material?.dispose) p.mesh.material.dispose();
          particles.splice(i, 1);
          continue;
        }
        if (!p.noGravity) p.vel.y -= 9.8 * simDt;
        p.mesh.position.addScaledVector(p.vel, simDt);
        if (!p.noSpin) p.mesh.rotation.x += simDt * 3.5;
        const baseOp = p.startOpacity ?? 0.8;
        p.mesh.material.opacity = Math.max(0, (p.life / p.maxLife) * baseOp);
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

      // 8. Hẹn giờ popup HTML theo dt (không dùng setTimeout)
      if (activePopups.length > 0) {
        let removedAny = false;
        for (let i = activePopups.length - 1; i >= 0; i--) {
          activePopups[i].remainingMs -= dt * 1000;
          if (activePopups[i].remainingMs <= 0) {
            activePopups.splice(i, 1);
            removedAny = true;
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
        padBoss.shieldMat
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
      ctx.slots[otherKey].mode = isForfeit ? 'defeated' : 'idle';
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
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-neonCyan/40 bg-[#070b14] shadow-[0_0_24px_rgba(0,245,255,0.14)]`}>
      <div ref={mountRef} className="w-full h-full" />

      {/* Lớp phủ nhỏ "Bộ não A.I" ở góc trên-trái đấu trường */}
      {aiOverlay && !winnerTeam && (
        <div className="absolute top-2.5 left-2.5 z-10 max-w-[290px] md:max-w-[340px] bg-slate-950/80 border border-purple-400/50 rounded-xl px-2.5 py-1.5 backdrop-blur-md pointer-events-none">
          <div className="flex items-center justify-between gap-2">
            <span className="font-orbitron font-bold text-[10px] text-purple-300 uppercase tracking-wide">
              🧠 Bộ não A.I
            </span>
            <span className="px-1.5 py-0.5 rounded bg-purple-500/25 border border-purple-400/40 font-orbitron text-[9px] text-amber-200 whitespace-nowrap">
              {aiOverlay.badge}
            </span>
          </div>
          <p className="mt-0.5 font-exo text-[11px] text-gray-200 leading-snug line-clamp-2">
            {aiOverlay.text}
          </p>
        </div>
      )}

      {/* Thanh Máu & Chỉ số IQ của Boss A.I ở góc trên-phải sân 3D */}
      {bossDisplay && !winnerTeam && (
        <div className="absolute top-2.5 right-2.5 z-10 w-56 md:w-64 bg-slate-950/80 border border-amber-400/60 rounded-xl px-2.5 py-1.5 backdrop-blur-md pointer-events-none">
          <div className="flex items-center justify-between gap-1.5 text-[11px] font-orbitron font-bold">
            <span className="text-amber-300 truncate">
              Ô #{bossDisplay.tileIndex}: {bossDisplay.icon} {bossDisplay.name}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-purple-600/40 border border-purple-400 text-[9px] text-purple-200 whitespace-nowrap">
              IQ {bossDisplay.iqLevel}%
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] font-exo text-gray-300">
            <span className="truncate">{bossDisplay.stageLabel}</span>
            <span className="font-orbitron font-bold text-white whitespace-nowrap tabular-nums">
              {bossDisplay.currentHp}/{bossDisplay.maxHp} HP
            </span>
          </div>
          <div className="mt-1 w-full h-2 rounded-full bg-slate-900 border border-white/15 overflow-hidden">
            <div
              style={{ width: `${bossHpPct}%` }}
              className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 transition-all duration-300"
            />
          </div>
        </div>
      )}

      {showPhaseDebug && (
        <div
          data-arena-phase="1"
          className="absolute bottom-9 left-2.5 z-30 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-cyan-400/50 font-mono text-[11px] text-cyan-200 pointer-events-none"
        >
          {phaseDebugLabel}
        </div>
      )}

      {/* Hộp lăn 3 Viên Xúc Xắc Gambling */}
      {diceRollCard && (
        <div data-arena-dice="1" className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          <div className="px-6 py-4 rounded-3xl bg-slate-950/90 border-2 border-amber-400 shadow-[0_0_40px_rgba(251,191,36,0.65)] text-center space-y-1.5 animate-fade-in-up">
            <div className="text-xs font-orbitron font-bold text-amber-300 uppercase tracking-widest">
              🎲 PHE {diceRollCard.team} TẤT TAY {diceRollCard.apSpent} AP — XÚC XẮC ĐỊNH MỆNH!
            </div>
            <div className="flex items-center justify-center gap-3 py-1">
              {diceRollCard.dice.map((val, idx) => (
                <div
                  key={idx}
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 font-black text-3xl flex items-center justify-center shadow-lg ${
                    diceRollCard.rolling ? 'animate-spin' : 'scale-110'
                  }`}
                >
                  {diceRollCard.rolling ? '🎲' : DICE_FACES[(val - 1) % 6]}
                </div>
              ))}
            </div>
            {!diceRollCard.rolling && (
              <div className="font-orbitron font-black text-sm text-white">
                KẾT QUẢ: [{diceRollCard.dice.join(' · ')}] → {diceRollCard.damage} SÁT THƯƠNG!
              </div>
            )}
          </div>
        </div>
      )}

      {/* Băng rôn Tuyệt kỹ SPECIAL */}
      {specialBanner && (
        <div data-arena-special="1" className="absolute inset-x-0 top-2.5 z-20 flex justify-center px-4 pointer-events-none animate-bounce">
          <div
            className={`px-5 py-2 rounded-2xl border-2 backdrop-blur-md text-center shadow-[0_0_28px_rgba(250,204,21,0.7)] ${
              specialBanner.tone === 'purple'
                ? 'bg-gradient-to-r from-purple-950/95 via-fuchsia-800/90 to-purple-950/95 border-amber-300'
                : specialBanner.tone === 'red'
                ? 'bg-gradient-to-r from-red-950/95 via-amber-700/90 to-red-950/95 border-yellow-300'
                : 'bg-gradient-to-r from-blue-950/95 via-cyan-600/90 to-blue-950/95 border-yellow-300'
            }`}
          >
            <div className="text-[10px] font-orbitron font-bold tracking-[0.18em] text-yellow-200 uppercase">
              {specialBanner.sub}
            </div>
            <div className="font-orbitron font-black text-xs md:text-base text-white uppercase">
              {specialBanner.title}
            </div>
          </div>
        </div>
      )}

      {/* Băng rôn Hành quân qua ô tiếp theo */}
      {marchBanner && (
        <div data-arena-march="1" className="absolute inset-x-0 bottom-10 z-20 flex justify-center px-4 pointer-events-none">
          <div className="px-5 py-2 rounded-2xl bg-emerald-950/90 border border-emerald-400 backdrop-blur-md text-center shadow-[0_0_24px_rgba(16,185,129,0.45)]">
            <div className="font-orbitron font-black text-xs md:text-sm text-emerald-300">
              Tiến sang ô #{marchBanner.nextBoss.tileIndex}: {marchBanner.nextBoss.name} (IQ {marchBanner.nextBoss.iqLevel}%)
            </div>
          </div>
        </div>
      )}

      {/* Nhãn định danh vị trí Phe A bên trái, Phe B bên phải */}
      <div className="absolute bottom-2 left-2.5 z-10 pointer-events-none">
        <div className="px-2 py-0.5 rounded-lg bg-slate-950/75 border border-rose-500/60 text-[10px] font-orbitron font-bold text-rose-300">
          🔴 Phe A: {creatureA?.bieuTuong || '🦖'} {creatureA?.tenDaiDien || 'Đang chọn...'}
        </div>
      </div>
      <div className="absolute bottom-2 right-2.5 z-10 pointer-events-none">
        <div className="px-2 py-0.5 rounded-lg bg-slate-950/75 border border-blue-500/60 text-[10px] font-orbitron font-bold text-blue-300">
          🔵 Phe B: {creatureB?.bieuTuong || '🦏'} {creatureB?.tenDaiDien || 'Đang chọn...'}
        </div>
      </div>

      {popups.map((p) => (
        <div
          key={p.id}
          data-arena-popup="1"
          style={{ left: `${p.leftPct}%`, top: `${p.topPct}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none text-center"
        >
          <div
            style={{ color: p.color }}
            className={`font-orbitron font-black drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] tabular-nums ${
              p.big ? 'text-xl md:text-3xl' : 'text-base md:text-xl'
            }`}
          >
            {p.title}
          </div>
          {p.subtitle && (
            <div className="px-2 py-0.5 rounded bg-black/80 text-[10px] font-orbitron font-bold text-white tracking-wider">
              {p.subtitle}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default LanBattleArena3D;
