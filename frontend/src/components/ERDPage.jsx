// ============================================================================
// ERDPage.jsx — Trang hiển thị Sơ đồ Thực thể - Quan hệ (Entity Relationship Diagram)
// Hiển thị trực quan cấu trúc database của ứng dụng EvoLife Explorer.
// Hỗ trợ: zoom (cuộn chuột), pan (kéo chuột), hiển thị các bảng và quan hệ.
// ============================================================================

// === IMPORT THƯ VIỆN ===
// useState: tạo state cục bộ (zoom, vị trí pan, trạng thái kéo)
// useRef: tham chiếu DOM element (container div) — dùng để gắn event listener
// useCallback: ghi nhớ hàm (tránh tạo lại mỗi render) — tối ưu hiệu suất
// useEffect: chạy side-effect khi mount (gắn wheel event)
import React, { useState, useRef, useCallback, useEffect } from 'react';

// ============================================================================
// === DỮ LIỆU CÁC BẢNG TRONG DATABASE ===
// Mảng chứa định nghĩa 7 bảng, mỗi bảng có:
//   id: tên bảng (dùng để nối quan hệ)
//   label: tên hiển thị tiếng Việt
//   color: màu viền bảng
//   headerBg: màu nền tiêu đề
//   x, y: vị trí trên canvas (tọa độ pixel)
//   fields: mảng các cột (name, type, key: PK/FK/rỗng)
// ============================================================================
const tables = [
  {
    // Bảng NGƯỜI DÙNG — lưu thông tin tài khoản
    id: 'users', label: 'NGƯỜI DÙNG', color: '#4a90d9', headerBg: '#b3d4fc',
    x: 50, y: 50, // Vị trí: góc trên trái
    fields: [
      { name: 'Id', type: 'INT', key: 'PK' },                    // Khóa chính — tự tăng
      { name: 'tenDangNhap', type: 'VARCHAR(50)', key: '' },       // Tên đăng nhập (unique)
      { name: 'email', type: 'VARCHAR(100)', key: '' },             // Địa chỉ email (unique)
      { name: 'matKhauHash', type: 'VARCHAR(255)', key: '' },       // Mật khẩu đã hash bằng bcrypt
      { name: 'vaiTro', type: "ENUM('user','admin')", key: '' },    // Quyền: user hoặc admin
      { name: 'ngayTao', type: 'TIMESTAMP', key: '' },              // Thời điểm tạo tài khoản
    ]
  },
  {
    // Bảng KỶ ĐỊA CHẤT — 12 kỷ nguyên (Cambrian → Quaternary)
    id: 'geological_periods', label: 'KỶ ĐỊA CHẤT', color: '#e06090', headerBg: '#f8b0c8',
    x: 380, y: 50, // Vị trí: giữa trên
    fields: [
      { name: 'MaKy', type: 'INT', key: 'PK' },                   // Khóa chính
      { name: 'tenKy', type: 'VARCHAR(50)', key: '' },              // Tên kỷ (VD: "Jurassic")
      { name: 'lienDai', type: 'VARCHAR(50)', key: '' },            // Liên đại (VD: "Mesozoic")
      { name: 'batDau_mya', type: 'DECIMAL(10,2)', key: '' },      // Bắt đầu (triệu năm trước)
      { name: 'ketThuc_mya', type: 'DECIMAL(10,2)', key: '' },     // Kết thúc (triệu năm trước)
      { name: 'moiTruong', type: 'TEXT', key: '' },                 // Mô tả môi trường
      { name: 'banDoCoTexture', type: 'VARCHAR(255)', key: '' },    // Đường dẫn ảnh bản đồ cổ
    ]
  },
  {
    // Bảng SINH VẬT — thông tin 18+ sinh vật tiền sử
    id: 'creatures', label: 'SINH VẬT', color: '#e0a030', headerBg: '#fce0a0',
    x: 380, y: 320, // Vị trí: giữa dưới
    fields: [
      { name: 'MaSinhVat', type: 'INT', key: 'PK' },               // Khóa chính
      { name: 'tenViet', type: 'VARCHAR(100)', key: '' },           // Tên tiếng Việt
      { name: 'tenKhoaHoc', type: 'VARCHAR(100)', key: '' },        // Tên khoa học (Latin)
      { name: 'cheDoAn', type: 'VARCHAR(50)', key: '' },            // Chế độ ăn (ăn thịt/cỏ/tạp)
      { name: 'chieuDai_m', type: 'DECIMAL(6,2)', key: '' },       // Chiều dài (mét)
      { name: 'chieuCao_m', type: 'DECIMAL(6,2)', key: '' },       // Chiều cao (mét)
      { name: 'moiTruongSong', type: 'VARCHAR(50)', key: '' },     // Môi trường sống
      { name: 'moTaChiTiet', type: 'TEXT', key: '' },               // Mô tả chi tiết
      { name: 'anhDaiDien', type: 'VARCHAR(255)', key: '' },        // Đường dẫn ảnh đại diện
      { name: 'MaKy', type: 'INT', key: 'FK' },                    // FK → geological_periods (thuộc kỷ nào)
      { name: 'MaThienThe', type: 'INT', key: 'FK' },               // FK → celestial_bodies (thuộc hành tinh nào)
    ]
  },
  {
    // Bảng MÔ HÌNH 3D — thông tin file model .glb và vị trí hiển thị
    id: 'creature_models', label: 'MÔ HÌNH 3D', color: '#50a060', headerBg: '#b0e8b8',
    x: 740, y: 50, // Vị trí: phải trên
    fields: [
      { name: 'MaMoHinh', type: 'INT', key: 'PK' },               // Khóa chính
      { name: 'duongDanModel', type: 'VARCHAR(255)', key: '' },     // Đường dẫn file .glb
      { name: 'tiLe', type: 'FLOAT', key: '' },                    // Tỷ lệ hiển thị (scale)
      { name: 'viTri_x', type: 'FLOAT', key: '' },                 // Tọa độ X trong scene 3D
      { name: 'viTri_y', type: 'FLOAT', key: '' },                 // Tọa độ Y
      { name: 'viTri_z', type: 'FLOAT', key: '' },                 // Tọa độ Z
      { name: 'animDiBo', type: 'VARCHAR(100)', key: '' },          // Tên animation đi bộ
      { name: 'animGam', type: 'VARCHAR(100)', key: '' },           // Tên animation gầm
      { name: 'MaSinhVat', type: 'INT', key: 'FK' },               // FK → creatures (thuộc sinh vật nào)
    ]
  },
  {
    // Bảng ÂM THANH SINH VẬT — file audio cho mỗi sinh vật
    id: 'creature_sounds', label: 'ÂM THANH SINH VẬT', color: '#50a060', headerBg: '#b0e8b8',
    x: 740, y: 340, // Vị trí: phải dưới
    fields: [
      { name: 'MaAmThanh', type: 'INT', key: 'PK' },
      { name: 'loaiAmThanh', type: "ENUM('gam','buocChan'...)", key: '' }, // Loại: tiếng gầm, bước chân...
      { name: 'duongDanFile', type: 'VARCHAR(255)', key: '' },      // Đường dẫn file .mp3/.ogg
      { name: 'amLuong', type: 'FLOAT', key: '' },                 // Âm lượng (0.0 → 1.0)
      { name: 'lapLai', type: 'BOOLEAN', key: '' },                // Có lặp lại không?
      { name: 'MaSinhVat', type: 'INT', key: 'FK' },               // FK → creatures
    ]
  },
  {
    // Bảng YÊU THÍCH — user đánh dấu sinh vật yêu thích (bảng trung gian N-N)
    id: 'user_favorites', label: 'YÊU THÍCH', color: '#20a0c0', headerBg: '#a0e0f0',
    x: 50, y: 290,
    fields: [
      { name: 'MaYeuThich', type: 'INT', key: 'PK' },
      { name: 'ngayThem', type: 'TIMESTAMP', key: '' },             // Ngày thêm vào yêu thích
      { name: 'Id', type: 'INT', key: 'FK' },                      // FK → users (ai yêu thích)
      { name: 'MaSinhVat', type: 'INT', key: 'FK' },               // FK → creatures (yêu thích con nào)
    ]
  },
  {
    // Bảng LỊCH SỬ TÌM KIẾM — ghi lại user tìm kiếm sinh vật nào
    id: 'user_search_history', label: 'LỊCH SỬ TÌM KIẾM', color: '#9070d0', headerBg: '#d0c0f0',
    x: 50, y: 600,
    fields: [
      { name: 'MaTimKiem', type: 'INT', key: 'PK' },
      { name: 'tuKhoaTimKiem', type: 'VARCHAR(200)', key: '' },     // Từ khóa đã tìm
      { name: 'thoiGianTim', type: 'TIMESTAMP', key: '' },          // Thời điểm tìm
      { name: 'Id', type: 'INT', key: 'FK' },                      // FK → users
      { name: 'MaSinhVat', type: 'INT', key: 'FK' },               // FK → creatures
    ]
  },
  {
    // Bảng THIÊN THỂ VŨ TRỤ — mở rộng hành tinh, ngôi sao, hố đen, thiên thạch, mặt trăng
    id: 'celestial_bodies', label: 'THIÊN THỂ VŨ TRỤ', color: '#3b82f6', headerBg: '#bfdbfe',
    x: 380, y: 680,
    fields: [
      { name: 'MaThienThe', type: 'INT', key: 'PK' },               // Khóa chính
      { name: 'tenThienThe', type: 'VARCHAR(100)', key: '' },       // Tên hành tinh/ngôi sao/hố đen...
      { name: 'loaiThienThe', type: "ENUM('hanhTinh','sao','hoDen'...)", key: '' }, // Phân loại thiên thể
      { name: 'banKinh_km', type: 'DECIMAL(12,2)', key: '' },       // Bán kính (km)
      { name: 'khoiLuong_kg', type: 'VARCHAR(50)', key: '' },       // Khối lượng khoa học
      { name: 'nhietDoBeMat_C', type: 'INT', key: '' },             // Nhiệt độ bề mặt (°C)
      { name: 'khoangCach_ly', type: 'DECIMAL(12,4)', key: '' },    // Khoảng cách (năm ánh sáng)
      { name: 'mucChiTiet_LOD', type: 'TINYINT', key: '' },         // Mức tối ưu lưới 3D chống lag
      { name: 'textureNen_Url', type: 'VARCHAR(255)', key: '' },    // Texture nén chuẩn GPU
      { name: 'MaThienTheCha', type: 'INT', key: 'FK' },            // FK → celestial_bodies (Thiên thể chủ/quỹ đạo)
    ]
  },
  {
    // Bảng CÂU HỎI QUIZ — ngân hàng câu hỏi (tối ưu Index cho hàng ngàn câu hỏi)
    id: 'quiz_questions', label: 'CÂU HỎI QUIZ', color: '#d97706', headerBg: '#fde68a',
    x: 740, y: 580,
    fields: [
      { name: 'MaCauHoi', type: 'INT', key: 'PK' },                 // Khóa chính (Indexed)
      { name: 'noiDungCauHoi', type: 'TEXT', key: '' },             // Nội dung câu hỏi
      { name: 'doKho', type: "ENUM('easy','medium','hard')", key: '' }, // Độ khó (Indexed)
      { name: 'dapAnDung', type: 'CHAR(1)', key: '' },              // Đáp án đúng (A/B/C/D)
      { name: 'thoiGianGioiHan_s', type: 'INT', key: '' },          // Thời gian trả lời (giây)
      { name: 'diemCoBan', type: 'INT', key: '' },                  // Điểm thưởng gốc
      { name: 'hinhAnhMinhHoa', type: 'VARCHAR(255)', key: '' },    // Ảnh minh họa câu hỏi
      { name: 'amThanhCauHoi', type: 'VARCHAR(255)', key: '' },     // File âm thanh đính kèm
      { name: 'MaSinhVat', type: 'INT', key: 'FK' },                // FK → creatures
      { name: 'MaThienThe', type: 'INT', key: 'FK' },               // FK → celestial_bodies
    ]
  },
  {
    // Bảng PHÒNG CHƠI LAN (TCP) — Host tạo phòng Kahoot qua mạng nội bộ Wi-Fi/LAN
    id: 'lan_rooms', label: 'PHÒNG CHƠI LAN (TCP)', color: '#0d9488', headerBg: '#99f6e4',
    x: 1100, y: 50,
    fields: [
      { name: 'MaPhong', type: 'INT', key: 'PK' },                  // Khóa chính
      { name: 'maPin', type: 'CHAR(6)', key: '' },                  // Mã PIN 4-6 số vào phòng
      { name: 'tenPhong', type: 'VARCHAR(100)', key: '' },          // Tên phòng thi đấu
      { name: 'diaChiIP_Host', type: 'VARCHAR(45)', key: '' },      // IP máy chủ Giáo viên/Host
      { name: 'congTCP', type: 'INT', key: '' },                    // Cổng kết nối TCP Socket
      { name: 'trangThai', type: "ENUM('waiting','playing','ended')", key: '' }, // Trạng thái phòng
      { name: 'soCauHoi', type: 'INT', key: '' },                   // Tổng số câu hỏi trong trận
      { name: 'ngayTao', type: 'TIMESTAMP', key: '' },              // Thời gian mở phòng
      { name: 'HostId', type: 'INT', key: 'FK' },                   // FK → users (Host tạo phòng)
    ]
  },
  {
    // Bảng NGƯỜI CHƠI & RANKING — học sinh tham gia phòng qua PIN và xếp hạng real-time
    id: 'room_participants', label: 'NGƯỜI CHƠI & RANKING', color: '#db2777', headerBg: '#fbcfe8',
    x: 1100, y: 360,
    fields: [
      { name: 'MaThamGia', type: 'INT', key: 'PK' },                // Khóa chính
      { name: 'bietDanh', type: 'VARCHAR(50)', key: '' },           // Tên hiển thị trong phòng
      { name: 'thietBiKetNoi', type: 'VARCHAR(100)', key: '' },     // Điện thoại / Laptop Client
      { name: 'tongDiem', type: 'INT', key: '' },                   // Tổng điểm tích lũy real-time
      { name: 'soCauDung', type: 'INT', key: '' },                  // Tổng số câu trả lời đúng
      { name: 'chuoiDung_Streak', type: 'INT', key: '' },           // Chuỗi trả lời đúng liên tiếp
      { name: 'thuHang_Rank', type: 'INT', key: '' },               // Thứ hạng Ranking hiện tại
      { name: 'MaPhong', type: 'INT', key: 'FK' },                  // FK → lan_rooms
    ]
  },
  {
    // Bảng LỊCH SỬ TRẢ LỜI TCP — chấm điểm theo tốc độ phản hồi (ms) + độ chính xác
    id: 'participant_answers', label: 'LỊCH SỬ TRẢ LỜI TCP', color: '#6366f1', headerBg: '#c7d2fe',
    x: 1100, y: 650,
    fields: [
      { name: 'MaTraLoi', type: 'INT', key: 'PK' },                 // Khóa chính
      { name: 'dapAnChon', type: 'CHAR(1)', key: '' },              // Đáp án chọn (A/B/C/D)
      { name: 'dungSai', type: 'BOOLEAN', key: '' },                // Kết quả đúng / sai
      { name: 'thoiGianPhanHoi_ms', type: 'INT', key: '' },         // Tốc độ bấm trả lời (ms)
      { name: 'diemNhanDuoc', type: 'INT', key: '' },               // Điểm = Chính xác + Tốc độ
      { name: 'MaThamGia', type: 'INT', key: 'FK' },                // FK → room_participants
      { name: 'MaCauHoi', type: 'INT', key: 'FK' },                 // FK → quiz_questions
    ]
  },
];

// ============================================================================
// === ĐỊNH NGHĨA CÁC QUAN HỆ GIỮA CÁC BẢNG ===
// Mỗi quan hệ xác định:
//   from/to: bảng nguồn/đích (khớp với id trong tables)
//   type: '1-N' (một-nhiều) hoặc '1-1' (một-một)
//   fromSide/toSide: cạnh nào của bảng để nối dây ('top'/'bottom'/'left'/'right')
//   fromPos/toPos: vị trí trên cạnh đó (0.0 = đầu, 1.0 = cuối, 0.5 = giữa)
//   bendX/bendY: nếu có, đường dây sẽ gấp qua cột x=bendX hoặc hàng y=bendY để tránh đè lên bảng khác
// ============================================================================
const relationships = [
  // Kỷ địa chất → Sinh vật: 1 kỷ chứa NHIỀU sinh vật
  { from: 'geological_periods', to: 'creatures',            type: '1-N', fromSide: 'bottom', fromPos: 0.5,  toSide: 'top',    toPos: 0.5 },
  // Sinh vật → Mô hình 3D: 1 sinh vật có 1 model
  { from: 'creatures',          to: 'creature_models',      type: '1-1', fromSide: 'right',  fromPos: 0.2,  toSide: 'left',   toPos: 0.7 },
  // Sinh vật → Âm thanh: 1 sinh vật có NHIỀU file âm thanh
  { from: 'creatures',          to: 'creature_sounds',      type: '1-N', fromSide: 'right',  fromPos: 0.55, toSide: 'left',   toPos: 0.5 },
  // User → Yêu thích: 1 user có NHIỀU yêu thích
  { from: 'users',              to: 'user_favorites',       type: '1-N', fromSide: 'bottom', fromPos: 0.5,  toSide: 'top',    toPos: 0.5 },
  // Sinh vật → Yêu thích: 1 sinh vật được NHIỀU user yêu thích
  { from: 'creatures',          to: 'user_favorites',       type: '1-N', fromSide: 'left',   fromPos: 0.25, toSide: 'right',  toPos: 0.5 },
  // User → Lịch sử tìm kiếm: 1 user có NHIỀU lần tìm (bendX=22: đi vòng bên trái)
  { from: 'users',              to: 'user_search_history',  type: '1-N', fromSide: 'left',   fromPos: 0.85, toSide: 'left',   toPos: 0.3, bendX: 22 },
  // Sinh vật → Lịch sử tìm kiếm: 1 sinh vật được NHIỀU user tìm
  { from: 'creatures',          to: 'user_search_history',  type: '1-N', fromSide: 'left',   fromPos: 0.8,  toSide: 'right',  toPos: 0.5 },
  // Thiên thể vũ trụ → Sinh vật: 1 hành tinh/thiên thể có NHIỀU sinh vật sinh sống
  { from: 'celestial_bodies',   to: 'creatures',            type: '1-N', fromSide: 'top',    fromPos: 0.5,  toSide: 'bottom', toPos: 0.5 },
  // Thiên thể chủ → Thiên thể vệ tinh/quỹ đạo (Quan hệ đệ quy 1-N: Sao → Hành tinh → Mặt trăng)
  { from: 'celestial_bodies',   to: 'celestial_bodies',     type: '1-N', fromSide: 'bottom', fromPos: 0.3,  toSide: 'bottom', toPos: 0.7, bendY: 985 },
  // Sinh vật → Câu hỏi Quiz: 1 sinh vật có NHIỀU câu hỏi
  { from: 'creatures',          to: 'quiz_questions',       type: '1-N', fromSide: 'right',  fromPos: 0.85, toSide: 'left',   toPos: 0.25 },
  // Thiên thể vũ trụ → Câu hỏi Quiz: 1 thiên thể có NHIỀU câu hỏi
  { from: 'celestial_bodies',   to: 'quiz_questions',       type: '1-N', fromSide: 'right',  fromPos: 0.45, toSide: 'left',   toPos: 0.75 },
  // User (Host) → Phòng chơi LAN (TCP): 1 Host tạo NHIỀU phòng chơi (đi qua hành lang trên y=18)
  { from: 'users',              to: 'lan_rooms',            type: '1-N', fromSide: 'top',    fromPos: 0.5,  toSide: 'top',    toPos: 0.5, bendY: 18 },
  // Phòng chơi LAN → Người chơi & Ranking: 1 phòng có NHIỀU người chơi tham gia
  { from: 'lan_rooms',          to: 'room_participants',    type: '1-N', fromSide: 'bottom', fromPos: 0.5,  toSide: 'top',    toPos: 0.5 },
  // Người chơi → Lịch sử trả lời TCP: 1 người chơi có NHIỀU lượt bấm trả lời
  { from: 'room_participants',  to: 'participant_answers',  type: '1-N', fromSide: 'bottom', fromPos: 0.5,  toSide: 'top',    toPos: 0.5 },
  // Câu hỏi Quiz → Lịch sử trả lời TCP: 1 câu hỏi được trả lời bởi NHIỀU người chơi
  { from: 'quiz_questions',     to: 'participant_answers',  type: '1-N', fromSide: 'right',  fromPos: 0.6,  toSide: 'left',   toPos: 0.5 },
];

// ============================================================================
// === HẰNG SỐ KÍCH THƯỚC BẢNG ===
// ============================================================================
const TABLE_W = 260;    // Chiều rộng mỗi bảng (pixel)
const ROW_H = 24;       // Chiều cao mỗi dòng field
const HEADER_H = 32;    // Chiều cao tiêu đề bảng

// Tính tổng chiều cao bảng = header + (số field × chiều cao dòng) + padding
const getTableH = (t) => HEADER_H + t.fields.length * ROW_H + 4;

// ============================================================================
// === HÀM TÍNH TỌA ĐỘ ĐIỂM NỐI TRÊN CẠNH BẢNG ===
// Trả về { x, y } tại vị trí 'pos' (0→1) trên cạnh 'side' của bảng
// VD: getPoint(table, 'bottom', 0.5) → điểm giữa cạnh dưới
// ============================================================================
const getPoint = (table, side, pos) => {
  const h = getTableH(table); // Tính chiều cao thực tế
  switch (side) {
    case 'top':    return { x: table.x + TABLE_W * pos, y: table.y };       // Cạnh trên
    case 'bottom': return { x: table.x + TABLE_W * pos, y: table.y + h };   // Cạnh dưới
    case 'left':   return { x: table.x,                 y: table.y + h * pos }; // Cạnh trái
    case 'right':  return { x: table.x + TABLE_W,       y: table.y + h * pos }; // Cạnh phải
    default:       return { x: table.x, y: table.y };
  }
};

// ============================================================================
// === HÀM TẠO ĐƯỜNG GẤP KHÚC VUÔNG GÓC (ORTHOGONAL PATH) ===
// Vẽ đường nối giữa 2 bảng theo dạng gấp khúc 90° (không chéo)
// Trả về chuỗi SVG path (M = move, L = line)
// ============================================================================
const makeOrthogonalPath = (p1, s1, p2, s2, bendX, bendY) => {
  // === TRƯỜNG HỢP CÓ bendY: đường đi vòng qua 1 hàng y cố định ===
  // Dùng khi đi qua hành lang trên cùng hoặc quan hệ đệ quy bên dưới bảng
  if (bendY !== undefined) {
    const GAP = 15;
    const pts = [p1];
    const e1 = { ...p1 };
    if (s1 === 'left') e1.x -= GAP;
    if (s1 === 'right') e1.x += GAP;
    if (s1 === 'top') e1.y = bendY;
    if (s1 === 'bottom') e1.y = bendY;
    pts.push(e1);
    pts.push({ x: e1.x, y: bendY });

    const e2 = { ...p2 };
    if (s2 === 'left') e2.x -= GAP;
    if (s2 === 'right') e2.x += GAP;
    if (s2 === 'top') e2.y = bendY;
    if (s2 === 'bottom') e2.y = bendY;
    pts.push({ x: e2.x, y: bendY });
    pts.push(e2);
    pts.push(p2);

    return pts.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');
  }

  // === TRƯỜNG HỢP CÓ bendX: đường đi vòng qua 1 cột x cố định ===
  // Dùng khi 2 bảng cùng bên trái, cần đi vòng để tránh đè
  if (bendX !== undefined) {
    const GAP = 15; // Khoảng cách nhô ra khỏi bảng
    const pts = [p1]; // Mảng các điểm trên đường

    // Bước 1: Nhô ra khỏi bảng nguồn
    const e1 = { ...p1 };
    if (s1 === 'left') e1.x -= GAP;
    if (s1 === 'right') e1.x += GAP;
    if (s1 === 'top') e1.y -= GAP;
    if (s1 === 'bottom') e1.y += GAP;
    pts.push(e1);

    // Bước 2: Gấp ngang sang cột bendX
    pts.push({ x: bendX, y: e1.y });

    // Bước 3: Đi dọc xuống/lên đến gần bảng đích
    const e2 = { ...p2 };
    if (s2 === 'left') e2.x -= GAP;
    if (s2 === 'right') e2.x += GAP;
    if (s2 === 'top') e2.y -= GAP;
    if (s2 === 'bottom') e2.y += GAP;
    pts.push({ x: bendX, y: e2.y });

    // Bước 4: Gấp vào bảng đích
    pts.push(e2);
    pts.push(p2);

    // Chuyển thành chuỗi SVG path: M x y L x y L x y ...
    return pts.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');
  }

  // === TRƯỜNG HỢP BÌNH THƯỜNG: tự tính đường gấp khúc ===
  const GAP = 25;
  const pts = [p1];

  // Nhô ra khỏi bảng nguồn
  const e1 = { ...p1 };
  if (s1 === 'top')    e1.y -= GAP;
  if (s1 === 'bottom') e1.y += GAP;
  if (s1 === 'left')   e1.x -= GAP;
  if (s1 === 'right')  e1.x += GAP;
  pts.push(e1);

  // Nhô ra khỏi bảng đích
  const e2 = { ...p2 };
  if (s2 === 'top')    e2.y -= GAP;
  if (s2 === 'bottom') e2.y += GAP;
  if (s2 === 'left')   e2.x -= GAP;
  if (s2 === 'right')  e2.x += GAP;

  // Kiểm tra hướng: v1/v2 = true nếu cạnh dọc (top/bottom)
  const v1 = (s1 === 'top' || s1 === 'bottom');
  const v2 = (s2 === 'top' || s2 === 'bottom');

  // Tạo điểm gấp khúc giữa 2 bảng
  if (v1 && v2) {
    // Cả 2 đều cạnh dọc → gấp ngang ở giữa
    const my = (e1.y + e2.y) / 2;
    pts.push({ x: e1.x, y: my });
    pts.push({ x: e2.x, y: my });
  } else if (!v1 && !v2) {
    // Cả 2 đều cạnh ngang → gấp dọc ở giữa
    const mx = (e1.x + e2.x) / 2;
    pts.push({ x: mx, y: e1.y });
    pts.push({ x: mx, y: e2.y });
  } else {
    // 1 dọc + 1 ngang → gấp 1 lần
    if (v1) pts.push({ x: e1.x, y: e2.y });
    else    pts.push({ x: e2.x, y: e1.y });
  }

  pts.push(e2);
  pts.push(p2);

  return pts.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');
};

// ============================================================================
// === HÀM VẼ KÝ HIỆU "1" (MỘT) — VÒNG TRÒN + GẠCH NGANG ===
// Trong sơ đồ ERD: ○─| biểu thị "một" (one) trong quan hệ 1-N
// px, py: tọa độ gốc (nơi đường chạm bảng)
// side: cạnh bảng → xác định hướng vẽ ký hiệu
// ============================================================================
const drawOne = (px, py, side) => {
  const d = 14; // Khoảng cách từ bảng đến ký hiệu
  let cx = px, cy = py;
  // Dịch tọa độ theo hướng ra xa bảng
  if (side === 'top')    cy -= d;
  if (side === 'bottom') cy += d;
  if (side === 'left')   cx -= d;
  if (side === 'right')  cx += d;

  const el = []; // Mảng chứa các SVG element
  // Vẽ vòng tròn nhỏ (biểu thị "một")
  el.push(<circle key="c" cx={cx} cy={cy} r="5" fill="white" stroke="#444" strokeWidth="1.8" />);
  
  const g = 7; // Nửa chiều dài gạch ngang
  // Vẽ gạch ngang/dọc tùy hướng
  if (side === 'top' || side === 'bottom') {
    const gy = side === 'top' ? cy - 8 : cy + 8;
    el.push(<line key="l" x1={cx - g} y1={gy} x2={cx + g} y2={gy} stroke="#444" strokeWidth="1.8" />);
  } else {
    const gx = side === 'left' ? cx - 8 : cx + 8;
    el.push(<line key="l" x1={gx} y1={cy - g} x2={gx} y2={cy + g} stroke="#444" strokeWidth="1.8" />);
  }
  return el;
};

// ============================================================================
// === HÀM VẼ KÝ HIỆU "N" (NHIỀU) — CHÂN QUẠ (CROW'S FOOT) ===
// Trong sơ đồ ERD: ─⊂ biểu thị "nhiều" (many) trong quan hệ 1-N
// 3 đường tỏa ra từ 1 điểm tạo hình chân quạ
// ============================================================================
const drawMany = (px, py, side) => {
  const d = 14; // Khoảng cách
  const s = 8;  // Độ mở của chân quạ
  let bx = px, by = py;
  if (side === 'top')    by -= d;
  if (side === 'bottom') by += d;
  if (side === 'left')   bx -= d;
  if (side === 'right')  bx += d;

  const el = [];
  // Vẽ 3 đường: giữa + 2 bên → tạo hình chân quạ
  if (side === 'top' || side === 'bottom') {
    el.push(<line key="f1" x1={bx} y1={by} x2={px - s} y2={py} stroke="#444" strokeWidth="1.8" />);
    el.push(<line key="f2" x1={bx} y1={by} x2={px}     y2={py} stroke="#444" strokeWidth="1.8" />);
    el.push(<line key="f3" x1={bx} y1={by} x2={px + s} y2={py} stroke="#444" strokeWidth="1.8" />);
  } else {
    el.push(<line key="f1" x1={bx} y1={by} x2={px} y2={py - s} stroke="#444" strokeWidth="1.8" />);
    el.push(<line key="f2" x1={bx} y1={by} x2={px} y2={py}     stroke="#444" strokeWidth="1.8" />);
    el.push(<line key="f3" x1={bx} y1={by} x2={px} y2={py + s} stroke="#444" strokeWidth="1.8" />);
  }
  return el;
};

// ============================================================================
// === COMPONENT CHÍNH: ERDPage ===
// Props:
//   - onBack: callback đóng trang ERD, quay lại giao diện chính
// ============================================================================
const ERDPage = ({ onBack }) => {

  // === STATE ===
  // zoom: mức phóng to/thu nhỏ (0.3 → 2.5), mặc định 0.78 (hiển thị trọn vẹn 12 bảng)
  const [zoom, setZoom] = useState(0.78);
  // pan: vị trí dịch chuyển canvas (x, y pixel)
  const [pan, setPan] = useState({ x: 40, y: 20 });
  // dragging: đang kéo chuột? (boolean)
  const [dragging, setDragging] = useState(false);
  // dragStart: tọa độ chuột lúc bắt đầu kéo
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  // containerRef: tham chiếu đến div container — dùng để gắn wheel event
  const containerRef = useRef(null);

  // === HÀM XỬ LÝ CUỘN CHUỘT (ZOOM) ===
  // useCallback: ghi nhớ hàm, không tạo lại mỗi render
  // e.preventDefault(): ngăn trang web cuộn bình thường
  // deltaY > 0 = cuộn xuống = thu nhỏ, deltaY < 0 = cuộn lên = phóng to
  // Math.max/min: giới hạn zoom trong khoảng [0.3, 2.5]
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    setZoom(z => Math.max(0.3, Math.min(2.5, z + (e.deltaY > 0 ? -0.08 : 0.08))));
  }, []);

  // === EFFECT: GẮN WHEEL EVENT KHI MOUNT ===
  // passive: false → cho phép gọi preventDefault() (ngăn cuộn trang)
  // Cleanup: gỡ event listener khi component unmount
  useEffect(() => {
    const el = containerRef.current;
    if (el) el.addEventListener('wheel', handleWheel, { passive: false });
    return () => { if (el) el.removeEventListener('wheel', handleWheel); };
  }, [handleWheel]);

  // === HÀM XỬ LÝ KÉO CHUỘT (PAN) ===
  // MouseDown: bắt đầu kéo (lưu tọa độ gốc)
  // Nếu click vào bảng (.erd-table) → không kéo (tránh xung đột)
  const handleMouseDown = (e) => {
    if (e.target.closest('.erd-table')) return; // Bỏ qua nếu click vào bảng
    setDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };
  // MouseMove: cập nhật vị trí pan theo chuột
  const handleMouseMove = (e) => {
    if (!dragging) return; // Chỉ xử lý khi đang kéo
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  // MouseUp: kết thúc kéo
  const handleMouseUp = () => setDragging(false);

  // === GIAO DIỆN JSX ===
  return (
    // Container toàn màn hình, nền chấm bi (dotted grid), cursor thay đổi khi kéo
    <div
      ref={containerRef}
      className="fixed inset-0 z-[200] overflow-hidden select-none"
      style={{ 
        background: '#f5f5f0', // Nền xám nhạt
        // CSS radial-gradient tạo pattern chấm bi đều nhau
        backgroundImage: 'radial-gradient(circle, #ddd 1px, transparent 1px)',
        backgroundSize: '20px 20px', // Mỗi chấm cách nhau 20px
        cursor: dragging ? 'grabbing' : 'grab' // Đang kéo = nắm, không kéo = bàn tay mở
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp} // Rời chuột khỏi vùng → dừng kéo
    >

      {/* === THANH ĐIỀU KHIỂN PHÍA TRÊN TRÁI === */}
      <div className="absolute top-4 left-4 z-50 flex items-center gap-3">
        {/* Nút quay lại → gọi onBack() */}
        <button onClick={onBack} className="bg-gray-700 hover:bg-gray-600 text-white px-5 py-2 rounded font-bold text-sm shadow transition-all">
          ← Quay lại
        </button>
        {/* Điều khiển zoom: nút +, hiển thị %, nút -, nút Reset */}
        <div className="bg-white border border-gray-300 rounded px-3 py-1.5 flex items-center gap-2 shadow-sm">
          <button onClick={() => setZoom(z => Math.min(2.5, z + 0.15))} className="text-gray-600 hover:text-black font-bold text-base w-7 h-7 rounded bg-gray-100 hover:bg-gray-200">+</button>
          <span className="text-gray-500 font-mono text-xs min-w-[40px] text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(z => Math.max(0.3, z - 0.15))} className="text-gray-600 hover:text-black font-bold text-base w-7 h-7 rounded bg-gray-100 hover:bg-gray-200">−</button>
          {/* Nút Reset: đưa zoom và pan về mặc định */}
          <button onClick={() => { setZoom(0.78); setPan({ x: 40, y: 20 }); }} className="text-gray-400 hover:text-black text-xs ml-1">Reset</button>
        </div>
      </div>

      {/* === TIÊU ĐỀ PHÍA TRÊN PHẢI === */}
      <div className="absolute top-4 right-4 z-50 bg-white border border-gray-300 rounded px-4 py-2 shadow-sm">
        <h1 className="text-gray-700 font-bold text-base tracking-wide" style={{ fontFamily: 'monospace' }}>ERD — EvoLife Explorer</h1>
        <p className="text-gray-400 text-[10px] text-right">Cuộn = phóng to/nhỏ · Kéo = di chuyển</p>
      </div>

      {/* === CANVAS CHÍNH (VÙNG VẼ SƠ ĐỒ) === */}
      {/* CSS transform: dịch chuyển (translate) + phóng to (scale) theo state */}
      {/* transformOrigin: '0 0' → zoom từ góc trên trái */}
      <div style={{
        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        transformOrigin: '0 0',
        position: 'absolute', top: 0, left: 0,
        width: '1450px', height: '1020px', zIndex: 1,
      }}>

        {/* === SVG: VẼ CÁC ĐƯỜNG NỐI QUAN HỆ === */}
        {/* pointer-events-none: không chặn click chuột (cho phép click xuyên qua) */}
        <svg width="1450" height="1020" className="absolute top-0 left-0 pointer-events-none" style={{ zIndex: 1 }}>
          {/* Lặp qua mảng relationships, vẽ từng đường nối */}
          {relationships.map((rel, i) => {
            // Tìm bảng nguồn và bảng đích theo id
            const fromT = tables.find(t => t.id === rel.from);
            const toT = tables.find(t => t.id === rel.to);
            if (!fromT || !toT) return null; // Bảo vệ: bảng không tồn tại

            // Tính tọa độ 2 điểm nối
            const p1 = getPoint(fromT, rel.fromSide, rel.fromPos);
            const p2 = getPoint(toT, rel.toSide, rel.toPos);
            // Tạo đường gấp khúc SVG path
            const pathD = makeOrthogonalPath(p1, rel.fromSide, p2, rel.toSide, rel.bendX, rel.bendY);
            // Lấy ký hiệu bên đích: 'N' = chân quạ, '1' = vòng tròn
            const toType = rel.type.split('-')[1]; // '1-N' → 'N'

            return (
              <g key={i}>
                {/* Đường nối chính */}
                <path d={pathD} fill="none" stroke="#555" strokeWidth="1.5" />
                {/* Ký hiệu bên nguồn: luôn là "1" (vòng tròn) */}
                {drawOne(p1.x, p1.y, rel.fromSide)}
                {/* Ký hiệu bên đích: "N" (chân quạ) hoặc "1" (vòng tròn) */}
                {toType === 'N' ? drawMany(p2.x, p2.y, rel.toSide) : drawOne(p2.x, p2.y, rel.toSide)}
              </g>
            );
          })}
        </svg>

        {/* === VẼ CÁC BẢNG (TABLE CARDS) === */}
        {tables.map(table => {
          // Phân loại fields thành 3 nhóm: PK (khóa chính), Normal, FK (khóa ngoại)
          const pkFields = table.fields.filter(f => f.key === 'PK');
          const normalFields = table.fields.filter(f => f.key !== 'PK' && f.key !== 'FK');
          const fkFields = table.fields.filter(f => f.key === 'FK');

          return (
            // Mỗi bảng là 1 div absolute, vị trí theo x/y trong data
            <div key={table.id} className="erd-table absolute overflow-hidden"
              style={{
                left: table.x, top: table.y, width: TABLE_W,
                border: `2px solid ${table.color}`, borderRadius: '2px',
                zIndex: 10, boxShadow: '2px 2px 8px rgba(0,0,0,0.12)',
              }}
            >
              {/* Tiêu đề bảng: nền màu, font monospace */}
              <div className="px-3 py-1.5 font-bold text-xs text-center tracking-wider border-b-2"
                style={{ background: table.headerBg, borderColor: table.color, color: '#333', fontFamily: 'monospace', fontSize: '12px' }}
              >
                {table.label}
              </div>

              {/* Nội dung bảng: nền trắng */}
              <div style={{ background: '#ffffff' }}>
                {/* === Nhóm PK: khóa chính (màu vàng cam) === */}
                {pkFields.map((f, fi) => (
                  <div key={`pk-${fi}`} className="flex items-center px-2 border-b border-gray-200" style={{ height: ROW_H }}>
                    <span className="w-8 text-[10px] font-bold text-amber-600 flex-shrink-0" style={{ fontFamily: 'monospace' }}>PK</span>
                    <span className="text-gray-800 text-[11px] font-semibold flex-1" style={{ fontFamily: 'monospace' }}>{f.name}</span>
                    <span className="text-gray-400 text-[10px]" style={{ fontFamily: 'monospace' }}>{f.type}</span>
                  </div>
                ))}

                {/* Đường phân cách giữa PK và fields thường */}
                {pkFields.length > 0 && (normalFields.length > 0 || fkFields.length > 0) && (
                  <div style={{ height: '2px', background: table.color, opacity: 0.4 }}></div>
                )}

                {/* === Nhóm thường: không có key === */}
                {normalFields.map((f, fi) => (
                  <div key={`n-${fi}`} className="flex items-center px-2 border-b border-gray-100" style={{ height: ROW_H }}>
                    <span className="w-8 text-[10px] flex-shrink-0"></span>
                    <span className="text-gray-700 text-[11px] flex-1" style={{ fontFamily: 'monospace' }}>{f.name}</span>
                    <span className="text-gray-400 text-[10px]" style={{ fontFamily: 'monospace' }}>{f.type}</span>
                  </div>
                ))}

                {/* Đường phân cách trước FK */}
                {fkFields.length > 0 && (
                  <div style={{ height: '2px', background: '#e74c3c', opacity: 0.3 }}></div>
                )}

                {/* === Nhóm FK: khóa ngoại (màu đỏ, nền hồng nhạt) === */}
                {fkFields.map((f, fi) => (
                  <div key={`fk-${fi}`} className="flex items-center px-2 border-b border-gray-100" style={{ height: ROW_H, background: '#fff8f8' }}>
                    <span className="w-8 text-[10px] font-bold text-red-500 flex-shrink-0" style={{ fontFamily: 'monospace' }}>FK</span>
                    <span className="text-gray-800 text-[11px] font-semibold flex-1" style={{ fontFamily: 'monospace' }}>{f.name}</span>
                    <span className="text-gray-400 text-[10px]" style={{ fontFamily: 'monospace' }}>{f.type}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* === BẢNG CHÚ THÍCH PHÍA DƯỚI TRÁI === */}
      {/* Giải thích ký hiệu PK, FK, và các biểu tượng quan hệ */}
      <div className="absolute bottom-4 left-4 z-50 bg-white border border-gray-300 rounded px-4 py-2 shadow-sm flex items-center gap-5 text-[11px]" style={{ fontFamily: 'monospace' }}>
        <span><span className="text-amber-600 font-bold">PK</span> = Khóa chính</span>
        <span><span className="text-red-500 font-bold">FK</span> = Khóa ngoại</span>
        <span className="text-gray-300">|</span>
        <span>○─| Một</span>
        <span>─⊂ Nhiều</span>
        <span>○──⊂ Một - Nhiều</span>
      </div>
    </div>
  );
};

// Export component
export default ERDPage;
