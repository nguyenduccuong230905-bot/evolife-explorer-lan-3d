// ============================================================================
// frontend/src/components/LanBattleArena3D.jsx
// Đấu Trường 3D Khủng Long (Dành riêng cho Màn hình Chủ phòng / Máy chiếu Host)
// Cảm hứng hoạt ảnh trực tiếp từ Jurassic Park Builder (SieuThamKhao2):
//   - Bối cảnh Chuồng Đấu Điện Cao Thế (Jurassic Tournament Paddock) Low-Poly.
//   - Chiêu MAXED SPECIAL: Đèn sân đấu tối sầm kịch tính (Blackout Spotlight),
//     camera cận cảnh hàm răng/sừng gầm thét phát âm thanh ElevenLabs .mp3 thật,
//     sau đó lao tới tung chuỗi đòn đặc trưng theo họ khủng long + rung chấn!
//   - Hoạt ảnh CHIẾN THẮNG (JPB Winning Animation): Góc máy ngang chuồng đấu,
//     khủng long phe thắng (kể cả khi thắng do đối phương bỏ cuộc giữa chừng!)
//     chồm cao, lắc đầu mở rộng hàm gầm vang chiến thắng kèm pháo sáng vàng!
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { evolifeSfx } from '../utils/evolifeSoundEngine';

const P1_POS = new THREE.Vector3(-3.6, 0.05, 0.2); // Phe A (Đỏ - Bên trái)
const P2_POS = new THREE.Vector3(3.6, 0.05, -0.2); // Phe B (Xanh - Bên phải)

const CAM_VIEWS = {
  stadium: {
    pos: new THREE.Vector3(0, 3.45, 9.8),
    look: new THREE.Vector3(0, 1.25, -0.2)
  },
  closeupA: {
    pos: new THREE.Vector3(-1.35, 1.95, 2.55),
    look: new THREE.Vector3(-3.45, 1.55, 0.2)
  },
  closeupB: {
    pos: new THREE.Vector3(1.35, 1.95, 2.35),
    look: new THREE.Vector3(3.45, 1.55, -0.2)
  },
  winA: {
    pos: new THREE.Vector3(-1.4, 2.15, 5.4),
    look: new THREE.Vector3(-3.35, 1.45, 0.1)
  },
  winB: {
    pos: new THREE.Vector3(1.4, 2.15, 5.4),
    look: new THREE.Vector3(3.35, 1.45, -0.1)
  }
};

// Tìm xương theo danh sách tên tương thích cả T-Rex gốc lẫn bộ 81 sinh vật Blender mới
function findPoseBones(rootObj) {
  const map = {
    jaw: null,
    head: null,
    neck: null,
    chest: null,
    hips: null,
    tail1: null,
    tail2: null
  };
  rootObj.traverse((node) => {
    if (!node.isBone) return;
    const n = node.name.toLowerCase();
    if (!map.jaw && n.includes('jaw')) map.jaw = node;
    else if (!map.head && n.includes('head')) map.head = node;
    else if (!map.neck && n.includes('neck')) map.neck = node;
    else if (!map.chest && (n.includes('chest') || n.includes('torso') || n.includes('core1'))) map.chest = node;
    else if (!map.hips && (n.includes('hips') || n.includes('pelvis') || n.includes('body'))) map.hips = node;
    else if (!map.tail1 && (n.includes('tail1') || n === 'tail')) map.tail1 = node;
    else if (!map.tail2 && n.includes('tail2')) map.tail2 = node;
  });
  return map;
}

const LanBattleArena3D = ({
  creatureA,
  creatureB,
  battleResult = null,
  winnerTeam = null,
  isForfeit = false,
  heightClass = 'h-[310px] md:h-[360px]'
}) => {
  const mountRef = useRef(null);
  const ctxRef = useRef(null);
  const lastBattleRoundRef = useRef(null);
  const [specialBanner, setSpecialBanner] = useState(null);
  const [popups, setPopups] = useState([]);

  const addPopup = (side, title, subtitle = '', color = '#facc15', big = false) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const leftPct = side === 'A' ? 26 : 74;
    const topPct = 28 + Math.random() * 10;
    setPopups((prev) => [...prev.slice(-6), { id, leftPct, topPct, title, subtitle, color, big }]);
    setTimeout(() => {
      setPopups((prev) => prev.filter((item) => item.id !== id));
    }, 1900);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const normalSky = new THREE.Color('#132238');
    const blackoutSky = new THREE.Color('#040208');
    scene.background = normalSky.clone();
    scene.fog = new THREE.Fog('#132238', 15, 42);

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

    // Ánh sáng sân đấu (hỗ trợ hạ tối kịch tính khi tung chiêu Special kiểu JPB!)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.1);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    sunLight.position.set(7, 14, 9);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(sunLight);

    const specialSpotLight = new THREE.PointLight(0xff4500, 0, 14);
    specialSpotLight.position.set(0, 2.8, 2.2);
    scene.add(specialSpotLight);

    // Mặt sàn Chuồng Đấu Jurassic Park Builder
    const floorGeo = new THREE.CylinderGeometry(11.5, 12.2, 0.5, 36);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#2b3a2e', roughness: 0.92 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.25;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const dirtRingGeo = new THREE.RingGeometry(0.4, 6.4, 32);
    const dirtRingMat = new THREE.MeshStandardMaterial({
      color: '#4a3b2c',
      roughness: 0.95,
      side: THREE.DoubleSide
    });
    const dirtRing = new THREE.Mesh(dirtRingGeo, dirtRingMat);
    dirtRing.rotation.x = -Math.PI / 2;
    dirtRing.position.y = 0.01;
    dirtRing.receiveShadow = true;
    scene.add(dirtRing);

    // Hàng rào thép điện cao thế Jurassic Paddock phía sau (lấy cảm hứng từ win_450.jpg)
    const fenceGroup = new THREE.Group();
    const postGeo = new THREE.BoxGeometry(0.32, 3.6, 0.32);
    const postMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.5, roughness: 0.45 });
    const wireGeo = new THREE.CylinderGeometry(0.03, 0.03, 15.6, 6);
    wireGeo.rotateZ(Math.PI / 2);
    const wireMat = new THREE.MeshBasicMaterial({ color: '#94a3b8' });
    const hazardGeo = new THREE.BoxGeometry(0.48, 0.34, 0.08);
    const hazardMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    const redLampGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const redLampMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

    for (let x = -7.5; x <= 7.5; x += 2.5) {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(x, 1.75, -4.6);
      post.castShadow = true;
      fenceGroup.add(post);

      const hazard = new THREE.Mesh(hazardGeo, hazardMat);
      hazard.position.set(x, 2.3, -4.42);
      fenceGroup.add(hazard);

      const lamp = new THREE.Mesh(redLampGeo, redLampMat);
      lamp.position.set(x, 3.65, -4.6);
      fenceGroup.add(lamp);
    }
    for (const yWire of [0.7, 1.35, 2.0, 2.65, 3.2]) {
      const wire = new THREE.Mesh(wireGeo, wireMat);
      wire.position.set(0, yWire, -4.6);
      fenceGroup.add(wire);
    }
    scene.add(fenceGroup);

    // Vòng đế Phe A (Đỏ) & Phe B (Xanh) + Khiên năng lượng
    const createPad = (pos, hexColor) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.35, 1.68, 28),
        new THREE.MeshBasicMaterial({ color: hexColor, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.03, pos.z);
      scene.add(ring);

      const shield = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.65, 1),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0 })
      );
      shield.position.set(pos.x, 1.2, pos.z);
      shield.visible = false;
      scene.add(shield);
      return { ring, shield };
    };

    const padA = createPad(P1_POS, 0xff6b6b);
    const padB = createPad(P2_POS, 0x5271ff);

    const loader = new GLTFLoader();
    const gltfCache = new Map();

    const makeFighterSlot = (key, basePos, lookTarget, pad) => {
      const root = new THREE.Group();
      root.position.copy(basePos);
      root.lookAt(lookTarget);
      scene.add(root);

      const animPivot = new THREE.Group();
      root.add(animPivot);

      return {
        key,
        basePos: basePos.clone(),
        lookTarget: lookTarget.clone(),
        root,
        animPivot,
        mixer: null,
        bones: {},
        modelUrl: null,
        archetype: 'theropod',
        shieldMesh: pad.shield,
        ringMesh: pad.ring,
        shieldTimer: 0,
        mode: 'idle', // 'idle' | 'attack' | 'special' | 'hit' | 'defend' | 'victory' | 'defeated'
        modeTime: 0,
        modeDuration: 0,
        lungeOffset: new THREE.Vector3(),
        spinY: 0,
        hopY: 0,
        pitchX: 0
      };
    };

    const slots = {
      A: makeFighterSlot('A', P1_POS, P2_POS, padA),
      B: makeFighterSlot('B', P2_POS, P1_POS, padB)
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
        const geo = new THREE.BoxGeometry(2.3, 0.14, 0.08);
        const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
        const slash = new THREE.Mesh(geo, mat);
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

    const loadCreatureIntoSlot = (slotKey, creatureInfo) => {
      if (!creatureInfo || !creatureInfo.modelUrl) return;
      const s = slots[slotKey];
      if (s.modelUrl === creatureInfo.modelUrl) return;
      s.modelUrl = creatureInfo.modelUrl;
      s.archetype = creatureInfo.archetype || 'theropod';

      const attachModel = (gltf) => {
        if (s.modelUrl !== creatureInfo.modelUrl) return;
        while (s.animPivot.children.length > 0) {
          s.animPivot.remove(s.animPivot.children[0]);
        }

        const cloned = SkeletonUtils.clone(gltf.scene);
        cloned.scale.set(1, 1, 1);
        cloned.position.set(0, 0, 0);

        const box = new THREE.Box3().setFromObject(cloned);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim > 0) {
          const targetSize = 3.15;
          const sc = targetSize / maxDim;
          cloned.scale.setScalar(sc);
          const groundedBox = new THREE.Box3().setFromObject(cloned);
          cloned.position.y = -groundedBox.min.y;
        }

        cloned.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        s.animPivot.add(cloned);
        s.bones = findPoseBones(cloned);

        const mixer = new THREE.AnimationMixer(cloned);
        s.mixer = mixer;
        if (gltf.animations && gltf.animations.length > 0) {
          const idleClip =
            gltf.animations.find((a) => a.name.toLowerCase().includes('idle')) ||
            gltf.animations.find((a) => a.name.toLowerCase().includes('walk')) ||
            gltf.animations[0];
          if (idleClip) {
            const act = mixer.clipAction(idleClip);
            act.reset().play();
          }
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
          () => {}
        );
      }
    };

    const camState = {
      targetPos: CAM_VIEWS.stadium.pos.clone(),
      targetLook: CAM_VIEWS.stadium.look.clone(),
      currentLook: CAM_VIEWS.stadium.look.clone(),
      shake: 0,
      blackout: 0 // 0 = sáng bình thường, 1 = tối sầm JPB Special Spotlight!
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

      // Hiệu ứng chuyển sáng / tối Blackout kiểu Jurassic Park Builder Special!
      scene.background.lerp(camState.blackout > 0.5 ? blackoutSky : normalSky, dt * 6);
      scene.fog.color.copy(scene.background);
      hemiLight.intensity = THREE.MathUtils.lerp(
        hemiLight.intensity,
        camState.blackout > 0.5 ? 0.16 : 1.1,
        dt * 6
      );
      sunLight.intensity = THREE.MathUtils.lerp(
        sunLight.intensity,
        camState.blackout > 0.5 ? 0.22 : 1.85,
        dt * 6
      );
      specialSpotLight.intensity = THREE.MathUtils.lerp(
        specialSpotLight.intensity,
        camState.blackout > 0.5 ? 6.5 : 0,
        dt * 7
      );

      for (const key of ['A', 'B']) {
        const s = slots[key];
        if (s.mixer) {
          const speedScale = s.mode === 'special' ? 2.4 : s.mode === 'attack' ? 1.8 : s.mode === 'victory' ? 1.5 : 1.0;
          s.mixer.update(dt * speedScale);
        }

        s.modeTime += dt;
        if (s.modeDuration > 0 && s.modeTime > s.modeDuration && s.mode !== 'victory' && s.mode !== 'defeated') {
          s.mode = 'idle';
          s.spinY = 0;
          s.pitchX = 0;
          s.hopY = 0;
        }

        // Diễn hoạt khung xương & thân kiểu Jurassic Park Builder
        if (s.mode === 'special') {
          const p = Math.min(1, s.modeTime / Math.max(0.1, s.modeDuration));
          if (p < 0.36) {
            // Pha gồng ngửa cổ gầm vang mở hàm cực đại (giống special_600.jpg!)
            const roarWave = Math.sin(p * Math.PI * 6) * 0.14;
            s.pitchX = THREE.MathUtils.lerp(s.pitchX, -0.34, dt * 10);
            s.hopY = THREE.MathUtils.lerp(s.hopY, 0.25, dt * 8);
            if (s.bones.jaw) s.bones.jaw.rotation.x += 0.55;
            if (s.bones.head) s.bones.head.rotation.z += roarWave;
          } else {
            // Pha lao tới tung liên hoàn đòn theo họ khủng long
            if (s.archetype === 'stegosaur') {
              s.spinY += dt * 14.5; // Xoáy đuôi Thagomizer 360 độ!
            } else if (s.archetype === 'raptor' || s.archetype === 'marine') {
              s.hopY = Math.max(0, Math.sin(((p - 0.36) / 0.64) * Math.PI) * 1.65);
              s.pitchX = 0.28;
            } else if (s.archetype === 'sauropod') {
              s.pitchX = p < 0.62 ? -0.52 : 0.32;
              s.hopY = p < 0.62 ? 0.55 : 0;
            } else {
              // T-Rex / Spino / Triceratops / Mammoth: táp / húc liên hoàn 3 nhịp!
              s.pitchX = 0.26 * Math.sin(s.modeTime * 18);
              if (s.bones.jaw) s.bones.jaw.rotation.x += 0.45 * Math.abs(Math.sin(s.modeTime * 16));
            }
          }
        } else if (s.mode === 'attack') {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.22, dt * 10);
          if (s.bones.jaw) s.bones.jaw.rotation.x += 0.35;
        } else if (s.mode === 'hit') {
          s.pitchX = -0.28 * Math.sin(Math.min(1, s.modeTime * 4) * Math.PI);
          s.spinY = 0.18 * Math.sin(s.modeTime * 22);
        } else if (s.mode === 'defend') {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.14, dt * 8);
          s.hopY = -0.06;
        } else if (s.mode === 'victory') {
          // Hoạt ảnh Ăn Mừng Chiến Thắng chuẩn Jurassic Park Builder (win_450.jpg)!
          const bounce = Math.abs(Math.sin(elapsed * 4.2));
          s.hopY = bounce * 0.42;
          s.pitchX = -0.24 * bounce;
          s.spinY = Math.sin(elapsed * 2.4) * 0.25;
          if (s.bones.jaw) s.bones.jaw.rotation.x += 0.48 * bounce;
          if (s.bones.head) s.bones.head.rotation.z += Math.sin(elapsed * 7.0) * 0.18;
          if (Math.random() < 0.14) {
            spawnParticles(s.basePos, 0xfacc15, 2, 4.2);
          }
        } else if (s.mode === 'defeated') {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0.45, dt * 4);
          s.hopY = THREE.MathUtils.lerp(s.hopY, -0.35, dt * 4);
          s.animPivot.scale.lerp(new THREE.Vector3(0.78, 0.62, 0.78), dt * 3);
        } else {
          s.pitchX = THREE.MathUtils.lerp(s.pitchX, 0, dt * 6);
          s.spinY = THREE.MathUtils.lerp(s.spinY, 0, dt * 6);
          s.hopY = Math.sin(elapsed * 2.2 + (key === 'A' ? 0 : 1.6)) * 0.04;
          s.animPivot.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 5);
        }

        s.lungeOffset.lerp(new THREE.Vector3(0, 0, 0), dt * 5.2);
        s.root.position.copy(s.basePos).add(s.lungeOffset);
        s.root.position.y += s.hopY;
        s.animPivot.rotation.set(s.pitchX, s.spinY, 0);

        s.ringMesh.scale.setScalar(1 + Math.sin(elapsed * 3 + (key === 'A' ? 0 : 1.5)) * 0.05);

        if (s.shieldTimer > 0) {
          s.shieldTimer -= dt;
          s.shieldMesh.visible = true;
          s.shieldMesh.material.opacity = Math.min(0.65, s.shieldTimer * 0.5);
          s.shieldMesh.rotation.y += dt * 1.6;
        } else {
          s.shieldMesh.visible = false;
        }
      }

      // Hạt nổ VFX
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

      // Vòng xung kích mặt đất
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

      // Camera mượt + rung chấn khi va chạm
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

  // Tải model khủng long đại diện của Phe A & Phe B
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    if (creatureA) ctx.loadCreatureIntoSlot('A', creatureA);
    if (creatureB) ctx.loadCreatureIntoSlot('B', creatureB);
  }, [creatureA?.modelUrl, creatureB?.modelUrl]);

  // Diễn hoạt giao tranh mỗi lượt (Đòn thường, Khiên chắn, Phản đòn & MAXED SPECIAL JPB!)
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || !battleResult) return;

    const roundKey = `${battleResult.roundNumber}_${battleResult.teamA?.hp}_${battleResult.teamB?.hp}_${battleResult.teamA?.skill?.maSkill}_${battleResult.teamB?.skill?.maSkill}`;
    if (lastBattleRoundRef.current === roundKey) return;
    lastBattleRoundRef.current = roundKey;

    const timers = [];
    let delayMs = 150;

    const scheduleSideAction = (actorKey, targetKey, sideData, targetData) => {
      if (!sideData || !sideData.skill) return;
      const sk = sideData.skill;
      const creatureId = sideData.creature?.creatureId || sideData.creature?.maDaiDien;

      if (sideData.action === 'DEFEND') {
        const t = setTimeout(() => {
          evolifeSfx.shield();
          const slot = ctx.slots[actorKey];
          slot.shieldTimer = 2.8;
          slot.mode = 'defend';
          slot.modeTime = 0;
          slot.modeDuration = 1.6;
          addPopup(
            actorKey,
            `🛡️ ${sk.tenSkill}`,
            sideData.healed > 0 ? `+${sideData.healed} HP HỒI PHỤC` : `CHẶN ${sk.defensePower} DMG`,
            '#38bdf8'
          );
          if (sideData.healed > 0) {
            setTimeout(() => evolifeSfx.heal(), 240);
          }
        }, delayMs);
        timers.push(t);
        delayMs += 750;
        return;
      }

      // Đòn TẤN CÔNG (Thường hoặc TUYỆT KỸ MAXED SPECIAL JPB!)
      const isSpecial = Boolean(sk.isSpecial);
      if (isSpecial) {
        const tWindup = setTimeout(() => {
          const atkSlot = ctx.slots[actorKey];
          atkSlot.mode = 'special';
          atkSlot.modeTime = 0;
          atkSlot.modeDuration = 2.6;

          // 1. Tối sầm sân đấu Blackout + Cận cảnh hàm gầm + Phát tiếng rống .mp3 thật!
          ctx.camState.blackout = 1;
          ctx.specialSpotLight.position.copy(atkSlot.basePos).add(new THREE.Vector3(0, 2.4, 1.4));
          const closeCam = actorKey === 'A' ? CAM_VIEWS.closeupA : CAM_VIEWS.closeupB;
          ctx.camState.targetPos.copy(closeCam.pos);
          ctx.camState.targetLook.copy(closeCam.look);

          setSpecialBanner({
            team: actorKey,
            creatureName: sideData.creature?.tenDaiDien || 'CHIẾN THẦN',
            skillName: sk.tenSkill,
            bannerText: sideData.creature?.specialBanner || 'JURASSIC MAXED SPECIAL!'
          });

          evolifeSfx.special(creatureId);
          ctx.spawnShockwave(atkSlot.basePos, actorKey === 'A' ? 0xff4d4d : 0x38bdf8, 4.8);
        }, delayMs);

        const tRush = setTimeout(() => {
          const atkSlot = ctx.slots[actorKey];
          const defSlot = ctx.slots[targetKey];
          ctx.camState.targetPos.set(actorKey === 'A' ? -0.8 : 0.8, 2.8, 7.6);
          ctx.camState.targetLook.copy(defSlot.basePos).add(new THREE.Vector3(0, 1.2, 0));

          const dir = defSlot.basePos.clone().sub(atkSlot.basePos).normalize();
          atkSlot.lungeOffset.copy(dir.multiplyScalar(4.4));
        }, delayMs + 950);

        const tImpact = setTimeout(() => {
          const defSlot = ctx.slots[targetKey];
          ctx.camState.blackout = 0;
          ctx.camState.shake = 0.45;
          defSlot.mode = 'hit';
          defSlot.modeTime = 0;
          defSlot.modeDuration = 1.1;

          ctx.spawnSlashArcs(defSlot.basePos, 0xff3b30);
          ctx.spawnParticles(defSlot.basePos, 0xfacc15, 34, 8.2);
          ctx.spawnShockwave(defSlot.basePos, 0xf97316, 5.2);
          evolifeSfx.playSlashImpact(0.9);

          const dmg = targetData?.damageTaken ?? sk.attackPower;
          const sub = [];
          if (sk.xuyenGiap > 0) sub.push(`XUYÊN ${sk.xuyenGiap} GIÁP`);
          if (targetData?.blocked > 0) sub.push(`ĐỠ ${targetData.blocked}`);
          addPopup(targetKey, `-${dmg} HP`, sub.join(' • ') || 'TUYỆT KỸ CHÍ MẠNG!', '#facc15', true);

          if (sideData.counterTaken > 0) {
            evolifeSfx.counter();
            addPopup(actorKey, `-${sideData.counterTaken} HP`, 'PHẢN ĐÒN GAI!', '#fb7185');
          }
          if (sideData.healed > 0) {
            evolifeSfx.heal();
            addPopup(actorKey, `+${sideData.healed} HP`, 'HẤP THỤ SINH LỰC', '#4ade80');
          }
          setSpecialBanner(null);
        }, delayMs + 1650);

        timers.push(tWindup, tRush, tImpact);
        delayMs += 2450;
      } else {
        // Đòn tấn công tiêu chuẩn / chiến thuật
        const tStrike = setTimeout(() => {
          const atkSlot = ctx.slots[actorKey];
          const defSlot = ctx.slots[targetKey];
          atkSlot.mode = 'attack';
          atkSlot.modeTime = 0;
          atkSlot.modeDuration = 1.1;

          const dir = defSlot.basePos.clone().sub(atkSlot.basePos).normalize();
          atkSlot.lungeOffset.copy(dir.multiplyScalar(3.4));
          evolifeSfx.attack(creatureId);

          const tHit = setTimeout(() => {
            ctx.camState.shake = 0.22;
            defSlot.mode = 'hit';
            defSlot.modeTime = 0;
            defSlot.modeDuration = 0.85;
            ctx.spawnSlashArcs(defSlot.basePos, actorKey === 'A' ? 0xff6b6b : 0x60a5fa);
            ctx.spawnParticles(defSlot.basePos, actorKey === 'A' ? 0xff6b6b : 0x38bdf8, 18, 6.0);

            const dmg = targetData?.damageTaken ?? sk.attackPower;
            const sub = [];
            if (sk.xuyenGiap > 0) sub.push(`XUYÊN ${sk.xuyenGiap} GIÁP`);
            if (targetData?.blocked > 0) sub.push(`CHẶN ${targetData.blocked}`);
            addPopup(targetKey, `-${dmg} HP`, sub.join(' • ') || sk.tenSkill, '#ffffff');

            if (sideData.counterTaken > 0) {
              evolifeSfx.counter();
              addPopup(actorKey, `-${sideData.counterTaken} HP`, 'PHẢN ĐÒN!', '#fb7185');
            }
          }, 340);
          timers.push(tHit);
        }, delayMs);

        timers.push(tStrike);
        delayMs += 1350;
      }
    };

    // Bên Phòng thủ dựng khiên trước -> bên Tấn công lao vào!
    if (battleResult.teamA?.action === 'DEFEND' && battleResult.teamB?.action === 'ATTACK') {
      scheduleSideAction('A', 'B', battleResult.teamA, battleResult.teamB);
      scheduleSideAction('B', 'A', battleResult.teamB, battleResult.teamA);
    } else {
      scheduleSideAction('A', 'B', battleResult.teamA, battleResult.teamB);
      scheduleSideAction('B', 'A', battleResult.teamB, battleResult.teamA);
    }

    const tResetCam = setTimeout(() => {
      setSpecialBanner(null);
      ctx.camState.blackout = 0;
      ctx.camState.targetPos.copy(CAM_VIEWS.stadium.pos);
      ctx.camState.targetLook.copy(CAM_VIEWS.stadium.look);
    }, delayMs + 450);
    timers.push(tResetCam);

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [battleResult]);

  // Kích hoạt Hoạt ảnh Ăn Mừng Chiến Thắng kiểu Jurassic Park Builder (kể cả khi đối phương bỏ cuộc!)
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    if (winnerTeam === 'A' || winnerTeam === 'B') {
      const loserKey = winnerTeam === 'A' ? 'B' : 'A';
      ctx.slots[winnerTeam].mode = 'victory';
      ctx.slots[winnerTeam].modeTime = 0;
      ctx.slots[loserKey].mode = 'defeated';
      ctx.slots[loserKey].modeTime = 0;

      const winView = winnerTeam === 'A' ? CAM_VIEWS.winA : CAM_VIEWS.winB;
      ctx.camState.blackout = 0;
      ctx.camState.targetPos.copy(winView.pos);
      ctx.camState.targetLook.copy(winView.look);

      const winCid =
        winnerTeam === 'A'
          ? creatureA?.creatureId || creatureA?.maDaiDien
          : creatureB?.creatureId || creatureB?.maDaiDien;
      evolifeSfx.victory(winCid);
      ctx.spawnShockwave(ctx.slots[winnerTeam].basePos, 0xfacc15, 5.5);
    } else {
      ctx.slots.A.mode = 'idle';
      ctx.slots.B.mode = 'idle';
      ctx.camState.targetPos.copy(CAM_VIEWS.stadium.pos);
      ctx.camState.targetLook.copy(CAM_VIEWS.stadium.look);
    }
  }, [winnerTeam, isForfeit, creatureA?.maDaiDien, creatureB?.maDaiDien]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-neonCyan/40 bg-[#070b14] shadow-[0_0_30px_rgba(0,245,255,0.18)]`}>
      <div ref={mountRef} className="w-full h-full" />

      {/* Băng rôn Tuyệt Kỹ MAXED SPECIAL phong cách Jurassic Park Builder */}
      {specialBanner && (
        <div className="absolute inset-x-0 top-3 z-20 flex justify-center px-4 pointer-events-none animate-bounce">
          <div
            className={`px-6 py-2.5 rounded-2xl border-2 backdrop-blur-md text-center shadow-[0_0_30px_rgba(250,204,21,0.75)] ${
              specialBanner.team === 'A'
                ? 'bg-gradient-to-r from-red-950/90 via-amber-700/90 to-red-950/90 border-yellow-300'
                : 'bg-gradient-to-r from-blue-950/90 via-cyan-600/90 to-blue-950/90 border-yellow-300'
            }`}
          >
            <div className="text-[10px] font-orbitron font-bold tracking-[0.25em] text-yellow-200 uppercase">
              ⚡ {specialBanner.bannerText} ⚡
            </div>
            <div className="font-orbitron font-black text-base md:text-xl text-white uppercase">
              {specialBanner.creatureName}: {specialBanner.skillName}
            </div>
          </div>
        </div>
      )}

      {/* Băng rôn Chiến Thắng / Đối Phương Bỏ Cuộc ngay trên Sân đấu 3D */}
      {winnerTeam && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-5 py-2 rounded-full bg-yellow-500/20 border border-yellow-400 backdrop-blur-md text-yellow-300 font-orbitron font-bold text-xs md:text-sm whitespace-nowrap shadow-lg">
          {isForfeit
            ? `🏳️ ĐỐI PHƯƠNG BỎ CUỘC — PHE ${winnerTeam} THẮNG TUYỆT ĐỐI!`
            : `🏆 HOẠT ẢNH CHIẾN THẮNG JURASSIC — PHE ${winnerTeam}!`}
        </div>
      )}

      {/* Nhãn định danh 2 góc sân đấu */}
      <div className="absolute bottom-2.5 left-3 z-10 px-3 py-1 rounded-lg bg-black/65 border border-rose-500/60 text-xs font-orbitron font-bold text-rose-300">
        🔴 PHE A: {creatureA?.bieuTuong || '🦖'} {creatureA?.tenDaiDien || 'Đang chọn...'}
      </div>
      <div className="absolute bottom-2.5 right-3 z-10 px-3 py-1 rounded-lg bg-black/65 border border-blue-500/60 text-xs font-orbitron font-bold text-blue-300">
        🔵 PHE B: {creatureB?.bieuTuong || '🦏'} {creatureB?.tenDaiDien || 'Đang chọn...'}
      </div>

      {/* Số sát thương / khiên / hồi máu bay lên */}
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
            <div className="px-2 py-0.5 rounded bg-black/75 text-[10px] font-orbitron font-bold text-white tracking-wider">
              {p.subtitle}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default LanBattleArena3D;
