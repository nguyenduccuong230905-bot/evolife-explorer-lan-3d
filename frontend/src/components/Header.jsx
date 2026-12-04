// ============================================================================
// Header.jsx — Thanh điều hướng chính (Navigation Bar) của ứng dụng
// Nằm cố định phía trên màn hình, chứa: logo, slider thời gian, combobox
// chọn kỷ nguyên, ô tìm kiếm sinh vật, và các nút chức năng (Quiz, Store, 
// Inventory, ERD, Logout).
// ============================================================================

// === IMPORT THƯ VIỆN ===
// React: thư viện giao diện chính
// useState: tạo biến state cục bộ
// useEffect: chạy side-effect (VD: lắng nghe sự kiện click)
// useRef: tham chiếu DOM element mà không gây re-render
// useMemo: tối ưu hiệu suất, chỉ tính lại khi dependency thay đổi
import React, { useState, useEffect, useRef, useMemo } from 'react';

// Import dữ liệu sinh vật tĩnh — dùng cho tính năng tìm kiếm
import { creaturesData } from '../data/creatures';

// === DANH SÁCH 12 KỶ NGUYÊN ĐỊA CHẤT ===
// Mảng cố định chứa tên các kỷ nguyên theo thứ tự thời gian
// Dùng để render danh sách option trong combobox chọn kỷ
const PERIODS = [
  "Precambrian", "Cambrian", "Ordovician", "Silurian", "Devonian", 
  "Carboniferous", "Permian", "Triassic", "Jurassic", 
  "Cretaceous", "Paleogene", "Neogene", "Quaternary", "Cosmos"
];

// ============================================================================
// COMPONENT: Header
// ============================================================================
const Header = ({ 
  isZoomedIn, onLogout, currentPeriod, onPeriodChange, 
  onCreatureSearch, onOpenERD, onBackToGlobe, 
  onOpenQuiz, onOpenLanKahoot, onOpenStore, onOpenInventory, quizPoints
}) => {

  // === STATE: Mức tỷ lệ thời gian ===
  // scaleLevel: giá trị từ 1-5, điều khiển slider phân loại thời gian
  // 1=Liên đại, 2=Kỷ, 3=Kỳ (mặc định), 4=Thế, 5=Thời
  const [scaleLevel, setScaleLevel] = useState(3);

  // === STATE: Tìm kiếm sinh vật ===
  // searchQuery: chuỗi người dùng đang gõ trong ô tìm kiếm
  const [searchQuery, setSearchQuery] = useState('');
  // showSuggestions: có đang hiện dropdown gợi ý? (boolean)
  const [showSuggestions, setShowSuggestions] = useState(false);

  // === DANH SÁCH TẤT CẢ SINH VẬT (tính 1 lần duy nhất) ===
  // useMemo: chỉ tính lại khi dependency [] thay đổi (= không bao giờ tính lại)
  // Duyệt qua creaturesData (12 kỷ), gom tất cả sinh vật vào 1 mảng phẳng
  // Mỗi sinh vật được gắn thêm _period (tên kỷ) để biết thuộc kỷ nào
  const allCreatures = useMemo(() => {
    const list = [];
    creaturesData.forEach(pd => {        // pd = period data (1 kỷ nguyên)
      pd.creatures.forEach(c => {         // c = 1 sinh vật trong kỷ đó
        list.push({ ...c, _period: pd.period }); // Gắn thêm tên kỷ
      });
    });
    return list;
  }, []); // [] = chỉ chạy 1 lần khi component mount

  // === LỌC SINH VẬT THEO TỪ KHÓA TÌM KIẾM ===
  // useMemo: tính lại mỗi khi searchQuery hoặc allCreatures thay đổi
  const filteredCreatures = useMemo(() => {
    if (!searchQuery.trim()) return []; // Rỗng → không gợi ý
    const q = searchQuery.toLowerCase(); // Chuyển thành chữ thường để so sánh
    return allCreatures.filter(c => 
      // Tìm theo tên tiếng Anh HOẶC tên tiếng Việt (không phân biệt hoa/thường)
      c.name_en.toLowerCase().includes(q) || 
      c.name_vn.toLowerCase().includes(q)
    ).slice(0, 8); // Giới hạn tối đa 8 kết quả gợi ý
  }, [searchQuery, allCreatures]);

  // === HÀM XỬ LÝ CHỌN GỢI Ý ===
  // Khi người dùng click vào 1 sinh vật trong dropdown
  const handleSelectSuggestion = (creature) => {
    setSearchQuery('');           // Xóa ô tìm kiếm
    setShowSuggestions(false);    // Ẩn dropdown
    if (onCreatureSearch) {
      // Gọi callback → App.jsx chuyển sang kỷ tương ứng + zoom vào sinh vật
      onCreatureSearch(creature._period, creature.id);
    }
  };

  // === EFFECT: ĐÓNG DROPDOWN KHI CLICK RA NGOÀI ===
  // useEffect chạy 1 lần khi mount: thêm event listener click vào document
  // Khi click bất cứ đâu trên trang → ẩn dropdown gợi ý
  // return cleanup function: gỡ listener khi component unmount
  useEffect(() => {
    const handleClickOutside = () => setShowSuggestions(false);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // === DANH SÁCH MỐC THỜI GIAN (cho slider) ===
  // value: giá trị slider (1-5), label: nhãn hiển thị bên cạnh
  const scales = [
    { value: 1, label: 'Liên đại' },  // Eon
    { value: 2, label: 'Kỷ' },        // Era
    { value: 3, label: 'Kỳ' },        // Period (mặc định)
    { value: 4, label: 'Thế' },       // Epoch
    { value: 5, label: 'Thời' },      // Age
  ];

  // === GIAO DIỆN JSX ===
  return (
    // Container: cố định trên cùng (absolute top-0), full width, z-index cao
    <div className="absolute top-0 left-0 w-full z-50">

      {/* === THANH HEADER CHÍNH === */}
      {/* Nền kính mờ (glassmorphism), backdrop-blur, viền dưới cyan, shadow phát sáng */}
      <div className="relative bg-glassBg backdrop-blur-md w-full px-8 py-2.5 flex items-center justify-between border-b border-neonCyan/40 shadow-[0_5px_20px_rgba(0,245,255,0.15)]">
        
        {/* === PHẦN TRÁI: LOGO + NÚT QUAY LẠI === */}
        <div className="flex items-center gap-4 flex-shrink-0">
          {/* Logo "Evo EXPLORER" với gradient text cyan → xanh lá */}
          <div className="flex items-center gap-2 cursor-pointer">
            <span className="text-3xl font-orbitron font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-neonCyan to-green-400 drop-shadow-[0_0_10px_rgba(0,245,255,0.8)]">
              Evo
            </span>
            {/* Chữ "EXPLORER" ẩn trên mobile (hidden md:inline) */}
            <span className="text-sm text-textSoft font-exo tracking-widest hidden md:inline">
              EXPLORER
            </span>
          </div>

          {/* === NÚT "TÀU VŨ TRỤ" (quay lại Globe) === */}
          {/* Chỉ hiện khi đang zoom vào mặt đất (isZoomedIn = true) */}
          {/* Conditional rendering: isZoomedIn && (...) → nếu true thì render */}
          {isZoomedIn && (
            <button 
              onClick={onBackToGlobe}  // Gọi callback → App.jsx chuyển viewMode về 'globe'
              className="bg-sciDark/80 hover:bg-neonCyan/20 backdrop-blur border border-neonCyan/50 text-neonCyan px-4 py-1.5 rounded-lg font-orbitron text-xs sm:text-sm transition-all shadow-[0_0_15px_rgba(0,245,255,0.2)] animate-fade-in-rapid"
            >
              &#8592; TÀU VŨ TRỤ {/* ← ký tự mũi tên trái */}
            </button>
          )}
        </div>

        {/* === PHẦN GIỮA: SLIDER + COMBOBOX + SEARCH === */}
        <div className="flex-grow flex items-center justify-center gap-6 xl:gap-8 px-4">
          
          {/* === SLIDER TỶ LỆ THỜI GIAN === */}
          {/* Range input HTML5: kéo để chọn mức phân loại thời gian */}
          <div className="flex items-center gap-4 min-w-[200px] w-[30%]">
            <input 
              type="range"         // Input dạng thanh kéo
              min="1" max="5"      // Giá trị từ 1 đến 5
              step="1"             // Bước nhảy = 1
              value={scaleLevel}   // Giá trị hiện tại từ state
              onChange={(e) => setScaleLevel(parseInt(e.target.value))} // Cập nhật state khi kéo
              className="w-full h-2 bg-sciDark border border-gray-600 rounded-lg appearance-none cursor-pointer outline-none hover:border-neonCyan shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] transition-all"
              style={{ accentColor: '#00f5ff' }}  // Màu thanh kéo = cyan
            />
            {/* Hiển thị label tương ứng với giá trị slider */}
            {/* .find() tìm object có value trùng → lấy label */}
            <div className="text-xs font-exo text-neonPurple font-bold uppercase w-16 text-center">
              {scales.find(s => s.value === scaleLevel)?.label}
            </div>
          </div>

          {/* === COMBOBOX CHỌN KỶ NGUYÊN === */}
          {/* Dropdown select HTML5 — chỉ active khi scaleLevel === 3 (mức "Kỳ") */}
          <div className="relative min-w-[150px]">
            <select 
              className="w-full bg-sciDark border border-neonCyan/40 text-sm font-exo text-textSoft rounded-lg px-4 py-2 appearance-none focus:outline-none focus:border-neonCyan focus:shadow-[0_0_12px_rgba(0,245,255,0.4)] cursor-pointer hover:border-neonCyan hover:bg-glassBg transition-all"
              disabled={scaleLevel !== 3}  // Vô hiệu hóa khi không ở mức "Kỳ"
              value={currentPeriod}          // Giá trị đang chọn từ state
              onChange={(e) => onPeriodChange(e.target.value)} // Gọi callback đổi kỷ
            >
              {/* Nếu không ở mức "Kỳ" → hiện placeholder, ngược lại → hiện 12 kỷ */}
              {scaleLevel !== 3 ? (
                <option value="">-- Chọn --</option>
              ) : (
                // .map(): lặp qua mảng PERIODS, render 1 <option> cho mỗi kỷ
                PERIODS.map(period => (
                  <option key={period} value={period}>{period}</option>
                ))
              )}
            </select>
            {/* Icon mũi tên xuống tùy chỉnh (thay thế arrow mặc định của select) */}
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-neonCyan">
              <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
            </div>
          </div>

          {/* === Ô TÌM KIẾM SINH VẬT VỚI AUTOCOMPLETE === */}
          <div className="relative flex items-center max-w-[250px] w-full group">
            {/* Input tìm kiếm — controlled component */}
            <input 
              type="text" 
              placeholder="Tìm sinh vật..."
              value={searchQuery}                           // Giá trị từ state
              onChange={(e) => setSearchQuery(e.target.value)} // Cập nhật khi gõ
              onFocus={() => setShowSuggestions(true)}        // Focus → hiện dropdown
              className="w-full bg-sciDark/60 border border-neonCyan/30 rounded-l-lg py-2 pl-4 pr-10 text-sm font-exo text-textSoft focus:outline-none focus:border-neonCyan focus:bg-sciDark transition-all"
            />
            {/* Nút kính lúp — click → chọn kết quả đầu tiên */}
            <button 
              className="bg-neonCyan/20 hover:bg-neonCyan outline-none border border-neonCyan/80 text-neonCyan hover:text-sciDark rounded-r-lg px-4 py-2 transition-all shadow-[0_0_10px_rgba(0,245,255,0.2)]"
              onClick={() => {
                if (filteredCreatures.length > 0) {
                  handleSelectSuggestion(filteredCreatures[0]); // Chọn kết quả đầu tiên
                }
              }}
            >
              {/* Icon kính lúp SVG */}
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            {/* === DROPDOWN GỢI Ý KẾT QUẢ TÌM KIẾM === */}
            {/* Chỉ hiện khi: đang show + có query + có kết quả */}
            {showSuggestions && searchQuery.length > 0 && filteredCreatures.length > 0 && (
              <div className="absolute top-full left-0 w-full mt-1 bg-sciDark/95 backdrop-blur-xl border border-neonCyan/40 rounded-lg shadow-[0_10px_40px_rgba(0,0,0,0.8)] max-h-60 overflow-y-auto custom-scrollbar z-[60]">
                {/* Lặp qua danh sách sinh vật đã lọc */}
                {filteredCreatures.map(c => (
                  <div
                    key={`${c._period}-${c.id}`}  // Key duy nhất = kỷ + id
                    className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-neonCyan/10 border-b border-gray-800/50 last:border-b-0 transition-colors"
                    onClick={() => handleSelectSuggestion(c)}  // Click → chọn sinh vật
                  >
                    {/* Ảnh thumbnail sinh vật */}
                    <div className="w-8 h-8 rounded overflow-hidden flex-shrink-0 bg-black/60 border border-gray-700 flex items-center justify-center">
                      {c.image_url ? (
                        <img src={c.image_url} alt="" className="w-full h-full object-cover" onError={(e) => { e.target.style.display='none'; }} />
                      ) : (
                        <span className="text-xs">🔍</span>
                      )}
                    </div>
                    {/* Tên sinh vật (EN + VN) và kỷ nguyên */}
                    <div className="flex-1 overflow-hidden">
                      <p className="text-neonCyan text-xs font-orbitron font-bold truncate">{c.name_en}</p>
                      <p className="text-gray-500 text-[10px] font-exo truncate">{c.name_vn} · <span className="text-neonPurple">{c._period}</span></p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* === PHẦN PHẢI: CÁC NÚT CHỨC NĂNG === */}

        {/* NÚT ĐẤU TRƯỜNG KAHOOT MẠNG LAN — màu hồng tím phát sáng */}
        <div
          className="flex-shrink-0 cursor-pointer text-fuchsia-300 hover:text-white transition-colors px-3 py-1.5 rounded-md bg-fuchsia-500/15 hover:bg-fuchsia-500/30 border border-fuchsia-400/60 hover:border-fuchsia-300 mr-2 flex items-center justify-center font-orbitron font-bold text-xs sm:text-sm shadow-[0_0_12px_rgba(217,70,239,0.28)]"
          onClick={onOpenLanKahoot}
          title="Đấu trường Trắc nghiệm Mạng LAN (Kahoot TCP)"
        >
          📡 LAN KAHOOT
        </div>

        {/* NÚT QUIZ — màu xanh lá, mở modal quiz */}
        <div 
          className="flex-shrink-0 cursor-pointer text-green-400 hover:text-white transition-colors px-3 py-1.5 rounded-md hover:bg-green-400/20 border border-green-400/50 hover:border-green-400 mr-2 flex items-center justify-center font-orbitron font-bold text-sm shadow-[0_0_10px_rgba(74,222,128,0.2)]"
          onClick={onOpenQuiz}        // Gọi callback → App.jsx set isQuizOpen = true
          title="Trắc nghiệm Sinh vật"
        >
          QUIZ <span className="ml-1 text-xs">?</span>
        </div>

        {/* NÚT STORE — màu vàng, hiện icon giỏ hàng + số điểm */}
        <div 
          className="flex-shrink-0 cursor-pointer text-yellow-400 hover:text-white transition-colors px-3 py-1.5 rounded-md hover:bg-yellow-400/20 border border-yellow-400/50 hover:border-yellow-400 mr-2 flex items-center justify-center font-orbitron font-bold text-sm shadow-[0_0_10px_rgba(250,204,21,0.2)]"
          onClick={onOpenStore}       // Gọi callback → App.jsx set isStoreOpen = true
          title="Cửa hàng tiến hóa"
        >
          {/* Icon giỏ hàng SVG */}
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          {quizPoints}  {/* Hiển thị điểm Tiến Hóa hiện tại */}
        </div>

        {/* NÚT TÚI ĐỒ (INVENTORY) — màu cam */}
        <div 
          className="flex-shrink-0 cursor-pointer text-orange-400 hover:text-white transition-colors px-3 py-1.5 rounded-md hover:bg-orange-400/20 border border-orange-400/50 hover:border-orange-400 mr-2 flex items-center justify-center font-orbitron font-bold text-sm shadow-[0_0_10px_rgba(251,146,60,0.2)]"
          onClick={onOpenInventory}   // Gọi callback → App.jsx set isInventoryOpen = true
          title="Túi đồ (Inventory)"
        >
          {/* Icon hộp 3D SVG */}
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
          TÚI ĐỒ
        </div>

        {/* NÚT ERD — màu tím, chuyển sang trang sơ đồ cơ sở dữ liệu */}
        <div 
          className="flex-shrink-0 cursor-pointer text-neonPurple hover:text-white transition-colors p-2 rounded-full hover:bg-neonPurple/20 border border-transparent hover:border-neonPurple mr-1"
          onClick={onOpenERD}         // Gọi callback → App.jsx set viewMode = 'erd'
          title="Xem sơ đồ ERD"
        >
          {/* Icon bảng (table) SVG */}
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7C5 4 4 5 4 7z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 4v16M4 9h16M4 15h16" />
          </svg>
        </div>

        {/* NÚT ĐĂNG XUẤT — icon user, màu cyan */}
        <div 
          className="flex-shrink-0 cursor-pointer text-neonCyan hover:text-white transition-colors p-2 rounded-full hover:bg-neonCyan/20 border border-transparent hover:border-neonCyan"
          onClick={onLogout}          // Gọi callback → App.jsx xóa token, set isAuthenticated = false
          title="Đăng xuất"
        >
          {/* Icon người dùng SVG */}
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
      </div>
      
      {/* Vùng trống phía dưới thanh header — tạo khoảng cách với nội dung bên dưới */}
      <div className="w-full h-8 bg-transparent"></div>
    </div>
  );
};

// Export component để App.jsx import và sử dụng
export default Header;
