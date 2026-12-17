// ============================================================================
// frontend/src/components/LanBattleArena3D.jsx
// ĐẤU TRƯỜNG 3D VIỄN CHINH BÀN CỜ 20 QUÁI THÚ A.I (Màn hình Chủ phòng Host)
// ----------------------------------------------------------------------------
// - Bên trái: 2 Chiến thần của Phe A (Đỏ - Tiền cảnh) & Phe B (Xanh - Hậu cảnh)
//   sát cánh cùng hướng mặt về phía trước.
// - Bên phải: Quái thú / Boss A.I chung trên ô hiện tại của Bàn Cờ Tiến Hóa.
// - Hiệu ứng đặc sắc:
//   1. Quay 3 viên xúc xắc 🎲 Gambling bí ẩn khi có đội cược tất tay AP.
//   2. Chiêu MAXED SPECIAL (Blackout Spotlight + cận cảnh gầm .mp3 kiểu JPB)
//      cho cả người chơi lẫn Boss A.I khi A.I rình lúc người chơi yếu nhất!
//   3. Khi hạ gục xong 1 con quái: Cờ vinh danh đội kết liễu (+1 Hạ gục), mặt
//      đất bàn cờ Monopoly cuộn về sau, 2 model sinh vật của Phe A & Phe B
//      vừa bước tới vừa LẮC NGƯỜI VỀ PHÍA TRƯỚC để gặp đối thủ A.I tiếp theo!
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

const TEAM_A_POS = new THREE.Vector3(-3.45, 0.05, 1.35);  // Phe A (Tiền cảnh trái)
const TEAM_B_POS = new THREE.Vector3(-3.85, 0.05, -1.35); // Phe B (Hậu cảnh trái)
const BOSS_POS = new THREE.Vector3(3.45, 0.05, 0.0);      // Đối thủ A.I chung (Bên phải)

const CAM_VIEWS = {
  stadium: {
    pos: new THREE.Vector3(0.0, 3.85, 10.4),
    look: new THREE.Vector3(0.1, 1.25, 0.0)
  },
  closeupA: {
    pos: new THREE.Vector3(-1.1, 2.0, 3.2),
    look: new THREE.Vector3(-3.3, 1.45, 1.25)
  },
  closeupB: {
    pos: new THREE.Vector3(-1.3, 2.05, 0.9),
    look: new THREE.Vector3(-3.7, 1.45, -1.25)
  },
  closeupBoss: {
    pos: new THREE.Vector3(1.1, 2.25, 2.8),
    look: new THREE.Vector3(3.35, 1.65, 0.0)
  },
  marchCam: {
    pos: new THREE.Vector3(-0.3, 3.3, 9.2),
    look: new THREE.Vector3(-1.2, 1.2, 0.0)
  },
  winA: {
    pos: new THREE.Vector3(-1.2, 2.15, 5.2),
    look: new THREE.Vector3(-3.3, 1.4, 1.2)
  },
  winB: {
    pos: new THREE.Vector3(-1.4, 2.15, 2.8),
    look: new THREE.Vector3(-3.7, 1.4, -1.2)
  }
};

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

const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

const LanBattleArena3D = ({
  creatureA,
  creatureB,
  currentBoss = null,
  battleResult = null,
  winnerTeam = null,
  isForfeit = false,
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
    const leftPct = slotKey === 'A' ? 24 : slotKey === 'B' ? 32 : 74;
    const topPct = (slotKey === 'B' ? 22 : 32) + Math.random() * 8;
    setPopups((prev) => [...prev.slice(-7), { id, leftPct, topPct, title, subtitle, color, big }]);
    setTimeout(() => {
      setPopups((prev) => prev.filter((item) => item.id !== id));
    }, 2000);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const normalSky = new THREE.Color('#112036');
    const blackoutSky = new THREE.Color('#040208');
    scene.background = normalSky.clone();
    scene.fog = new THREE.Fog('#112036', 16, 44);

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.copy(CAM_VIEWS.stadium.pos);
    camera.lookAt(CAM_VIEWS.stadium.look);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, Math.max(1, container.clientHeight));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    sunLight.position.set(6, 15, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(sunLight);

    const specialSpotLight = new THREE.PointLight(0xff4500, 0, 15);
    specialSpotLight.position.set(0, 3, 2);
    scene.add(specialSpotLight);

    // Mặt nền Hành trình Tiến Hóa
    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(13, 13.8, 0.5, 36),
      new THREE.MeshStandardMaterial({ color: '#263529', roughness: 0.92 })
    );
    floorMesh.position.y = -0.25;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Nhóm Ô Đường Đi Bàn Cờ Monopoly + Hàng rào Jurassic Paddock (cuộn khi đi sang ô mới!)
    const scrollingWorld = new THREE.Group();
    scene.add(scrollingWorld);

    const tileGeo = new THREE.BoxGeometry(1.9, 0.07, 3.8);
    for (let i = -8; i <= 10; i++) {
      const isEven = Math.abs(i) % 2 === 0;
      const tileMat = new THREE.MeshStandardMaterial({
        color: isEven ? '#3b4d3b' : '#4d3e2e',
        roughness: 0.85
      });
      const tile = new THREE.Mesh(tileGeo, tileMat);
      tile.position.set(i * 2.2, 0.01, 0);
      tile.receiveShadow = true;
      scrollingWorld.add(tile);

      // Viền vạch sáng ngăn cách các ô bàn cờ kiểu Monopoly
      const border = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.08, 3.85),
        new THREE.MeshBasicMaterial({ color: '#eab308', transparent: true, opacity: 0.35 })
      );
      border.position.set(i * 2.2 + 1.1, 0.015, 0);
      scrollingWorld.add(border);
    }

    // Hàng rào thép điện cao thế Jurassic Paddock phía sau
    const postGeo = new THREE.BoxGeometry(0.3, 3.5, 0.3);
    const postMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.5, roughness: 0.45 });
    const hazardGeo = new THREE.BoxGeometry(0.46, 0.32, 0.08);
    const hazardMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    const redLampGeo = new THREE.SphereGeometry(0.1, 8, 8);
    const redLampMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

    for (let x = -15; x <= 15; x += 2.5) {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(x, 1.75, -4.5);
      scrollingWorld.add(post);

      const hazard = new THREE.Mesh(hazardGeo, hazardMat);
      hazard.position.set(x, 2.3, -4.32);
      scrollingWorld.add(hazard);

      const lamp = new THREE.Mesh(redLampGeo, redLampMat);
      lamp.position.set(x, 3.6, -4.5);
      scrollingWorld.add(lamp);
    }

    const wireGeo = new THREE.CylinderGeometry(0.025, 0.025, 32, 6);
    wireGeo.rotateZ(Math.PI / 2);
    const wireMat = new THREE.MeshBasicMaterial({ color: '#94a3b8' });
    for (const yWire of [0.7, 1.4, 2.1, 2.8]) {
      const wire = new THREE.Mesh(wireGeo, wireMat);
      wire.position.set(0, yWire, -4.5);
      scrollingWorld.add(wire);
    }

    // Vòng đế & Khiên năng lượng cho Phe A, Phe B và Quái Thú Boss A.I
    const createPad = (pos, ringHex, shieldHex, radius = 1.45) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.85, radius, 28),
        new THREE.MeshBasicMaterial({ color: ringHex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.055, pos.z);
      scene.add(ring);

      const shield = new THREE.Mesh(
        new THREE.IcosahedronGeometry(radius * 1.15, 1),
        new THREE.MeshBasicMaterial({ color: shieldHex, wireframe: true, transparent: true, opacity: 0 })
      );
      shield.position.set(pos.x, 1.25, pos.z);
      shield.visible = false;
      scene.add(shield);
      return { ring, shield };
    };

    const padA = createPad(TEAM_A_POS, 0xff6b6b, 0x38bdf8, 1.45);
    const padB = createPad(TEAM_B_POS, 0x5271ff, 0x38bdf8, 1.45);
    const padBoss = createPad(BOSS_POS, 0xf59e0b, 0xa855f7, 1.85);

    const loader = new GLTFLoader();
    const gltfCache = new Map();

    const makeSlot = (key, basePos, lookAtPos, pad, targetScaleSize) => {
      const root = new THREE.Group();
      root.position.copy(basePos);
      root.lookAt(lookAtPos);
      scene.add(root);

      const animPivot = new THREE.Group();
      root.add(animPivot);

      return {
        key,
        basePos: basePos.clone(),
        lookAtPos: lookAtPos.clone(),
        targetScaleSize,
        root,
        animPivot,
        mixer: null,
        bones: {},
        modelUrl: null,
        archetype: 'theropod',
        shieldMesh: pad.shield,
        ringMesh: pad.ring,
        shieldTimer: 0,
        mode: 'idle', // 'idle' | 'attack' | 'special' | 'hit' | 'defend' | 'march' | 'enter' | 'victory' | 'defeated'
        modeTime: 0,
        modeDuration: 0,
        lungeOffset: new THREE.Vector3(),
        enterOffsetX: 0,
        spinY: 0,
        rollZ: 0,
        hopY: 0,
        pitchX: 0
      };
    };

    const slots = {
      A: makeSlot('A', TEAM_A_POS, BOSS_POS, padA, 2.85),
      B: makeSlot('B', TEAM_B_POS, BOSS_POS, padB, 2.85),
      BOSS: makeSlot('BOSS', BOSS_POS, new THREE.Vector3(-3.6, 0.05, 0), padBoss, 3.65)
    };

    const particles = [];
    const shockwaves = [];

    const spawnParticles = (pos, colorHex, count = 22, speed = 6.5) => {
      const geo = new THREE.OctahedronGeometry(0.16, 0);
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pos).add(new THREE.Vector3(0, 1.1, 0));
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * speed,
          Math.random() * (speed * 0.8) + 1.4,
          (Math.random() - 0.5) * speed
        );
        scene.add(m);
        particles.push({ mesh: m, vel, life: 0.85, maxLife: 0.85 });
      }
    };

    const spawnShockwave = (pos, colorHex = 0xfacc15, maxScale = 4.2) => {
      const geo = new THREE.RingGeometry(0.45, 0.75, 28);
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
          new THREE.BoxGeometry(2.3, 0.14, 0.08),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 })
        );
        slash.position.copy(targetPos).add(new THREE.Vector3(0, 1.35, 0.35));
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
        normalizeAndOrientCreatureModel(cloned, {
          creatureInfo,
          modelUrl: creatureInfo.modelUrl,
          multiplier: isBossSlot ? BOSS_SCALE_MULT : 1.0,
          allowUprightY: false,
          logFlip: true
        });

        cloned.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        s.animPivot.scale.set(1, 1, 1);
        s.animPivot.add(cloned);
        s.bones = findPoseBones(cloned);

        const mixer = new THREE.AnimationMixer(cloned);
        s.mixer = mixer;
        if (gltf.animations && gltf.animations.length > 0) {
          const walkOrIdle =
            gltf.animations.find((a) => a.name.toLowerCase().includes('walk')) ||
            gltf.animations.find((a) => a.name.toLowerCase().includes('idle')) ||
            gltf.animations[0];
          if (walkOrIdle) {
            mixer.clipAction(walkOrIdle).reset().play();
          }
        }

        if (withEntrance) {
          s.enterOffsetX = 6.2;
          s.mode = 'enter';
          s.modeTime = 0;
          s.modeDuration = 1.1;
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

        s.animPivot.scale.set(1, 1, 1);
        s.animPivot.add(fallbackMesh);
        s.bones = {};
        s.mixer = null;

        if (withEntrance) {
          s.enterOffsetX = 6.2;
          s.mode = 'enter';
          s.modeTime = 0;
          s.modeDuration = 1.1;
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
      targetPos: CAM_VIEWS.stadium.pos.clone(),
      targetLook: CAM_VIEWS.stadium.look.clone(),
      currentLook: CAM_VIEWS.stadium.look.clone(),
      shake: 0,
      blackout: 0,
      worldScrollActive: false
    };

    ctxRef.current = {
      slots,
      camState,
      specialSpotLight,
      loadCreatureIntoSlot,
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

      // Hiệu ứng cuộn đường đi Bàn cờ Monopoly khi 2 sinh vật bước sang gặp quái thú tiếp theo!
      if (camState.worldScrollActive) {
        scrollingWorld.position.x -= dt * 5.6;
        if (scrollingWorld.position.x <= -4.4) {
          scrollingWorld.position.x += 4.4;
        }
      }

      // Chuyển sáng / tối JPB Special Blackout
      scene.background.lerp(camState.blackout > 0.5 ? blackoutSky : normalSky, dt * 6);
      scene.fog.color.copy(scene.background);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, camState.blackout > 0.5 ? 0.16 : 1.15, dt * 6);
      sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, camState.blackout > 0.5 ? 0.22 : 1.85, dt * 6);
      specialSpotLight.intensity = THREE.MathUtils.lerp(specialSpotLight.intensity, camState.blackout > 0.5 ? 6.8 : 0, dt * 7);

      for (const key of ['A', 'B', 'BOSS']) {
        const s = slots[key];
        if (s.mixer) {
          const speed =
            s.mode === 'march'
              ? 2.35
              : s.mode === 'special'
              ? 2.3
              : s.mode === 'attack' || s.mode === 'enter'
              ? 1.85
              : 1.0;
          s.mixer.update(dt * speed);
        }

        s.modeTime += dt;
        if (
          s.modeDuration > 0 &&
          s.modeTime > s.modeDuration &&
          s.mode !== 'victory' &&
          s.mode !== 'defeated'
        ) {
          s.mode = 'idle';
          s.spinY = 0;
          s.rollZ = 0;
          s.pitchX = 0;
          s.hopY = 0;
        }

        if (s.mode === 'march') {
          // 2 MODEL SINH VẬT ĐI TIẾP LẮC NGƯỜI VỀ PHÍA TRƯỚC TRÊN BÀN CỜ MONOPOLY!
          const phaseOffset = key === 'A' ? 0 : 0.9;
          const waddle = Math.sin(elapsed * 11.5 + phaseOffset);
          s.rollZ = waddle * 0.18;
          s.spinY = waddle * 0.15;
          s.hopY = Math.abs(waddle) * 0.28;
          s.pitchX = 0.08 * Math.cos(elapsed * 11.5 + phaseOffset);
          s.lungeOffset.x = THREE.MathUtils.lerp(s.lungeOffset.x, 0.85, dt * 3.5);
        } else if (s.mode === 'enter') {
          s.enterOffsetX = THREE.MathUtils.lerp(s.enterOffsetX, 0, dt * 5.2);
          s.hopY = Math.abs(Math.sin(s.modeTime * 10)) * 0.24;
          s.pitchX = 0.08;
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
            s.hopY = Math.max(0, Math.sin(((p - 0.36) / 0.64) * Math.PI) * 1.55);
            s.pitchX = 0.28;
          } else {
            s.pitchX = 0.26 * Math.sin(s.modeTime * 18);
            if (s.bones.jaw) s.bones.jaw.rotation.x += 0.45 * Math.abs(Math.sin(s.modeTime * 16));
          }
        } else if (s.mode === 'attack') {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.22, dt * 10);
          if (s.bones.jaw) s.bones.jaw.rotation.x += 0.35;
        } else if (s.mode === 'hit') {
          s.pitchX = -0.28 * Math.sin(Math.min(1, s.modeTime * 4) * Math.PI);
          s.spinY = 0.18 * Math.sin(s.modeTime * 22);
        } else if (s.mode === 'defend') {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.14, dt * 8);
          s.hopY = -0.05;
        } else if (s.mode === 'victory') {
          const bounce = Math.abs(Math.sin(elapsed * 4.2));
          s.hopY = bounce * 0.42;
          s.pitchX = -0.24 * bounce;
          s.spinY = Math.sin(elapsed * 2.4) * 0.25;
          s.rollZ = Math.sin(elapsed * 4.2) * 0.1;
          if (s.bones.jaw) s.bones.jaw.rotation.x += 0.48 * bounce;
          if (Math.random() < 0.14) spawnParticles(s.basePos, 0xfacc15, 2, 4.2);
        } else if (s.mode === 'defeated') {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.48, dt * 5);
          s.hopY = THREE.MathUtils.lerp(s.hopY, -0.42, dt * 5);
          s.animPivot.scale.lerp(new THREE.Vector3(0.6, 0.45, 0.6), dt * 4);
        } else {
          s.enterOffsetX = THREE.MathUtils.lerp(s.enterOffsetX, 0, dt * 6);
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0, dt * 6);
          s.spinY = THREE.MathUtils.lerp(s.spinY, 0, dt * 6);
          s.rollZ = THREE.MathUtils.lerp(s.rollZ, 0, dt * 6);
          s.hopY = Math.sin(elapsed * 2.2 + (key === 'A' ? 0 : key === 'B' ? 1.3 : 2.5)) * 0.04;
          s.animPivot.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 5);
        }

        if (s.mode !== 'march') {
          s.lungeOffset.lerp(new THREE.Vector3(0, 0, 0), dt * 5.2);
        }
        s.root.position.copy(s.basePos).add(s.lungeOffset);
        s.root.position.x += s.enterOffsetX;
        s.root.position.y += s.hopY;
        s.animPivot.rotation.set(s.pitchX, s.spinY, s.rollZ);

        s.ringMesh.scale.setScalar(1 + Math.sin(elapsed * 3 + (key === 'BOSS' ? 1 : 0)) * 0.05);

        if (s.shieldTimer > 0) {
          s.shieldTimer -= dt;
          s.shieldMesh.visible = true;
          s.shieldMesh.material.opacity = Math.min(0.68, s.shieldTimer * 0.5);
          s.shieldMesh.rotation.y += dt * 1.6;
        } else {
          s.shieldMesh.visible = false;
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

      camera.position.lerp(camState.targetPos, dt * 4.8);
      camState.currentLook.lerp(camState.targetLook, dt * 5.5);
      if (camState.shake > 0.005) {
        camera.position.x += (Math.random() - 0.5) * camState.shake;
        camera.position.y += (Math.random() - 0.5) * camState.shake;
        camState.shake *= Math.pow(0.02, dt);
      }
      camera.lookAt(camState.currentLook);

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Cập nhật model Phe A, Phe B và Quái Thú Boss A.I hiện tại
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

  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || !currentBoss) return;
    // Khi không đang ở giữa chuỗi diễn hoạt battleResult chuyển quái thì đồng bộ model Boss ngay
    if (!battleResult) {
      ctx.loadCreatureIntoSlot('BOSS', currentBoss, false);
    }
  }, [currentBoss?.modelUrl, currentBoss?.tileIndex, currentBoss?.creatureId, currentBoss?.lengthM]);

  // ==========================================================================
  // TIMELINE DIỄN HOẠT GIAO TRANH 2 ĐỘI HỢP KÍCH BOSS A.I + XÚC XẮC + LẮC NGƯỜI QUA Ô MỚI
  // ==========================================================================
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || !battleResult) return;

    const bKey = `${battleResult.roundNumber}_${battleResult.bossBefore?.tileIndex}_${battleResult.bossAfterHp}_${battleResult.teamA?.hp}_${battleResult.teamB?.hp}`;
    if (lastBattleKeyRef.current === bKey) return;
    lastBattleKeyRef.current = bKey;

    // Đảm bảo đang hiển thị đúng model con Boss của đầu hiệp trước khi đánh gục!
    if (battleResult.bossBefore) {
      ctx.loadCreatureIntoSlot('BOSS', battleResult.bossBefore, false);
      ctx.slots.BOSS.mode = 'idle';
      ctx.slots.BOSS.animPivot.scale.set(1, 1, 1);
    }

    const timers = [];
    let delayMs = 120;

    // 1. Nếu Boss A.I chủ động bật Khiên Hóa Thạch đón lõng Special của người chơi -> dựng khiên trước!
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
      delayMs += 650;
    }

    // 2. Phe A và Phe B lần lượt ra đòn (Khiên / Đòn thường / Special JPB / 🎲 3 Xúc xắc Gambling!)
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
        delayMs += 600;
        return;
      }

      // Lựa chọn 🎲 XÚC XẮC GAMBLING (3 viên xúc xắc lăn kịch tính!)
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
          atkSlot.mode = 'special';
          atkSlot.modeTime = 0;
          atkSlot.modeDuration = 1.3;
          const dir = BOSS_POS.clone().sub(atkSlot.basePos).normalize();
          atkSlot.lungeOffset.copy(dir.multiplyScalar(4.2));

          evolifeSfx.attack(cid);
          ctx.camState.shake = dr.tierCode >= 2 ? 0.42 : 0.2;
          ctx.slots.BOSS.mode = 'hit';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 0.9;

          const burstColor = dr.tierCode === 3 ? 0xfacc15 : dr.tierCode === 2 ? 0x38bdf8 : 0xf43f5e;
          ctx.spawnParticles(BOSS_POS, burstColor, 30, 8.0);
          ctx.spawnShockwave(BOSS_POS, burstColor, 4.6);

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
        }, delayMs + 800);

        const tClearDice = setTimeout(() => setDiceRollCard(null), delayMs + 1950);
        timers.push(tRoll, tLockDice, tClearDice);
        delayMs += 1950;
        return;
      }

      // Chiêu MAXED SPECIAL JPB của Người chơi
      if (sk.isSpecial) {
        const tWindup = setTimeout(() => {
          const atkSlot = ctx.slots[teamKey];
          atkSlot.mode = 'special';
          atkSlot.modeTime = 0;
          atkSlot.modeDuration = 2.1;

          ctx.camState.blackout = 1;
          ctx.specialSpotLight.position.copy(atkSlot.basePos).add(new THREE.Vector3(1.0, 2.3, 1.2));
          const cView = teamKey === 'A' ? CAM_VIEWS.closeupA : CAM_VIEWS.closeupB;
          ctx.camState.targetPos.copy(cView.pos);
          ctx.camState.targetLook.copy(cView.look);

          setSpecialBanner({
            tone: teamKey === 'A' ? 'red' : 'blue',
            sub: `PHE ${teamKey} · ${sideData.creature?.specialBanner || 'MAXED SPECIAL!'}`,
            title: `${sideData.creature?.tenDaiDien}: ${sk.tenSkill}`
          });

          evolifeSfx.special(cid);
          ctx.spawnShockwave(atkSlot.basePos, teamKey === 'A' ? 0xff4d4d : 0x38bdf8, 4.5);
        }, delayMs);

        const tImpact = setTimeout(() => {
          const atkSlot = ctx.slots[teamKey];
          ctx.camState.blackout = 0;
          ctx.camState.targetPos.copy(CAM_VIEWS.stadium.pos);
          ctx.camState.targetLook.copy(CAM_VIEWS.stadium.look);

          const dir = BOSS_POS.clone().sub(atkSlot.basePos).normalize();
          atkSlot.lungeOffset.copy(dir.multiplyScalar(4.4));

          ctx.camState.shake = 0.44;
          ctx.slots.BOSS.mode = 'hit';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 1.0;
          ctx.spawnSlashArcs(BOSS_POS, 0xff3b30);
          ctx.spawnParticles(BOSS_POS, 0xfacc15, 32, 8.2);
          evolifeSfx.playSlashImpact(0.9);

          const blockedNote =
            sideData.blockedByBoss > 0 ? `BOSS ĐỠ ${sideData.blockedByBoss} DMG!` : 'TUYỆT KỸ CHÍ MẠNG!';
          addPopup('BOSS', `-${sideData.damageToBoss} HP`, blockedNote, '#facc15', true);

          if (sideData.counterTaken > 0) {
            evolifeSfx.counter();
            addPopup(teamKey, `-${sideData.counterTaken} HP`, 'DÍNH PHẢN ĐÒN A.I!', '#fb7185');
          }
          setSpecialBanner(null);
        }, delayMs + 1150);

        timers.push(tWindup, tImpact);
        delayMs += 1850;
        return;
      }

      // Đòn tấn công thường / kỹ năng 2 AP
      const tAtk = setTimeout(() => {
        const atkSlot = ctx.slots[teamKey];
        atkSlot.mode = 'attack';
        atkSlot.modeTime = 0;
        atkSlot.modeDuration = 1.0;
        const dir = BOSS_POS.clone().sub(atkSlot.basePos).normalize();
        atkSlot.lungeOffset.copy(dir.multiplyScalar(3.3));
        evolifeSfx.attack(cid);

        const tHit = setTimeout(() => {
          ctx.camState.shake = 0.2;
          ctx.slots.BOSS.mode = 'hit';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 0.8;
          ctx.spawnSlashArcs(BOSS_POS, teamKey === 'A' ? 0xff6b6b : 0x60a5fa);
          ctx.spawnParticles(BOSS_POS, teamKey === 'A' ? 0xff6b6b : 0x38bdf8, 16, 5.8);
          addPopup(
            'BOSS',
            `-${sideData.damageToBoss} HP`,
            sideData.blockedByBoss > 0 ? `A.I CHẶN ${sideData.blockedByBoss}` : `PHE ${teamKey}`,
            '#ffffff'
          );
        }, 300);
        timers.push(tHit);
      }, delayMs);
      timers.push(tAtk);
      delayMs += 1050;
    };

    scheduleTeamMove('A', battleResult.teamA);
    scheduleTeamMove('B', battleResult.teamB);

    // 3. Quái thú / Boss A.I phản công hoặc tung BOSS_SPECIAL khi người chơi yếu nhất!
    if (battleResult.bossDecision?.action !== 'FORTIFY_GUARD') {
      const isBossUlt = battleResult.bossDecision?.action === 'BOSS_SPECIAL';
      const bossCid = battleResult.bossBefore?.creatureId;

      const tBossMove = setTimeout(() => {
        if (isBossUlt) {
          ctx.camState.blackout = 1;
          ctx.specialSpotLight.position.copy(BOSS_POS).add(new THREE.Vector3(-1.0, 2.5, 1.2));
          ctx.camState.targetPos.copy(CAM_VIEWS.closeupBoss.pos);
          ctx.camState.targetLook.copy(CAM_VIEWS.closeupBoss.look);
          ctx.slots.BOSS.mode = 'special';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 1.6;

          setSpecialBanner({
            tone: 'purple',
            sub: `🧠 A.I KHAI THÁC ĐIỂM YẾU (IQ ${battleResult.bossDecision.iqLevel}%)`,
            title: `${battleResult.bossBefore?.name}: ${battleResult.bossDecision.specialName}!`
          });
          evolifeSfx.special(bossCid);
        } else {
          ctx.slots.BOSS.mode = 'attack';
          ctx.slots.BOSS.modeTime = 0;
          ctx.slots.BOSS.modeDuration = 1.0;
          ctx.slots.BOSS.lungeOffset.set(-3.2, 0, 0);
          evolifeSfx.attack(bossCid);
        }

        const tBossHit = setTimeout(() => {
          ctx.camState.blackout = 0;
          ctx.camState.targetPos.copy(CAM_VIEWS.stadium.pos);
          ctx.camState.targetLook.copy(CAM_VIEWS.stadium.look);
          setSpecialBanner(null);

          if (isBossUlt) ctx.slots.BOSS.lungeOffset.set(-4.2, 0, 0);
          ctx.camState.shake = isBossUlt ? 0.42 : 0.22;

          for (const k of ['A', 'B']) {
            const tRes = k === 'A' ? battleResult.teamA : battleResult.teamB;
            ctx.slots[k].mode = 'hit';
            ctx.slots[k].modeTime = 0;
            ctx.slots[k].modeDuration = 0.85;
            ctx.spawnParticles(ctx.slots[k].basePos, 0xf97316, isBossUlt ? 24 : 14, 6.2);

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
        }, isBossUlt ? 850 : 320);

        timers.push(tBossHit);
      }, delayMs);

      timers.push(tBossMove);
      delayMs += isBossUlt ? 1600 : 1000;
    }

    // 4. NẾU HẠ GỤC ĐƯỢC CON QUÁI HIỆN TẠI:
    //    -> Boss gục ngã -> 2 model sinh vật Phe A & Phe B ĐI TIẾP LẮC NGƯỜI VỀ PHÍA TRƯỚC gặp đối thủ mới!
    if (battleResult.bossDefeated) {
      const tBossFall = setTimeout(() => {
        ctx.slots.BOSS.mode = 'defeated';
        ctx.slots.BOSS.modeTime = 0;
        ctx.spawnParticles(BOSS_POS, 0xfacc15, 36, 8.5);
        ctx.spawnShockwave(BOSS_POS, 0xfacc15, 5.5);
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
      delayMs += 750;

      if (battleResult.marchToNextBoss && battleResult.nextBoss) {
        const tMarchStart = setTimeout(() => {
          evolifeSfx.marchStep();
          ctx.camState.worldScrollActive = true;
          ctx.camState.targetPos.copy(CAM_VIEWS.marchCam.pos);
          ctx.camState.targetLook.copy(CAM_VIEWS.marchCam.look);

          // Kích hoạt chế độ lắc người bước về phía trước cho cả 2 model Phe A & Phe B!
          ctx.slots.A.mode = 'march';
          ctx.slots.A.modeTime = 0;
          ctx.slots.A.modeDuration = 2.0;

          ctx.slots.B.mode = 'march';
          ctx.slots.B.modeTime = 0;
          ctx.slots.B.modeDuration = 2.0;

          setMarchBanner({
            killWinner: battleResult.killWinner,
            nextBoss: battleResult.nextBoss
          });
        }, delayMs);

        const tSpawnNextBoss = setTimeout(() => {
          ctx.camState.worldScrollActive = false;
          ctx.camState.targetPos.copy(CAM_VIEWS.stadium.pos);
          ctx.camState.targetLook.copy(CAM_VIEWS.stadium.look);
          ctx.slots.A.lungeOffset.set(0, 0, 0);
          ctx.slots.B.lungeOffset.set(0, 0, 0);

          // Quái thú A.I tiếp theo bước từ phía trước vào ô mới kèm tiếng gầm .mp3!
          ctx.loadCreatureIntoSlot('BOSS', battleResult.nextBoss, true);
          ctx.spawnShockwave(BOSS_POS, 0xa855f7, 4.8);
          evolifeSfx.playCreatureRoar(battleResult.nextBoss.creatureId, 0.88);
          setMarchBanner(null);
        }, delayMs + 1950);

        timers.push(tMarchStart, tSpawnNextBoss);
        delayMs += 2150;
      }
    }

    const tCleanup = setTimeout(() => {
      setSpecialBanner(null);
      setDiceRollCard(null);
      setMarchBanner(null);
      ctx.camState.blackout = 0;
      ctx.camState.worldScrollActive = false;
      ctx.camState.targetPos.copy(CAM_VIEWS.stadium.pos);
      ctx.camState.targetLook.copy(CAM_VIEWS.stadium.look);
    }, delayMs + 450);
    timers.push(tCleanup);

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [battleResult]);

  // Màn ăn mừng vinh danh Đội Hạ Được Nhiều Sinh Vật Nhất (hoặc thắng bỏ cuộc Forfeit)
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    if (winnerTeam === 'A' || winnerTeam === 'B') {
      const otherKey = winnerTeam === 'A' ? 'B' : 'A';
      ctx.slots[winnerTeam].mode = 'victory';
      ctx.slots[winnerTeam].modeTime = 0;
      ctx.slots[otherKey].mode = isForfeit ? 'defeated' : 'idle';
      ctx.slots.BOSS.mode = 'defeated';

      const winView = winnerTeam === 'A' ? CAM_VIEWS.winA : CAM_VIEWS.winB;
      ctx.camState.blackout = 0;
      ctx.camState.worldScrollActive = false;
      ctx.camState.targetPos.copy(winView.pos);
      ctx.camState.targetLook.copy(winView.look);

      const winCid =
        winnerTeam === 'A'
          ? creatureA?.creatureId || creatureA?.maDaiDien
          : creatureB?.creatureId || creatureB?.maDaiDien;
      evolifeSfx.victory(winCid);
      ctx.spawnShockwave(ctx.slots[winnerTeam].basePos, 0xfacc15, 5.2);
    }
  }, [winnerTeam, isForfeit]);

  const bossDisplay = currentBoss;
  const bossHpPct = bossDisplay
    ? Math.max(0, Math.min(100, (bossDisplay.currentHp / Math.max(1, bossDisplay.maxHp)) * 100))
    : 100;

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-neonCyan/40 bg-[#070b14] shadow-[0_0_30px_rgba(0,245,255,0.18)]`}>
      <div ref={mountRef} className="w-full h-full" />

      {/* Thanh Máu & Chỉ số IQ của Quái Thú / Boss A.I ở góc phải trên sân 3D */}
      {bossDisplay && !winnerTeam && (
        <div className="absolute top-3 right-3 z-10 w-64 md:w-72 bg-black/75 border border-amber-400/60 rounded-2xl p-2.5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-orbitron font-bold">
            <span className="text-amber-300 truncate">
              Ô #{bossDisplay.tileIndex}: {bossDisplay.icon} {bossDisplay.name}
            </span>
            <span className="px-2 py-0.5 rounded bg-purple-600/40 border border-purple-400 text-[10px] text-purple-200 whitespace-nowrap">
              AI IQ {bossDisplay.iqLevel}%
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] font-exo text-gray-300">
            <span>{bossDisplay.stageLabel}</span>
            <span className="font-orbitron font-bold text-white">
              {bossDisplay.currentHp}/{bossDisplay.maxHp} HP
            </span>
          </div>
          <div className="mt-1 w-full h-2.5 rounded-full bg-slate-900 border border-white/15 overflow-hidden">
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
          <div className="px-7 py-5 rounded-3xl bg-slate-950/90 border-2 border-amber-400 shadow-[0_0_40px_rgba(251,191,36,0.65)] text-center space-y-2 animate-fade-in-up">
            <div className="text-xs font-orbitron font-bold text-amber-300 uppercase tracking-widest">
              🎲 PHE {diceRollCard.team} TẤT TAY {diceRollCard.apSpent} AP — XÚC XẮC ĐỊNH MỆNH!
            </div>
            <div className="flex items-center justify-center gap-4 py-1">
              {diceRollCard.dice.map((val, idx) => (
                <div
                  key={idx}
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 font-black text-4xl flex items-center justify-center shadow-lg ${
                    diceRollCard.rolling ? 'animate-spin' : 'scale-110'
                  }`}
                >
                  {diceRollCard.rolling ? '🎲' : DICE_FACES[(val - 1) % 6]}
                </div>
              ))}
            </div>
            {!diceRollCard.rolling && (
              <div className="font-orbitron font-black text-base text-white">
                KẾT QUẢ: [{diceRollCard.dice.join(' · ')}] → {diceRollCard.damage} SÁT THƯƠNG!
              </div>
            )}
          </div>
        </div>
      )}

      {/* Băng rôn Tuyệt kỹ MAXED SPECIAL (Người chơi hoặc Boss A.I) */}
      {specialBanner && (
        <div className="absolute inset-x-0 top-3 z-20 flex justify-center px-4 pointer-events-none animate-bounce">
          <div
            className={`px-6 py-2.5 rounded-2xl border-2 backdrop-blur-md text-center shadow-[0_0_30px_rgba(250,204,21,0.75)] ${
              specialBanner.tone === 'purple'
                ? 'bg-gradient-to-r from-purple-950/95 via-fuchsia-800/90 to-purple-950/95 border-amber-300'
                : specialBanner.tone === 'red'
                ? 'bg-gradient-to-r from-red-950/95 via-amber-700/90 to-red-950/95 border-yellow-300'
                : 'bg-gradient-to-r from-blue-950/95 via-cyan-600/90 to-blue-950/95 border-yellow-300'
            }`}
          >
            <div className="text-[10px] font-orbitron font-bold tracking-[0.2em] text-yellow-200 uppercase">
              ⚡ {specialBanner.sub} ⚡
            </div>
            <div className="font-orbitron font-black text-sm md:text-lg text-white uppercase">
              {specialBanner.title}
            </div>
          </div>
        </div>
      )}

      {/* Băng rôn 2 Sinh Vật Lắc Người Đi Tiếp Sang Ô Quái Thú Tiếp Theo */}
      {marchBanner && (
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex justify-center px-4 pointer-events-none">
          <div className="px-6 py-3 rounded-2xl bg-emerald-950/90 border-2 border-emerald-400 backdrop-blur-md text-center shadow-[0_0_30px_rgba(16,185,129,0.5)]">
            <div className="font-orbitron font-black text-sm md:text-base text-emerald-300">
              👣 HÀNH QUÂN SANG Ô #{marchBanner.nextBoss.tileIndex}: {marchBanner.nextBoss.icon} {marchBanner.nextBoss.name}!
            </div>
            <div className="text-xs font-exo text-amber-200 mt-0.5">
              Cảnh báo: Đối thủ tiếp theo đã học thói quen của 2 đội (AI IQ {marchBanner.nextBoss.iqLevel}%)!
            </div>
          </div>
        </div>
      )}

      {/* Nhãn định danh vị trí trên sân 3D */}
      <div className="absolute bottom-2.5 left-3 z-10 flex flex-col gap-1">
        <div className="px-2.5 py-1 rounded-lg bg-black/70 border border-rose-500/60 text-[11px] font-orbitron font-bold text-rose-300">
          🔴 PHE A: {creatureA?.bieuTuong || '🦖'} {creatureA?.tenDaiDien || 'Đang chọn...'}
        </div>
        <div className="px-2.5 py-1 rounded-lg bg-black/70 border border-blue-500/60 text-[11px] font-orbitron font-bold text-blue-300">
          🔵 PHE B: {creatureB?.bieuTuong || '🦏'} {creatureB?.tenDaiDien || 'Đang chọn...'}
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
              p.big ? 'text-2xl md:text-4xl' : 'text-lg md:text-2xl'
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
