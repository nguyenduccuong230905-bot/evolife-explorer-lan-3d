// ============================================================================
// InventoryModal.jsx — Túi Đồ / Bộ Sưu Tập Sinh Vật VIP Đã Mở Khóa
// Hiển thị danh sách các sinh vật VIP người chơi đã mua từ Cửa Hàng Tiến Hóa.
// Cho phép click trực tiếp vào sinh vật trong Túi Đồ để bay tới xem mô hình 3D.
// ============================================================================

import React, { useMemo } from 'react';
import { creaturesData } from '../data/creatures';

const InventoryModal = ({ isOpen, onClose, unlockedVips = [], onSelectCreature }) => {
  const safeUnlockedVips = Array.isArray(unlockedVips) ? unlockedVips : [];

  // Lấy thông tin chi tiết của các sinh vật VIP đã mở khóa
  const ownedCreatures = useMemo(() => {
    const result = [];
    creaturesData.forEach(pd => {
      pd.creatures.forEach(c => {
        if (c.isVip && safeUnlockedVips.includes(c.id)) {
          result.push({
            ...c,
            period: pd.period
          });
        }
      });
    });
    return result;
  }, [safeUnlockedVips]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] backdrop-blur-md bg-black/80 flex items-center justify-center p-4">
      <div className="relative w-full max-w-3xl bg-sciDark/95 border border-neonCyan/50 shadow-[0_0_30px_rgba(0,245,255,0.2)] rounded-2xl p-6 max-h-[80vh] flex flex-col">
        {/* Nút đóng (X) */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-neonCyan hover:text-white transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Tiêu đề */}
        <h2 className="text-neonCyan font-orbitron font-bold text-2xl md:text-3xl mb-6 border-b border-neonCyan/30 pb-4 flex items-center gap-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
          TÚI ĐỒ — BỘ SƯU TẬP VIP ({ownedCreatures.length})
        </h2>

        {/* Danh sách Sinh vật VIP đã sở hữu */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
          {ownedCreatures.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {ownedCreatures.map((creature) => (
                <div
                  key={creature.id}
                  onClick={() => onSelectCreature && onSelectCreature(creature.period, creature.id)}
                  className="bg-black/50 border border-yellow-500/60 hover:border-neonCyan rounded-xl overflow-hidden cursor-pointer transition-all hover:scale-[1.02] shadow-[0_0_15px_rgba(234,179,8,0.2)] flex flex-col"
                >
                  <div className="aspect-video relative bg-black">
                    <img
                      src={creature.image_url}
                      alt={creature.name_vn}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 bg-yellow-500/90 text-black font-orbitron font-bold text-[10px] px-2 py-0.5 rounded">
                      VIP
                    </span>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-yellow-400 font-orbitron font-bold text-sm truncate">
                        {creature.name_vn}
                      </h4>
                      <p className="text-gray-400 font-exo text-xs truncate">
                        {creature.name_en} · Kỷ {creature.period}
                      </p>
                    </div>
                    <div className="mt-3 text-right">
                      <span className="text-neonCyan font-exo text-xs font-bold hover:underline">
                        Khám phá 3D →
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-400 font-exo italic p-8 text-center border border-dashed border-gray-700 rounded-xl">
              Bạn chưa mở khóa sinh vật VIP nào. Hãy tích lũy điểm từ Quiz và ghé Cửa Hàng Tiến Hóa nhé!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InventoryModal;
