// ============================================================================
// GlobeComponent.jsx — Bản Đồ Vũ Trụ & 13 Thiên Thể Low-Poly Chia Khu 3D
// Render trực tiếp toàn bộ 13 mô hình Thiên thể chia khu (.glb) từ Blender 5.2,
// đồng bộ tức thời với Mini-Map Radar Vũ Trụ ở cuối góc phải màn hình.
// ============================================================================

import React, { useState, useMemo, useRef, Suspense, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';
import { creaturesData } from '../data/creatures';
import { CELESTIAL_BODIES } from '../data/celestialBodies';

function SectorPlanetMesh({ body, hoveredZone, selectedZone, onHoverZone, onSelectZone, onDoubleClickZone }) {
  const groupRef = useRef();
  const { scene } = useGLTF(body.modelUrl);

  const zoneMeshes = useMemo(() => {
    const items = [];
    scene.traverse((child) => {
      if (child.isMesh) {
        items.push({
          name: child.name || child.parent?.name || 'Zone_Default',
          geometry: child.geometry,
          baseMaterial: child.material
        });
      }
    });
    return items;
  }, [scene]);

  useFrame((_, delta) => {
    if (groupRef.current && !hoveredZone) {
      groupRef.current.rotation.y += delta * 0.16;
    }
  });

  return (
    <group ref={groupRef}>
      {zoneMeshes.map((zm, idx) => {
        const isHovered = hoveredZone === zm.name;
        const isSelected = selectedZone === zm.name;
        const active = isHovered || isSelected;
        const popScale = isHovered ? 1.055 : isSelected ? 1.03 : 1.0;

        const baseColor = zm.baseMaterial?.color ? zm.baseMaterial.color.clone() : new THREE.Color('#38bdf8');
        const baseEmissive = zm.baseMaterial?.emissive ? zm.baseMaterial.emissive.clone() : new THREE.Color('#000000');

        return (
          <mesh
            key={`${body.id}-${zm.name}-${idx}`}
            geometry={zm.geometry}
            scale={[popScale, popScale, popScale]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverZone(zm.name);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'default';
              onHoverZone(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectZone(zm.name);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onDoubleClickZone(zm.name);
            }}
          >
            <meshStandardMaterial
              color={baseColor}
              roughness={zm.baseMaterial?.roughness ?? 0.65}
              metalness={zm.baseMaterial?.metalness ?? 0.12}
              emissive={active ? new THREE.Color(body.accent) : baseEmissive}
              emissiveIntensity={isHovered ? 0.55 : isSelected ? 0.32 : 0.85}
              flatShading={true}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}

const GlobeComponent = ({
  currentPeriod = 'Cambrian',
  selectedPlanetId = 'earth',
  onDeepZoom,
  onCreatureClick,
  unlockedVips
}) => {
  const [hoveredZone, setHoveredZone] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);

  const safeUnlockedVips = Array.isArray(unlockedVips) ? unlockedVips : [];
  const activeBody = useMemo(
    () => CELESTIAL_BODIES.find((b) => b.id === selectedPlanetId) || CELESTIAL_BODIES[0],
    [selectedPlanetId]
  );

  useEffect(() => {
    setSelectedZone(null);
    setHoveredZone(null);
  }, [selectedPlanetId]);

  const activeZoneKey = hoveredZone || selectedZone || Object.keys(activeBody.zones)[0];
  const activeZoneInfo = activeBody.zones[activeZoneKey] || Object.values(activeBody.zones)[0];

  const zoneEntities = useMemo(() => {
    const allEntities = creaturesData.flatMap((g) =>
      g.creatures.map((c) => ({ ...c, _period: g.period }))
    );

    if (activeBody.id === 'earth') {
      const periodGroup =
        creaturesData.find((g) => g.period === (currentPeriod === 'Cosmos' ? 'Cambrian' : currentPeriod)) ||
        creaturesData[1];
      const list = periodGroup ? periodGroup.creatures.map((c) => ({ ...c, _period: periodGroup.period })) : [];
      if (!selectedZone) return list;
      const allowedRegs = activeBody.zones[selectedZone]?.filterRegions;
      if (!allowedRegs) return list;
      const filtered = list.filter((c) => allowedRegs.includes(c.region));
      return filtered.length > 0 ? filtered : list;
    }

    const ids = activeZoneInfo?.filterIds || [activeBody.entityId];
    const matched = allEntities.filter((e) => ids.includes(e.id));
    const cosmosAll = allEntities.filter((e) => e._period === 'Cosmos');
    return matched.length > 0 ? matched : cosmosAll;
  }, [activeBody, currentPeriod, selectedZone, activeZoneInfo]);

  const handleLandOnZone = () => {
    if (activeBody.id !== 'earth') {
      const targetEntity = zoneEntities.find((e) => e.id === activeBody.entityId) || zoneEntities[0];
      if (targetEntity && onCreatureClick) {
        onCreatureClick(targetEntity);
        return;
      }
    }
    if (onDeepZoom) onDeepZoom();
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* 1. KHÔNG GIAN VŨ TRỤ 3D */}
      <Canvas camera={{ position: [0, 1.6, 6.2], fov: 45 }} dpr={[1, 1.75]}>
        <ambientLight intensity={0.68} />
        <directionalLight position={[8, 6, 6]} intensity={1.85} color="#ffffff" />
        <pointLight position={[-6, -4, -5]} intensity={0.75} color={activeBody.accent} />

        <Stars radius={90} depth={45} count={2200} factor={3.5} saturation={0.4} fade speed={0.6} />

        <Suspense
          fallback={
            <Html center>
              <div className="px-4 py-2 bg-sciDark/90 border border-neonCyan/50 rounded-xl text-neonCyan font-orbitron text-xs whitespace-nowrap animate-pulse">
                Đang nạp mô hình Blender 3D...
              </div>
            </Html>
          }
        >
          <SectorPlanetMesh
            body={activeBody}
            hoveredZone={hoveredZone}
            selectedZone={selectedZone}
            onHoverZone={setHoveredZone}
            onSelectZone={(z) => setSelectedZone((prev) => (prev === z ? null : z))}
            onDoubleClickZone={handleLandOnZone}
          />
        </Suspense>

        <OrbitControls
          enablePan={false}
          minDistance={3.4}
          maxDistance={10.5}
          rotateSpeed={0.65}
          zoomSpeed={0.9}
        />
      </Canvas>

      {/* 2. BẢNG THÔNG TIN KHU VỰC ĐANG CHỌN (BÊN TRÁI) */}
      <div className="absolute top-20 left-5 z-20 w-80 max-w-[88vw] bg-sciDark/88 backdrop-blur-xl border border-neonCyan/40 rounded-2xl p-4 shadow-[0_0_25px_rgba(0,245,255,0.15)] pointer-events-auto">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-700/60">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{activeBody.icon}</span>
            <div>
              <h2 className="font-orbitron font-bold text-sm text-white uppercase tracking-wide">
                {activeBody.name}
              </h2>
              <p className="font-exo text-[11px] text-neonCyan">{activeBody.subtitle}</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded bg-neonCyan/15 border border-neonCyan/40 text-[10px] font-orbitron text-neonCyan">
            BLENDER .GLB
          </span>
        </div>

        <div className="mt-3 p-3 rounded-xl bg-black/45 border border-neonPurple/35">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-orbitron uppercase tracking-wider text-neonPurple font-bold">
              {selectedZone ? '📌 Đã khóa khu vực' : '🎯 Rê / Click chọn Khu trên 3D'}
            </span>
            {selectedZone && (
              <button
                onClick={() => setSelectedZone(null)}
                className="text-[10px] text-gray-400 hover:text-white underline"
              >
                Bỏ lọc
              </button>
            )}
          </div>
          <h3 className="text-xs font-orbitron font-bold text-white mb-1">{activeZoneInfo?.title}</h3>
          <p className="text-xs font-exo text-gray-300 leading-relaxed">{activeZoneInfo?.desc}</p>
        </div>

        <div className="mt-3 flex flex-col gap-1">
          {Object.entries(activeBody.zones).map(([zKey, zInfo]) => {
            const isSel = selectedZone === zKey || hoveredZone === zKey;
            // Tên thật của khu: bỏ tiền tố "Khu N:" và phần ghi chú trong ngoặc ở cuối
            const zoneName = (zInfo?.title || zKey)
              .replace(/^Khu\s*\d+\s*:\s*/i, '')
              .replace(/\s*\([^)]*\)\s*$/, '');
            return (
              <button
                key={zKey}
                title={zInfo?.title}
                onClick={() => setSelectedZone((prev) => (prev === zKey ? null : zKey))}
                onMouseEnter={() => setHoveredZone(zKey)}
                onMouseLeave={() => setHoveredZone(null)}
                className={`w-full px-2.5 py-1 rounded-lg text-left text-sm font-exo border truncate transition-all ${
                  isSel
                    ? 'bg-neonCyan/15 border-neonCyan/70 text-white'
                    : 'bg-black/30 border-gray-700/70 text-gray-300 hover:border-gray-500 hover:text-white'
                }`}
              >
                {zoneName}
              </button>
            );
          })}
        </div>

        <button
          onClick={handleLandOnZone}
          className="mt-3.5 w-full py-2.5 bg-gradient-to-r from-neonCyan/25 to-neonPurple/25 hover:from-neonCyan hover:to-neonCyan border border-neonCyan text-neonCyan hover:text-sciDark font-orbitron font-bold text-sm rounded-xl transition-all shadow-[0_0_15px_rgba(0,245,255,0.25)]"
        >
          Khám phá khu này
        </button>
      </div>

      {/* 3. DANH SÁCH THỰC THỂ TRONG KHU VỰC (GÓC TRÊN PHẢI — NHƯỜNG GÓC DƯỚI PHẢI CHO MINI-MAP) */}
      {/* Màn hình hẹp (điện thoại) ẩn danh sách này để không đè lên bảng thông tin khu vực bên trái */}
      <div className="absolute top-20 right-4 z-20 w-64 max-h-[44vh] bg-sciDark/88 backdrop-blur-xl border border-neonPurple/40 rounded-2xl p-3 hidden md:flex flex-col shadow-[0_0_25px_rgba(167,139,250,0.15)] pointer-events-auto">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-700/60">
          <span className="font-orbitron font-bold text-[11px] text-neonPurple uppercase tracking-wider truncate">
            {activeBody.id === 'earth' ? `Sinh vật ${currentPeriod}` : 'Thiên thể liên quan'}
          </span>
          <span className="text-[10px] font-exo text-emerald-400 font-bold">100% 3D</span>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-1">
          {zoneEntities.map((item) => {
            const isLockedVip = item.isVip && !safeUnlockedVips.includes(item.id);
            return (
              <div
                key={`${item._period}-${item.id}`}
                onClick={() => {
                  if (isLockedVip) {
                    alert('🔒 Thực thể VIP này đang khóa! Hãy dùng điểm Quiz mở khóa trong Cửa Hàng (Store) nhé.');
                    return;
                  }
                  if (onCreatureClick) onCreatureClick(item);
                }}
                className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-all ${
                  isLockedVip
                    ? 'bg-black/40 border-gray-700/80 opacity-65 hover:border-yellow-500/50'
                    : item.isVip
                    ? 'bg-yellow-500/10 border-yellow-500/50 hover:bg-yellow-500/20'
                    : 'bg-black/45 border-gray-800 hover:border-neonCyan/70 hover:bg-neonCyan/10'
                }`}
              >
                <img
                  src={item.image_url}
                  alt={item.name_vn}
                  className="w-9 h-9 rounded-lg object-cover border border-gray-700 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-orbitron font-bold text-white truncate">
                    {isLockedVip ? '🔒 ' : item.isVip ? '⭐ ' : '🧊 '}
                    {item.name_vn}
                  </p>
                  <p className="text-[10px] font-exo text-neonCyan truncate">{item.name_en}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default GlobeComponent;
