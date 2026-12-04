// ======================================================================
// CreatureSidebar.jsx — Thanh bên phải hiển thị danh sách sinh vật
// Panel trượt từ bên phải màn hình, chứa danh sách các sinh vật
// trong kỷ nguyên hiện tại. Cho phép chọn sinh vật, điều chỉnh
// kích thước (scale) và lưu vào database.
// ======================================================================

// === IMPORT THƯ VIỆN ===
// React: thư viện gốc xây dựng UI
// useState: hook tạo state cục bộ (trạng thái mở/đóng, loading...)
// useEffect: hook chạy side-effect (cuộn tới sinh vật khi nhận lệnh tìm kiếm)
// useRef: hook tạo reference tới DOM element (tham chiếu tới container cuộn)
import React, { useState, useEffect, useRef } from 'react';

// Import dữ liệu sinh vật từ file data — chứa thông tin tất cả sinh vật theo kỷ
import { creaturesData } from '../data/creatures';
import { API_BASE } from '../config/api';

// === COMPONENT CHÍNH: CreatureSidebar ===
// Props nhận vào:
//   - period: kỷ nguyên hiện tại (vd: 'Cambri', 'Jura'...) để lọc sinh vật theo kỷ
//   - selectedCreature: ID sinh vật đang được chọn (highlight trong danh sách)
//   - onSelectCreature: hàm callback khi user click chọn 1 sinh vật
//   - forceOpenToCreature: ID sinh vật cần cuộn tới (từ thanh tìm kiếm)
//   - creatureScale: giá trị scale hiện tại của sinh vật đang chọn (vd: 1.0, 2.5)
//   - onScaleChange: hàm callback khi user thay đổi scale (trượt thanh kéo)
//   - unlockedVips: mảng ID các sinh vật VIP đã mở khóa (mua từ cửa hàng)
const CreatureSidebar = ({ period, selectedCreature, onSelectCreature, forceOpenToCreature, creatureScale, onScaleChange, unlockedVips }) => {
  
  // === STATE: TRẠNG THÁI MỞ/ĐÓNG SIDEBAR ===
  // isOpen: true = sidebar hiện ra từ bên phải, false = trượt ẩn đi
  // Mặc định mở (true) để user thấy danh sách ngay khi vào
  const [isOpen, setIsOpen] = useState(true);
  
  // === STATE: TRẠNG THÁI ĐANG LƯU (Loading) ===
  // isSaving: true = đang gửi request lưu scale lên server, hiển thị "Đang lưu..."
  const [isSaving, setIsSaving] = useState(false);
  
  // === REF: THAM CHIẾU ĐẾN CONTAINER CUỘN ===
  // useRef tạo một reference không thay đổi giữa các lần render
  // Dùng để cuộn tới sinh vật cụ thể bằng scrollIntoView()
  const scrollContainerRef = useRef(null);

  // === TRÍCH XUẤT DỮ LIỆU SINH VẬT THEO KỶ HIỆN TẠI ===
  // .find(): tìm đối tượng có period trùng với kỷ hiện tại
  const periodData = creaturesData.find(d => d.period === period);
  // Nếu tìm thấy → lấy mảng creatures, nếu không → mảng rỗng []
  const creatures = periodData ? periodData.creatures : [];

  // === DỮ LIỆU MẶC ĐỊNH: KHỐI THỊT NGUYÊN SƠ (Meat Cube) ===
  // Đây là sinh vật đặc biệt luôn hiển thị ở đầu danh sách,
  // bất kể kỷ nguyên nào — như một "Easter egg" trong game
  const meatCube = {
    id: 'meat_cube',           // ID duy nhất
    name_vn: 'Khối Thịt Nguyên Sơ', // Tên tiếng Việt
    name_en: 'Thịt Cục-Meat Cube',  // Tên tiếng Anh
    habitat: 'Ký sinh bất tử :D',   // Môi trường sống (humor)
    period_mya: '???',               // Niên đại — bí ẩn
  };

  // === LỌC SINH VẬT: ẨN VIP CHƯA MỞ KHÓA ===
  // Sinh vật VIP (isVip = true) chỉ hiển thị nếu ID nằm trong mảng unlockedVips
  // Sinh vật thường (isVip = false/undefined) luôn hiển thị
  const filteredCreatures = creatures.filter(c => !c.isVip || (unlockedVips && unlockedVips.includes(c.id)));
  
  // === DANH SÁCH CUỐI CÙNG ===
  // Đặt meatCube lên đầu, rồi nối tiếp các sinh vật đã lọc
  // Spread operator (...): trải mảng filteredCreatures thành các phần tử riêng lẻ
  const list = [meatCube, ...filteredCreatures];

  // === EFFECT: TỰ ĐỘNG CUỘN TỚI SINH VẬT KHI TÌM KIẾM ===
  // useEffect chạy mỗi khi forceOpenToCreature thay đổi (dependency array)
  // Khi user tìm kiếm sinh vật → component cha truyền ID vào prop forceOpenToCreature
  // → Effect này sẽ: 1) Mở sidebar, 2) Cuộn tới card sinh vật, 3) Highlight tạm thời
  useEffect(() => {
    // Chỉ thực hiện khi có giá trị forceOpenToCreature (không phải null/undefined)
    if (forceOpenToCreature) {
      setIsOpen(true); // Bước 1: Mở sidebar nếu đang đóng
      
      // Bước 2: Chờ 300ms để DOM render xong rồi mới cuộn
      // setTimeout cần thiết vì sidebar có animation trượt (duration-500)
      setTimeout(() => {
        // Tìm DOM element theo ID (mỗi card có id="creature-card-{id}")
        const el = document.getElementById(`creature-card-${forceOpenToCreature}`);
        // Kiểm tra cả element và container cuộn tồn tại
        if (el && scrollContainerRef.current) {
          // scrollIntoView: cuộn mượt (smooth) và đặt element ở giữa (center)
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          
          // Bước 3: Thêm hiệu ứng viền phát sáng tạm thời (flash highlight)
          // ring-2 ring-neonCyan: viền neon cyan
          el.classList.add('ring-2', 'ring-neonCyan', 'ring-offset-2', 'ring-offset-transparent');
          // Sau 2 giây → xóa highlight để trả lại trạng thái bình thường
          setTimeout(() => el.classList.remove('ring-2', 'ring-neonCyan', 'ring-offset-2', 'ring-offset-transparent'), 2000);
        }
      }, 300);
    }
  }, [forceOpenToCreature]); // Dependency: chỉ chạy lại khi forceOpenToCreature thay đổi

  // === HÀM LƯU SCALE VÀO DATABASE ===
  // Gửi HTTP PUT request tới backend API để lưu giá trị scale của sinh vật
  // async/await: xử lý bất đồng bộ (chờ server trả lời)
  const handleSaveScale = async () => {
    // Không cho lưu nếu chưa chọn sinh vật hoặc đang chọn meat_cube
    if (!selectedCreature || selectedCreature === 'meat_cube') return;
    
    setIsSaving(true); // Bật trạng thái loading → hiển thị "Đang lưu..."
    
    try {
      // === GỌI API: PUT /api/creatures/{id}/scale ===
      // Method: PUT (cập nhật dữ liệu có sẵn)
      // Body: JSON chứa giá trị scale mới
      // Headers: Content-Type cho server biết body là JSON
      const response = await fetch(`${API_BASE}/api/creatures/${selectedCreature}/scale`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scale: creatureScale }) // Chuyển object → chuỗi JSON
      });
      
      // Kiểm tra response: nếu status 200-299 → thành công
      if (response.ok) {
        alert('Đã lưu kích thước thành công!');
      } else {
        // Server trả lỗi (4xx, 5xx)
        alert('Lỗi lưu! Hãy đảm bảo backend đã khởi chạy API này.');
      }
    } catch (error) {
      // Lỗi mạng (server không chạy, mất kết nối...)
      console.error(error); // In lỗi chi tiết ra console để debug
      alert('Lỗi kết nối Backend!');
    }
    
    setIsSaving(false); // Tắt trạng thái loading dù thành công hay thất bại
  };

  // === HÀM LẤY MÀU CHO VI KHUẨN VÀ MEAT CUBE ===
  // Mỗi sinh vật vi khuẩn (id 1-6) có màu riêng biệt
  // Dùng cho viền, nền và hiệu ứng phát sáng (box-shadow)
  const getBacteriaColor = (id) => {
    switch (id) {
      case 1: return '#00ff00';       // Xanh lá — vi khuẩn 1
      case 2: return '#0000ff';       // Xanh dương — vi khuẩn 2
      case 3: return '#00ffff';       // Cyan — vi khuẩn 3
      case 4: return '#ffff00';       // Vàng — vi khuẩn 4
      case 5: return '#800080';       // Tím — vi khuẩn 5
      case 6: return '#ffa500';       // Cam — vi khuẩn 6
      case 'meat_cube': return '#ff0000'; // Đỏ — Khối Thịt
      default: return '#ff0000';      // Mặc định: đỏ
    }
  };

  // === HÀM LẤY CLASS CSS CHO VIỀN CARD ===
  // Phân loại sinh vật thành 3 nhóm với viền khác nhau:
  //   1. Vi khuẩn + Meat Cube: viền đỏ (đặc biệt, nguyên thủy)
  //   2. VIP: viền vàng (hiếm, mua bằng tiền)
  //   3. Thường: viền xanh cyan (mặc định)
  const getBorderClass = (c) => {
    // Nhóm 1: Meat Cube hoặc vi khuẩn (ID 1-6) → viền đỏ + shadow đỏ
    if (c.id === 'meat_cube' || (c.id >= 1 && c.id <= 6)) return 'border-2 border-red-500 shadow-[0_0_10px_rgba(255,0,0,0.5)]';
    // Nhóm 2: Sinh vật VIP → viền vàng + shadow vàng
    if (c.isVip) return 'border-2 border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]';
    // Nhóm 3: Sinh vật thường → viền xanh cyan + shadow cyan
    return 'border-2 border-[#00f5ff] shadow-[0_0_10px_rgba(0,245,255,0.4)]'; // Sinh vật thường viền xanh dương/bạc
  };

  // === GIAO DIỆN JSX ===
  return (
    // === CONTAINER CHÍNH CỦA SIDEBAR ===
    // absolute: định vị tuyệt đối trong parent container
    // top-[10%] right-0: nằm bên phải, cách top 10%
    // h-[80%]: chiếm 80% chiều cao parent
    // transition-transform duration-500: animation trượt 500ms
    // translate-x-0: hiện (vị trí gốc) | translate-x-full: ẩn (trượt hết sang phải)
    <div className={`absolute top-[9%] right-0 h-[56%] flex transition-transform duration-500 z-40 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
       
       {/* === NÚT TAB KÉO RÈM (Toggle Button) === */}
       {/* Nằm bên trái sidebar (-left-8), click để mở/đóng */}
       {/* Bo tròn góc trái (rounded-l-lg) vì nó nằm ở cạnh trái */}
       {/* backdrop-blur-md: hiệu ứng kính mờ */}
       <div 
         onClick={() => setIsOpen(!isOpen)} // Đảo trạng thái mở/đóng
         className="absolute -left-8 top-1/2 -translate-y-1/2 w-8 h-24 bg-neonCyan/20 backdrop-blur-md rounded-l-lg border-y border-l border-neonCyan/50 flex flex-col items-center justify-center cursor-pointer hover:bg-neonCyan/40 shadow-[0_0_15px_rgba(0,245,255,0.3)] transition-colors group"
         title={isOpen ? "Đóng danh sách sinh vật" : "Mở danh sách sinh vật"}
       >
          {/* Chữ mũi tên dọc: >>> khi mở (hướng đóng), <<< khi đóng (hướng mở) */}
          {/* writingMode: 'vertical-rl' → viết chữ theo chiều dọc từ phải sang trái */}
          {/* group-hover:scale-110: phóng to khi hover vào parent có class "group" */}
          <span className="text-neonCyan font-bold tracking-widest rotate-180 transform group-hover:scale-110 transition-transform" style={{ writingMode: 'vertical-rl' }}>
            {isOpen ? '>>>' : '<<<'}
          </span>
       </div>

       {/* === PANEL NỘI DUNG CHÍNH === */}
       {/* w-72 md:w-80: responsive — 288px mobile, 320px tablet+ */}
       {/* bg-glassBg backdrop-blur-xl: nền kính mờ cao cấp */}
       {/* flex flex-col: layout dọc (header → list → scale controls) */}
       {/* overflow-hidden: ẩn nội dung tràn ra ngoài */}
       <div className="w-72 md:w-80 bg-glassBg backdrop-blur-xl border-y border-l border-neonCyan/30 shadow-[-5px_0_30px_rgba(0,0,0,0.6)] h-full flex flex-col overflow-hidden rounded-l-xl">
          
          {/* === HEADER: TIÊU ĐỀ PANEL === */}
          {/* Hiển thị "Hồ Sơ Sinh Vật" và kỷ nguyên hiện tại */}
          <div className="p-4 border-b border-neonPurple/30 bg-sciDark/80">
             {/* Tiêu đề chính — font orbitron sci-fi */}
             {/* drop-shadow: hiệu ứng phát sáng tím */}
             <h2 className="text-neonPurple font-orbitron font-bold text-lg uppercase tracking-wider text-center drop-shadow-[0_0_5px_rgba(167,139,250,0.8)]">Hồ Sơ Sinh Vật</h2>
             {/* Phụ đề: tên kỷ nguyên hiện tại */}
             <p className="text-center text-xs text-textSoft/80 mt-1 font-exo uppercase tracking-wide">Kỷ {period}</p>
          </div>

          {/* === DANH SÁCH SINH VẬT (Scrollable List) === */}
          {/* ref={scrollContainerRef}: gắn reference để cuộn bằng JS */}
          {/* flex-1: chiếm toàn bộ không gian còn lại */}
          {/* overflow-y-auto: thanh cuộn dọc tự động xuất hiện khi nội dung dài */}
          {/* custom-scrollbar: class tùy chỉnh kiểu thanh cuộn (định nghĩa trong CSS global) */}
          <div ref={scrollContainerRef} className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3 bg-gradient-to-b from-transparent to-sciDark/50">
             
             {/* === DUYỆT VÀ RENDER TỪNG SINH VẬT === */}
             {/* .map(): lặp qua mảng list, mỗi phần tử (c) render thành 1 card */}
             {list.map(c => (
                // === CARD SINH VẬT ===
                // key={c.id}: React cần key duy nhất để tối ưu re-render
                // id=...: ID DOM dùng cho scrollIntoView khi tìm kiếm
                // onClick: chọn sinh vật này, thông báo cho component cha
                // className động: thay đổi style khi sinh vật được chọn (selected)
                //   - Được chọn: nền cyan nhạt, viền cyan, shadow phát sáng
                //   - Chưa chọn: nền tối, viền trong suốt, hover hiện viền cyan mờ
                <div 
                  key={c.id}
                  id={`creature-card-${c.id}`}
                  onClick={() => onSelectCreature(c.id)} // Gọi callback chọn sinh vật
                  className={`flex gap-3 p-2 rounded-lg cursor-pointer transition-all border ${selectedCreature === c.id ? 'bg-neonCyan/10 border-neonCyan shadow-[0_0_15px_rgba(0,245,255,0.2)]' : 'bg-sciDark/70 border-transparent hover:border-neonCyan/40 hover:bg-sciDark'}`}
                >
                   {/* === AVATAR VUÔNG (Hình ảnh sinh vật) === */}
                   {/* 72x72px, bo tròn nhẹ, viền màu theo loại sinh vật */}
                   {/* transform-gpu: dùng GPU để render mượt hơn (hardware acceleration) */}
                   <div className={`w-[72px] h-[72px] rounded-md overflow-hidden flex-shrink-0 bg-black/60 flex items-center justify-center relative transform-gpu ${getBorderClass(c)}`}>
                     {/* === CONDITIONAL RENDERING: Vi khuẩn vs Sinh vật thường === */}
                     {/* Vi khuẩn (ID 1-6) và Meat Cube: hiển thị hình vuông đơn giản với màu */}
                     {/* Sinh vật thường: hiển thị ảnh thực tế */}
                     {(c.id === 'meat_cube' || (c.id >= 1 && c.id <= 6)) ? (
                        // === AVATAR VI KHUẨN: ô vuông màu nhấp nháy ===
                        // animate-pulse: animation nhấp nháy (fade in/out)
                        // backgroundColor + boxShadow: màu riêng cho từng vi khuẩn
                        <div className="w-10 h-10 rounded-sm animate-pulse flex items-center justify-center border-2 border-white/50 transform-gpu" style={{ backgroundColor: getBacteriaColor(c.id), boxShadow: `0 0 15px ${getBacteriaColor(c.id)}` }}>
                           {/* Text "? ? ?" — biểu thị sinh vật bí ẩn */}
                           {/* mix-blend-difference: trộn màu text với background để luôn đọc được */}
                           <span className="text-[10px] font-bold text-white uppercase text-center leading-none tracking-tighter mix-blend-difference">? ? ?</span>
                        </div>
                     ) : (
                        // === AVATAR SINH VẬT THƯỜNG: ảnh + scanline overlay ===
                        // Fragment (<>...</>): nhóm nhiều element mà không tạo DOM node thừa
                        <>
                           {/* Ảnh sinh vật — lấy từ URL trong dữ liệu */}
                           {/* object-cover: cắt ảnh vừa khung, không méo */}
                           {/* onError: nếu ảnh lỗi → thay bằng placeholder */}
                           <img 
                             src={c.image_url} 
                             alt={c.name_en} 
                             className="w-full h-full object-cover relative z-10" 
                             onError={(e) => { 
                                e.target.onerror = null; // Xóa handler để tránh loop vô hạn nếu placeholder cũng lỗi
                                e.target.src = 'https://via.placeholder.com/150/0a0a1f/00f5ff?text=No+Data'; // Ảnh thay thế
                             }} 
                           />
                           {/* === LỚP SCANLINE CỔ ĐIỂN === */}
                           {/* Đè lên ảnh tạo hiệu ứng màn hình CRT cũ (sci-fi style) */}
                           {/* bg-[linear-gradient(...)]: gradient dạng sọc ngang + sọc dọc */}
                           {/* pointer-events-none: click xuyên qua lớp này (không cản tương tác) */}
                           <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] z-20 pointer-events-none"></div>
                        </>
                     )}
                   </div>
                   
                   {/* === THÔNG TIN TEXT (Bên phải avatar) === */}
                   {/* flex-1: chiếm hết không gian ngang còn lại */}
                   {/* overflow-hidden: ẩn text quá dài (kết hợp với truncate) */}
                   <div className="flex-1 flex flex-col justify-center py-0.5 overflow-hidden">
                      {/* Tên tiếng Anh — font sci-fi, cắt ngắn nếu quá dài */}
                      {/* truncate: text quá dài → hiện "..." ở cuối */}
                      {/* title={c.name_en}: tooltip hiện đầy đủ tên khi hover */}
                      <h4 className="text-neonCyan font-orbitron text-xs font-bold truncate tracking-wide" title={c.name_en}>{c.name_en}</h4>
                      {/* Tên tiếng Việt — chữ nghiêng (italic), màu xám nhạt */}
                      <p className="text-gray-400 text-[10px] font-exo italic truncate mt-0.5">{c.name_vn}</p>
                      
                      {/* Thông tin phụ: Kỷ nguyên và Loài/Habitat */}
                      {/* mt-auto: đẩy xuống cuối (sát đáy card) */}
                      <div className="mt-auto space-y-0.5">
                        {/* Kỷ nguyên — màu tím (neonPurple) */}
                        <p className="text-neonPurple/90 text-[10px] font-exo truncate font-semibold">
                          <span className="text-gray-500 font-normal">Kỷ:</span> {c.period_mya}
                        </p>
                        {/* Loài / Habitat — màu xanh lá */}
                        <p className="text-green-400/90 text-[10px] font-exo truncate font-semibold">
                          <span className="text-gray-500 font-normal">Loài:</span> {c.habitat}
                        </p>
                      </div>
                   </div>
                </div>
             ))}
           </div>

           {/* ============================================ */}
           {/* === THANH ĐIỀU CHỈNH KÍCH THƯỚC (Scale Controls) === */}
           {/* ============================================ */}
           {/* Conditional rendering: chỉ hiện khi có sinh vật được chọn */}
           {/* VÀ sinh vật đó KHÔNG phải meat_cube (meat_cube không có mô hình 3D để scale) */}
           {selectedCreature && selectedCreature !== 'meat_cube' && (
             <div className="p-3 border-t border-neonCyan/30 bg-sciDark/90">
               
               {/* Hàng 1: Label và giá trị scale hiện tại */}
               <div className="flex items-center justify-between mb-1">
                 <span className="text-xs font-exo text-neonCyan font-bold uppercase">Size (Scale)</span>
                 {/* .toFixed(1): hiển thị 1 số thập phân (vd: 2.0x, 3.5x) */}
                 <span className="text-xs font-orbitron text-white">{creatureScale.toFixed(1)}x</span>
               </div>
               
               {/* Hàng 2: Nút giảm + Thanh trượt + Nút tăng */}
               <div className="flex items-center gap-2">
                 {/* === NÚT GIẢM (-) === */}
                 {/* Math.max(0.5, ...): không cho giảm dưới 0.5 (giới hạn tối thiểu) */}
                 <button 
                   className="w-6 h-6 rounded bg-neonCyan/20 text-neonCyan hover:bg-neonCyan/40 flex items-center justify-center font-bold"
                   onClick={() => onScaleChange(selectedCreature, Math.max(0.5, creatureScale - 0.5))}
                 >
                   -
                 </button>
                 
                 {/* === THANH TRƯỢT (Range Input) === */}
                 {/* min/max/step: giá trị tối thiểu 0.5, tối đa 20, bước nhảy 0.5 */}
                 {/* value: giá trị hiện tại (controlled component — React quản lý value) */}
                 {/* onChange: cập nhật giá trị khi user kéo thanh trượt */}
                 {/* parseFloat: chuyển string → number vì e.target.value luôn là string */}
                 <input 
                   type="range" 
                   min="0.5" max="20" step="0.5" 
                   value={creatureScale}
                   onChange={(e) => onScaleChange(selectedCreature, parseFloat(e.target.value))}
                   className="flex-1 h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-neonCyan"
                 />
                 
                 {/* === NÚT TĂNG (+) === */}
                 {/* Math.min(20, ...): không cho tăng quá 20 (giới hạn tối đa) */}
                 <button 
                   className="w-6 h-6 rounded bg-neonCyan/20 text-neonCyan hover:bg-neonCyan/40 flex items-center justify-center font-bold"
                   onClick={() => onScaleChange(selectedCreature, Math.min(20, creatureScale + 0.5))}
                 >
                   +
                 </button>
               </div>
               
               {/* === NÚT LƯU VÀO DATABASE === */}
               {/* disabled={isSaving}: vô hiệu hóa khi đang gửi request (tránh click nhiều lần) */}
               {/* Text thay đổi theo trạng thái: "Đang lưu..." hoặc "Lưu vào Database" */}
               <button 
                 onClick={handleSaveScale} // Gọi hàm lưu scale (gửi PUT request)
                 disabled={isSaving} // Disable khi đang lưu
                 className="w-full mt-2 py-1.5 rounded bg-green-500/20 border border-green-500/50 text-green-400 hover:bg-green-500 hover:text-sciDark text-xs font-orbitron font-bold uppercase transition-colors"
               >
                 {/* Conditional text: hiển thị trạng thái loading */}
                 {isSaving ? 'Đang lưu...' : 'Lưu vào Database'}
               </button>
             </div>
           )}
        </div>
    </div>
  );
};

// === XUẤT COMPONENT ===
// export default cho phép import CreatureSidebar ở bất kỳ file nào khác
// Ví dụ: import CreatureSidebar from './CreatureSidebar';
export default CreatureSidebar;
