// ============================================================================
// frontend/src/components/LanBattleArena3D.jsx
// ĐẤU TRƯỜNG 3D VIỄN CHINH BÀN CỜ 20 QUÁI THÚ A.I (Góc nhìn thứ ba từ sau lưng)
// ----------------------------------------------------------------------------
// - Hướng tiến bàn cờ: từ camera nhìn VÀO TRONG màn hình (trục -Z).
// - Đội hình: Phe A bên trái, Phe B bên phải, ngang hàng, không chồng nhau
//   (khoảng cách tâm >= 1.4 x chiều rộng lớn nhất của hai con).
// - Boss đứng phía trước 6.4 đơn vị (4 ô), quay mặt về 2 chiến thần (+Z).
// - Hàng rào thép điện & đèn hai bên đường đi; nền + đèn mặt trời + khung
//   bóng đổ tự bám theo đội hình xuyên suốt 20 ô bàn cờ.
// - Camera tính FOV dọc theo tỉ lệ khung để FOV ngang ~76°, nhìn chếch xuống
//   ~20° như nhìn bàn cờ, thấy rõ từ Trilobite (ô 1) đến T-Rex (ô 20).
// - Hạ xong Boss: 2 chiến thần nhảy từng bước như quân cờ tỷ phú (nhấc ~0.25,
//   dài 1 ô, đi 4 bước, roll ±6°, pitch ±5°, yaw thẳng hướng đi, lệch nhịp,
//   mỗi lần đáp gọi evolifeSfx.marchStep(), chạy clip "walk" -> dừng "idle"),
//   Boss mới đi bộ 1.9s từ xa tiến lại không trượt chân.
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
const BOSS_DIST = TILE_LEN * MARCH_STEPS; // 6.4 đơn vị (nằm trong khoảng 6–8 đơn vị)
const ROAD_WIDTH = 5.8;
const FENCE_X = 3.85;
const TILE_POOL_COUNT = 32; // Số chẵn để giữ màu ô chẵn/lẻ khi nối vòng tuần hoàn
const FENCE_STEP = 2.4;
const FENCE_POOL_COUNT = 26;

const TARGET_HFOV_DEG = 76; // Giữ góc nhìn ngang ~76° (trong khoảng 75–85°)
const ROLL_RAD = THREE.MathUtils.degToRad(6);
const PITCH_RAD = THREE.MathUtils.degToRad(5);

function computeVerticalFovDeg(aspect) {
  const safeAspect = Math.max(0.65, aspect || 1.77);
  const hRad = THREE.MathUtils.degToRad(TARGET_HFOV_DEG);
  const vRad = 2 * Math.atan(Math.tan(hRad / 2) / safeAspect);
  return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vRad), 15, 52);
}

function findPoseBones(rootObj) {
  const map = { jaw: null, head: null, neck: null, chest: null };
  rootObj.traverse((node) => {
    if (!node.isBone) return;
    const n = node.name.toLowerCase();
    if (!map.jaw && n.includes('jaw')) map.jaw = node;
    else if (!map.head && n.includes('head')) map.head = node;
    else if (!map.neck && n.includes('neck')) map.neck = node;
    else if (!map.chest && (n.includes('chest') || n.includes('torso') || n.includes('core1'))) map.chest = node;
  });
  return map;
}

function pickWalkAndIdleClips(animations = []) {
  if (!animations.length) return { walkClip: null, idleClip: null };
  const walkClip =
    animations.find((a) => a.name.toLowerCase().includes('walkcycle')) ||
    animations.find((a) => a.name.toLowerCase().includes('walk')) ||
    null;
  const idleClip =
    animations.find((a) => a.name.toLowerCase().includes('idle')) ||
    animations.find((a) => /static|pose|stand|rest/i.test(a.name)) ||
    animations.find((a) => !a.name.toLowerCase().includes('walk')) ||
    animations[0] ||
    null;
  return { walkClip, idleClip };
}

const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

const LanBattleArena3D = ({
  creatureA,
  creatureB,
  currentBoss = null,
  battleResult = null,
  winnerTeam = null,
  isForfeit = false,
  aiOverlay = null,
  heightClass = 'h-[320px] md:h-[370px]'
}) => {
  const mountRef = useRef(null);
  const ctxRef = useRef(null);
  const lastBattleKeyRef = useRef(null);

  const [specialBanner, setSpecialBanner] = useState(null);
  const [marchBanner, setMarchBanner] = useState(null);
  const [diceRollCard, setDiceRollCard] = useState(null);
  const [popups, setPopups] = useState([]);

  const addPopup = (slotKey, title, subtitle = '', color = '#facc15', big = false) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const leftPct = slotKey === 'A' ? 31 : slotKey === 'B' ? 69 : 50;
    const topPct = (slotKey === 'BOSS' ? 24 : 52) + Math.random() * 6;
    setPopups((prev) => [...prev.slice(-7), { id, leftPct, topPct, title, subtitle, color, big }]);
    setTimeout(() => {
      setPopups((prev) => prev.filter((item) => item.id !== id));
    }, 2000);
  };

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
    // Đặt ngay góc nhìn sau lưng mặc định (~20° chúc xuống)
    camera.position.set(0, 3.8, 6.85);
    camera.lookAt(0, 0.56, -1.95);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.25);
    scene.add(hemiLight);

    // Đèn mặt trời & target bám theo đội hình, khung bóng đổ bao trọn cả 2 chiến thần lẫn Boss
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

    // Đèn phụ nhẹ chiếu ngược từ hướng camera để thấy rõ chi tiết mai Trilobite và lưng 2 chiến thần
    const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.5);
    fillLight.position.set(-4, 7, 10);
    fillLight.target.position.set(0, 0.5, -BOSS_DIST * 0.5);
    scene.add(fillLight);
    scene.add(fillLight.target);

    const specialSpotLight = new THREE.PointLight(0xff4500, 0, 18);
    specialSpotLight.position.set(0, 3.2, -2);
    scene.add(specialSpotLight);

    // Mặt nền rộng đi theo đội hình (không bao giờ hết đất hay mất bóng đổ sau nhiều ô)
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 160),
      new THREE.MeshStandardMaterial({ color: '#243428', roughness: 0.93 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -0.01, -16);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Dải ô đường đi bàn cờ Monopoly dọc trục -Z (tái sử dụng tuần hoàn phía sau camera)
    const tilePool = [];
    const tileGeo = new THREE.BoxGeometry(ROAD_WIDTH, 0.07, TILE_LEN - 0.08);
    const tileMatEven = new THREE.MeshStandardMaterial({ color: '#455945', roughness: 0.84 });
    const tileMatOdd = new THREE.MeshStandardMaterial({ color: '#5c4b37', roughness: 0.84 });
    const borderGeo = new THREE.BoxGeometry(ROAD_WIDTH + 0.08, 0.082, 0.07);
    const borderMat = new THREE.MeshBasicMaterial({ color: '#eab308', transparent: true, opacity: 0.44 });
    const curbGeo = new THREE.BoxGeometry(0.18, 0.14, TILE_LEN);
    const curbMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.65 });

    for (let idx = 0; idx < TILE_POOL_COUNT; idx++) {
      const gridI = idx - 7; // Trải từ phía sau camera (+11.2) tới xa phía trước (-38.4)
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

    // Hàng rào thép điện cao thế & đèn ở HAI bên đường (x = -FENCE_X và x = +FENCE_X)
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

    // Vòng đế & Khiên năng lượng
    const createPad = (pos, ringHex, shieldHex, radius = 1.12) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.84, radius, 32),
        new THREE.MeshBasicMaterial({ color: ringHex, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.055, pos.z);
      scene.add(ring);

      const shield = new THREE.Mesh(
        new THREE.IcosahedronGeometry(radius * 1.2, 1),
        new THREE.MeshBasicMaterial({ color: shieldHex, wireframe: true, transparent: true, opacity: 0 })
      );
      shield.position.set(pos.x, 1.25, pos.z);
      shield.visible = false;
      scene.add(shield);
      return { ring, shield };
    };

    const initialSep = 2.8;
    const initPosA = new THREE.Vector3(-initialSep * 0.5, 0.05, 0);
    const initPosB = new THREE.Vector3(initialSep * 0.5, 0.05, 0);
    const initPosBoss = new THREE.Vector3(0, 0.05, -BOSS_DIST);

    const padA = createPad(initPosA, 0xff6b6b, 0x38bdf8, 1.12);
    const padB = createPad(initPosB, 0x5271ff, 0x38bdf8, 1.12);
    const padBoss = createPad(initPosBoss, 0xf59e0b, 0xa855f7, 1.35);

    const loader = new GLTFLoader();
    const gltfCache = new Map();

    // facingYaw: Math.PI = quay mặt theo trục -Z (vào trong màn hình); 0 = quay mặt theo trục +Z (về camera)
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
        root,
        animPivot,
        mixer: null,
        walkAction: null,
        idleAction: null,
        activeClipType: null,
        bones: {},
        modelUrl: null,
        appliedTargetL: 0,
        modelWidth: 1.0,
        modelHeight: 1.15,
        archetype: 'theropod',
        shieldMesh: pad.shield,
        ringMesh: pad.ring,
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

    const switchSlotAnimation = (slot, wantWalk) => {
      const desired = wantWalk ? 'walk' : 'idle';
      if (slot.activeClipType === desired) return;
      const nextAct = wantWalk ? slot.walkAction || slot.idleAction : slot.idleAction || slot.walkAction;
      const prevAct = wantWalk ? slot.idleAction : slot.walkAction;
      slot.activeClipType = desired;
      if (!nextAct) return;
      if (prevAct && prevAct !== nextAct) {
        prevAct.fadeOut(0.18);
      }
      nextAct.reset().fadeIn(0.18).play();
    };

    // Đảm bảo khoảng cách tâm Phe A và Phe B luôn >= 1.4 x chiều rộng lớn nhất của hai con
    const updateTeamLateralSpacing = () => {
      const maxWidth = Math.max(slots.A.modelWidth || 1.0, slots.B.modelWidth || 1.0);
      const sep = THREE.MathUtils.clamp(Math.max(2.8, 1.45 * maxWidth), 2.8, 4.1);
      slots.A.basePos.x = -sep * 0.5;
      slots.B.basePos.x = sep * 0.5;
    };

    const particles = [];
    const shockwaves = [];

    const spawnParticles = (pos, colorHex, count = 22, speed = 6.5) => {
      const geo = new THREE.OctahedronGeometry(0.15, 0);
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pos).add(new THREE.Vector3(0, 0.95, 0));
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * speed,
          Math.random() * (speed * 0.8) + 1.3,
          (Math.random() - 0.5) * speed
        );
        scene.add(m);
        particles.push({ mesh: m, vel, life: 0.85, maxLife: 0.85 });
      }
    };

    const spawnShockwave = (pos, colorHex = 0xfacc15, maxScale = 4.0) => {
      const geo = new THREE.RingGeometry(0.42, 0.72, 28);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, 0.08, pos.z);
      scene.add(mesh);
      shockwaves.push({ mesh, life: 0.65, maxLife: 0.65, maxScale });
    };

    const spawnSlashArcs = (targetPos, colorHex = 0xff3b30) => {
      for (const tilt of [-0.65, 0.65]) {
        const slash = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.14, 0.08),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 })
        );
        slash.position.copy(targetPos).add(new THREE.Vector3(0, 1.15, 0.45));
        slash.rotation.z = tilt;
        scene.add(slash);
        particles.push({
          mesh: slash,
          vel: new THREE.Vector3(0, 0.2, 0),
          life: 0.38,
          maxLife: 0.38,
          noGravity: true
        });
      }
    };

    const beginBossWalkEntrance = (s) => {
      s.root.visible = true;
      s.ringMesh.visible = true;
      // Xuất hiện ở xa phía trước (~6.2 đơn vị sau vị trí đứng -> tổng ~12.6 đơn vị trước đội hình)
      // và đi bộ 1.9 giây vào vị trí để không trượt chân
      s.enterStartOffsetZ = -6.2;
      s.enterOffsetZ = -6.2;
      s.mode = 'enter';
      s.modeTime = 0;
      s.modeDuration = 1.9;
      switchSlotAnimation(s, true);
    };

    const loadCreatureIntoSlot = (slotKey, creatureInfo, withEntrance = false) => {
      if (!creatureInfo || !creatureInfo.modelUrl) return;
      const s = slots[slotKey];
      const isBossSlot = slotKey === 'BOSS';
      const expectedTargetL = computeArenaTargetLength(creatureInfo, isBossSlot);

      if (
        s.modelUrl === creatureInfo.modelUrl &&
        s.appliedTargetL === expectedTargetL &&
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
        while (s.animPivot.children.length > 0) {
          s.animPivot.remove(s.animPivot.children[0]);
        }

        const cloned = SkeletonUtils.clone(gltf.scene);
        const normInfo = normalizeAndOrientCreatureModel(cloned, {
          creatureInfo,
          modelUrl: creatureInfo.modelUrl,
          multiplier: isBossSlot ? BOSS_SCALE_MULT : 1.0,
          allowUprightY: false,
          logFlip: true
        });

        if (normInfo?.scaledSize) {
          s.modelWidth = Math.max(0.45, normInfo.scaledSize.x);
          s.modelHeight = Math.max(0.25, normInfo.scaledSize.y);
          if (!isBossSlot) updateTeamLateralSpacing();
        }

        cloned.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        s.animPivot.scale.set(1, 1, 1);
        s.animPivot.add(cloned);
        s.bones = findPoseBones(cloned);
        s.root.visible = true;
        s.ringMesh.visible = true;

        const mixer = new THREE.AnimationMixer(cloned);
        s.mixer = mixer;
        const { walkClip, idleClip } = pickWalkAndIdleClips(gltf.animations || []);
        s.walkAction = walkClip ? mixer.clipAction(walkClip) : null;
        s.idleAction = idleClip ? mixer.clipAction(idleClip) : null;
        s.activeClipType = null;

        if (withEntrance && isBossSlot) {
          beginBossWalkEntrance(s);
        } else {
          s.enterOffsetZ = 0;
          switchSlotAnimation(s, s.mode === 'march' || s.mode === 'enter');
        }
      };

      const attachFallbackBox = (err) => {
        console.warn(
          `[LanBattleArena3D] Lỗi tải model 3D (${creatureInfo.modelUrl}):`,
          err?.message || err || 'Unknown error'
        );
        if (s.modelUrl !== creatureInfo.modelUrl) return;
        while (s.animPivot.children.length > 0) {
          s.animPivot.remove(s.animPivot.children[0]);
        }

        const boxLen = expectedTargetL || (isBossSlot ? 2.3 : 2.0);
        const boxHeight = boxLen * 0.45;
        const boxWidth = boxLen * 0.38;
        const fallbackColor = slotKey === 'A' ? 0xff6b6b : slotKey === 'B' ? 0x5271ff : 0xf59e0b;

        const fallbackMesh = new THREE.Mesh(
          new THREE.BoxGeometry(boxWidth, boxHeight, boxLen),
          new THREE.MeshStandardMaterial({
            color: fallbackColor,
            roughness: 0.45,
            emissive: fallbackColor,
            emissiveIntensity: 0.18
          })
        );
        fallbackMesh.position.set(0, boxHeight / 2, 0);
        fallbackMesh.castShadow = true;
        fallbackMesh.receiveShadow = true;

        s.modelWidth = boxWidth;
        s.modelHeight = boxHeight;
        if (!isBossSlot) updateTeamLateralSpacing();

        s.animPivot.scale.set(1, 1, 1);
        s.animPivot.add(fallbackMesh);
        s.bones = {};
        s.mixer = null;
        s.walkAction = null;
        s.idleAction = null;
        s.activeClipType = null;
        s.root.visible = true;
        s.ringMesh.visible = true;

        if (withEntrance && isBossSlot) {
          beginBossWalkEntrance(s);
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
      viewMode: 'followBack', // 'followBack' | 'closeupA' | 'closeupB' | 'closeupBoss' | 'winA' | 'winB'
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

    const computeViewTargets = (mode, leadZ) => {
      const maxHeadH = Math.max(1.25, slots.A.modelHeight || 1.15, slots.B.modelHeight || 1.15);
      // Cao hơn đầu 2 chiến thần, nhìn chúc xuống ~20° (atan2(camY - 0.56, 6.85 - (-1.95)) ≈ 20°)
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
          pos: new THREE.Vector3(p.x + 1.35, 2.15, p.z + 3.6),
          look: new THREE.Vector3(p.x, Math.max(0.55, (slots.BOSS.modelHeight || 1.1) * 0.65), p.z)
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

    // Đồng bộ tức thì đội hình về ô hiện tại (khi mới vào ván hoặc khi Host bấm bỏ qua nhanh)
    const syncFormationToTile = (tileIdx, snapCamera = false) => {
      const safeTile = Math.max(1, Number(tileIdx) || 1);
      const expectedZ = -((safeTile - 1) * BOSS_DIST);
      if (Math.abs(boardState.anchorZ - expectedZ) > 0.05 || boardState.tileIndex !== safeTile) {
        boardState.tileIndex = safeTile;
        boardState.anchorZ = expectedZ;
        slots.A.basePos.z = expectedZ;
        slots.B.basePos.z = expectedZ;
        slots.A.marchZOverride = null;
        slots.B.marchZOverride = null;
        slots.A.mode = 'idle';
        slots.B.mode = 'idle';
        slots.BOSS.basePos.set(0, 0.05, expectedZ - BOSS_DIST);
        slots.BOSS.enterOffsetZ = 0;
        slots.BOSS.mode = 'idle';
        slots.BOSS.root.visible = true;
        slots.BOSS.ringMesh.visible = true;

        if (snapCamera) {
          const v = computeViewTargets('followBack', expectedZ);
          camera.position.copy(v.pos);
          camState.targetPos.copy(v.pos);
          camState.targetLook.copy(v.look);
          camState.currentLook.copy(v.look);
          camera.lookAt(v.look);
        }
      }
    };

    ctxRef.current = {
      slots,
      camState,
      boardState,
      specialSpotLight,
      loadCreatureIntoSlot,
      switchSlotAnimation,
      syncFormationToTile,
      spawnParticles,
      spawnShockwave,
      spawnSlashArcs
    };

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Chuyển sáng / tối JPB Special Blackout
      scene.background.lerp(camState.blackout > 0.5 ? blackoutSky : normalSky, dt * 6);
      scene.fog.color.copy(scene.background);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, camState.blackout > 0.5 ? 0.18 : 1.25, dt * 6);
      sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, camState.blackout > 0.5 ? 0.24 : 1.95, dt * 6);
      fillLight.intensity = THREE.MathUtils.lerp(fillLight.intensity, camState.blackout > 0.5 ? 0.08 : 0.5, dt * 6);
      specialSpotLight.intensity = THREE.MathUtils.lerp(specialSpotLight.intensity, camState.blackout > 0.5 ? 7.2 : 0, dt * 7);

      for (const key of ['A', 'B', 'BOSS']) {
        const s = slots[key];
        s.modeTime += dt;

        if (
          s.modeDuration > 0 &&
          s.modeTime > s.modeDuration &&
          s.mode !== 'march' &&
          s.mode !== 'victory' &&
          s.mode !== 'defeated'
        ) {
          s.mode = 'idle';
          s.enterOffsetZ = 0;
          s.spinY = 0;
          s.rollZ = 0;
          s.pitchX = 0;
          s.hopY = 0;
        }

        if (s.mode === 'march') {
          // 2 CHIẾN THẦN NHẢY TỪNG BƯỚC NHƯ QUÂN CỜ TỶ PHÚ (4 BƯỚC x 1 Ô)
          const localT = s.modeTime - s.marchDelay;
          const totalWalkTime = s.marchTotalSteps * s.marchStepDur;

          if (localT <= 0) {
            s.marchZOverride = s.marchStartZ;
            s.hopY = 0;
            s.rollZ = 0;
            s.pitchX = 0;
            s.spinY = 0;
          } else if (localT < totalWalkTime) {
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
            s.spinY = 0; // Tuyệt đối không xoay yaw trái/phải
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
          }
        } else if (s.mode === 'enter') {
          // Boss mới đi bộ từ xa tiến vào với vận tốc khớp timeScale của clip walk (không trượt chân)
          const p = Math.min(1, s.modeTime / Math.max(0.2, s.modeDuration));
          const eased = 1 - Math.pow(1 - p, 1.55);
          const prevZ = s.enterOffsetZ;
          s.enterOffsetZ = s.enterStartOffsetZ * (1 - eased);
          const groundVel = Math.abs(s.enterOffsetZ - prevZ) / Math.max(0.001, dt);
          s.enterSpeedScale = THREE.MathUtils.clamp(0.85 + groundVel * 0.48, 1.0, 2.7);
          s.hopY = 0;
          s.pitchX = 0.04 * Math.sin(s.modeTime * 9);
          s.spinY = 0;
          s.rollZ = 0;
        } else if (s.mode === 'special') {
          const p = Math.min(1, s.modeTime / Math.max(0.1, s.modeDuration));
          if (p < 0.36) {
            s.pitchX = THREE.MathUtils.lerp(s.pitchX, -0.34, dt * 10);
            s.hopY = THREE.MathUtils.lerp(s.hopY, 0.25, dt * 8);
            if (s.bones.jaw) s.bones.jaw.rotation.x += 0.55;
            if (s.bones.head) s.bones.head.rotation.z += Math.sin(p * 20) * 0.15;
          } else if (s.archetype === 'stegosaur') {
            s.spinY += dt * 14.5;
          } else if (s.archetype === 'raptor' || s.archetype === 'marine') {
            s.hopY = Math.max(0, Math.sin(((p - 0.36) / 0.64) * Math.PI) * 1.5);
            s.pitchX = 0.28;
          } else {
            s.pitchX = 0.26 * Math.sin(s.modeTime * 18);
            if (s.bones.jaw) s.bones.jaw.rotation.x += 0.45 * Math.abs(Math.sin(s.modeTime * 16));
          }
        } else if (s.mode === 'attack') {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.22, dt * 10);
          if (s.bones.jaw) s.bones.jaw.rotation.x += 0.35;
        } else if (s.mode === 'hit') {
          s.pitchX = -0.26 * Math.sin(Math.min(1, s.modeTime * 4) * Math.PI);
          s.rollZ = 0.14 * Math.sin(s.modeTime * 20);
        } else if (s.mode === 'defend') {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.14, dt * 8);
          s.hopY = -0.04;
        } else if (s.mode === 'victory') {
          const bounce = Math.abs(Math.sin(elapsed * 4.2));
          s.hopY = bounce * 0.38;
          s.pitchX = -0.22 * bounce;
          s.spinY = Math.sin(elapsed * 2.4) * 0.22;
          s.rollZ = Math.sin(elapsed * 4.2) * 0.1;
          if (s.bones.jaw) s.bones.jaw.rotation.x += 0.45 * bounce;
          if (Math.random() < 0.14) spawnParticles(s.basePos, 0xfacc15, 2, 4.0);
        } else if (s.mode === 'defeated') {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.48, dt * 5);
          s.hopY = THREE.MathUtils.lerp(s.hopY, -0.45, dt * 5);
          s.animPivot.scale.lerp(new THREE.Vector3(0.55, 0.38, 0.55), dt * 4);
        } else {
          s.enterOffsetZ = THREE.MathUtils.lerp(s.enterOffsetZ, 0, dt * 8);
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0, dt * 7);
          s.spinY = THREE.MathUtils.lerp(s.spinY, 0, dt * 7);
          s.rollZ = THREE.MathUtils.lerp(s.rollZ, 0, dt * 7);
          s.hopY = Math.sin(elapsed * 2.2 + (key === 'A' ? 0 : key === 'B' ? 1.3 : 2.5)) * 0.03;
          s.animPivot.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 5);
        }

        // Chuyển đổi clip "walk" khi đang đi (march / enter) và "idle" khi đứng yên
        const isWalkingNow =
          (s.mode === 'march' && s.modeTime >= s.marchDelay) || s.mode === 'enter';
        switchSlotAnimation(s, isWalkingNow);

        if (s.mixer) {
          const speed =
            s.mode === 'march'
              ? 2.2
              : s.mode === 'enter'
              ? s.enterSpeedScale || 2.0
              : s.mode === 'special'
              ? 2.1
              : s.mode === 'attack'
              ? 1.75
              : 1.0;
          s.mixer.update(dt * speed);
        }

        s.lungeOffset.lerp(new THREE.Vector3(0, 0, 0), dt * 5.2);

        s.root.position.copy(s.basePos);
        if (s.marchZOverride !== null) {
          s.root.position.z = s.marchZOverride;
        }
        s.root.position.add(s.lungeOffset);
        s.root.position.z += s.enterOffsetZ;
        s.root.position.y += s.hopY;
        s.root.rotation.set(0, s.facingYaw, 0);
        s.animPivot.rotation.set(s.pitchX, s.spinY, s.rollZ);

        // Vòng đế & khiên luôn bám dưới chân sinh vật
        s.ringMesh.position.set(s.root.position.x, 0.055, s.root.position.z);
        s.ringMesh.scale.setScalar(1 + Math.sin(elapsed * 3 + (key === 'BOSS' ? 1 : 0)) * 0.045);
        s.shieldMesh.position.set(s.root.position.x, 1.2, s.root.position.z);

        if (s.shieldTimer > 0) {
          s.shieldTimer -= dt;
          s.shieldMesh.visible = true;
          s.shieldMesh.material.opacity = Math.min(0.68, s.shieldTimer * 0.5);
          s.shieldMesh.rotation.y += dt * 1.6;
        } else {
          s.shieldMesh.visible = false;
        }
      }

      // Trung điểm Z thực tế của đội hình 2 chiến thần
      const leadZ = 0.5 * (slots.A.root.position.z + slots.B.root.position.z);

      // Cho mặt nền, đèn mặt trời + khung bóng đổ, đèn phụ và spotlight bám theo đội hình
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

      // Cập nhật đích camera bám mượt không giật
      const desiredView = computeViewTargets(camState.viewMode, leadZ);
      camState.targetPos.copy(desiredView.pos);
      camState.targetLook.copy(desiredView.look);

      const posAlpha = 1 - Math.exp(-7.5 * dt);
      const lookAlpha = 1 - Math.exp(-8.5 * dt);
      camera.position.lerp(camState.targetPos, posAlpha);
      camState.currentLook.lerp(camState.targetLook, lookAlpha);

      if (camState.shake > 0.005) {
        camera.position.x += (Math.random() - 0.5) * camState.shake;
        camera.position.y += (Math.random() - 0.5) * camState.shake;
        camState.shake *= Math.pow(0.02, dt);
      }
      camera.lookAt(camState.currentLook);

      // Tái sử dụng tuần hoàn các ô bàn cờ và đoạn hàng rào đã trôi khuất sau lưng camera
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

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          particles.splice(i, 1);
          continue;
        }
        if (!p.noGravity) p.vel.y -= 12 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += dt * 4;
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          scene.remove(sw.mesh);
          shockwaves.splice(i, 1);
          continue;
        }
        const progress = 1 - sw.life / sw.maxLife;
        sw.mesh.scale.setScalar(1 + progress * sw.maxScale);
        sw.mesh.material.opacity = (1 - progress) * 0.9;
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

  // ==========================================================================
  // TIMELINE DIỄN HOẠT GIAO TRANH + XÚC XẮC + NHẢY TỪNG Ô BÀN CỜ QUA BOSS MỚI
  // ==========================================================================
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || !battleResult) return;

    const bKey = `${battleResult.roundNumber}_${battleResult.bossBefore?.tileIndex}_${battleResult.bossAfterHp}_${battleResult.teamA?.hp}_${battleResult.teamB?.hp}`;
    if (lastBattleKeyRef.current === bKey) return;
    lastBattleKeyRef.current = bKey;

    if (battleResult.bossBefore) {
      ctx.syncFormationToTile(battleResult.bossBefore.tileIndex || 1, false);
      ctx.loadCreatureIntoSlot('BOSS', battleResult.bossBefore, false);
      ctx.slots.BOSS.mode = 'idle';
      ctx.slots.BOSS.animPivot.scale.set(1, 1, 1);
    }

    const timers = [];
    let delayMs = 120;

    // 1. Boss A.I chủ động bật Khiên Hóa Thạch đón lõng
    if (battleResult.bossDecision?.action === 'FORTIFY_GUARD') {
      const tGuard = setTimeout(() => {
        evolifeSfx.shield();
        ctx.slots.BOSS.shieldTimer = 3.2;
        ctx.slots.BOSS.mode = 'defend';
        ctx.slots.BOSS.modeTime = 0;
        ctx.slots.BOSS.modeDuration = 2.0;
        addPopup(
          'BOSS',
          '🛡️ KHIÊN HÓA THẠCH A.I!',
          `IQ ${battleResult.bossDecision.iqLevel}% ĐỌC BÀI PHÒNG THỦ`,
          '#c084fc'
        );
      }, delayMs);
      timers.push(tGuard);
      delayMs += 620;
    }

    // 2. Phe A và Phe B lần lượt ra đòn
    const scheduleTeamMove = (teamKey, sideData) => {
      if (!sideData || !sideData.skill) return;
      const sk = sideData.skill;
      const cid = sideData.creature?.creatureId || sideData.creature?.maDaiDien;

      if (sk.loaiSkill === 'DEFEND') {
        const t = setTimeout(() => {
          evolifeSfx.shield();
          ctx.slots[teamKey].shieldTimer = 2.8;
          ctx.slots[teamKey].mode = 'defend';
          ctx.slots[teamKey].modeTime = 0;
          ctx.slots[teamKey].modeDuration = 1.6;
          addPopup(
            teamKey,
            `🛡️ ${sk.tenSkill}`,
            sideData.healed > 0 ? `+${sideData.healed} HP` : `CHẶN ${sk.defensePower} DMG`,
            '#38bdf8'
          );
          if (sideData.damageToBoss > 0) {
            addPopup('BOSS', `-${sideData.damageToBoss} HP`, `PHẢN ĐÒN TỪ PHE ${teamKey}`, '#fb923c');
          }
        }, delayMs);
        timers.push(t);
        delayMs += 560;
        return;
      }

      if (sk.isGambling && sideData.diceResult) {
        const dr = sideData.diceResult;
        const tRoll = setTimeout(() => {
          evolifeSfx.diceRoll();
          setDiceRollCard({
            team: teamKey,
            rolling: true,
            dice: [1, 4, 6],
            apSpent: dr.apSpent,
            damage: sideData.damageToBoss
          });
        }, delayMs);

        const tLockDice = setTimeout(() => {
          setDiceRollCard({
            team: teamKey,
            rolling: false,
            dice: dr.dice,
            apSpent: dr.apSpent,
            damage: sideData.damageToBoss
          });

          const atkSlot = ctx.slots[teamKey];
          const bossPos = ctx.slots.BOSS.basePos;
          atkSlot.mode = 'special';
          atkSlot.modeTime = 0;
          atkSlot.modeDuration = 1.25;
          const dir = bossPos.clone().sub(atkSlot.basePos).normalize();
          atkSlot.lungeOffset.copy(dir.multiplyScalar(3.9));

          evolifeSfx.attack(cid);
          ctx.camState.shake = dr.tierCode >= 2 ? 0.38 : 0.18;
          ctx.slots.BOSS.mode = 'hit';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 0.85;

          const burstColor = dr.tierCode === 3 ? 0xfacc15 : dr.tierCode === 2 ? 0x38bdf8 : 0xf43f5e;
          ctx.spawnParticles(bossPos, burstColor, 28, 7.6);
          ctx.spawnShockwave(bossPos, burstColor, 4.4);

          addPopup(
            'BOSS',
            `🎲 -${sideData.damageToBoss} HP`,
            dr.pierceAllArmor ? `PHE ${teamKey} XUYÊN THỦNG KHIÊN!` : `CƯỢC ${dr.apSpent} AP`,
            '#facc15',
            dr.tierCode >= 2
          );

          if (sideData.healed > 0) {
            evolifeSfx.heal();
            addPopup(teamKey, `+${sideData.healed} HP`, 'XÚC XẮC HỒI PHỤC!', '#4ade80');
          }
          if (sideData.selfBacklash > 0) {
            addPopup(teamKey, `-${sideData.selfBacklash} HP`, 'PHẢN CHẤN XÚC XẮC!', '#fb7185');
          }
        }, delayMs + 760);

        const tClearDice = setTimeout(() => setDiceRollCard(null), delayMs + 1850);
        timers.push(tRoll, tLockDice, tClearDice);
        delayMs += 1850;
        return;
      }

      // Chiêu MAXED SPECIAL: tạm giữ camera cận cảnh lúc tung chiêu, xong trả lại camera sau lưng
      if (sk.isSpecial) {
        const tWindup = setTimeout(() => {
          const atkSlot = ctx.slots[teamKey];
          atkSlot.mode = 'special';
          atkSlot.modeTime = 0;
          atkSlot.modeDuration = 2.0;

          ctx.camState.blackout = 1;
          ctx.specialSpotLight.position.copy(atkSlot.basePos).add(new THREE.Vector3(0.6, 2.3, 1.4));
          ctx.camState.viewMode = teamKey === 'A' ? 'closeupA' : 'closeupB';

          setSpecialBanner({
            tone: teamKey === 'A' ? 'red' : 'blue',
            sub: `PHE ${teamKey} · ${sideData.creature?.specialBanner || 'MAXED SPECIAL!'}`,
            title: `${sideData.creature?.tenDaiDien}: ${sk.tenSkill}`
          });

          evolifeSfx.special(cid);
          ctx.spawnShockwave(atkSlot.basePos, teamKey === 'A' ? 0xff4d4d : 0x38bdf8, 4.2);
        }, delayMs);

        const tImpact = setTimeout(() => {
          const atkSlot = ctx.slots[teamKey];
          const bossPos = ctx.slots.BOSS.basePos;
          ctx.camState.blackout = 0;
          ctx.camState.viewMode = 'followBack'; // Trở lại camera sau lưng ngay sau khi tung chiêu

          const dir = bossPos.clone().sub(atkSlot.basePos).normalize();
          atkSlot.lungeOffset.copy(dir.multiplyScalar(4.1));

          ctx.camState.shake = 0.4;
          ctx.slots.BOSS.mode = 'hit';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 0.95;
          ctx.spawnSlashArcs(bossPos, 0xff3b30);
          ctx.spawnParticles(bossPos, 0xfacc15, 30, 7.8);
          evolifeSfx.playSlashImpact(0.9);

          const blockedNote =
            sideData.blockedByBoss > 0 ? `BOSS ĐỠ ${sideData.blockedByBoss} DMG!` : 'TUYỆT KỸ CHÍ MẠNG!';
          addPopup('BOSS', `-${sideData.damageToBoss} HP`, blockedNote, '#facc15', true);

          if (sideData.counterTaken > 0) {
            evolifeSfx.counter();
            addPopup(teamKey, `-${sideData.counterTaken} HP`, 'DÍNH PHẢN ĐÒN A.I!', '#fb7185');
          }
          setSpecialBanner(null);
        }, delayMs + 1100);

        timers.push(tWindup, tImpact);
        delayMs += 1750;
        return;
      }

      // Đòn tấn công thường / kỹ năng 2 AP
      const tAtk = setTimeout(() => {
        const atkSlot = ctx.slots[teamKey];
        const bossPos = ctx.slots.BOSS.basePos;
        atkSlot.mode = 'attack';
        atkSlot.modeTime = 0;
        atkSlot.modeDuration = 0.95;
        const dir = bossPos.clone().sub(atkSlot.basePos).normalize();
        atkSlot.lungeOffset.copy(dir.multiplyScalar(3.1));
        evolifeSfx.attack(cid);

        const tHit = setTimeout(() => {
          ctx.camState.shake = 0.18;
          ctx.slots.BOSS.mode = 'hit';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 0.75;
          ctx.spawnSlashArcs(bossPos, teamKey === 'A' ? 0xff6b6b : 0x60a5fa);
          ctx.spawnParticles(bossPos, teamKey === 'A' ? 0xff6b6b : 0x38bdf8, 16, 5.6);
          addPopup(
            'BOSS',
            `-${sideData.damageToBoss} HP`,
            sideData.blockedByBoss > 0 ? `A.I CHẶN ${sideData.blockedByBoss}` : `PHE ${teamKey}`,
            '#ffffff'
          );
        }, 280);
        timers.push(tHit);
      }, delayMs);
      timers.push(tAtk);
      delayMs += 980;
    };

    scheduleTeamMove('A', battleResult.teamA);
    scheduleTeamMove('B', battleResult.teamB);

    // 3. Boss A.I phản công hoặc tung BOSS_SPECIAL
    if (battleResult.bossDecision?.action !== 'FORTIFY_GUARD') {
      const isBossUlt = battleResult.bossDecision?.action === 'BOSS_SPECIAL';
      const bossCid = battleResult.bossBefore?.creatureId;

      const tBossMove = setTimeout(() => {
        const bossPos = ctx.slots.BOSS.basePos;
        if (isBossUlt) {
          ctx.camState.blackout = 1;
          ctx.specialSpotLight.position.copy(bossPos).add(new THREE.Vector3(0.5, 2.5, 1.5));
          ctx.camState.viewMode = 'closeupBoss';
          ctx.slots.BOSS.mode = 'special';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 1.5;

          setSpecialBanner({
            tone: 'purple',
            sub: `🧠 A.I KHAI THÁC ĐIỂM YẾU (IQ ${battleResult.bossDecision.iqLevel}%)`,
            title: `${battleResult.bossBefore?.name}: ${battleResult.bossDecision.specialName}!`
          });
          evolifeSfx.special(bossCid);
        } else {
          ctx.slots.BOSS.mode = 'attack';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 0.95;
          ctx.slots.BOSS.lungeOffset.set(0, 0, 3.1); // Lao về phía 2 chiến thần (+Z)
          evolifeSfx.attack(bossCid);
        }

        const tBossHit = setTimeout(() => {
          ctx.camState.blackout = 0;
          ctx.camState.viewMode = 'followBack'; // Trở lại camera sau lưng
          setSpecialBanner(null);

          if (isBossUlt) ctx.slots.BOSS.lungeOffset.set(0, 0, 4.0);
          ctx.camState.shake = isBossUlt ? 0.38 : 0.2;

          for (const k of ['A', 'B']) {
            const tRes = k === 'A' ? battleResult.teamA : battleResult.teamB;
            ctx.slots[k].mode = 'hit';
            ctx.slots[k].modeTime = 0;
            ctx.slots[k].modeDuration = 0.8;
            ctx.spawnParticles(ctx.slots[k].basePos, 0xf97316, isBossUlt ? 22 : 13, 6.0);

            if (tRes?.knockedDownRecovered) {
              addPopup(k, '⚡ CHOÁNG HỒI SỨC!', 'MẤT AP · HỒI 45 HP', '#fb7185');
            } else if ((tRes?.damageTaken || 0) > 0) {
              addPopup(
                k,
                `-${tRes.damageTaken} HP`,
                tRes.blocked > 0 ? `CHẶN ${tRes.blocked}` : 'BOSS CÔNG KÍCH',
                isBossUlt ? '#fb923c' : '#f8fafc'
              );
            } else if ((tRes?.blocked || 0) > 0) {
              addPopup(k, 'CHẶN HOÀN HẢO!', `ĐỠ ${tRes.blocked} DMG`, '#38bdf8');
            }
          }
        }, isBossUlt ? 800 : 300);

        timers.push(tBossHit);
      }, delayMs);

      timers.push(tBossMove);
      delayMs += isBossUlt ? 1500 : 920;
    }

    // 4. HẠ GỤC BOSS -> 2 CHIẾN THẦN NHẢY TỪNG BƯỚC NHƯ QUÂN CỜ TỶ PHÚ + BOSS MỚI TIẾN TỪ XA VÀO
    if (battleResult.bossDefeated) {
      const tBossFall = setTimeout(() => {
        const bossPos = ctx.slots.BOSS.basePos;
        ctx.slots.BOSS.mode = 'defeated';
        ctx.slots.BOSS.modeTime = 0;
        ctx.spawnParticles(bossPos, 0xfacc15, 34, 8.2);
        ctx.spawnShockwave(bossPos, 0xfacc15, 5.2);
        evolifeSfx.victory();
        addPopup(
          'BOSS',
          `💀 PHE ${battleResult.killWinner} KẾT LIỄU!`,
          '+1 CHIẾN CÔNG HẠ GỤC',
          '#fde047',
          true
        );
      }, delayMs);
      timers.push(tBossFall);
      delayMs += 620;

      if (battleResult.marchToNextBoss && battleResult.nextBoss) {
        const tMarchStart = setTimeout(() => {
          ctx.camState.viewMode = 'followBack';

          // Ẩn Boss cũ đã gục khi 2 chiến thần bắt đầu nhảy qua ô mới
          ctx.slots.BOSS.root.visible = false;
          ctx.slots.BOSS.ringMesh.visible = false;

          const startZ = ctx.boardState.anchorZ;
          const nextTileIdx = battleResult.nextBoss.tileIndex || ctx.boardState.tileIndex + 1;
          const destZ = startZ - BOSS_DIST;
          ctx.boardState.anchorZ = destZ;
          ctx.boardState.tileIndex = nextTileIdx;

          for (const key of ['A', 'B']) {
            const s = ctx.slots[key];
            s.marchStartZ = startZ;
            s.marchStepLen = TILE_LEN;
            s.marchTotalSteps = MARCH_STEPS;
            s.marchStepDur = 0.39;
            s.marchDelay = key === 'A' ? 0 : 0.11; // Lệch nhịp tự nhiên
            s.marchLandedSteps = 0;
            s.marchZOverride = startZ;
            s.basePos.z = destZ;
            s.mode = 'march';
            s.modeTime = 0;
            s.modeDuration = s.marchDelay + MARCH_STEPS * s.marchStepDur + 0.05;
          }

          setMarchBanner({
            killWinner: battleResult.killWinner,
            nextBoss: battleResult.nextBoss
          });
        }, delayMs);

        // Nạp Boss mới ở xa phía trước để đi bộ 1.9s tiến lại (không bật ra ngay trước mặt, không trượt chân)
        const tSpawnNextBossFar = setTimeout(() => {
          const destZ = ctx.boardState.anchorZ;
          ctx.slots.BOSS.basePos.set(0, 0.05, destZ - BOSS_DIST);
          ctx.slots.BOSS.animPivot.scale.set(1, 1, 1);
          ctx.loadCreatureIntoSlot('BOSS', battleResult.nextBoss, true);
        }, delayMs + 420);

        const tNextBossRoar = setTimeout(() => {
          ctx.spawnShockwave(ctx.slots.BOSS.basePos, 0xa855f7, 4.4);
          evolifeSfx.playCreatureRoar(battleResult.nextBoss.creatureId, 0.88);
          setMarchBanner(null);
        }, delayMs + 2250);

        timers.push(tMarchStart, tSpawnNextBossFar, tNextBossRoar);
        delayMs += 2350;
      }
    }

    const tCleanup = setTimeout(() => {
      setSpecialBanner(null);
      setDiceRollCard(null);
      setMarchBanner(null);
      ctx.camState.blackout = 0;
      ctx.camState.viewMode = 'followBack';
    }, delayMs + 350);
    timers.push(tCleanup);

    return () => {
      timers.forEach(clearTimeout);
      setSpecialBanner(null);
      setDiceRollCard(null);
      setMarchBanner(null);
      if (ctxRef.current) {
        ctxRef.current.camState.blackout = 0;
      }
    };
  }, [battleResult]);

  // Màn ăn mừng vinh danh Đội Chiến Thắng cuối trận
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    if (winnerTeam === 'A' || winnerTeam === 'B') {
      setSpecialBanner(null);
      setDiceRollCard(null);
      setMarchBanner(null);
      const otherKey = winnerTeam === 'A' ? 'B' : 'A';
      ctx.slots[winnerTeam].mode = 'victory';
      ctx.slots[winnerTeam].modeTime = 0;
      ctx.slots[otherKey].mode = isForfeit ? 'defeated' : 'idle';
      ctx.slots.BOSS.mode = 'defeated';

      ctx.camState.blackout = 0;
      ctx.camState.viewMode = winnerTeam === 'A' ? 'winA' : 'winB';

      const winCid =
        winnerTeam === 'A'
          ? creatureA?.creatureId || creatureA?.maDaiDien
          : creatureB?.creatureId || creatureB?.maDaiDien;
      evolifeSfx.victory(winCid);
      ctx.spawnShockwave(ctx.slots[winnerTeam].basePos, 0xfacc15, 4.8);
    } else {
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

      {/* Lớp phủ nhỏ "Bộ não A.I" ở góc trên-trái đấu trường (thay vì nằm dưới đáy trang) */}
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
            <span className="font-orbitron font-bold text-white whitespace-nowrap">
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

      {/* Hộp lăn 3 Viên Xúc Xắc Gambling kịch tính giữa sân đấu */}
      {diceRollCard && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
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

      {/* Băng rôn Tuyệt kỹ MAXED SPECIAL */}
      {specialBanner && (
        <div className="absolute inset-x-0 top-2.5 z-20 flex justify-center px-4 pointer-events-none animate-bounce">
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
              ⚡ {specialBanner.sub} ⚡
            </div>
            <div className="font-orbitron font-black text-xs md:text-base text-white uppercase">
              {specialBanner.title}
            </div>
          </div>
        </div>
      )}

      {/* Băng rôn Hành quân qua ô tiếp theo */}
      {marchBanner && (
        <div className="absolute inset-x-0 bottom-10 z-20 flex justify-center px-4 pointer-events-none">
          <div className="px-5 py-2 rounded-2xl bg-emerald-950/90 border border-emerald-400 backdrop-blur-md text-center shadow-[0_0_24px_rgba(16,185,129,0.45)]">
            <div className="font-orbitron font-black text-xs md:text-sm text-emerald-300">
              👣 TIẾN SANG Ô #{marchBanner.nextBoss.tileIndex}: {marchBanner.nextBoss.icon} {marchBanner.nextBoss.name} (IQ {marchBanner.nextBoss.iqLevel}%)
            </div>
          </div>
        </div>
      )}

      {/* Nhãn định danh vị trí khớp đúng Phe A bên trái, Phe B bên phải */}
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
          style={{ left: `${p.leftPct}%`, top: `${p.topPct}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none text-center animate-bounce"
        >
          <div
            style={{ color: p.color }}
            className={`font-orbitron font-black drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] ${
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
