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
// Kiểu chung cho các nút phụ trên header: viền mảnh, 1 màu nhấn cyan, không phát sáng
const NAV_BTN =
  'flex-shrink-0 cursor-pointer h-9 px-2.5 xl:px-3 flex items-center justify-center gap-1.5 rounded-lg border border-neonCyan/30 bg-transparent text-textSoft hover:text-white hover:border-neonCyan hover:bg-neonCyan/10 font-exo font-bold text-sm transition-colors';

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
      <div className="relative bg-glassBg backdrop-blur-md w-full px-3 sm:px-4 xl:px-6 py-2 flex items-center justify-between gap-2 border-b border-neonCyan/40">
        
        {/* === PHẦN TRÁI: LOGO + NÚT QUAY LẠI === */}
        <div className="flex items-center gap-2 xl:gap-3 flex-shrink-0">
          {/* Logo "Evo EXPLORER" với gradient text cyan → xanh lá */}
          <div className="flex items-center gap-2 cursor-pointer">
            <span className="text-2xl xl:text-3xl font-orbitron font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-neonCyan to-green-400">
              Evo
            </span>
            {/* Chữ "EXPLORER" chỉ hiện khi màn hình rộng từ 1440px, để header không bị cắt ở 1366 và 1280 */}
            <span className="text-sm text-textSoft font-exo tracking-widest hidden min-[1440px]:inline">
              EXPLORER
            </span>
          </div>

          {/* === NÚT "TÀU VŨ TRỤ" (quay lại Globe) === */}
          {/* Chỉ hiện khi đang zoom vào mặt đất (isZoomedIn = true) */}
          {/* Conditional rendering: isZoomedIn && (...) → nếu true thì render */}
          {isZoomedIn && (
            <button 
              onClick={onBackToGlobe}  // Gọi callback → App.jsx chuyển viewMode về 'globe'
              title="Tàu vũ trụ"
              className="h-9 px-3 flex items-center gap-1.5 rounded-lg border border-neonCyan/30 bg-transparent text-textSoft hover:text-white hover:border-neonCyan hover:bg-neonCyan/10 font-exo font-bold text-sm transition-colors animate-fade-in-rapid"
            >
              <span aria-hidden="true">&#8592;</span>
              <span className="hidden xl:inline">Tàu vũ trụ</span>
            </button>
          )}
        </div>

        {/* === PHẦN GIỮA: SLIDER + COMBOBOX + SEARCH === */}
        <div className="flex-grow min-w-0 flex items-center justify-center gap-3 px-1">
          
          {/* === SLIDER TỶ LỆ THỜI GIAN === */}
          {/* Range input HTML5: kéo để chọn mức phân loại thời gian */}
          <div className="hidden xl:flex items-center gap-2 w-44 flex-shrink-0">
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
            <div className="text-xs font-exo text-neonCyan font-bold w-14 text-center">
              {scales.find(s => s.value === scaleLevel)?.label}
            </div>
          </div>

          {/* === COMBOBOX CHỌN KỶ NGUYÊN === */}
          {/* Dropdown select HTML5 — chỉ active khi scaleLevel === 3 (mức "Kỳ") */}
          <div className="relative hidden sm:block w-32 xl:w-36 flex-shrink-0">
            <select 
              className="w-full bg-sciDark border border-neonCyan/40 text-sm font-exo text-textSoft rounded-lg pl-3 pr-8 py-2 appearance-none focus:outline-none focus:border-neonCyan focus:shadow-[0_0_12px_rgba(0,245,255,0.4)] cursor-pointer hover:border-neonCyan hover:bg-glassBg transition-all"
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
          <div className="relative hidden md:flex items-center w-40 xl:w-44 group">
            {/* Input tìm kiếm — controlled component */}
            <input 
              type="text" 
              placeholder="Tìm sinh vật..."
              value={searchQuery}                           // Giá trị từ state
              onChange={(e) => setSearchQuery(e.target.value)} // Cập nhật khi gõ
              onFocus={() => setShowSuggestions(true)}        // Focus → hiện dropdown
              className="w-full min-w-0 bg-sciDark/60 border border-neonCyan/30 rounded-l-lg py-2 pl-3 pr-2 text-sm font-exo text-textSoft focus:outline-none focus:border-neonCyan focus:bg-sciDark transition-all"
            />
            {/* Nút kính lúp — click → chọn kết quả đầu tiên */}
            <button 
              className="flex-shrink-0 bg-neonCyan/20 hover:bg-neonCyan outline-none border border-neonCyan/80 text-neonCyan hover:text-sciDark rounded-r-lg px-3 py-2 transition-all"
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
        {/* Cả 4 nút dùng chung 1 kiểu nút phụ viền mảnh, 1 màu nhấn cyan; chữ chỉ hiện từ 1280px, nhỏ hơn thì chỉ còn icon */}
        <div className="flex items-center gap-1.5 xl:gap-2 flex-shrink-0">
          {/* NÚT ĐẤU TRƯỜNG (LAN) */}
          <div
            className={NAV_BTN}
            onClick={onOpenLanKahoot}
            title="Đấu trường Trắc nghiệm Mạng LAN (Kahoot TCP)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="9" cy="8" r="3.5" />
              <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
              <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20c0-2.9-1.7-5-4.3-5.8" />
            </svg>
            <span className="hidden xl:inline">Đấu trường</span>
          </div>

          {/* NÚT QUIZ — mở modal quiz */}
          <div
            className={NAV_BTN}
            onClick={onOpenQuiz}        // Gọi callback → App.jsx set isQuizOpen = true
            title="Trắc nghiệm Sinh vật"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.6-2.8 2.6M12 17h.01" />
            </svg>
            <span className="hidden xl:inline">Quiz</span>
          </div>

          {/* NÚT CỬA HÀNG — icon giỏ hàng + số điểm (luôn hiện số điểm) */}
          <div
            className={NAV_BTN}
            onClick={onOpenStore}       // Gọi callback → App.jsx set isStoreOpen = true
            title="Cửa hàng tiến hóa"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="tabular-nums">{quizPoints}</span>  {/* Hiển thị điểm Tiến Hóa hiện tại */}
          </div>

          {/* NÚT TÚI ĐỒ (INVENTORY) */}
          <div
            className={NAV_BTN}
            onClick={onOpenInventory}   // Gọi callback → App.jsx set isInventoryOpen = true
            title="Túi đồ (Inventory)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <span className="hidden xl:inline">Túi đồ</span>
          </div>
        </div>

        {/* NÚT ERD — màu tím, chuyển sang trang sơ đồ cơ sở dữ liệu */}
        <div 
          className="hidden sm:block flex-shrink-0 cursor-pointer text-textSoft hover:text-white transition-colors p-1.5 rounded-full hover:bg-neonCyan/10 border border-transparent hover:border-neonCyan/60"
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
          className="flex-shrink-0 cursor-pointer text-textSoft hover:text-white transition-colors p-1.5 rounded-full hover:bg-neonCyan/10 border border-transparent hover:border-neonCyan/60"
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
