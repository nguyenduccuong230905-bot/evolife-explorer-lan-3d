// ============================================================================
// GroundEnvironment.jsx — Môi trường 3D mặt đất (Mặt đảo)
// Render đảo 3D, nước biển, mây trời, cây cối, đá, sinh vật 3D dựa trên Kỷ Địa Chất.
// Sử dụng thư viện: React Three Fiber (R3F) và Drei để render WebGL 3D.
// ============================================================================

// === IMPORT CÁC HOOK VÀ THƯ VIỆN ===
import React, { useRef, useMemo, useState, useEffect, useCallback } from 'react';
// Canvas: Container chính của R3F, useFrame: chạy logic mỗi frame (60fps), useThree: lấy context 3D
import { Canvas, useFrame, useThree } from '@react-three/fiber';
// Html: render DOM element (HTML) đè lên 3D, useGLTF: tải mô hình .glb, useAnimations: chạy hoạt ảnh
import { Html, useGLTF, useAnimations } from '@react-three/drei';
// Các helper: Sky (bầu trời), ContactShadows (bóng đổ xuống mặt đất), OrbitControls (camera)
import { Sky, ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// Import các UI Component đè lên trên Canvas 3D
import CreatureSidebar from './CreatureSidebar';
import CreatureInfoPanel from './CreatureInfoPanel';
import { getCreatureSoundUrls, getCreatureSoundVolume, evolifeSfx } from '../utils/evolifeSoundEngine';
import {
  DIORAMA_LOG_MULT,
  computeDioramaTargetLength,
  normalizeAndOrientCreatureModel
} from '../utils/creature3dSizing';

// ============================================================================
// === CẤU HÌNH MÔI TRƯỜNG THEO 12 KỶ ĐỊA CHẤT ===
// Mỗi kỷ nguyên có màu sắc và số lượng vật thể trang trí (decor) riêng biệt
// ============================================================================
const periodEnvironments = {
  Precambrian: {
    groundColor: '#2b1d1e', skyColor: '#1a0f2e', waterColor: '#1f3b4d', waterLevel: -0.9,
    fogDensity: 0.04, cloudCount: 3, lightColor: '#ff9e7d', waterOpacity: 0.88,
    decor: { rocks: 10, rockColor: '#1f1f24', rockType: 'cracked', seaweed: 5, seaweedColor: '#00bfa5' }
  },
  Cambrian: { 
    groundColor: '#99AAB5', skyColor: '#1e3852', waterColor: '#075070', waterLevel: -1.0, 
    fogDensity: 0.03, cloudCount: 2, lightColor: '#c4eaff', waterOpacity: 0.85,
    decor: { rocks: 8, rockColor: '#2b2b2b', rockType: 'round', seaweed: 8, seaweedColor: '#0b5220' } 
  },
  Ordovician: { 
    groundColor: '#8E7E91', skyColor: '#5787a6', waterColor: '#05445e', waterLevel: -1, 
    fogDensity: 0.02, cloudCount: 1, lightColor: '#ffffff', waterOpacity: 0.5,
    decor: { rocks: 7, rockType: 'sharp', coral: 6, seaweed: 5, seaweedColor: '#800080', ferns: 8 } 
  },
  Silurian: { 
    groundColor: '#A18262', skyColor: '#3c6e61', waterColor: '#0a1a24', waterLevel: -1.5, 
    fogDensity: 0.05, cloudCount: 3, lightColor: '#ffebd6', waterOpacity: 0.85,
    decor: { ferns: 15, trees: 3, treeType: 'bare', rocks: 4 } 
  },
  Devonian: { 
    groundColor: '#5C4033', skyColor: '#194026', waterColor: '#0c1e2b', waterLevel: -1.5, 
    fogDensity: 0.05, cloudCount: 4, lightColor: '#e0ece0', waterOpacity: 0.85,
    decor: { trees: 5, treeType: 'broadleaf', puddles: 4, ferns: 6, rocks: 2 } 
  },
  Carboniferous: { 
    groundColor: '#362819', skyColor: '#301b40', waterColor: '#06120e', waterLevel: -1.8, 
    fogDensity: 0.09, cloudCount: 6, lightColor: '#b3d1c3', waterOpacity: 0.9,
    decor: { trees: 10, treeType: 'horsetail', ferns: 8, rocks: 2 } 
  },
  Permian: { 
    groundColor: '#B3472B', skyColor: '#632d16', waterColor: '#0b1017', waterLevel: -2.0, 
    fogDensity: 0.02, cloudCount: 1, lightColor: '#fc9244', waterOpacity: 0.9,
    decor: { rocks: 10, rockColor: '#8f3314', rockType: 'cracked', trees: 4, treeType: 'thorny' } 
  },
  Triassic: { 
    groundColor: '#D1B273', skyColor: '#8a5a2b', waterColor: '#0d151c', waterLevel: -1.5, 
    fogDensity: 0.02, cloudCount: 2, lightColor: '#ffe3cc', waterOpacity: 0.85,
    decor: { trees: 4, treeType: 'conifer', ferns: 5, rocks: 5 } 
  },
  Jurassic: { 
    groundColor: '#5C4033', skyColor: '#2e7031', waterColor: '#0f293b', waterLevel: -2, 
    fogDensity: 0.04, cloudCount: 4, lightColor: '#eefcf5', waterOpacity: 0.85,
    decor: { trees: 10, treeType: 'jurassic', ferns: 12, rocks: 2 } 
  },
  Cretaceous: { 
    groundColor: '#5C4033', skyColor: '#577a62', waterColor: '#12334d', waterLevel: -1.8, 
    fogDensity: 0.02, cloudCount: 3, lightColor: '#ffcce0', waterOpacity: 0.85,
    decor: { trees: 8, treeType: 'broadleaf', flowers: 15, puddles: 3 } 
  },
  Paleogene: { 
    groundColor: '#664b32', skyColor: '#7a8c43', waterColor: '#103554', waterLevel: -1.5, 
    fogDensity: 0.03, cloudCount: 3, lightColor: '#ffefdb', waterOpacity: 0.85,
    decor: { trees: 8, treeType: 'broadleaf', ferns: 3, rocks: 3 } 
  },
  Neogene: { 
    groundColor: '#deb676', skyColor: '#8ba883', waterColor: '#0e3459', waterLevel: -1.5, 
    fogDensity: 0.02, cloudCount: 4, lightColor: '#fffde8', waterOpacity: 0.85,
    decor: { flowers: 15, flowerColor: '#a6ba59', trees: 3, treeType: 'broadleaf', rocks: 6 } 
  },
  Quaternary: { 
    groundColor: '#dbe8ed', skyColor: '#91a3b0', waterColor: '#0f2133', waterLevel: -1.2, 
    fogDensity: 0.06, cloudCount: 5, lightColor: '#dbeeff', waterOpacity: 0.95,
    decor: { trees: 5, treeType: 'conifer', snow: 10, rocks: 4 } 
  },
  Cosmos: {
    groundColor: '#1e1b2e', skyColor: '#070714', waterColor: '#120a2a', waterLevel: -2.5,
    fogDensity: 0.025, cloudCount: 0, lightColor: '#c084fc', waterOpacity: 0.6,
    decor: { rocks: 12, rockColor: '#3b2d54', rockType: 'sharp' }
  }
};

// ============================================================================
// Thuật toán LCG (Linear Congruential Generator)
// Hàm tạo số ngẫu nhiên dựa trên "seed". Giúp cảnh vật (cây, đá) sinh ra 
// luôn ở đúng vị trí đó mỗi khi render lại, không bị nhảy lung tung.
// ============================================================================
const LCG = (seed) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

// ============================================================================
// CẤU HÌNH ĐỘNG TẢI MÔ HÌNH 3D (.glb) CHO 100% SINH VẬT & 13 THIÊN THỂ VŨ TRỤ
// Toàn bộ sinh vật đều có mô hình Low-Poly gắn xương & hoạt ảnh 'Armature|WalkCycle'
// xuất từ Blender 5.2, cộng thêm đủ 13 Thiên thể Vũ trụ chia khu!
// ============================================================================
const CELESTIAL_GLB_MAP = {
  301: '/models/planets/sun.glb',
  302: '/models/planets/moon.glb',
  303: '/models/planets/mars.glb',
  304: '/models/planets/jupiter.glb',
  305: '/models/planets/saturn.glb',
  306: '/models/planets/asteroid_chicxulub.glb',
  307: '/models/planets/black_hole.glb',
  308: '/models/planets/comet_halley.glb',
  309: '/models/planets/venus.glb',
  310: '/models/planets/uranus.glb',
  311: '/models/planets/europa.glb',
  312: '/models/planets/pulsar.glb'
};

const FLYER_IDS = new Set([11, 240, 243, 248]);
const SWIMMER_IDS = new Set([
  1, 2, 3, 5, 6, 9, 99, 101,
  203, 204, 206, 208, 209, 212, 215, 217,
  218, 221, 222, 231, 238, 245, 251, 256
]);

const resolveCreature3DConfig = (selectedCreature) => {
  if (!selectedCreature) return null;

  if (selectedCreature === 'meat_cube' || selectedCreature === 777) {
    return {
      creatureId: 777,
      model: '/models/blender_creatures/creature_777.glb',
      sound: getCreatureSoundUrls('meat_cube')[0] || null,
      scale: 2.8,
      isFixedMaxDim: true,
      position: [0, 0.8, 0],
      isCelestial: false
    };
  }

  const numId = Number(selectedCreature);
  if (isNaN(numId)) return null;

  const primarySound = getCreatureSoundUrls(numId)[0] || null;

  // Thiên thể Vũ trụ (301..312)
  if (CELESTIAL_GLB_MAP[numId]) {
    return {
      creatureId: numId,
      model: CELESTIAL_GLB_MAP[numId],
      sound: primarySound,
      scale: 4.8,
      isFixedMaxDim: true,
      position: [0, 1.8, 0],
      isCelestial: true
    };
  }

  const defaultDioramaL = Number(computeDioramaTargetLength(numId).toFixed(2));

  // T-Rex giữ model PS1 Low-Poly chuẩn gốc
  if (numId === 8) {
    return {
      creatureId: 8,
      model: '/models/T-rex/ps1low_poly_t-rex.glb',
      sound: primarySound,
      scale: defaultDioramaL,
      isFixedMaxDim: false,
      position: [0, 0, 0],
      isCelestial: false
    };
  }

  const posY = FLYER_IDS.has(numId) ? 2.4 : SWIMMER_IDS.has(numId) ? 1.35 : 0;
  return {
    creatureId: numId,
    model: `/models/blender_creatures/creature_${numId}.glb`,
    sound: primarySound,
    scale: defaultDioramaL,
    isFixedMaxDim: false,
    position: [0, posY, 0],
    isCelestial: false
  };
};

// ============================================================================
// COMPONENT: GLBModelLoader
// Nhiệm vụ: Tải file .glb, tính toán scale tự động, kích hoạt animation đi bộ,
// và cho sinh vật thở (nhịp nhàng lên xuống).
// ============================================================================
const GLBModelLoader = ({ config, isMuted, targetSizeOverride, targetPos, jpbAction }) => {
  const { scene, animations } = useGLTF(config.model); // Tải 3D model
  const { actions } = useAnimations(animations, scene); // Tải hoạt ảnh
  const group = useRef(); // Tham chiếu để cập nhật tọa độ mỗi frame
  const ringRef = useRef();
  const bonesRef = useRef({ jaw: null, head: null });
  
  // === XỬ LÝ HƯỚNG MẶT, KÍCH THƯỚC LOGARIT DÙNG CHUNG & TÌM XƯƠNG HÀM/ĐẦU ===
  useEffect(() => {
    if (scene) {
      normalizeAndOrientCreatureModel(scene, {
        creatureInfo: config.creatureId,
        modelUrl: config.model,
        multiplier: DIORAMA_LOG_MULT,
        targetLengthOverride:
          targetSizeOverride || (config.isFixedMaxDim ? config.scale : null),
        useMaxDim3D: Boolean(config.isFixedMaxDim),
        allowUprightY: true,
        logFlip: true
      });

      const found = { jaw: null, head: null };
      scene.traverse((n) => {
        if (!n.isBone) return;
        const lower = n.name.toLowerCase();
        if (!found.jaw && lower.includes('jaw')) found.jaw = n;
        else if (!found.head && lower.includes('head')) found.head = n;
      });
      bonesRef.current = found;
    }
  }, [scene, config.creatureId, config.model, config.scale, config.isFixedMaxDim, targetSizeOverride]);

  // === CHẠY ANIMATION ===
  useEffect(() => {
    if (actions && Object.keys(actions).length > 0) {
      const walkAction = actions['Armature|WalkCycle'] || actions[Object.keys(actions)[0]];
      if (walkAction) {
        walkAction.reset().fadeIn(0.5).play();
      }
    }
  }, [actions]);

  // === CẬP NHẬT MỖI KHUNG HÌNH (useFrame + Hoạt ảnh Tuyệt kỹ & Ăn mừng JPB) ===
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (group.current) {
      const targetX = targetPos ? targetPos[0] : config.position[0];
      const targetZ = targetPos ? targetPos[2] : config.position[2];

      let extraLungeZ = 0;
      let extraHopY = 0;
      let extraPitchX = 0;
      let extraSpinY = 0;

      if (jpbAction && !config.isCelestial) {
        const elapsedMs = Date.now() - jpbAction.startedAt;
        if (jpbAction.type === 'special' && elapsedMs < 2400) {
          const p = elapsedMs / 2400;
          if (p < 0.38) {
            // Pha 1 JPB Special: Chồm ngửa cổ gầm vang mở rộng hàm
            extraPitchX = -0.35 * Math.sin((p / 0.38) * Math.PI);
            extraHopY = 0.45 * Math.sin((p / 0.38) * Math.PI);
            if (bonesRef.current.jaw) bonesRef.current.jaw.rotation.x += 0.55;
            if (bonesRef.current.head) bonesRef.current.head.rotation.z += Math.sin(p * 36) * 0.16;
          } else {
            // Pha 2 JPB Special: Lao vọt tới tung liên hoàn 3 nhịp táp / húc / quật đuôi!
            const rushP = (p - 0.38) / 0.62;
            extraLungeZ = Math.sin(rushP * Math.PI) * 3.2;
            extraHopY = Math.abs(Math.sin(rushP * Math.PI * 3)) * 0.55;
            extraPitchX = 0.25 * Math.sin(rushP * Math.PI * 6);
            if (bonesRef.current.jaw) bonesRef.current.jaw.rotation.x += 0.45 * Math.abs(Math.sin(rushP * 24));
          }
          if (ringRef.current) {
            ringRef.current.visible = true;
            ringRef.current.scale.setScalar(1 + p * 5.2);
            ringRef.current.material.opacity = Math.max(0, (1 - p) * 0.85);
          }
        } else if (jpbAction.type === 'victory' && elapsedMs < 2600) {
          // Hoạt ảnh Chiến thắng JPB: Nhảy chồm cao ăn mừng + lắc đầu gầm vang!
          const p = elapsedMs / 2600;
          const bounce = Math.abs(Math.sin(p * Math.PI * 4));
          extraHopY = bounce * 0.72;
          extraPitchX = -0.26 * bounce;
          extraSpinY = Math.sin(p * Math.PI * 4) * 0.28;
          if (bonesRef.current.jaw) bonesRef.current.jaw.rotation.x += 0.5 * bounce;
          if (bonesRef.current.head) bonesRef.current.head.rotation.z += Math.sin(p * 28) * 0.2;
          if (ringRef.current) {
            ringRef.current.visible = true;
            ringRef.current.scale.setScalar(1.2 + bounce * 2.4);
            ringRef.current.material.opacity = 0.65 * (1 - p * 0.7);
          }
        } else if (ringRef.current) {
          ringRef.current.visible = false;
        }
      } else if (ringRef.current) {
        ringRef.current.visible = false;
      }

      group.current.position.x += (targetX - group.current.position.x) * 0.1;
      group.current.position.z += (targetZ + extraLungeZ - group.current.position.z) * 0.16;

      let breathingAmount = 0.05;
      if (config.model.includes('orthoceras')) breathingAmount = 0.15;
      if (config.model.includes('meganeura')) breathingAmount = 0.3;

      const baseY = targetPos ? targetPos[1] : config.position[1];
      group.current.position.y = baseY + Math.sin(t * 1.2) * breathingAmount + extraHopY;
      group.current.rotation.x = extraPitchX;

      if (config.isCelestial) {
        group.current.rotation.y += 0.006;
      } else {
        group.current.rotation.y = extraSpinY;
      }

      if (config.model.includes('orthoceras') || config.model.includes('creature_9.glb')) {
        group.current.rotation.z = Math.sin(t * 0.8) * 0.03;
      }
    }
  });

  return (
    <group ref={group} position={[config.position[0], config.position[1], config.position[2]]}>
      <primitive key={config.model} object={scene} castShadow receiveShadow />
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} visible={false}>
        <ringGeometry args={[0.8, 1.25, 32]} />
        <meshBasicMaterial
          color={jpbAction?.type === 'victory' ? '#facc15' : '#ff4500'}
          side={THREE.DoubleSide}
          transparent
          opacity={0.8}
        />
      </mesh>
    </group>
  );
};

// ============================================================================
// COMPONENT: DioramaCreature
// ============================================================================
const DioramaCreature = ({ period, selectedCreature, isMuted, targetSizeOverride, targetPos, jpbAction }) => {
  const meshRef = useRef();
  const config = resolveCreature3DConfig(selectedCreature);

  // Di chuyển khối hộp (nếu không dùng GLBModelLoader)
  useFrame(() => {
    if (meshRef.current && targetPos && !config) {
      meshRef.current.position.x += (targetPos[0] - meshRef.current.position.x) * 0.1;
      meshRef.current.position.z += (targetPos[2] - meshRef.current.position.z) * 0.1;
      const targetY = selectedCreature === 999 ? targetPos[1] + 1.5 : targetPos[1] + 1.2;
      meshRef.current.position.y += (targetY - meshRef.current.position.y) * 0.1;
    }
  });

  // Có Model 3D → Trả về Loader
  if (config) {
    return <GLBModelLoader config={config} isMuted={isMuted} targetSizeOverride={targetSizeOverride} targetPos={targetPos} jpbAction={jpbAction} />;
  }

  // Id 999 = Tổ tiên (User)
  if (selectedCreature === 999) {
    return (
      <group ref={meshRef} position={[0, 1.5, 0]}>
        {/* Render HTML đè lên tọa độ 3D */}
        <Html center transform zIndexRange={[100, 0]}>
          <div className="w-48 h-48 pointer-events-none animate-bounce flex flex-col items-center justify-end">
            <img src="/images/human_avatar.png" alt="Con người" className="w-full h-full object-contain drop-shadow-2xl" />
            <div className="bg-black/60 text-white px-3 py-1 rounded text-xs select-none backdrop-blur font-orbitron border border-white whitespace-nowrap mt-2 text-center shadow-[0_0_10px_#ffffff]">
              Tổ Tiên Của Bạn
            </div>
          </div>
        </Html>
      </group>
    );
  }

  // Xác định màu sắc cho các loài vi khuẩn ban đầu
  const getBacteriaColor = (id) => {
    switch (id) {
      case 1: return '#00ff00';
      case 2: return '#0000ff';
      case 3: return '#00ffff';
      case 4: return '#ffff00';
      case 5: return '#800080';
      case 6: return '#ffa500';
      case 'meat_cube':
      case 777: return '#ff0000'; // Thịt cục màu đỏ
      default: return '#555555';
    }
  };

  // Tên vi khuẩn
  const getBacteriaName = (id, defaultName) => {
    switch (id) {
      case 1: return 'LUCA';
      case 2: return 'Chemoautotrophic Bacteria';
      case 3: return 'Cyanobacteria';
      case 4: return 'Stromatolite';
      case 5: return 'Early Eukaryote';
      case 6: return 'Grypania spiralis';
      case 'meat_cube':
      case 777: return 'Thịt Cục - Meat Cube';
      default: return defaultName;
    }
  };

  const isBacteria = selectedCreature >= 1 && selectedCreature <= 6;
  const isMeatCube = selectedCreature === 'meat_cube' || selectedCreature === 777;
  const isSpecial = isBacteria || isMeatCube;
  const cubeColor = getBacteriaColor(selectedCreature);
  const cubeName = getBacteriaName(selectedCreature, `Sinh vật Kỷ\n${period}`);

  // Render Khối hộp (Fallback khi thiếu model 3D)
  return (
    <mesh ref={meshRef} position={[0, 1.2, 0]} castShadow>
      {/* Boxgeometry: [rộng, cao, dài] */}
      <boxGeometry args={isSpecial ? [1.5, 1.5, 1.5] : [1.5, 1.5, 3]} />
      {/* Material tự phát sáng (emissive) */}
      <meshStandardMaterial color={cubeColor} roughness={0.4} emissive={isSpecial ? cubeColor : '#000000'} emissiveIntensity={0.2} />
      <Html position={[0, 2, 0]} center zIndexRange={[100, 0]}>
        <div className="bg-black/60 text-white px-3 py-1 rounded text-xs select-none backdrop-blur font-orbitron border whitespace-nowrap transform-gpu transition-none"
             style={{ borderColor: cubeColor, textShadow: `0 0 5px ${cubeColor}` }}>
          {cubeName}
        </div>
      </Html>
    </mesh>
  );
};

// ============================================================================
// COMPONENT: ProceduralDecor
// Tự động mọc (sinh ra) cây, cỏ, đá, tuyết, vũng nước... lên mặt đảo.
// Sử dụng LCG seed để đảm bảo mỗi kỷ sinh ra cây cỏ nhất quán.
// Dùng mesh cơ bản (cylinder, cone, sphere) để tạo hình LowPoly tối ưu tốc độ.
// ============================================================================
const ProceduralDecor = ({ envConfig, period }) => {
  const decor = envConfig.decor || {};
  
  // Tối ưu: Dùng useMemo để chỉ tính mảng vị trí 1 lần khi chuyển kỷ (tránh giật lag)
  const decorData = useMemo(() => {
    const rand = LCG(period.length * 100); // Seed cố định theo độ dài tên Kỷ
    // Hàm lấy tọa độ Random trên mặt tròn của đảo
    const getPos = (minR = 3, maxR = 15) => {
      const r = minR + rand() * (maxR - minR);      // Bán kính
      const theta = rand() * Math.PI * 2;           // Góc
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      // Tính y sao cho ôm sát mặt cầu (công thức đường tròn)
      const y = Math.sqrt(Math.max(0, 16 * 16 - r * r)) * 0.2 - 3.2 - 0.05;
      return [x, y, z];
    };

    return {
      rocks: Array.from({ length: decor.rocks || 0 }).map(() => ({
        pos: getPos(2, 15), scale: 0.5 + rand() * 1.2, rot: [rand() * Math.PI, rand() * Math.PI, 0]
      })),
      trees: Array.from({ length: decor.trees || 0 }).map(() => ({
        pos: getPos(4, 15), scale: 0.7 + rand() * 0.8, rot: rand() * Math.PI * 2
      })),
      ferns: Array.from({ length: decor.ferns || 0 }).map(() => ({
        pos: getPos(2, 14), scale: 0.4 + rand() * 0.6
      })),
      corals: Array.from({ length: decor.coral || 0 }).map(() => ({
        pos: getPos(10, 20), scale: 0.3 + rand() * 0.6
      })),
      seaweeds: Array.from({ length: decor.seaweed || 0 }).map(() => ({
        pos: getPos(16, 25), scale: 1 + rand() * 1.5
      })),
      puddles: Array.from({ length: decor.puddles || 0 }).map(() => ({
        pos: getPos(3, 13), scale: 1 + rand() * 1.5, rotZ: rand() * 3
      })),
      flowers: Array.from({ length: decor.flowers || 0 }).map(() => ({
        pos: getPos(2, 14), scale: 0.1 + rand() * 0.15, color: decor.flowerColor || (rand() > 0.5 ? '#d7a1f5' : '#e6d34e')
      })),
      snows: Array.from({ length: decor.snow || 0 }).map(() => ({
        pos: getPos(1, 15), scale: 1 + rand() * 3, rotZ: rand() * 3
      }))
    };
  }, [decor, period]); // Chạy lại khi biến 'period' đổi

  const { rocks, trees, ferns, corals, seaweeds, puddles, flowers, snows } = decorData;

  return (
    <group>
      {/* VẼ ĐÁ */}
      {rocks.map((r, i) => (
        <mesh key={`rock-${i}`} position={[r.pos[0], r.pos[1] + (decor.rockType === 'round' ? -0.2 : 0), r.pos[2]]} rotation={r.rot} scale={r.scale} castShadow receiveShadow>
          {/* Tùy loại đá: nhọn (cone), nứt (dodecahedron), tròn (sphere) */}
          {decor.rockType === 'sharp' ? <coneGeometry args={[1, 2, 4]} /> : decor.rockType === 'cracked' ? <dodecahedronGeometry args={[1, 0]} /> : <sphereGeometry args={[1, 4, 4]} />}
          <meshStandardMaterial color={decor.rockColor || '#555'} roughness={0.9} />
        </mesh>
      ))}

      {/* VẼ CÂY (Ghép từ Trụ và Khối lá) */}
      {trees.map((t, i) => (
        <group key={`tree-${i}`} position={t.pos} rotation={[0, t.rot, 0]} scale={t.scale}>
          {/* Thân Cây */}
          <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
             <cylinderGeometry args={[0.2, 0.3, 3, 5]} />
             <meshStandardMaterial color="#3b2b1a" roughness={0.9} />
          </mesh>
          {/* Tán Lá theo chủng loại Kỷ nguyên */}
          {decor.treeType === 'conifer' && ( // Thông
             <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
                <coneGeometry args={[1.5, 4, 8]} />
                <meshStandardMaterial color="#2d5236" roughness={0.8} />
             </mesh>
          )}
          {decor.treeType === 'broadleaf' && ( // Cây lá rộng (cầu)
             <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
                <sphereGeometry args={[2, 6, 6]} />
                <meshStandardMaterial color="#3a752e" roughness={0.8} />
             </mesh>
          )}
          {decor.treeType === 'horsetail' && ( // Cỏ tháp bút
             <mesh position={[0, 4, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.8, 0.8, 5, 6]} />
                <meshStandardMaterial color="#22471b" roughness={0.9} />
             </mesh>
          )}
          {decor.treeType === 'jurassic' && ( // Tuế
             <mesh position={[0, 4, 0]} castShadow receiveShadow>
                <coneGeometry args={[2, 5, 7]} />
                <meshStandardMaterial color="#1f4d1e" roughness={0.8} />
             </mesh>
          )}
          {decor.treeType === 'thorny' && ( // Cây gai gốc
             <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
                <icosahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color="#5e381b" roughness={0.9} />
             </mesh>
          )}
        </group>
      ))}

      {/* VẼ DƯƠNG XỈ */}
      {ferns.map((f, i) => (
        <group key={`fern-${i}`} position={f.pos} scale={f.scale}>
          <mesh position={[0, 0.3, 0]} rotation={[0.4, 0, 0]} castShadow>
             <coneGeometry args={[0.5, 1, 4]} />
             <meshStandardMaterial color="#2f661a" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.3, 0]} rotation={[-0.4, 0, 0]} castShadow>
             <coneGeometry args={[0.5, 1, 4]} />
             <meshStandardMaterial color="#2f661a" roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* VẼ VŨNG NƯỚC */}
      {puddles.map((p, i) => (
        <mesh key={`puddle-${i}`} position={[p.pos[0], p.pos[1] + 0.05, p.pos[2]]} scale={p.scale} rotation={[-Math.PI/2, 0, p.rotZ]}>
           <planeGeometry args={[2, 1.5]} />
           <meshStandardMaterial color="#1a3b4a" roughness={0.1} metalness={0.7} transparent opacity={0.8} />
        </mesh>
      ))}

      {/* VẼ TUYẾT KỶ BĂNG HÀ */}
      {snows.map((s, i) => (
         <mesh key={`snow-${i}`} position={[s.pos[0], s.pos[1] + 0.02, s.pos[2]]} scale={s.scale} rotation={[-Math.PI/2, 0, s.rotZ]}>
            <circleGeometry args={[1, 8]} />
            <meshStandardMaterial color="#ffffff" roughness={0.9} />
         </mesh>
      ))}

      {/* VẼ CỎ HOA LI TI */}
      {flowers.map((f, i) => (
         <mesh key={`fl-${i}`} position={[f.pos[0], f.pos[1] + 0.1, f.pos[2]]} scale={f.scale}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={f.color} roughness={0.5} />
         </mesh>
      ))}

      {/* VẼ SAN HÔ DƯỚI NƯỚC */}
      {corals.map((c, i) => (
         <mesh key={`coral-${i}`} position={[c.pos[0], envConfig.waterLevel + 0.2, c.pos[2]]} scale={c.scale}>
            <cylinderGeometry args={[0.2, 0.1, 2, 4]} />
            <meshStandardMaterial color="#9749c9" roughness={0.6} />
         </mesh>
      ))}

      {/* VẼ RONG BIỂN MÉP NƯỚC */}
      {seaweeds.map((sw, i) => (
         <mesh key={`sw-${i}`} position={[sw.pos[0], envConfig.waterLevel, sw.pos[2]]} scale={sw.scale}>
            <coneGeometry args={[0.3, 1.5, 3]} />
            <meshStandardMaterial color={decor.seaweedColor || '#184724'} roughness={0.7} />
         </mesh>
      ))}

    </group>
  );
};

// ============================================================================
// === KHỐI MÂY LOW POLY ===
// Tạo 1 đám mây ghép từ 3 khối Dodecahedron (đa giác)
// ============================================================================
const LowPolyCloud = ({ position, scale, color }) => {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[2, 0]} />
        <meshStandardMaterial color={color || '#ffffff'} roughness={1} />
      </mesh>
      <mesh position={[1.8, -0.5, 0.5]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.5, 0]} />
        <meshStandardMaterial color={color || '#ffffff'} roughness={1} />
      </mesh>
      <mesh position={[-1.5, -0.2, -0.8]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.8, 0]} />
        <meshStandardMaterial color={color || '#ffffff'} roughness={1} />
      </mesh>
    </group>
  );
};

// ============================================================================
// === HỆ THỐNG MÂY TRÔI TRÊN TRỜI ===
// Render danh sách mây ngẫu nhiên, cho mây quay chậm quanh đảo mỗi frame
// ============================================================================
const CloudSystem = ({ count, color }) => {
  const groupRef = useRef();
  
  // Xoay toàn bộ cụm mây từ từ
  useFrame(() => {
    if(groupRef.current) groupRef.current.rotation.y += 0.0005; 
  });
  
  const clouds = useMemo(() => {
    const rand = () => Math.random();
    return Array.from({ length: count }).map((_, i) => ({
      pos: [rand() * 80 - 40, 20 + rand() * 10, rand() * 80 - 40],
      scale: 1 + rand() * 1.5,
      rot: rand() * Math.PI
    }));
  }, [count]);

  return (
    <group ref={groupRef}>
      {clouds.map((c, i) => (
         <group key={i} position={c.pos} rotation={[0, c.rot, 0]}>
           <LowPolyCloud scale={c.scale} color={color} />
         </group>
      ))}
    </group>
  );
};

// ============================================================================
// === BẦU TRỜI VÀ ÁNH SÁNG CHUNG ===
// Thay đổi màu nền, độ sương mù (fog), ánh sáng định hướng theo Kỷ
// ============================================================================
const SkyWeather = ({ envConfig }) => {
  return (
    <>
      <color attach="background" args={[envConfig.skyColor]} />
      <fog attach="fog" args={[envConfig.skyColor, 5, 80]} />
      
      {/* Ánh sáng môi trường chung */}
      <ambientLight intensity={0.4} color={envConfig.lightColor} />
      {/* Ánh sáng chiếu bóng (Mặt trời) */}
      <directionalLight castShadow position={[20, 30, 20]} intensity={0.8} color={envConfig.lightColor} shadow-mapSize={[1024, 1024]} />
      
      <CloudSystem count={envConfig.cloudCount} color={envConfig.skyColor} />
    </>
  );
};

// ============================================================================
// === MẶT ĐẢO VÀ NƯỚC BIỂN ===
// ============================================================================
const DioramaLandscape = ({ envConfig, onLandClick }) => {
  return (
    <group>
      {/* Đảo chính (Cầu bẹp dọc) */}
      <mesh 
        position={[0, -3.2, 0]} 
        receiveShadow 
        scale={[1, 0.2, 1]}
        onClick={(e) => {
          e.stopPropagation();
          if (onLandClick) onLandClick([e.point.x, e.point.y, e.point.z]); // Kích hoạt sinh vật đi tới điểm click
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'crosshair'; // Đổi con trỏ khi trỏ mặt đất
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'move';
        }}
      >
        <sphereGeometry args={[16, 64, 32]} />
        <meshStandardMaterial 
          color={envConfig.groundColor} 
          roughness={0.95} 
          metalness={0.02} 
        />
      </mesh>

      {/* Mặt nước biển (Hình tròn cắt ngang đảo) */}
      <group position={[0, envConfig.waterLevel, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[300, 32]} />
          <meshStandardMaterial 
            color={envConfig.waterColor} 
            transparent 
            opacity={Math.max(envConfig.waterOpacity, 0.6)} 
            roughness={0.1} 
            metalness={0.8} // Kim loại cao để phản chiếu ánh sáng mạnh (giống nước)
          />
        </mesh>
        {/* Lớp Wireframe chìm làm hiệu ứng sóng lưới */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <circleGeometry args={[300, 32]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.1} roughness={0} metalness={1} wireframe />
        </mesh>
      </group>
    </group>
  );
};

// ============================================================================
// COMPONENT LỚN: GroundEnvironment
// Chứa toàn bộ Context UI và Canvas 3D. Được gọi từ App.jsx khi zoom vào.
// ============================================================================
const GroundEnvironment = ({ currentPeriod, onBackToGlobe, searchedCreature, targetSizeOverride, creatureScales, setCreatureScales, unlockedVips, onStartQuiz }) => {
  
  // Fallback an toàn: Tránh lỗi gõ hoa thường ở tên Kỷ
  const normalizedPeriodName = Object.keys(periodEnvironments).find(
    p => p.toLowerCase() === currentPeriod.toLowerCase()
  ) || 'Cambrian';

  const envConfig = periodEnvironments[normalizedPeriodName];
  
  // State quản lý Sinh vật đang chọn
  const [selectedCreature, setSelectedCreature] = useState('meat_cube');
  const [isMuted, setIsMuted] = useState(false); // Bật/Tắt tiếng
  const creatureSoundsRef = useRef([]); // Lưu Audio Objects để tránh tải đi tải lại
  const [forceOpenToCreature, setForceOpenToCreature] = useState(null); // ID sinh vật cần cuộn tới (Sidebar)

  // Vị trí mục tiêu khi click lên đảo (để sinh vật đi tới)
  const [targetPos, setTargetPos] = useState(null);
  const [jpbAction, setJpbAction] = useState(null);

  const handleTriggerJpbAction = (actionType) => {
    setJpbAction({ type: actionType, startedAt: Date.now() });
    if (!isMuted) {
      evolifeSfx.setMuted(false);
      if (actionType === 'special') {
        evolifeSfx.special(selectedCreature);
      } else {
        evolifeSfx.victory(selectedCreature);
      }
    }
  };

  // Lắng nghe tìm kiếm từ Header truyền xuống (searchedCreature prop)
  useEffect(() => {
    if (searchedCreature && searchedCreature.id) {
      setSelectedCreature(searchedCreature.id);
      setForceOpenToCreature(searchedCreature.id);
    }
  }, [searchedCreature]);

  // Nạp mảng Audio Objects (ElevenLabs MP3 + âm thanh gốc) mỗi khi Sinh vật đổi
  useEffect(() => {
    creatureSoundsRef.current.forEach(a => { a.pause(); a.src = ''; });

    const urls = getCreatureSoundUrls(selectedCreature);
    creatureSoundsRef.current = urls.map(url => {
      const a = new Audio(url);
      a.volume = getCreatureSoundVolume(url, 0.85); // đã trừ phần vượt mức -18 LUFS (xem evolifeSoundEngine.js)
      return a;
    });

    return () => {
      creatureSoundsRef.current.forEach(a => { a.pause(); a.src = ''; });
    };
  }, [selectedCreature]);

  // Phát ngẫu nhiên 1 âm thanh từ mảng Audio đã nạp
  const handlePlayRoar = () => {
    if (isMuted || creatureSoundsRef.current.length === 0) return;
    const idx = Math.floor(Math.random() * creatureSoundsRef.current.length);
    const audio = creatureSoundsRef.current[idx];
    audio.currentTime = 0; // Tua về đầu (để bấm spam vẫn kêu)
    audio.play().catch(() => {});
  };
  
  // Tự động chọn sinh vật tìm kiếm (nếu khớp Kỷ nguyên) hoặc reset về "Thịt cục" khi đổi Kỷ nguyên mới
  useEffect(() => {
    if (searchedCreature && searchedCreature.period === currentPeriod && searchedCreature.id) {
      setSelectedCreature(searchedCreature.id);
    } else {
      setSelectedCreature('meat_cube');
    }
  }, [currentPeriod]);

  // === RENDER CHÍNH ===
  return (
    // Overlay lấp đầy màn hình, bg màu không gian sâu, có animation cuộn xuống
    <div className="absolute inset-0 w-full h-full z-20 bg-gradient-to-br from-[#0a0a3b] to-[#001133] animate-slide-down-rapid cursor-move">
      
      {/* UI: Thanh bên phải phía trên chứa list sinh vật của kỷ */}
      <CreatureSidebar 
         period={currentPeriod} 
         selectedCreature={selectedCreature} 
         onSelectCreature={(id) => setSelectedCreature(id)}
         forceOpenToCreature={forceOpenToCreature}
         creatureScale={creatureScales?.[selectedCreature] ?? (resolveCreature3DConfig(selectedCreature)?.scale || 4.0)}
         onScaleChange={(id, newScale) => setCreatureScales?.(prev => ({ ...prev, [id]: newScale }))}
         unlockedVips={unlockedVips}
      />
      
      {/* UI: Bảng thông tin khoa học bên trái */}
      <CreatureInfoPanel 
         period={currentPeriod} 
         selectedCreature={selectedCreature} 
         onStartQuiz={onStartQuiz}
      />

      {/* UI: Thanh Điều khiển Âm thanh & Biểu diễn Chiêu thức JPB - Giữa dưới màn hình */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center justify-center gap-2 px-2">
        {/* Nút RỐNG / KÊU (ElevenLabs SFX) */}
        <div 
          className="h-11 px-3.5 bg-sciDark/85 border border-neonPurple/50 rounded-full flex items-center gap-2 cursor-pointer hover:bg-neonPurple/20 shadow-[0_0_15px_rgba(167,139,250,0.3)] backdrop-blur transition-all select-none active:scale-95"
          onClick={handlePlayRoar}
          title="Phát tiếng kêu sinh vật (ElevenLabs SFX)"
        >
          <span className="text-base">🦖</span>
          <span className="text-neonPurple font-orbitron text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">Phát tiếng kêu</span>
        </div>

        {/* Nút TUYỆT KỸ SPECIAL (Cảm hứng từ Jurassic Park Builder) */}
        {currentPeriod !== 'Cosmos' && (
          <>
            <div
              className="h-11 px-3.5 bg-sciDark/85 border border-amber-400/60 rounded-full flex items-center gap-1.5 cursor-pointer hover:bg-amber-500/20 shadow-[0_0_15px_rgba(251,191,36,0.3)] backdrop-blur transition-all select-none active:scale-95"
              onClick={() => handleTriggerJpbAction('special')}
              title="Biểu diễn Tuyệt kỹ Special (Jurassic Park Builder)"
            >
              <span className="text-base">⚡</span>
              <span className="text-amber-300 font-orbitron text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">Chiêu Special</span>
            </div>

            <div
              className="h-11 px-3.5 bg-sciDark/85 border border-emerald-400/60 rounded-full flex items-center gap-1.5 cursor-pointer hover:bg-emerald-500/20 shadow-[0_0_15px_rgba(52,211,153,0.3)] backdrop-blur transition-all select-none active:scale-95"
              onClick={() => handleTriggerJpbAction('victory')}
              title="Biểu diễn Hoạt ảnh Chiến thắng (Jurassic Park Builder)"
            >
              <span className="text-base">🏆</span>
              <span className="text-emerald-300 font-orbitron text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">Ăn mừng</span>
            </div>
          </>
        )}

        {/* Nút Bật/Tắt (Loa) */}
        <div 
          className="w-11 h-11 bg-sciDark/85 border border-neonCyan/50 rounded-full flex items-center justify-center cursor-pointer hover:bg-neonCyan/30 shadow-[0_0_15px_rgba(0,245,255,0.4)] backdrop-blur transition-all outline-none"
          onClick={() => {
            const next = !isMuted;
            setIsMuted(next);
            evolifeSfx.setMuted(next);
          }}
          title={isMuted ? "Bật âm thanh sinh vật" : "Tắt âm thanh sinh vật"}
        >
          {isMuted ? (
            <span className="text-lg opacity-50">🔇</span>
          ) : (
            <span className="text-lg text-neonCyan animate-pulse">🔊</span>
          )}
        </div>
      </div>

      {/* === VÙNG RENDER 3D R3F === */}
      <Canvas shadows camera={{ position: [20, 8, 20], fov: 45 }}>
        {/* Nền xanh đen (Dùng thay vì thẻ clear) */}
        <color attach="background" args={['#0a0a3b']} />
        
        {/* Control điều khiển góc cam bằng chuột. damping=mượt */}
        <OrbitControls 
          enableDamping 
          dampingFactor={0.05} 
          minDistance={10}   // Zoom in tối đa
          maxDistance={60}   // Zoom out tối đa
          maxPolarAngle={Math.PI / 2 - 0.15} // Giới hạn không cho cam lặn dưới đất
          enablePan={false}  // Tắt tính năng chuột phải dịch chuyển cam (chỉ cho xoay quanh tâm)
        />
        
        <ambientLight intensity={0.6} color="#ffffff" />
        <directionalLight intensity={0.8} position={[10, 10, 5]} castShadow />
        
        {/* Gọi component thời tiết */}
        <SkyWeather envConfig={envConfig} />
        
        {/* Bóng đen dẹt dưới đất. frames={1}: Chỉ tính toán bóng ở Frame đầu tiên để cực kỳ tối ưu GPU */}
        <ContactShadows position={[0, 0, 0]} opacity={0.4} scale={15} blur={1.5} far={10} resolution={256} frames={1} />

        {/* Group bọc toàn đảo để Export utility lấy object này */}
        <group name="islandExportGroup">
          <DioramaLandscape envConfig={envConfig} onLandClick={setTargetPos} />
          {/* Hệ thống mọc cây cỏ tự động bằng code (Procedural) */}
          <ProceduralDecor envConfig={envConfig} period={currentPeriod} />
        </group>
        
        {/* Suspense: Hiển thị mesh dự phòng (khối đỏ) trong lúc chờ file 10MB GLB tải qua mạng */}
        <React.Suspense fallback={
          <mesh position={[0, 1.2, 0]}>
            <boxGeometry args={[1.5, 1.5, 3]} />
            <meshStandardMaterial color="#ff5555" roughness={0.4} />
          </mesh>
        }>
           <DioramaCreature 
             period={currentPeriod} 
             selectedCreature={selectedCreature} 
             isMuted={isMuted} 
             targetSizeOverride={creatureScales?.[selectedCreature] ?? targetSizeOverride ?? null}
             targetPos={targetPos}
             jpbAction={jpbAction}
           />
        </React.Suspense>
        
      </Canvas>
    </div>
  );
};

export default GroundEnvironment;
