// ============================================================================
// StoreModal.jsx — Cửa Hàng Tiến Hóa
// Cho phép người chơi dùng Điểm Tích Lũy (từ Quiz) để mở khóa các Sinh vật VIP.
// Sau khi mở khóa, sinh vật VIP sẽ xuất hiện với viền Vàng Kim trên Địa cầu 3D
// và được thêm vào Túi đồ (Bộ sưu tập VIP).
// ============================================================================

import React, { useMemo, useState } from 'react';
import { creaturesData } from '../data/creatures';

const StoreModal = ({
  isOpen,
  onClose,
  quizPoints,
  setQuizPoints,
  unlockedVips,
  setUnlockedVips
}) => {
  const [unlockEffect, setUnlockEffect] = useState(null);
  const safeUnlockedVips = Array.isArray(unlockedVips) ? unlockedVips : [];

  // Lọc danh sách tất cả sinh vật VIP từ dữ liệu tĩnh (chỉ tính 1 lần)
  const vipCreatures = useMemo(() => {
    const vips = [];
    creaturesData.forEach(pd => {
      pd.creatures.forEach(c => {
        if (c.isVip) {
          vips.push({
            id: c.id,
            name: c.name_vn,
            name_en: c.name_en,
            period: pd.period,
            price: c.price || 500,
            img: c.image_url
          });
        }
      });
    });
    return vips;
  }, []);

  // Xử lý mua mở khóa sinh vật VIP
  const handleBuy = (vip) => {
    if (safeUnlockedVips.includes(vip.id)) return;

    if (quizPoints >= vip.price) {
      setQuizPoints(quizPoints - vip.price);
      setUnlockedVips([...safeUnlockedVips, vip.id]);

      // Hiển thị hiệu ứng mở khóa thành công trong 3.5 giây
      setUnlockEffect(vip);
      setTimeout(() => setUnlockEffect(null), 3500);
    } else {
      alert('Không đủ điểm tích lũy để mở khóa sinh vật này! Hãy chơi thêm Quiz nhé.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] backdrop-blur-md bg-black/80 flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl h-[80vh] bg-sciDark/95 border border-neonPurple/50 shadow-[0_0_30px_rgba(167,139,250,0.2)] rounded-2xl flex flex-col overflow-hidden animate-fade-in-up">
        {/* Nút đóng (X) */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-neonPurple hover:text-white transition-all z-10"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header: Tiêu đề + Điểm hiện có */}
        <div className="bg-gradient-to-r from-sciDark via-neonPurple/20 to-sciDark p-6 border-b border-neonPurple/30 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-neonPurple drop-shadow-[0_0_5px_rgba(167,139,250,0.8)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="text-neonPurple font-orbitron font-bold text-3xl drop-shadow-[0_0_5px_rgba(167,139,250,0.8)] tracking-widest uppercase">
              Cửa Hàng Tiến Hóa
            </span>
          </div>
          <div className="text-right pr-8">
            <p className="text-gray-400 text-sm font-exo uppercase tracking-wider">Điểm tích lũy</p>
            <p className="text-neonCyan font-orbitron font-bold text-3xl drop-shadow-[0_0_5px_rgba(0,245,255,0.5)]">
              {quizPoints}
            </p>
          </div>
        </div>

        {/* Danh sách Sinh vật VIP */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {vipCreatures.map((vip) => {
              const isUnlocked = safeUnlockedVips.includes(vip.id);
              const canAfford = quizPoints >= vip.price;

              return (
                <div
                  key={vip.id}
                  className={`relative group bg-black/40 border rounded-xl overflow-hidden transition-all duration-300 ${
                    isUnlocked
                      ? 'border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.4)]'
                      : 'border-gray-700 hover:border-neonPurple/50'
                  }`}
                >
                  {/* Hình ảnh sinh vật */}
                  <div className="aspect-video relative">
                    {/* Ảnh render từ model .glb (public/thumbs); chưa có ảnh thì dùng lại ảnh cũ */}
                    <img
                      src={`/thumbs/${vip.id}.png`}
                      alt={vip.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = vip.img;
                      }}
                      className={`w-full h-full object-contain scale-110 transition-all duration-500 ${
                        isUnlocked ? 'grayscale-0' : 'opacity-50 grayscale group-hover:grayscale-0'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                    <div className="absolute top-2 left-2 bg-yellow-500/20 border border-yellow-500 text-yellow-500 text-xs font-orbitron px-2 py-1 rounded">
                      VIP
                    </div>
                  </div>

                  {/* Thông tin & Nút mua */}
                  <div className="p-5">
                    <h3 className={`text-xl font-orbitron font-bold mb-1 ${isUnlocked ? 'text-yellow-400' : 'text-white'}`}>
                      {vip.name}
                    </h3>
                    <p className="text-gray-400 font-exo text-sm mb-4">Kỷ: {vip.period}</p>

                    <div className="flex items-center justify-between mt-auto">
                      {isUnlocked ? (
                        <>
                          <span className="text-gray-500 font-orbitron font-bold text-lg line-through">
                            {vip.price} ĐIỂM
                          </span>
                          <span className="px-4 py-2 bg-yellow-500/20 border border-yellow-500 text-yellow-500 font-exo rounded text-sm font-bold">
                            ĐÃ MỞ KHÓA
                          </span>
                        </>
                      ) : (
                        <>
                          <span className={`${canAfford ? 'text-neonCyan' : 'text-red-400'} font-orbitron font-bold text-lg`}>
                            {vip.price} ĐIỂM
                          </span>
                          <button
                            onClick={() => handleBuy(vip)}
                            className={`px-4 py-2 font-exo rounded transition-colors ${
                              canAfford
                                ? 'bg-neonPurple/20 border border-neonPurple text-neonPurple hover:bg-neonPurple hover:text-white cursor-pointer'
                                : 'bg-gray-800 border border-gray-600 text-gray-400 cursor-not-allowed'
                            }`}
                          >
                            MUA NGAY
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <p className="text-gray-400 font-exo italic text-sm">
              "Sinh vật VIP sau khi mở khóa sẽ được lưu vào Túi Đồ và xuất hiện trên Địa Cầu 3D với viền Vàng Kim rực rỡ!"
            </p>
          </div>
        </div>

        {/* Hiệu ứng mở khóa thành công */}
        {unlockEffect && (
          <div className="absolute inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center overflow-hidden">
            <h2 className="text-yellow-400 font-orbitron font-bold text-3xl md:text-4xl mb-6 drop-shadow-[0_0_20px_#eab308] animate-bounce z-10 text-center uppercase tracking-widest">
              MỞ KHÓA THÀNH CÔNG!
            </h2>
            <div className="w-52 h-52 relative z-10">
              <img
                src={unlockEffect.img}
                alt={unlockEffect.name}
                className="w-full h-full object-cover rounded-2xl border-4 border-yellow-500 shadow-[0_0_50px_rgba(234,179,8,0.8)]"
              />
            </div>
            <p className="text-white font-exo text-2xl mt-6 z-10 text-center px-4">
              Bạn đã sở hữu <span className="text-yellow-400 font-bold uppercase">{unlockEffect.name}</span> trong Túi Đồ!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StoreModal;
