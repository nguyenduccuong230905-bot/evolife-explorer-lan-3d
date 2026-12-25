// ============================================================================
// PlanetMiniMap.jsx — Mini-Map Radar Vũ Trụ Ở Cuối Góc Phải Màn Hình
// Giúp người dùng định vị trực quan trên Hệ Mặt Trời / Không gian sâu và bấm
// chuyển nhanh qua lại giữa toàn bộ 13 Hành tinh & Thiên thể từ bất kỳ màn hình nào!
// ============================================================================

import React, { useState } from 'react';
import { CELESTIAL_BODIES } from '../data/celestialBodies';

const PlanetMiniMap = ({
  selectedPlanetId = 'earth',
  onSelectPlanet,
  viewMode = 'globe'
}) => {
  // Mặc định thu gọn để radar không che panel sinh vật (mở bằng nút ở góc dưới phải)
  const [isExpanded, setIsExpanded] = useState(false);
  const [hoveredBody, setHoveredBody] = useState(null);

  const currentBody =
    CELESTIAL_BODIES.find((b) => b.id === selectedPlanetId) || CELESTIAL_BODIES[0];
  const displayBody = hoveredBody || currentBody;

  if (!isExpanded) {
    return (
      <button
        onClick={() => setIsExpanded(true)}
        className="fixed bottom-4 right-4 z-[55] flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-sciDark/92 backdrop-blur-xl border border-neonCyan/60 text-neonCyan hover:text-white hover:border-neonCyan shadow-[0_0_25px_rgba(0,245,255,0.3)] transition-all"
        title="Mở Mini-Map Vũ trụ chuyển hành tinh"
      >
        <span className="text-lg">{currentBody.icon}</span>
        <div className="text-left">
          <p className="font-orbitron font-bold text-[11px] uppercase leading-tight">
            MINI-MAP VŨ TRỤ
          </p>
          <p className="font-exo text-[10px] text-gray-300 leading-tight">
            Đang ở: {currentBody.shortName}
          </p>
        </div>
        <span className="text-xs ml-1">▲</span>
      </button>
    );
  }

  const radarSize = 188;
  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const scaleR = 0.72; // Quy đổi bán kính quỹ đạo vừa khung radar 188x188

  return (
    <div className="fixed bottom-4 right-4 z-[55] w-64 bg-sciDark/92 backdrop-blur-xl border border-neonCyan/50 rounded-2xl p-3 shadow-[0_0_30px_rgba(0,245,255,0.25)] select-none pointer-events-auto">
      {/* Header Mini-Map */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-700/70">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-neonCyan animate-ping" />
          <span className="font-orbitron font-bold text-[11px] text-neonCyan uppercase tracking-wider">
            RADAR ĐA HÀNH TINH
          </span>
        </div>
        <button
          onClick={() => setIsExpanded(false)}
          className="text-[10px] font-orbitron text-gray-400 hover:text-white px-1.5 py-0.5 rounded bg-black/40 border border-gray-700"
          title="Thu gọn Mini-Map"
        >
          Thu gọn ▼
        </button>
      </div>

      {/* Màn hình Radar Quỹ đạo Tròn */}
      <div
        className="relative mx-auto rounded-full bg-[radial-gradient(circle_at_center,rgba(0,245,255,0.12)_0%,rgba(6,8,24,0.95)_75%)] border border-neonCyan/30 overflow-hidden"
        style={{ width: radarSize, height: radarSize }}
      >
        {/* Các vòng quỹ đạo đồng tâm + trục tọa độ radar */}
        <svg width={radarSize} height={radarSize} className="absolute inset-0 pointer-events-none">
          {[24, 44, 64, 84].map((r) => (
            <circle
              key={r}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="rgba(0, 245, 255, 0.16)"
              strokeDasharray={r === 84 ? '3 3' : undefined}
              strokeWidth="1"
            />
          ))}
          <line x1={cx} y1={0} x2={cx} y2={radarSize} stroke="rgba(0,245,255,0.1)" strokeWidth="1" />
          <line x1={0} y1={cy} x2={radarSize} y2={cy} stroke="rgba(0,245,255,0.1)" strokeWidth="1" />
        </svg>

        {/* Kim quét Radar xoay nhẹ */}
        <div
          className="absolute inset-0 pointer-events-none animate-spin"
          style={{
            animationDuration: '9s',
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 300deg, rgba(0,245,255,0.18) 360deg)'
          }}
        />

        {/* 13 Nút Hành tinh / Thiên thể trên mặt Radar */}
        {CELESTIAL_BODIES.map((b) => {
          const rad = (b.orbitDeg * Math.PI) / 180;
          const rPx = b.orbitR * scaleR;
          const x = cx + Math.cos(rad) * rPx;
          const y = cy + Math.sin(rad) * rPx;
          const isActive = b.id === selectedPlanetId;

          return (
            <button
              key={b.id}
              onClick={() => onSelectPlanet && onSelectPlanet(b)}
              onMouseEnter={() => setHoveredBody(b)}
              onMouseLeave={() => setHoveredBody(null)}
              style={{
                left: `${x}px`,
                top: `${y}px`,
                borderColor: isActive ? '#ffffff' : b.accent,
                boxShadow: isActive ? `0 0 12px ${b.accent}` : 'none'
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center transition-transform ${
                isActive
                  ? 'w-7 h-7 bg-neonCyan/30 border-2 scale-115 z-20'
                  : 'w-5 h-5 bg-black/80 border hover:scale-125 z-10'
              }`}
              title={`Chuyển tới ${b.name}`}
            >
              <span className={isActive ? 'text-xs' : 'text-[10px]'}>{b.icon}</span>
            </button>
          );
        })}
      </div>

      {/* Thanh trạng thái Thiên thể đang trỏ tới */}
      <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-black/55 border border-gray-800 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-orbitron font-bold text-[11px] text-white truncate">
            {displayBody.icon} {displayBody.name}
          </p>
          <p className="font-exo text-[10px] text-neonCyan truncate">
            {viewMode === 'ground' ? 'Click thiên thể bất kỳ để bay đi!' : displayBody.subtitle}
          </p>
        </div>
      </div>

      {/* Dãy nút chọn nhanh dạng lưới thu gọn cho thao tác nhanh */}
      <div className="mt-2 flex items-center gap-1 overflow-x-auto custom-scrollbar pb-1">
        {CELESTIAL_BODIES.map((b) => {
          const active = b.id === selectedPlanetId;
          return (
            <button
              key={b.id}
              onClick={() => onSelectPlanet && onSelectPlanet(b)}
              className={`px-2 py-1 rounded-lg text-[10px] font-orbitron whitespace-nowrap border transition-all flex-shrink-0 ${
                active
                  ? 'bg-neonCyan/25 border-neonCyan text-white font-bold'
                  : 'bg-black/45 border-gray-800 text-gray-400 hover:text-white hover:border-gray-600'
              }`}
            >
              {b.icon} {b.shortName}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PlanetMiniMap;
