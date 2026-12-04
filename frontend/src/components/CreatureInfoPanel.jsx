// ============================================================================
// CreatureInfoPanel.jsx — Panel Thông Tin Khoa Học Của Sinh Vật
// Hiển thị hồ sơ sinh học chi tiết (tên khoa học, kích thước, chế độ ăn,
// nơi tìm thấy hóa thạch, niên đại và mô tả chi tiết) ở cạnh trái màn hình.
// ============================================================================

import React, { useState } from 'react';
import { creaturesData } from '../data/creatures';

const CreatureInfoPanel = ({ period, selectedCreature, onStartQuiz }) => {
  const [isOpen, setIsOpen] = useState(false);

  // Tìm dữ liệu sinh vật theo kỷ địa chất hiện tại
  const periodData = creaturesData.find(d => d.period === period);
  const creatures = periodData ? periodData.creatures : [];
  const creature = creatures.find(c => c.id == selectedCreature);

  // Dữ liệu mặc định cho Easter Egg "Meat Cube" (Khối Thịt Nguyên Sơ)
  const meatCubeInfo = {
    name_en: 'Thịt Cục - Meat Cube',
    name_vn: 'Khối Thịt Nguyên Sơ',
    diet: '???',
    size: { length_m: '?', height_m: '?' },
    fossil_location: 'Khắp nơi',
    continent: 'Mọi lục địa',
    habitat: 'Ký sinh bất tử',
    period_mya: '???',
    description_long:
      'Một thực thể bí ẩn xuất hiện xuyên suốt mọi kỷ nguyên của Trái Đất. Không ai biết nó đến từ đâu, không ai biết nó muốn gì. Chỉ biết rằng nó luôn ở đó — lặng lẽ, đỏ au, và bất tử.\n\nCác nhà khoa học đã bỏ cuộc trong việc phân loại nó. Một số cho rằng đây là dạng sống nguyên thuỷ nhất vũ trụ, số khác tin nó chỉ là một khối thịt do lập trình viên tạo ra.'
  };

  const info = selectedCreature === 'meat_cube' ? meatCubeInfo : creature;
  if (!info) return null;

  // Bảng màu cho các loài vi khuẩn (ID 1-6) và Meat Cube
  const getBacteriaColor = (id) => {
    const colors = {
      1: '#00ff00',
      2: '#0000ff',
      3: '#00ffff',
      4: '#ffff00',
      5: '#800080',
      6: '#ffa500',
      777: '#ff0000',
      meat_cube: '#ff0000'
    };
    return colors[id] || '#ff0000';
  };

  const isBacteria = selectedCreature >= 1 && selectedCreature <= 6;
  const isSpecial = selectedCreature === 'meat_cube' || isBacteria;
  const specialColor = getBacteriaColor(selectedCreature);

  return (
    <div
      className={`absolute top-[155px] left-0 h-[75%] flex flex-row-reverse transition-transform duration-500 z-40 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Nút đóng/mở Panel bên trái */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="absolute -right-8 top-1/2 -translate-y-1/2 w-8 h-24 bg-neonPurple/20 backdrop-blur-md rounded-r-lg border-y border-r border-neonPurple/50 flex flex-col items-center justify-center cursor-pointer hover:bg-neonPurple/40 shadow-[0_0_15px_rgba(167,139,250,0.3)] transition-colors group"
        title={isOpen ? 'Đóng thông tin sinh vật' : 'Mở thông tin sinh vật'}
      >
        <span
          className="text-neonPurple font-bold tracking-widest transform group-hover:scale-110 transition-transform"
          style={{ writingMode: 'vertical-rl' }}
        >
          {isOpen ? '<<<' : '>>>'}
        </span>
      </div>

      {/* Khung nội dung chính */}
      <div className="w-80 md:w-96 bg-glassBg backdrop-blur-xl border-y border-r border-neonPurple/30 shadow-[5px_0_30px_rgba(0,0,0,0.6)] h-full flex flex-col overflow-hidden rounded-r-xl">
        {/* Header */}
        <div className="p-4 border-b border-neonPurple/30 bg-sciDark/80">
          <h2 className="text-neonPurple font-orbitron font-bold text-lg uppercase tracking-wider drop-shadow-[0_0_5px_rgba(167,139,250,0.8)]">
            Thông Tin Sinh Vật
          </h2>
          <p className="text-neonCyan font-orbitron text-sm mt-1 font-bold tracking-wide">
            {info.name_en}
          </p>
        </div>

        {/* Nội dung chi tiết */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4 bg-gradient-to-b from-transparent to-sciDark/50">
          {/* Hình đại diện */}
          <div
            className={`w-full aspect-square rounded-lg overflow-hidden bg-black/60 border-2 relative shadow-lg flex items-center justify-center ${
              isSpecial ? '' : 'border-neonPurple/30'
            }`}
            style={isSpecial ? { borderColor: specialColor, boxShadow: `0 0 20px ${specialColor}` } : {}}
          >
            {isSpecial ? (
              <div
                className="w-1/3 h-1/3 rounded-md animate-pulse flex items-center justify-center border-4 border-white/50"
                style={{ backgroundColor: specialColor, boxShadow: `0 0 50px ${specialColor}` }}
              >
                <span className="text-2xl font-bold text-white uppercase text-center leading-none tracking-tighter mix-blend-difference">
                  ? ? ?
                </span>
              </div>
            ) : (
              <img
                src={info.image_url}
                alt={info.name_en}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'https://via.placeholder.com/300/0a0a1f/00f5ff?text=No+Image';
                }}
              />
            )}
          </div>

          {/* Bảng thông số khoa học */}
          <div className="space-y-2 mt-4">
            <InfoRow label="Tên Khoa Học" value={info.name_en} color="text-neonCyan" />
            <InfoRow label="Tên Việt" value={info.name_vn} color="text-white" />
            <InfoRow label="Chế độ ăn" value={info.diet} color="text-orange-400" />
            <InfoRow label="Chiều dài" value={`${info.size?.length_m} m`} color="text-green-400" />
            <InfoRow label="Chiều cao" value={`${info.size?.height_m} m`} color="text-green-400" />
            <InfoRow label="Hoá thạch" value={info.fossil_location} color="text-yellow-400" />
            <InfoRow label="Lục địa" value={info.continent} color="text-blue-400" />
            <InfoRow label="Môi trường" value={info.habitat} color="text-emerald-400" />
            <InfoRow label="Niên đại" value={`${info.period_mya} triệu năm trước`} color="text-neonPurple" />
          </div>

          {/* Mô tả chi tiết */}
          {info.description_long && (
            <div className="mt-3 pt-3 border-t border-neonPurple/20">
              <h3 className="text-neonPurple font-orbitron text-xs uppercase tracking-wider mb-2 font-bold">
                Mô Tả Chi Tiết
              </h3>
              <div className="text-textSoft/90 text-sm font-exo leading-relaxed whitespace-pre-line">
                {info.description_long}
              </div>
            </div>
          )}

          {/* Nút Thử Thách Quiz Sinh Vật */}
          {onStartQuiz && !isSpecial && (
            <div className="mt-4 pt-3 border-t border-neonPurple/30">
              <button
                onClick={() => onStartQuiz(info)}
                className="w-full py-2.5 px-4 bg-neonPurple/20 hover:bg-neonPurple/40 border border-neonPurple text-neonPurple hover:text-white font-orbitron font-bold text-xs uppercase tracking-wider rounded-lg shadow-[0_0_15px_rgba(167,139,250,0.3)] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>🎯</span>
                <span>Thử Thách Quiz Loài Này</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const InfoRow = ({ label, value, color = 'text-white' }) => (
  <div className="flex items-start gap-2">
    <span className="text-gray-500 text-xs font-exo min-w-[85px] flex-shrink-0 uppercase tracking-wide">
      {label}
    </span>
    <span className={`${color} text-xs font-exo font-semibold`}>{value}</span>
  </div>
);

export default CreatureInfoPanel;
