// ============================================================================
// backend/lan/kahootLanServer.js — Máy Chủ Đấu Trường LAN Viễn Chinh Săn A.I
// ----------------------------------------------------------------------------
// Gameplay Hợp tác & Đua Chiến Công kiểu Bàn Cờ Tỷ Phú (Monopoly 20 Ô Sinh Vật):
//   1. Giữ nguyên Sảnh chờ 2 Đội (Phe A vs Phe B), Mã PIN 6 số, Chọn Biệt danh &
//      Icon Avatar, Đổi Phe, Tạm dừng/Tiếp tục của bạn A + Xử thắng tức thì nếu
//      toàn bộ người chơi của 1 đội bỏ ngang giữa chừng!
//   2. Một trận chuẩn 20 Câu hỏi từ Ngân hàng 1.081+ câu EvoLife RAM Pool.
//   3. Hai đội cùng đối đầu chuỗi 20 Sinh vật A.I nối tiếp nhau:
//      - Vài con đầu làm phép thử cho A.I thu thập dữ liệu hành vi người chơi.
//      - Càng về sau A.I càng khôn (Markov + Q-Learning): biết bật Khiên Thủ đón
//        lõng trước Special của người chơi, và rình lúc người chơi yếu nhất để
//        tung Tuyệt kỹ Special của Boss!
//   4. Ngoài Đánh thường, Phòng thủ, Kỹ năng, Special, mỗi đội có thêm lựa chọn
//      🎲 XÚC XẮC GAMBLING (Cược tất tay toàn bộ AP hiện tại, tối thiểu = AP của
//      Special) với 3 viên xúc xắc Chẵn/Lẻ bí ẩn.
//   5. Hạ xong 1 con quái -> Đội kết liễu ghi +1 Chiến Công Hạ Gục, 2 model sinh
//      vật trên sân 3D vừa đi vừa lắc người tiến sang ô tiếp theo -> Cuối trận
//      vinh danh ĐỘI HẠ GỤC ĐƯỢC NHIỀU SINH VẬT NHẤT!
// ============================================================================

const os = require('os');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');
const db = require('../config/db');
const quizRouter = require('../routes/quizzes');
const {
  EXPEDITION_BOARD_20,
  MatchDinoAiBrain,
  rollThreeGamblingDice,
  getSharedMemorySummary
} = require('./dinoAiBrain');

const rooms = new Map(); // Key: pin (6 chữ số) -> Room Object trên RAM

const PLAYER_AVATARS = ['🧬', '🦖', '🦕', '🐙', '🦋', '🚀', '🦈', '🦣'];
const GAMBLE_SKILL_ID = 9999;

// Thời lượng các pha (giây)
const CREATURE_VOTE_SECONDS = 20;
const CREATURE_REVEAL_SECONDS = 4;
const ACTION_VOTE_SECONDS = 22;
const QUESTION_REVEAL_SECONDS = 5;
const BATTLE_ANIM_SECONDS = 7;

// ============================================================================
// DANH SÁCH 8 CHIẾN THẦN ĐẠI DIỆN CHO PHE A & PHE B CHỌN ĐỒNG HÀNH
// ============================================================================
const REPRESENTATIVE_CREATURES = [
  {
    maDaiDien: 8,
    creatureId: 8,
    tenDaiDien: 'Tyrannosaurus rex',
    bieuTuong: '🦖',
    archetype: 'theropod',
    element: 'fire',
    era: 'Cretaceous',
    modelUrl: '/models/T-rex/ps1low_poly_t-rex.glb',
    specialBanner: 'BẠO CHÚA NGHIỀN XƯƠNG — T-REX FURY!',
    roleTag: 'Sát thủ Dồn Sát Thương',
    skills: [
      { maSkill: 801, tenSkill: 'Cắn Xé', loaiSkill: 'ATTACK', apCost: 0, attackPower: 15, defensePower: 0, xuyenGiap: 0, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'bite', moTa: 'Cú đớp hàm răng sắc nhọn cơ bản.' },
      { maSkill: 802, tenSkill: 'Gầm Uy Hiếp', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 14, xuyenGiap: 0, phanDon: 4, hoiMau: 4, isSpecial: false, animType: 'guard', moTa: 'Chặn 14 sát thương từ Boss, phản 4 DMG và hồi 4 HP.' },
      { maSkill: 803, tenSkill: 'Nghiền Giáp Xương', loaiSkill: 'ATTACK', apCost: 2, attackPower: 25, defensePower: 0, xuyenGiap: 14, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'heavy_bite', moTa: 'Lực cắn 6 tấn xuyên thủng 14 điểm giáp Boss.' },
      { maSkill: 804, tenSkill: 'Cú Cắn Bạo Chúa (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 42, defensePower: 0, xuyenGiap: 10, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_theropod_special', moTa: 'Tuyệt kỹ Maxed JPB: Gầm vang trời, lao tới táp liên hoàn 3 đòn hủy diệt!' }
    ]
  },
  {
    maDaiDien: 100,
    creatureId: 100,
    tenDaiDien: 'Spinosaurus',
    bieuTuong: '🐊',
    archetype: 'spinosaurus',
    element: 'water',
    era: 'Cretaceous',
    modelUrl: '/models/blender_creatures/creature_100.glb',
    specialBanner: 'CƠN THỊNH NỘ ĐẦM LẦY — SAIL SLASH!',
    roleTag: 'Liên Hoàn Vuốt & Xuyên Giáp',
    skills: [
      { maSkill: 1001, tenSkill: 'Vuốt Thủy Quái', loaiSkill: 'ATTACK', apCost: 0, attackPower: 14, defensePower: 0, xuyenGiap: 4, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'claw', moTa: 'Vung móng vuốt khổng lồ xé giáp.' },
      { maSkill: 1002, tenSkill: 'Vây Buồm Chắn Sóng', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 15, xuyenGiap: 0, phanDon: 0, hoiMau: 6, isSpecial: false, animType: 'guard', moTa: 'Dựng vây lưng chặn 15 DMG và hồi 6 HP.' },
      { maSkill: 1003, tenSkill: 'Đớp Hàm Cá Sấu', loaiSkill: 'ATTACK', apCost: 2, attackPower: 26, defensePower: 0, xuyenGiap: 10, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'heavy_bite', moTa: 'Lao nhanh cắn khóa mục tiêu, xuyên 10 giáp.' },
      { maSkill: 1004, tenSkill: 'Cuồng Nộ Đầm Lầy (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 40, defensePower: 0, xuyenGiap: 14, phanDon: 0, hoiMau: 6, isSpecial: true, animType: 'jpb_spino_special', moTa: 'Tuyệt kỹ Maxed JPB: Cào song vuốt kết hợp đớp cổ và hấp thụ 6 HP!' }
    ]
  },
  {
    maDaiDien: 246,
    creatureId: 246,
    tenDaiDien: 'Triceratops',
    bieuTuong: '🦏',
    archetype: 'ceratopsian',
    element: 'grass',
    era: 'Cretaceous',
    modelUrl: '/models/blender_creatures/creature_246.glb',
    specialBanner: 'THIẾT GIÁP TAM GIÁC LONG — TRIPLE HORN CHARGE!',
    roleTag: 'Pháo Đài Khiên & Phản Đòn',
    skills: [
      { maSkill: 2461, tenSkill: 'Húc Ba Sừng', loaiSkill: 'ATTACK', apCost: 0, attackPower: 13, defensePower: 0, xuyenGiap: 2, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'ram', moTa: 'Húc trực diện bằng cặp sừng dài.' },
      { maSkill: 2462, tenSkill: 'Khiên Diềm Xương Cổ', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 18, xuyenGiap: 0, phanDon: 7, hoiMau: 4, isSpecial: false, animType: 'guard', moTa: 'Diềm xương cổ chặn 18 DMG, húc trả Boss 7 DMG.' },
      { maSkill: 2463, tenSkill: 'Tường Sừng Bất Bại', loaiSkill: 'DEFEND', apCost: 2, attackPower: 0, defensePower: 32, xuyenGiap: 0, phanDon: 16, hoiMau: 8, isSpecial: false, animType: 'fortress', moTa: 'Chĩa sừng kiên cố chặn 32 DMG của Boss và phản 16 DMG.' },
      { maSkill: 2464, tenSkill: 'Thiết Giáp Xung Kích (SPECIAL)', loaiSkill: 'ATTACK', apCost: 3, attackPower: 36, defensePower: 0, xuyenGiap: 14, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_horn_special', moTa: 'Tuyệt kỹ Maxed JPB: Dậm chân lấy đà rồi húc tung Boss lên không!' }
    ]
  },
  {
    maDaiDien: 247,
    creatureId: 247,
    tenDaiDien: 'Velociraptor',
    bieuTuong: '⚡',
    archetype: 'raptor',
    element: 'electric',
    era: 'Cretaceous',
    modelUrl: '/models/blender_creatures/creature_247.glb',
    specialBanner: 'SÁT THỦ VUỐT LIỀM — APEX RAPTOR POUNCE!',
    roleTag: 'Tốc Độ Xuyên Giáp Cao',
    skills: [
      { maSkill: 2471, tenSkill: 'Vuốt Liềm Xé Gió', loaiSkill: 'ATTACK', apCost: 0, attackPower: 14, defensePower: 0, xuyenGiap: 8, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'claw', moTa: 'Đòn chém nhanh xuyên 8 điểm phòng thủ.' },
      { maSkill: 2472, tenSkill: 'Nhảy Né Linh Hoạt', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 16, xuyenGiap: 0, phanDon: 4, hoiMau: 5, isSpecial: false, animType: 'guard', moTa: 'Lách người né đòn Boss, hồi 5 HP.' },
      { maSkill: 2473, tenSkill: 'Phục Kích Trong Bụi', loaiSkill: 'DEFEND', apCost: 2, attackPower: 0, defensePower: 24, xuyenGiap: 0, phanDon: 12, hoiMau: 12, isSpecial: false, animType: 'fortress', moTa: 'Ẩn mình tránh Special của Boss, hồi 12 HP và phản kích 12 DMG.' },
      { maSkill: 2474, tenSkill: 'Đột Kích Bầy Đàn (SPECIAL)', loaiSkill: 'ATTACK', apCost: 3, attackPower: 35, defensePower: 0, xuyenGiap: 22, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_raptor_special', moTa: 'Tuyệt kỹ Maxed JPB: Tung mình nhảy bổ lên lưng Boss cào xé xuyên 22 giáp!' }
    ]
  },
  {
    maDaiDien: 239,
    creatureId: 239,
    tenDaiDien: 'Stegosaurus',
    bieuTuong: '🛡️',
    archetype: 'stegosaur',
    element: 'shadow',
    era: 'Jurassic',
    modelUrl: '/models/blender_creatures/creature_239.glb',
    specialBanner: 'CHÙY GAI THAGOMIZER — TAIL SPIKE CYCLONE!',
    roleTag: 'Vua Phản Đòn Gai Nhọn',
    skills: [
      { maSkill: 2391, tenSkill: 'Quật Đuôi Nặng', loaiSkill: 'ATTACK', apCost: 0, attackPower: 13, defensePower: 0, xuyenGiap: 4, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'tail', moTa: 'Xoay hông quật đuôi gai vào Boss.' },
      { maSkill: 2392, tenSkill: 'Tấm Xương Lưng Chắn', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 17, xuyenGiap: 0, phanDon: 8, hoiMau: 4, isSpecial: false, animType: 'guard', moTa: 'Dựng hàng tấm xương đỡ đòn, phản 8 DMG.' },
      { maSkill: 2393, tenSkill: 'Phản Đòn Gai Nhọn', loaiSkill: 'DEFEND', apCost: 2, attackPower: 0, defensePower: 26, xuyenGiap: 0, phanDon: 20, hoiMau: 6, isSpecial: false, animType: 'fortress', moTa: 'Đỡ Special của Boss và đâm trả 20 DMG gai đuôi!' },
      { maSkill: 2394, tenSkill: 'Xoáy Đuôi Thagomizer (SPECIAL)', loaiSkill: 'ATTACK', apCost: 3, attackPower: 36, defensePower: 0, xuyenGiap: 16, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_tail_special', moTa: 'Tuyệt kỹ Maxed JPB: Xoay 360 độ quật 4 chiếc gai đuôi xuyên nát giáp!' }
    ]
  },
  {
    maDaiDien: 102,
    creatureId: 102,
    tenDaiDien: 'Brachiosaurus',
    bieuTuong: '🦕',
    archetype: 'sauropod',
    element: 'light',
    era: 'Jurassic',
    modelUrl: '/models/blender_creatures/creature_102.glb',
    specialBanner: 'ĐỊA CHẤN CỔ DÀI — TITANIC STOMP!',
    roleTag: 'Khổng Lồ Hồi Sinh Lực',
    skills: [
      { maSkill: 1021, tenSkill: 'Bước Chân Nghìn Cân', loaiSkill: 'ATTACK', apCost: 0, attackPower: 13, defensePower: 0, xuyenGiap: 0, phanDon: 0, hoiMau: 2, isSpecial: false, animType: 'stomp', moTa: 'Dậm chân trước làm rung chuyển mặt đất.' },
      { maSkill: 1022, tenSkill: 'Thân Hình Đồ Sộ', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 18, xuyenGiap: 0, phanDon: 0, hoiMau: 8, isSpecial: false, animType: 'guard', moTa: 'Chịu đòn vững chãi và tự hồi 8 HP.' },
      { maSkill: 1023, tenSkill: 'Sức Sống Nguyên Sinh', loaiSkill: 'DEFEND', apCost: 3, attackPower: 0, defensePower: 28, xuyenGiap: 0, phanDon: 6, hoiMau: 20, isSpecial: false, animType: 'fortress', moTa: 'Chặn 28 sát thương và hồi phục mạnh 20 HP!' },
      { maSkill: 1024, tenSkill: 'Địa Chấn Huỷ Diệt (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 39, defensePower: 0, xuyenGiap: 10, phanDon: 0, hoiMau: 8, isSpecial: true, animType: 'jpb_stomp_special', moTa: 'Tuyệt kỹ Maxed JPB: Chồm cao hai chân trước rồi giáng sấm sét địa chấn!' }
    ]
  },
  {
    maDaiDien: 99,
    creatureId: 99,
    tenDaiDien: 'Mosasaurus',
    bieuTuong: '🌊',
    archetype: 'marine',
    element: 'ice',
    era: 'Cretaceous',
    modelUrl: '/models/blender_creatures/creature_99.glb',
    specialBanner: 'CHÚA TỂ ĐẠI DƯƠNG — ABYSSAL BREACH!',
    roleTag: 'Thủy Quái Săn Mồi Đỉnh Cao',
    skills: [
      { maSkill: 9901, tenSkill: 'Táp Hàm Xoáy Nước', loaiSkill: 'ATTACK', apCost: 0, attackPower: 14, defensePower: 0, xuyenGiap: 3, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'bite', moTa: 'Lao vọt lên táp gọn mục tiêu.' },
      { maSkill: 9902, tenSkill: 'Lặn Sâu Né Đòn', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 17, xuyenGiap: 0, phanDon: 3, hoiMau: 5, isSpecial: false, animType: 'guard', moTa: 'Ẩn dưới lớp sóng giảm 17 sát thương.' },
      { maSkill: 9903, tenSkill: 'Quẫy Đuôi Sóng Thần', loaiSkill: 'ATTACK', apCost: 2, attackPower: 25, defensePower: 0, xuyenGiap: 11, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'tail', moTa: 'Tạo cột sóng va đập xuyên 11 giáp.' },
      { maSkill: 9904, tenSkill: 'Vực Thẳm Tử Thần (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 41, defensePower: 0, xuyenGiap: 14, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_marine_special', moTa: 'Tuyệt kỹ Maxed JPB: Phóng vọt lên không trung đớp trọn mục tiêu!' }
    ]
  },
  {
    maDaiDien: 261,
    creatureId: 261,
    tenDaiDien: 'Mammuthus (Voi Ma Mút)',
    bieuTuong: '🦣',
    archetype: 'mammoth',
    element: 'ice',
    era: 'Quaternary',
    modelUrl: '/models/blender_creatures/creature_261.glb',
    specialBanner: 'CỰ THÚ KỶ BĂNG HÀ — GLACIAL TUSK CRUSH!',
    roleTag: 'Công Thủ Toàn Diện',
    skills: [
      { maSkill: 2611, tenSkill: 'Quật Ngà Xoắn', loaiSkill: 'ATTACK', apCost: 0, attackPower: 14, defensePower: 0, xuyenGiap: 2, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'ram', moTa: 'Dùng cặp ngà cong hất văng đối thủ.' },
      { maSkill: 2612, tenSkill: 'Lớp Lông Băng Giá', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 18, xuyenGiap: 0, phanDon: 4, hoiMau: 5, isSpecial: false, animType: 'guard', moTa: 'Bộ lông dày chống chịu 18 DMG và hồi 5 HP.' },
      { maSkill: 2613, tenSkill: 'Gầm Vang Băng Tuyết', loaiSkill: 'DEFEND', apCost: 2, attackPower: 0, defensePower: 28, xuyenGiap: 0, phanDon: 11, hoiMau: 10, isSpecial: false, animType: 'fortress', moTa: 'Vừa chặn 28 DMG, phản 11 DMG vừa hồi 10 HP.' },
      { maSkill: 2614, tenSkill: 'Bão Tuyết Ngà Khổng Lồ (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 40, defensePower: 0, xuyenGiap: 12, phanDon: 0, hoiMau: 6, isSpecial: true, animType: 'jpb_horn_special', moTa: 'Tuyệt kỹ Maxed JPB: Rống vang Kỷ Băng Hà, càn quét bằng ngà khổng lồ!' }
    ]
  }
];

function getCreatureById(id) {
  return (
    REPRESENTATIVE_CREATURES.find((c) => Number(c.maDaiDien) === Number(id)) ||
    REPRESENTATIVE_CREATURES[0]
  );
}

// Tạo bộ kỹ năng đầy đủ của đội (4 chiêu gốc + lựa chọn thứ 5: XÚC XẮC GAMBLING TẤT TAY AP!)
function buildSkillsWithGambling(creature, currentTeamAp) {
  const specialSkill = creature.skills.find((s) => s.isSpecial) || creature.skills[creature.skills.length - 1];
  const minGambleAp = specialSkill ? specialSkill.apCost : 3;
  const effectiveApCost = Math.max(minGambleAp, currentTeamAp || 0);

  const gambleOption = {
    maSkill: GAMBLE_SKILL_ID,
    tenSkill: '🎲 Xúc Xắc Định Mệnh (GAMBLING)',
    loaiSkill: 'GAMBLE',
    apCost: effectiveApCost,
    minApRequired: minGambleAp,
    isGambling: true,
    isSpecial: false,
    attackPower: 0,
    defensePower: 0,
    xuyenGiap: 0,
    phanDon: 0,
    hoiMau: 0,
    animType: 'gamble_dice',
    moTa: `Cược tất tay toàn bộ AP hiện có (tối thiểu ${minGambleAp} AP) vào 3 viên xúc xắc bí ẩn — Có thể bùng nổ sát thương xuyên thủng cả khiên A.I hoặc gặp biến cố khó lường!`
  };

  return [...creature.skills, gambleOption];
}

function getCurrentBoss(room) {
  if (!room?.expedition) return null;
  const idx = Math.min(room.expedition.currentTileIdx, room.expedition.board.length - 1);
  return room.expedition.board[idx];
}

function buildExpeditionSnapshot(room) {
  if (!room?.expedition) return null;
  const curBoss = getCurrentBoss(room);
  return {
    currentTileIdx: room.expedition.currentTileIdx,
    totalTiles: room.expedition.board.length,
    allCleared: room.expedition.allCleared,
    currentBoss: curBoss ? { ...curBoss } : null,
    aiMemory: getSharedMemorySummary(),
    lastAiTelemetry: room.expedition.lastAiTelemetry || null,
    board: room.expedition.board.map((tile, idx) => ({
      tileIndex: tile.tileIndex,
      name: tile.name,
      icon: tile.icon,
      era: tile.era,
      aiTier: tile.aiTier,
      iqLevel: tile.iqLevel,
      maxHp: tile.maxHp,
      currentHp: tile.currentHp,
      defeatedBy: tile.defeatedBy, // null | 'A' | 'B'
      isCurrent: idx === room.expedition.currentTileIdx && !room.expedition.allCleared
    }))
  };
}

// Phát hiện địa chỉ IPv4 LAN thật
function getLanAddresses() {
  const interfaces = os.networkInterfaces();
  const list = [];

  for (const name of Object.keys(interfaces)) {
    const lower = name.toLowerCase();
    const isVirtual = /vmware|vbox|virtual|vethernet|wsl|hyper-v|docker|loopback/.test(lower);
    const isWifi = /wi-fi|wifi|wlan|wireless/.test(lower);

    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal && !iface.address.startsWith('169.254.')) {
        let priority = 3;
        if (isVirtual) priority = 9;
        else if (isWifi && iface.address.startsWith('192.168.')) priority = 1;
        else if (iface.address.startsWith('192.168.') || iface.address.startsWith('172.20.')) priority = 2;

        list.push({ name, address: iface.address, isVirtual, priority });
      }
    }
  }

  list.sort((a, b) => a.priority - b.priority);
  if (list.length === 0) {
    list.push({ name: 'Localhost', address: 'localhost', isVirtual: false, priority: 1 });
  }
  return list;
}

function generatePin() {
  let pin = '';
  do {
    pin = String(Math.floor(100000 + Math.random() * 900000));
  } while (rooms.has(pin));
  return pin;
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function clearRoomTimers(room) {
  if (!room) return;
  if (room.phaseTimer) {
    clearTimeout(room.phaseTimer);
    room.phaseTimer = null;
  }
  if (room.botTimers && room.botTimers.length) {
    room.botTimers.forEach((t) => clearTimeout(t));
    room.botTimers = [];
  }
}

function schedulePhaseTimer(room, durationSec, callback) {
  if (room.phaseTimer) clearTimeout(room.phaseTimer);
  const ms = Math.max(250, Math.round(durationSec * 1000));
  room.phaseEndsAt = Date.now() + ms;
  room.phaseCallback = callback;
  room.phaseTimer = setTimeout(() => {
    room.phaseTimer = null;
    callback();
  }, ms);
}

function getPlayersArray(room) {
  return Array.from(room.players.values());
}

function getTeamPlayers(room, teamLetter) {
  return getPlayersArray(room).filter((p) => p.team === teamLetter);
}

function getHumanPlayers(room, teamLetter = null) {
  return getPlayersArray(room).filter(
    (p) => !p.isBot && (teamLetter ? p.team === teamLetter : true)
  );
}

function buildLobbyPayload(room, viewerTeam = null, isHost = false) {
  const players = getPlayersArray(room).map((p) => ({
    id: p.id,
    nickname: p.nickname,
    avatar: p.avatar || '🧬',
    team: p.team,
    isBot: Boolean(p.isBot),
    connected: true,
    score: p.score,
    correctCount: p.correctCount,
    streak: p.streak
  }));

  const formatTeam = (letter) => {
    const t = room.teams[letter];
    const creature = t.creatureId ? getCreatureById(t.creatureId) : null;
    const canSeeAp = isHost || viewerTeam === letter;
    return {
      key: letter,
      name: t.name,
      hp: t.hp,
      maxHp: t.maxHp,
      score: t.score,
      kills: t.kills,
      totalDamageDealt: t.totalDamageDealt,
      defeatedMonsters: t.defeatedMonsters,
      ap: canSeeAp ? t.ap : null,
      creatureId: t.creatureId,
      creatureName: creature ? creature.tenDaiDien : null,
      creatureIcon: creature ? creature.bieuTuong : null,
      modelUrl: creature ? creature.modelUrl : null,
      archetype: creature ? creature.archetype : null,
      element: creature ? creature.element : null,
      playerCount: players.filter((p) => p.team === letter).length
    };
  };

  return {
    type: 'ROOM_LOBBY_STATE',
    pin: room.pin,
    roomTitle: room.title,
    topic: room.topic,
    state: room.state,
    isPaused: room.state === 'paused',
    pausedFrom: room.pausedFrom || null,
    questionCount: room.questions.length,
    timeLimitSec: room.timeLimitSec,
    avatars: PLAYER_AVATARS,
    expedition: buildExpeditionSnapshot(room),
    teams: {
      A: formatTeam('A'),
      B: formatTeam('B')
    },
    players
  };
}

function broadcastRoomLobby(room) {
  sendJson(room.hostWs, buildLobbyPayload(room, null, true));
  for (const p of room.players.values()) {
    if (!p.isBot && p.ws) {
      sendJson(p.ws, {
        ...buildLobbyPayload(room, p.team, false),
        myPlayerId: p.id,
        myTeam: p.team,
        myNickname: p.nickname,
        myAvatar: p.avatar
      });
    }
  }
}

function getSortedLeaderboard(room, includeDeparted = false) {
  const all = [
    ...Array.from(room.players.values()),
    ...(includeDeparted ? room.departedPlayers || [] : [])
  ];
  return all
    .sort((a, b) => b.score - a.score || a.totalTimeMs - b.totalTimeMs)
    .map((p, idx) => ({
      rank: idx + 1,
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar || '🧬',
      team: p.team,
      isBot: Boolean(p.isBot),
      departed: Boolean(p.departed),
      score: p.score,
      correctCount: p.correctCount,
      streak: p.streak
    }));
}

async function persistFinishedRoomToMySQL(room, leaderboard, statusLabel = 'finished') {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS lan_rooms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        pin_code VARCHAR(10) NOT NULL,
        room_name VARCHAR(120) NOT NULL,
        host_ip VARCHAR(50),
        tcp_port INT DEFAULT 5000,
        topic_mode VARCHAR(50),
        status VARCHAR(30) DEFAULT 'finished',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS room_participants (
        id INT AUTO_INCREMENT PRIMARY KEY,
        room_id INT NOT NULL,
        nickname VARCHAR(80) NOT NULL,
        client_ip VARCHAR(60),
        total_score INT DEFAULT 0,
        correct_count INT DEFAULT 0,
        best_streak INT DEFAULT 0,
        final_rank INT DEFAULT 1,
        INDEX idx_room_part (room_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS participant_answers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        participant_id INT NOT NULL,
        question_id INT NOT NULL,
        selected_option INT,
        is_correct BOOLEAN DEFAULT FALSE,
        response_time_ms INT DEFAULT 0,
        points_earned INT DEFAULT 0,
        INDEX idx_part_ans (participant_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const [roomRes] = await db.query(
      'INSERT INTO lan_rooms (pin_code, room_name, host_ip, tcp_port, topic_mode, status) VALUES (?, ?, ?, ?, ?, ?)',
      [room.pin, room.title, room.hostIp || '127.0.0.1', 5000, room.topic, statusLabel]
    );
    const dbRoomId = roomRes.insertId;

    const allMap = new Map();
    for (const p of room.players.values()) allMap.set(p.id, p);
    for (const p of room.departedPlayers || []) allMap.set(p.id, p);

    for (const entry of leaderboard) {
      const p = allMap.get(entry.id);
      if (!p) continue;
      const [partRes] = await db.query(
        'INSERT INTO room_participants (room_id, nickname, client_ip, total_score, correct_count, best_streak, final_rank) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [dbRoomId, `${p.avatar || ''} ${p.nickname} [Phe ${p.team}]`.trim(), p.clientIp || '', p.score, p.correctCount, p.bestStreak, entry.rank]
      );
      const partId = partRes.insertId;

      if (p.history && p.history.length > 0) {
        const ansValues = p.history.map((h) => [
          partId,
          h.questionId || 0,
          h.selectedOption,
          h.isCorrect ? 1 : 0,
          h.responseTimeMs,
          h.pointsEarned
        ]);
        await db.query(
          'INSERT INTO participant_answers (participant_id, question_id, selected_option, is_correct, response_time_ms, points_earned) VALUES ?',
          [ansValues]
        );
      }
    }
  } catch (err) {
    console.warn('[Kahoot LAN] Bỏ qua ghi lịch sử MySQL (RAM vẫn hoạt động bình thường):', err.message);
  }
}

// ============================================================================
// KẾT THÚC TRẬN ĐẤU — VINH DANH ĐỘI HẠ GỤC ĐƯỢC NHIỀU SINH VẬT A.I NHẤT!
// ============================================================================
function finishMatch(room, opts = {}) {
  if (!room || room.state === 'finished') return;
  clearRoomTimers(room);
  room.state = 'finished';

  if (room.expedition?.aiBrain) {
    room.expedition.aiBrain.finalizeMatchLearning();
  }

  const killsA = room.teams.A.kills;
  const killsB = room.teams.B.kills;
  const dmgA = room.teams.A.totalDamageDealt;
  const dmgB = room.teams.B.totalDamageDealt;
  const scoreA = room.teams.A.score;
  const scoreB = room.teams.B.score;
  const hpA = room.teams.A.hp;
  const hpB = room.teams.B.hp;

  let winnerTeam = opts.winnerTeam ?? null;
  const forfeit = Boolean(opts.forfeit);
  const forfeitTeam = opts.forfeitTeam || null;
  const aborted = Boolean(opts.aborted);
  let decidedByDamage = false;
  let decidedByScore = false;

  if (!forfeit && !aborted) {
    if (killsA !== killsB) {
      winnerTeam = killsA > killsB ? 'A' : 'B';
    } else if (dmgA !== dmgB) {
      winnerTeam = dmgA > dmgB ? 'A' : 'B';
      decidedByDamage = true;
    } else if (scoreA !== scoreB) {
      winnerTeam = scoreA > scoreB ? 'A' : 'B';
      decidedByScore = true;
    } else {
      winnerTeam = null;
    }
  }

  let reason = opts.reason || '';
  if (!reason) {
    if (forfeit && winnerTeam) {
      const quitName = forfeitTeam === 'A' ? 'Phe A' : 'Phe B';
      const winName = winnerTeam === 'A' ? 'Phe A' : 'Phe B';
      reason = `Toàn bộ thành viên ${quitName} đã bỏ ngang giữa chừng — ${winName} được xử thắng tuyệt đối!`;
    } else if (aborted) {
      reason = 'Cả hai phe đều đã rời phòng — Hành trình kết thúc không có đội thắng.';
    } else if (winnerTeam) {
      const winName = winnerTeam === 'A' ? 'Phe A' : 'Phe B';
      const winKills = winnerTeam === 'A' ? killsA : killsB;
      const loseKills = winnerTeam === 'A' ? killsB : killsA;
      if (!decidedByDamage && !decidedByScore) {
        reason = `${winName} xuất sắc giành ngôi Vô Địch Săn Quái Thú A.I với ${winKills} sinh vật bị hạ gục (so với ${loseKills} của đối phương)!`;
      } else if (decidedByDamage) {
        reason = `Hai đội cùng hạ gục ${killsA} sinh vật A.I — ${winName} chiến thắng nhờ Tổng Sát Thương áp đảo (${winnerTeam === 'A' ? dmgA : dmgB} DMG)!`;
      } else {
        reason = `Hai đội ngang tài ${killsA} sinh vật hạ gục & sát thương — ${winName} chiến thắng nhờ Tổng Điểm Trắc Nghiệm cao hơn!`;
      }
    } else {
      reason = `Kỳ tích! Hai phe bất phân thắng bại với cùng ${killsA} sinh vật A.I bị hạ gục!`;
    }
  }

  const creatureA = room.teams.A.creatureId ? getCreatureById(room.teams.A.creatureId) : REPRESENTATIVE_CREATURES[0];
  const creatureB = room.teams.B.creatureId ? getCreatureById(room.teams.B.creatureId) : REPRESENTATIVE_CREATURES[2];
  const finalLeaderboard = getSortedLeaderboard(room, true);

  const summaryPayload = {
    winnerTeam,
    forfeit,
    forfeitTeam,
    aborted,
    decidedByDamage,
    decidedByScore,
    reason,
    killsA,
    killsB,
    dmgA,
    dmgB,
    hpA,
    hpB,
    scoreA,
    scoreB,
    expedition: buildExpeditionSnapshot(room),
    teamA: {
      key: 'A',
      name: 'Phe A',
      hp: hpA,
      maxHp: room.teams.A.maxHp,
      score: scoreA,
      kills: killsA,
      totalDamageDealt: dmgA,
      defeatedMonsters: room.teams.A.defeatedMonsters,
      creatureId: creatureA.maDaiDien,
      creatureName: creatureA.tenDaiDien,
      creatureIcon: creatureA.bieuTuong,
      modelUrl: creatureA.modelUrl,
      archetype: creatureA.archetype
    },
    teamB: {
      key: 'B',
      name: 'Phe B',
      hp: hpB,
      maxHp: room.teams.B.maxHp,
      score: scoreB,
      kills: killsB,
      totalDamageDealt: dmgB,
      defeatedMonsters: room.teams.B.defeatedMonsters,
      creatureId: creatureB.maDaiDien,
      creatureName: creatureB.tenDaiDien,
      creatureIcon: creatureB.bieuTuong,
      modelUrl: creatureB.modelUrl,
      archetype: creatureB.archetype
    },
    leaderboard: finalLeaderboard
  };

  sendJson(room.hostWs, { type: 'GAME_FINISHED', ...summaryPayload });

  for (const p of room.players.values()) {
    if (p.isBot || !p.ws) continue;
    const myRankObj = finalLeaderboard.find((x) => x.id === p.id);
    sendJson(p.ws, {
      type: 'PLAYER_GAME_FINISHED',
      ...summaryPayload,
      myTeam: p.team,
      didMyTeamWin: winnerTeam ? p.team === winnerTeam : null,
      rank: myRankObj ? myRankObj.rank : 1,
      totalPlayers: finalLeaderboard.length,
      score: p.score,
      correctCount: p.correctCount,
      totalQuestions: room.questions.length
    });
  }

  persistFinishedRoomToMySQL(room, finalLeaderboard, forfeit ? 'forfeit' : 'finished');
}

// ============================================================================
// XỬ THẮNG / THUA TỨC THÌ NẾU 1 ĐỘI TẤT CẢ NGƯỜI BỎ NGANG GIỮA CHỪNG
// ============================================================================
function checkAndResolveTeamForfeit(room, quitter) {
  if (!room || room.state === 'lobby' || room.state === 'finished') return false;

  const countEffectiveActive = (letter) => {
    if (room.teamHadHumans && room.teamHadHumans[letter]) {
      return getHumanPlayers(room, letter).length;
    }
    return getTeamPlayers(room, letter).length;
  };

  const remA = countEffectiveActive('A');
  const remB = countEffectiveActive('B');

  if (remA === 0 && remB === 0) {
    finishMatch(room, {
      winnerTeam: null,
      forfeit: true,
      aborted: true,
      reason: 'Tất cả thành viên của cả Phe A và Phe B đều đã rời trận giữa chừng!'
    });
    return true;
  }

  if (remA === 0 && remB > 0) {
    const lastNick = quitter?.nickname ? ` (${quitter.nickname} vừa rời phòng)` : '';
    finishMatch(room, {
      winnerTeam: 'B',
      forfeit: true,
      forfeitTeam: 'A',
      reason: `Tất cả người chơi Phe A đã bỏ ngang giữa chừng${lastNick} — Phe B giành chiến thắng tuyệt đối!`
    });
    return true;
  }

  if (remB === 0 && remA > 0) {
    const lastNick = quitter?.nickname ? ` (${quitter.nickname} vừa rời phòng)` : '';
    finishMatch(room, {
      winnerTeam: 'A',
      forfeit: true,
      forfeitTeam: 'B',
      reason: `Tất cả người chơi Phe B đã bỏ ngang giữa chừng${lastNick} — Phe A giành chiến thắng tuyệt đối!`
    });
    return true;
  }

  maybeAdvancePhaseEarly(room);
  return false;
}

function maybeAdvancePhaseEarly(room) {
  if (!room || room.state === 'paused') return;
  const humans = getHumanPlayers(room);
  if (humans.length === 0) return;

  if (room.state === 'creature_vote') {
    if (humans.every((p) => room.creatureVotes.has(p.id))) {
      setTimeout(() => finishCreatureVoting(room), 300);
    }
  } else if (room.state === 'question') {
    if (humans.every((p) => room.currentAnswers.has(p.id))) {
      setTimeout(() => revealCurrentQuestion(room), 300);
    }
  } else if (room.state === 'action_vote') {
    if (humans.every((p) => room.skillVotes.has(p.id))) {
      setTimeout(() => resolveBattleRound(room), 300);
    }
  }
}

// ============================================================================
// PHA 1: BÌNH CHỌN CHIẾN THẦN ĐỒNG HÀNH CỦA PHE A & PHE B
// ============================================================================
function buildCreatureVoteProgress(room, viewerTeam = null) {
  const summary = {};
  for (const letter of ['A', 'B']) {
    const members = getTeamPlayers(room, letter);
    const votedList = members.filter((m) => room.creatureVotes.has(m.id));
    summary[`team${letter}`] = { voted: votedList.length, total: members.length };
  }

  let myTeamTally = null;
  if (viewerTeam) {
    const counts = {};
    for (const m of getTeamPlayers(room, viewerTeam)) {
      const cid = room.creatureVotes.get(m.id);
      if (cid) counts[cid] = (counts[cid] || 0) + 1;
    }
    myTeamTally = counts;
  }

  return { summary, myTeamTally };
}

function broadcastCreatureVoteProgress(room) {
  sendJson(room.hostWs, { type: 'CREATURE_VOTE_PROGRESS', ...buildCreatureVoteProgress(room, null) });
  for (const p of room.players.values()) {
    if (!p.isBot && p.ws) {
      sendJson(p.ws, {
        type: 'CREATURE_VOTE_PROGRESS',
        ...buildCreatureVoteProgress(room, p.team),
        myVote: room.creatureVotes.get(p.id) || null
      });
    }
  }
}

function startCreatureVoting(room) {
  clearRoomTimers(room);
  room.state = 'creature_vote';
  room.creatureVotes = new Map();

  const payloadBase = {
    creatures: REPRESENTATIVE_CREATURES,
    durationSec: CREATURE_VOTE_SECONDS,
    expedition: buildExpeditionSnapshot(room)
  };

  sendJson(room.hostWs, { type: 'CREATURE_VOTE_STARTED', ...payloadBase });
  for (const p of room.players.values()) {
    if (!p.isBot && p.ws) {
      sendJson(p.ws, { type: 'CREATURE_VOTE_STARTED', ...payloadBase, myTeam: p.team });
    }
  }

  for (const p of room.players.values()) {
    if (p.isBot) {
      const t = setTimeout(() => {
        if (room.state !== 'creature_vote') return;
        const randC = REPRESENTATIVE_CREATURES[Math.floor(Math.random() * REPRESENTATIVE_CREATURES.length)];
        room.creatureVotes.set(p.id, randC.maDaiDien);
        broadcastCreatureVoteProgress(room);
        maybeAdvancePhaseEarly(room);
      }, 800 + Math.random() * 800);
      room.botTimers.push(t);
    }
  }

  broadcastCreatureVoteProgress(room);
  schedulePhaseTimer(room, CREATURE_VOTE_SECONDS, () => finishCreatureVoting(room));
}

function pickWinningCreatureForTeam(room, letter) {
  const members = getTeamPlayers(room, letter);
  const tally = new Map();
  for (const m of members) {
    const cid = room.creatureVotes.get(m.id);
    if (cid) tally.set(cid, (tally.get(cid) || 0) + 1);
  }
  if (tally.size === 0) {
    return REPRESENTATIVE_CREATURES[letter === 'A' ? 0 : 2];
  }
  let maxVotes = 0;
  for (const v of tally.values()) {
    if (v > maxVotes) maxVotes = v;
  }
  const tiedIds = [...tally.entries()].filter(([, v]) => v === maxVotes).map(([cid]) => cid);
  return getCreatureById(tiedIds[Math.floor(Math.random() * tiedIds.length)]);
}

function finishCreatureVoting(room) {
  if (!room || room.state !== 'creature_vote') return;
  clearRoomTimers(room);
  room.state = 'creature_result';

  const creatureA = pickWinningCreatureForTeam(room, 'A');
  const creatureB = pickWinningCreatureForTeam(room, 'B');
  room.teams.A.creatureId = creatureA.maDaiDien;
  room.teams.B.creatureId = creatureB.maDaiDien;

  broadcastRoomLobby(room);

  const resultPayload = {
    type: 'CREATURE_VOTE_FINISHED',
    durationSec: CREATURE_REVEAL_SECONDS,
    teamA: creatureA,
    teamB: creatureB,
    expedition: buildExpeditionSnapshot(room)
  };

  sendJson(room.hostWs, resultPayload);
  for (const p of room.players.values()) {
    if (!p.isBot && p.ws) {
      sendJson(p.ws, { ...resultPayload, myTeam: p.team });
    }
  }

  schedulePhaseTimer(room, CREATURE_REVEAL_SECONDS, () => {
    dispatchQuestion(room, 0);
  });
}

// ============================================================================
// PHA 2: QUÁI THÚ / BOSS A.I RA ĐÒN CÂU HỎI -> TRẢ LỜI ĐÚNG ĐỂ NẠP ĐIỂM AP!
// ============================================================================
function dispatchQuestion(room, index) {
  clearRoomTimers(room);
  room.currentIndex = index;
  room.state = 'question';
  room.currentAnswers = new Map();
  room.questionStartedAt = Date.now();

  const q = room.questions[index];
  const currentBoss = getCurrentBoss(room);

  sendJson(room.hostWs, {
    type: 'NEW_QUESTION',
    questionIndex: index,
    totalQuestions: room.questions.length,
    question: q.question,
    options: q.options,
    difficulty: q.difficulty,
    timeLimitSec: room.timeLimitSec,
    totalPlayers: room.players.size,
    currentBoss,
    expedition: buildExpeditionSnapshot(room)
  });

  for (const p of room.players.values()) {
    if (!p.isBot && p.ws) {
      sendJson(p.ws, {
        type: 'PLAYER_NEW_QUESTION',
        questionIndex: index,
        totalQuestions: room.questions.length,
        question: q.question,
        options: q.options,
        timeLimitSec: room.timeLimitSec,
        myTeam: p.team,
        currentBoss
      });
    }
  }

  for (const p of room.players.values()) {
    if (p.isBot) {
      const delayMs = 1300 + Math.floor(Math.random() * Math.min(4000, room.timeLimitSec * 500));
      const t = setTimeout(() => {
        if (room.state !== 'question' || room.currentIndex !== index) return;
        const willBeCorrect = Math.random() < 0.7;
        const wrongChoices = [0, 1, 2, 3].filter((x) => x !== q.correctAnswer);
        const opt = willBeCorrect
          ? q.correctAnswer
          : wrongChoices[Math.floor(Math.random() * wrongChoices.length)];
        recordPlayerAnswer(room, p, opt, delayMs);
      }, delayMs);
      room.botTimers.push(t);
    }
  }

  schedulePhaseTimer(room, room.timeLimitSec + 0.35, () => {
    revealCurrentQuestion(room);
  });
}

function recordPlayerAnswer(room, player, optionIndex, explicitMs = null) {
  if (!room || room.state !== 'question' || room.currentAnswers.has(player.id)) return;

  const responseTimeMs = explicitMs ?? Math.max(50, Date.now() - room.questionStartedAt);
  const maxTimeMs = room.timeLimitSec * 1000;
  const q = room.questions[room.currentIndex];
  const isCorrect = optionIndex === q.correctAnswer && responseTimeMs <= maxTimeMs + 500;

  let pointsEarned = 0;
  if (isCorrect) {
    const speedFactor = 1 - Math.min(responseTimeMs, maxTimeMs) / (2 * maxTimeMs);
    const baseSpeedPts = Math.round(1000 * speedFactor);
    player.streak += 1;
    if (player.streak > player.bestStreak) player.bestStreak = player.streak;
    const streakBonus =
      player.streak >= 5 ? 500 : player.streak >= 3 ? 200 : player.streak >= 2 ? 100 : 0;
    pointsEarned = baseSpeedPts + streakBonus;
    player.score += pointsEarned;
    player.correctCount += 1;
  } else {
    player.streak = 0;
  }

  player.totalTimeMs += responseTimeMs;
  player.history.push({
    questionId: q.id,
    selectedOption: optionIndex,
    isCorrect,
    responseTimeMs,
    pointsEarned
  });

  room.currentAnswers.set(player.id, {
    optionIndex,
    isCorrect,
    responseTimeMs,
    pointsEarned,
    team: player.team
  });

  if (!player.isBot && player.ws) {
    sendJson(player.ws, {
      type: 'ANSWER_LOCKED',
      optionIndex,
      responseTimeMs
    });
  }

  sendJson(room.hostWs, {
    type: 'ANSWER_COUNT_UPDATED',
    answeredCount: room.currentAnswers.size,
    totalPlayers: room.players.size
  });

  if (room.players.size > 0 && room.currentAnswers.size >= room.players.size) {
    setTimeout(() => revealCurrentQuestion(room), 300);
  } else {
    maybeAdvancePhaseEarly(room);
  }
}

function revealCurrentQuestion(room) {
  if (!room || room.state !== 'question') return;
  clearRoomTimers(room);
  room.state = 'reveal';

  const q = room.questions[room.currentIndex];
  const leaderboard = getSortedLeaderboard(room);

  const optionCounts = [0, 0, 0, 0];
  for (const ans of room.currentAnswers.values()) {
    if (ans.optionIndex >= 0 && ans.optionIndex < 4) {
      optionCounts[ans.optionIndex]++;
    }
  }

  for (const p of room.players.values()) {
    if (!room.currentAnswers.has(p.id)) {
      p.streak = 0;
    }
  }

  const calcTeamRound = (letter) => {
    const members = getTeamPlayers(room, letter);
    let sumPts = 0;
    let correctCnt = 0;
    for (const m of members) {
      const a = room.currentAnswers.get(m.id);
      if (a) {
        sumPts += a.pointsEarned;
        if (a.isCorrect) correctCnt += 1;
      }
    }
    const accuracy = members.length > 0 ? correctCnt / members.length : 0;
    const avg = members.length > 0 ? sumPts / members.length : 0;
    return {
      totalPlayers: members.length,
      correct: correctCnt,
      accuracy,
      sumPts,
      average: Number(avg.toFixed(1)),
      teamScoreGain: Math.round(avg)
    };
  };

  const statA = calcTeamRound('A');
  const statB = calcTeamRound('B');
  const isTie = Math.abs(statA.average - statB.average) < 0.01;

  // Cả 2 bên cùng tập trả lời câu hỏi khi Boss tấn công:
  // Trả lời đúng càng nhiều càng có nhiều Điểm Hành Động (AP), đội nhanh hơn nhận thêm +1 AP thưởng tốc độ!
  const computeApReward = (stat, isFaster) => {
    if (stat.correct === 0) return 1; // Hồi 1 AP cơ bản
    let ap = stat.accuracy >= 0.8 ? 4 : stat.accuracy >= 0.5 ? 3 : 2;
    if (isFaster) ap += 1;
    return Math.min(5, ap);
  };

  const apGainA = computeApReward(statA, !isTie && statA.average > statB.average);
  const apGainB = computeApReward(statB, !isTie && statB.average > statA.average);

  room.teams.A.score += statA.teamScoreGain;
  room.teams.B.score += statB.teamScoreGain;
  room.teams.A.ap = Math.min(16, room.teams.A.ap + apGainA);
  room.teams.B.ap = Math.min(16, room.teams.B.ap + apGainB);

  const roundWinnerTeam = isTie ? null : statA.average > statB.average ? 'A' : 'B';
  room.lastQuizWon = {
    A: statA.correct > 0,
    B: statB.correct > 0
  };

  broadcastRoomLobby(room);

  sendJson(room.hostWs, {
    type: 'QUESTION_REVEALED',
    questionIndex: room.currentIndex,
    totalQuestions: room.questions.length,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    optionCounts,
    roundWinnerTeam,
    currentBoss: getCurrentBoss(room),
    teamRound: {
      A: { ...statA, apEarned: apGainA, apTotal: room.teams.A.ap, teamScore: room.teams.A.score },
      B: { ...statB, apEarned: apGainB, apTotal: room.teams.B.ap, teamScore: room.teams.B.score }
    },
    leaderboard: leaderboard.slice(0, 10),
    nextPhase: 'action_vote',
    durationSec: QUESTION_REVEAL_SECONDS
  });

  for (const p of room.players.values()) {
    if (p.isBot || !p.ws) continue;
    const myAns = room.currentAnswers.get(p.id);
    const myRankObj = leaderboard.find((x) => x.id === p.id);
    const myTeamStat =
      p.team === 'A'
        ? { ...statA, apEarned: apGainA, ap: room.teams.A.ap }
        : { ...statB, apEarned: apGainB, ap: room.teams.B.ap };
    const oppTeamStat = p.team === 'A' ? { ...statB } : { ...statA };

    sendJson(p.ws, {
      type: 'PLAYER_QUESTION_RESULT',
      isCorrect: Boolean(myAns?.isCorrect),
      pointsEarned: myAns?.pointsEarned || 0,
      responseTimeMs: myAns?.responseTimeMs ?? null,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      totalScore: p.score,
      streak: p.streak,
      rank: myRankObj ? myRankObj.rank : 1,
      totalPlayers: leaderboard.length,
      myTeam: p.team,
      roundWinnerTeam,
      myTeamStat,
      oppTeamStat,
      durationSec: QUESTION_REVEAL_SECONDS
    });
  }

  schedulePhaseTimer(room, QUESTION_REVEAL_SECONDS, () => {
    startActionVoting(room);
  });
}

// ============================================================================
// PHA 3: BẦU CHỌN HÀNH ĐỘNG (CÔNG / THỦ / SPECIAL / 🎲 GAMBLING 3 XÚC XẮC)
//        & ĐẤU TRÍ VỚI QUÁI THÚ A.I HỌC CHIẾN THUẬT!
// ============================================================================
function isSkillAffordableForTeam(skill, teamAp) {
  if (skill.isGambling) {
    return teamAp >= (skill.minApRequired || 3);
  }
  return skill.apCost <= teamAp;
}

function decideTeamMove(room, letter) {
  const team = room.teams[letter];
  const creature = getCreatureById(team.creatureId);
  const skills = buildSkillsWithGambling(creature, team.ap);
  const skillById = new Map(skills.map((s) => [s.maSkill, s]));

  const members = getTeamPlayers(room, letter);
  const tallyMap = new Map();
  let totalVotes = 0;

  for (const m of members) {
    const v = room.skillVotes.get(m.id);
    if (!v) continue;
    const sk = skillById.get(Number(v.skillId));
    if (!sk || !isSkillAffordableForTeam(sk, team.ap)) continue;
    totalVotes += 1;
    const cur = tallyMap.get(sk.maSkill) || { skill: sk, votes: 0, firstVoteAt: v.votedAt };
    cur.votes += 1;
    if (v.votedAt < cur.firstVoteAt) cur.firstVoteAt = v.votedAt;
    tallyMap.set(sk.maSkill, cur);
  }

  const candidates = [...tallyMap.values()].sort(
    (a, b) => b.votes - a.votes || a.firstVoteAt - b.firstVoteAt
  );

  if (candidates.length === 0) {
    const fallbackAtk = skills.find((s) => s.loaiSkill === 'ATTACK' && s.apCost === 0) || skills[0];
    return {
      action: fallbackAtk.loaiSkill,
      skill: fallbackAtk,
      votes: 0,
      totalVotes,
      totalMembers: members.length,
      reason: 'no_votes',
      breakdown: []
    };
  }

  // Tính tổng phiếu theo 3 nhóm hành động: ATTACK | DEFEND | GAMBLE
  const groupVotes = { ATTACK: 0, DEFEND: 0, GAMBLE: 0 };
  for (const c of candidates) {
    groupVotes[c.skill.loaiSkill] = (groupVotes[c.skill.loaiSkill] || 0) + c.votes;
  }

  const topGroupScore = Math.max(groupVotes.ATTACK, groupVotes.DEFEND, groupVotes.GAMBLE);
  const topGroups = Object.keys(groupVotes).filter((g) => groupVotes[g] === topGroupScore);
  const chosenAction =
    topGroups.length === 1
      ? topGroups[0]
      : candidates.find((c) => topGroups.includes(c.skill.loaiSkill)).skill.loaiSkill;

  const inAction = candidates.filter((c) => c.skill.loaiSkill === chosenAction);
  const chosen = inAction[0];

  return {
    action: chosenAction,
    skill: chosen.skill,
    votes: chosen.votes,
    totalVotes,
    totalMembers: members.length,
    reason: topGroups.length > 1 ? 'tie' : 'majority',
    breakdown: candidates.map((c) => ({ skillId: c.skill.maSkill, votes: c.votes }))
  };
}

function broadcastSkillVoteProgress(room) {
  const decA = decideTeamMove(room, 'A');
  const decB = decideTeamMove(room, 'B');
  const summary = {
    A: { voted: decA.totalVotes, total: decA.totalMembers },
    B: { voted: decB.totalVotes, total: decB.totalMembers }
  };

  sendJson(room.hostWs, {
    type: 'BATTLE_VOTE_PROGRESS',
    summary
  });

  for (const p of room.players.values()) {
    if (p.isBot || !p.ws) continue;
    const myDec = p.team === 'A' ? decA : decB;
    const myVote = room.skillVotes.get(p.id);
    sendJson(p.ws, {
      type: 'BATTLE_VOTE_PROGRESS',
      summary,
      myTeam: p.team,
      ap: room.teams[p.team].ap,
      mySkillId: myVote ? myVote.skillId : null,
      votes: myDec.breakdown,
      leading: {
        skillId: myDec.skill?.maSkill ?? null,
        skillName: myDec.skill?.tenSkill ?? '',
        action: myDec.action,
        votes: myDec.votes,
        reason: myDec.reason
      }
    });
  }
}

function startActionVoting(room) {
  if (!room || room.state === 'finished') return;
  clearRoomTimers(room);
  room.state = 'action_vote';
  room.skillVotes = new Map();

  const creatureA = getCreatureById(room.teams.A.creatureId);
  const creatureB = getCreatureById(room.teams.B.creatureId);
  const currentBoss = getCurrentBoss(room);

  // Phát dự báo trạng thái AI (không lộ nước đi sắp tới của Boss, chỉ hiện IQ & cảnh báo mức độ đọc bài!)
  const aiBrain = room.expedition.aiBrain;
  const specA = creatureA.skills.find((s) => s.isSpecial);
  const specB = creatureB.skills.find((s) => s.isSpecial);
  const previewPredA = aiBrain.predictTeamProbabilities('A', room.teams.A.hp, room.teams.A.ap >= (specA?.apCost || 4));
  const previewPredB = aiBrain.predictTeamProbabilities('B', room.teams.B.hp, room.teams.B.ap >= (specB?.apCost || 4));

  sendJson(room.hostWs, {
    type: 'BATTLE_ACTION_STARTED',
    roundNumber: room.currentIndex + 1,
    totalRounds: room.questions.length,
    durationSec: ACTION_VOTE_SECONDS,
    currentBoss,
    expedition: buildExpeditionSnapshot(room),
    aiPreview: {
      iqLevel: currentBoss.iqLevel,
      aiTier: currentBoss.aiTier,
      predA: previewPredA,
      predB: previewPredB
    },
    teamA: {
      hp: room.teams.A.hp,
      maxHp: room.teams.A.maxHp,
      kills: room.teams.A.kills,
      score: room.teams.A.score,
      creature: creatureA
    },
    teamB: {
      hp: room.teams.B.hp,
      maxHp: room.teams.B.maxHp,
      kills: room.teams.B.kills,
      score: room.teams.B.score,
      creature: creatureB
    }
  });

  for (const p of room.players.values()) {
    if (p.isBot || !p.ws) continue;
    const myCreature = p.team === 'A' ? creatureA : creatureB;
    const myAp = room.teams[p.team].ap;
    sendJson(p.ws, {
      type: 'BATTLE_ACTION_STARTED',
      roundNumber: room.currentIndex + 1,
      totalRounds: room.questions.length,
      durationSec: ACTION_VOTE_SECONDS,
      myTeam: p.team,
      ap: myAp,
      hp: room.teams[p.team].hp,
      kills: room.teams[p.team].kills,
      oppKills: room.teams[p.team === 'A' ? 'B' : 'A'].kills,
      creature: myCreature,
      currentBoss,
      skills: buildSkillsWithGambling(myCreature, myAp)
    });
  }

  // Nếu có Bot hỗ trợ test -> Bot cũng biết cân nhắc Thủ khi máu thấp, hoặc thử Gambling / Special!
  for (const p of room.players.values()) {
    if (p.isBot) {
      const t = setTimeout(() => {
        if (room.state !== 'action_vote') return;
        const tState = room.teams[p.team];
        const cr = getCreatureById(tState.creatureId);
        const allSkills = buildSkillsWithGambling(cr, tState.ap);
        const affordable = allSkills.filter((s) => isSkillAffordableForTeam(s, tState.ap));

        let chosen = affordable[0];
        if (tState.hp <= 38 && Math.random() < 0.65) {
          const defs = affordable.filter((s) => s.loaiSkill === 'DEFEND');
          chosen = defs[defs.length - 1] || chosen;
        } else {
          const spec = affordable.find((s) => s.isSpecial);
          const gamble = affordable.find((s) => s.isGambling);
          if (gamble && tState.ap >= 5 && Math.random() < 0.35) {
            chosen = gamble;
          } else if (spec) {
            chosen = spec;
          } else {
            const atks = affordable.filter((s) => s.loaiSkill === 'ATTACK');
            chosen = atks[atks.length - 1] || chosen;
          }
        }
        room.skillVotes.set(p.id, { skillId: chosen.maSkill, votedAt: Date.now() });
        broadcastSkillVoteProgress(room);
        maybeAdvancePhaseEarly(room);
      }, 1000 + Math.random() * 1100);
      room.botTimers.push(t);
    }
  }

  broadcastSkillVoteProgress(room);
  schedulePhaseTimer(room, ACTION_VOTE_SECONDS, () => resolveBattleRound(room));
}

function resolveBattleRound(room) {
  if (!room || room.state !== 'action_vote') return;
  clearRoomTimers(room);
  room.state = 'battle_result';

  const creatureA = getCreatureById(room.teams.A.creatureId);
  const creatureB = getCreatureById(room.teams.B.creatureId);
  const specCostA = creatureA.skills.find((s) => s.isSpecial)?.apCost || 4;
  const specCostB = creatureB.skills.find((s) => s.isSpecial)?.apCost || 4;

  const currentBoss = getCurrentBoss(room);
  const bossBeforeSnapshot = { ...currentBoss };
  const aiBrain = room.expedition.aiBrain;

  // 1. BỘ NÃO A.I RA QUYẾT ĐỊNH TRƯỚC KHI LẬT PHIẾU NGƯỜI CHƠI!
  const bossDecision = aiBrain.chooseBossMove(
    currentBoss,
    { hp: room.teams.A.hp, ap: room.teams.A.ap, canAffordSpecial: room.teams.A.ap >= specCostA },
    { hp: room.teams.B.hp, ap: room.teams.B.ap, canAffordSpecial: room.teams.B.ap >= specCostB }
  );

  // 2. CHỐT PHIẾU BẦU CỦA PHE A & PHE B
  const decA = decideTeamMove(room, 'A');
  const decB = decideTeamMove(room, 'B');

  const evaluateTeamAttackOnBoss = (letter, dec, creature) => {
    const team = room.teams[letter];
    const sk = dec.skill;
    const specialRef = creature.skills.find((s) => s.isSpecial);
    let apSpent = sk.isGambling ? team.ap : sk.apCost;
    apSpent = Math.min(team.ap, Math.max(0, apSpent));

    let rawAttack = sk.attackPower || 0;
    let pierce = sk.xuyenGiap || 0;
    let pierceAll = false;
    let selfHeal = sk.hoiMau || 0;
    let selfBacklash = 0;
    let diceResult = null;
    let moveCategory = 'ATTACK';

    if (sk.isGambling) {
      moveCategory = 'GAMBLE';
      diceResult = rollThreeGamblingDice(apSpent, specialRef?.attackPower || 36);
      rawAttack = diceResult.attackPower;
      pierceAll = diceResult.pierceAllArmor;
      selfHeal += diceResult.selfHeal;
      selfBacklash = diceResult.selfBacklash;
    } else if (sk.isSpecial) {
      moveCategory = 'SPECIAL';
    } else if (sk.loaiSkill === 'DEFEND') {
      moveCategory = 'DEFEND';
    }

    // Sát thương gây lên Boss A.I (nếu Boss bật FORTIFY_GUARD sẽ chặn đòn trừ khi Gambling xuyên 100% giáp!)
    let damageToBoss = 0;
    let blockedByBoss = 0;
    let counterFromBoss = 0;

    if (rawAttack > 0) {
      if (bossDecision.action === 'FORTIFY_GUARD' && !pierceAll) {
        const effectiveBossGuard = Math.max(0, currentBoss.guardPower - pierce);
        damageToBoss = Math.max(2, rawAttack - effectiveBossGuard);
        blockedByBoss = Math.max(0, rawAttack - damageToBoss);
        counterFromBoss = currentBoss.counterDmg || 0;
      } else {
        damageToBoss = rawAttack;
      }
    } else if (sk.loaiSkill === 'DEFEND' && sk.phanDon > 0 && bossDecision.action !== 'FORTIFY_GUARD') {
      // Khi đội bật Khiên Phản Đòn và Boss lao vào tấn công -> Boss ăn sát thương phản đòn!
      damageToBoss = sk.phanDon;
    }

    return {
      letter,
      moveCategory,
      skill: sk,
      apSpent,
      damageToBoss,
      blockedByBoss,
      counterFromBoss,
      defensePower: sk.loaiSkill === 'DEFEND' ? sk.defensePower : 0,
      selfHeal,
      selfBacklash,
      diceResult
    };
  };

  const evalA = evaluateTeamAttackOnBoss('A', decA, creatureA);
  const evalB = evaluateTeamAttackOnBoss('B', decB, creatureB);

  // Trừ AP đã dùng
  room.teams.A.ap = Math.max(0, room.teams.A.ap - evalA.apSpent);
  room.teams.B.ap = Math.max(0, room.teams.B.ap - evalB.apSpent);

  room.teams.A.totalDamageDealt += evalA.damageToBoss;
  room.teams.B.totalDamageDealt += evalB.damageToBoss;

  // 3. CẬP NHẬT MÁU BOSS A.I & XÉT ĐỘI GIÀNH CHIẾN CÔNG HẠ GỤC (KILL CREDIT 💀)
  const totalDamageOnBoss = evalA.damageToBoss + evalB.damageToBoss;
  let bossDefeated = false;
  let killWinner = null;
  let nextBoss = null;
  let overkillDmg = 0;

  if (totalDamageOnBoss >= currentBoss.currentHp && currentBoss.currentHp > 0) {
    bossDefeated = true;
    overkillDmg = totalDamageOnBoss - currentBoss.currentHp;
    currentBoss.currentHp = 0;

    // Xác định đội tung đòn kết liễu uy lực hơn trong hiệp hạ gục
    if (evalA.damageToBoss > evalB.damageToBoss) {
      killWinner = 'A';
    } else if (evalB.damageToBoss > evalA.damageToBoss) {
      killWinner = 'B';
    } else {
      killWinner = room.teams.A.score >= room.teams.B.score ? 'A' : 'B';
    }

    currentBoss.defeatedBy = killWinner;
    room.teams[killWinner].kills += 1;
    room.teams[killWinner].defeatedMonsters.push({
      tileIndex: currentBoss.tileIndex,
      name: currentBoss.name,
      icon: currentBoss.icon
    });

    // Tiến lên 1 ô trên Bàn cờ 20 Sinh vật (2 model sinh vật đi tiếp lắc người về phía trước!)
    if (room.expedition.currentTileIdx + 1 < room.expedition.board.length) {
      room.expedition.currentTileIdx += 1;
      nextBoss = room.expedition.board[room.expedition.currentTileIdx];
      // Sát thương dư chấn nhẹ (tối đa 35% máu quái sau) giúp nhịp 20 câu đi mượt qua bàn cờ
      if (overkillDmg > 4) {
        const carry = Math.min(Math.floor(nextBoss.maxHp * 0.35), Math.floor(overkillDmg * 0.35));
        nextBoss.currentHp = Math.max(10, nextBoss.currentHp - carry);
      }
    } else {
      room.expedition.allCleared = true;
    }
  } else {
    currentBoss.currentHp = Math.max(0, currentBoss.currentHp - totalDamageOnBoss);
  }

  // 4. TÍNH ĐÒN TẤN CÔNG / PHẢN KÍCH CỦA BOSS A.I LÊN PHE A & PHE B
  //    (Nếu Boss bị hạ gục chớp nhoáng ngay trong hiệp này, đòn quẫy cuối của Boss giảm 40% uy lực)
  const bossStrikeScale = bossDefeated ? 0.6 : 1.0;

  const applyBossDamageToTeam = (letter, evalSelf) => {
    const team = room.teams[letter];
    const hpBefore = team.hp;
    let incomingFromBoss = 0;

    if (bossDecision.action === 'NORMAL_STRIKE') {
      incomingFromBoss = Math.round(currentBoss.baseAtk * bossStrikeScale);
    } else if (bossDecision.action === 'BOSS_SPECIAL') {
      // Nhắm trọng tâm vào phe đang lộ điểm yếu nhất mà A.I vừa phát hiện!
      const focusMult = bossDecision.targetFocus === letter ? 1.0 : 0.72;
      incomingFromBoss = Math.round(currentBoss.specialAtk * focusMult * bossStrikeScale);
    }

    const blocked = Math.min(incomingFromBoss, evalSelf.defensePower);
    const netBossStrike = Math.max(0, incomingFromBoss - evalSelf.defensePower);
    const totalDamageTaken = netBossStrike + evalSelf.counterFromBoss + evalSelf.selfBacklash;

    let hpAfter = Math.max(0, hpBefore - totalDamageTaken);
    let knockedDownRecovered = false;

    if (hpAfter === 0) {
      // Choáng hồi sức để tiếp tục hành trình 20 câu: mất sạch AP hiện tại, hồi lại 45 HP!
      knockedDownRecovered = true;
      team.ap = 0;
      hpAfter = 45;
    } else if (evalSelf.selfHeal > 0) {
      hpAfter = Math.min(team.maxHp, hpAfter + evalSelf.selfHeal);
    }

    team.hp = hpAfter;

    return {
      hpBefore,
      hp: hpAfter,
      damageToBoss: evalSelf.damageToBoss,
      blockedByBoss: evalSelf.blockedByBoss,
      damageTaken: totalDamageTaken,
      counterTaken: evalSelf.counterFromBoss,
      selfBacklash: evalSelf.selfBacklash,
      blocked,
      healed: knockedDownRecovered ? 0 : evalSelf.selfHeal,
      knockedDownRecovered,
      diceResult: evalSelf.diceResult,
      apSpent: evalSelf.apSpent
    };
  };

  const resA = applyBossDamageToTeam('A', evalA);
  const resB = applyBossDamageToTeam('B', evalB);

  // 5. TÍNH TÍN HIỆU THƯỞNG (REWARD) ĐỂ BỘ NÃO Q-LEARNING CỦA A.I KHÔN HƠN Ở HIỆP SAU!
  let aiReward = 0;
  if (bossDecision.action === 'FORTIFY_GUARD') {
    const blockedTotal = evalA.blockedByBoss + evalB.blockedByBoss;
    const caughtSpecial = evalA.moveCategory === 'SPECIAL' || evalB.moveCategory === 'SPECIAL';
    aiReward = caughtSpecial ? 16 + blockedTotal * 0.3 : blockedTotal > 0 ? 5 : -8;
  } else if (bossDecision.action === 'BOSS_SPECIAL') {
    const dealtTotal = resA.damageTaken + resB.damageTaken;
    const gotBlocked = resA.blocked + resB.blocked > 22;
    aiReward = gotBlocked ? -6 : 8 + dealtTotal * 0.35;
  } else {
    aiReward = (resA.damageTaken + resB.damageTaken) * 0.25 - totalDamageOnBoss * 0.1;
  }
  if (resA.knockedDownRecovered || resB.knockedDownRecovered) aiReward += 12;

  aiBrain.learnFromRoundOutcome(
    { A: evalA.moveCategory, B: evalB.moveCategory },
    aiReward
  );

  room.expedition.lastAiTelemetry = {
    bossName: bossBeforeSnapshot.name,
    bossAction: bossDecision.action,
    iqLevel: bossBeforeSnapshot.iqLevel,
    aiTier: bossBeforeSnapshot.aiTier,
    reasoning: bossDecision.reasoning,
    predictions: bossDecision.predictions,
    learnedSamples: bossDecision.learnedSamples + 1
  };

  const isMatchOver =
    room.expedition.allCleared || room.currentIndex + 1 >= room.questions.length;

  const hasSpecialOrGamble = Boolean(
    decA.skill.isSpecial ||
      decB.skill.isSpecial ||
      decA.skill.isGambling ||
      decB.skill.isGambling ||
      bossDecision.action === 'BOSS_SPECIAL'
  );
  // Cộng thêm 2.2s nếu hạ xong Boss để kịp trình chiếu cảnh 2 sinh vật đi tiếp lắc người về phía trước!
  const animSec =
    BATTLE_ANIM_SECONDS + (hasSpecialOrGamble ? 1.2 : 0) + (bossDefeated ? 2.2 : 0);

  broadcastRoomLobby(room);

  const buildBattlePayload = (viewerTeam = null, isHost = false) => ({
    type: 'BATTLE_RESOLVED',
    roundNumber: room.currentIndex + 1,
    totalRounds: room.questions.length,
    durationSec: animSec,
    finished: isMatchOver,
    bossBefore: bossBeforeSnapshot,
    bossAfterHp: bossDefeated ? 0 : currentBoss.currentHp,
    bossDecision: {
      action: bossDecision.action,
      specialName: bossBeforeSnapshot.specialName,
      targetFocus: bossDecision.targetFocus,
      reasoning: bossDecision.reasoning,
      iqLevel: bossBeforeSnapshot.iqLevel,
      aiTier: bossBeforeSnapshot.aiTier,
      predictions: bossDecision.predictions
    },
    bossDefeated,
    killWinner,
    marchToNextBoss: Boolean(bossDefeated && nextBoss),
    nextBoss: nextBoss ? { ...nextBoss } : null,
    expedition: buildExpeditionSnapshot(room),
    teamA: {
      action: decA.action,
      skill: decA.skill,
      votes: decA.votes,
      voted: decA.totalVotes,
      total: decA.totalMembers,
      reason: decA.reason,
      ...resA,
      kills: room.teams.A.kills,
      totalDamageDealt: room.teams.A.totalDamageDealt,
      ap: isHost || viewerTeam === 'A' ? room.teams.A.ap : null,
      score: room.teams.A.score,
      creature: creatureA
    },
    teamB: {
      action: decB.action,
      skill: decB.skill,
      votes: decB.votes,
      voted: decB.totalVotes,
      total: decB.totalMembers,
      reason: decB.reason,
      ...resB,
      kills: room.teams.B.kills,
      totalDamageDealt: room.teams.B.totalDamageDealt,
      ap: isHost || viewerTeam === 'B' ? room.teams.B.ap : null,
      score: room.teams.B.score,
      creature: creatureB
    }
  });

  sendJson(room.hostWs, buildBattlePayload(null, true));
  for (const p of room.players.values()) {
    if (!p.isBot && p.ws) {
      sendJson(p.ws, { ...buildBattlePayload(p.team, false), myTeam: p.team });
    }
  }

  schedulePhaseTimer(room, animSec, () => {
    if (isMatchOver) {
      finishMatch(room);
    } else {
      dispatchQuestion(room, room.currentIndex + 1);
    }
  });
}

// ============================================================================
// NGÂN HÀNG 1.081+ CÂU HỎI EVOLIFE RAM POOL
// ============================================================================
async function selectQuestionsByTopic(topic, count) {
  const pool = await quizRouter.getOrWarmupQuizPool();
  let candidates = pool.allQuestions;

  if (topic === 'neutral') {
    candidates = pool.neutralQuestions;
  } else if (topic === 'cosmos') {
    candidates = pool.allQuestions.filter((q) => q.creature_id >= 301 && q.creature_id <= 312);
  } else if (topic === 'mesozoic') {
    const dinoIds = new Set([8, 99, 100, 102, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249]);
    candidates = pool.allQuestions.filter((q) => dinoIds.has(q.creature_id));
  } else if (topic === 'paleozoic') {
    candidates = pool.allQuestions.filter(
      (q) => (q.creature_id >= 7 && q.creature_id <= 12) || (q.creature_id >= 204 && q.creature_id <= 230)
    );
  } else if (topic === 'cenozoic') {
    candidates = pool.allQuestions.filter(
      (q) => q.creature_id === 101 || q.creature_id === 103 || (q.creature_id >= 250 && q.creature_id <= 264)
    );
  }

  if (!candidates || candidates.length === 0) {
    candidates = pool.allQuestions;
  }

  return quizRouter.pickRandomItems(candidates, count);
}

// ============================================================================
// GẮN SERVER HTTP + WEBSOCKET VÀO EXPRESS CHÍNH
// ============================================================================
function attachKahootLanServer(httpServer, expressApp) {
  expressApp.get('/api/lan/network-info', async (req, res) => {
    try {
      const pin = req.query.pin || '';
      const clientPort = req.query.clientPort || '5173';
      const selectedHost = req.query.host;
      const interfaces = getLanAddresses();
      const chosenIp = selectedHost || interfaces[0].address;
      const joinUrl = pin
        ? `http://${chosenIp}:${clientPort}/?pin=${pin}`
        : `http://${chosenIp}:${clientPort}`;
      const qrDataUrl = await QRCode.toDataURL(joinUrl, {
        margin: 1,
        width: 240,
        color: { dark: '#00f5ff', light: '#0a0a1f' }
      });

      res.json({ chosenIp, joinUrl, qrDataUrl, interfaces });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  expressApp.get('/api/lan/room/:pin', (req, res) => {
    const pin = String(req.params.pin || '').trim();
    if (!/^\d{6}$/.test(pin)) {
      return res.status(400).json({ message: 'Mã PIN phải gồm đúng 6 chữ số.' });
    }
    const room = rooms.get(pin);
    if (!room) {
      return res.status(404).json({ message: 'Không tìm thấy phòng với mã PIN 6 số này!' });
    }
    if (room.state === 'finished') {
      return res.status(409).json({ message: 'Phòng thi đấu này đã kết thúc!' });
    }
    return res.json({
      pin: room.pin,
      roomTitle: room.title,
      state: room.state,
      avatars: PLAYER_AVATARS,
      teamCounts: {
        A: getTeamPlayers(room, 'A').length,
        B: getTeamPlayers(room, 'B').length
      }
    });
  });

  expressApp.get('/api/lan/creatures', (_req, res) => {
    res.json(REPRESENTATIVE_CREATURES);
  });

  expressApp.get('/api/lan/expedition-board', (_req, res) => {
    res.json({
      board: EXPEDITION_BOARD_20,
      aiMemory: getSharedMemorySummary()
    });
  });

  const wss = new WebSocketServer({ server: httpServer, path: '/ws-kahoot' });

  wss.on('connection', (ws, req) => {
    const clientIp = req.socket?.remoteAddress || '';
    ws.meta = { role: null, pin: null, playerId: null, clientIp };

    ws.on('message', async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      // 1. CHỦ PHÒNG TẠO PHÒNG MỚI (MẶC ĐỊNH CHUẨN 1 TRẬN 20 CÂU HỎI & BÀN CỜ 20 QUÁI A.I!)
      if (msg.type === 'HOST_CREATE_ROOM') {
        const pin = generatePin();
        const count = Math.min(Math.max(Number(msg.questionCount) || 20, 3), 30);
        const timeLimitSec = Math.min(Math.max(Number(msg.timeLimitSec) || 15, 5), 45);
        const topic = msg.topic || 'all';
        const questions = await selectQuestionsByTopic(topic, count);
        const lanList = getLanAddresses();
        const hostIp = msg.preferredIp || lanList[0].address;
        const clientPort = msg.clientPort || '5173';
        const joinUrl = `http://${hostIp}:${clientPort}/?pin=${pin}`;
        const qrDataUrl = await QRCode.toDataURL(joinUrl, {
          margin: 1,
          width: 240,
          color: { dark: '#00f5ff', light: '#0a0a1f' }
        });

        const boardCopy = EXPEDITION_BOARD_20.map((tile) => ({
          ...tile,
          currentHp: tile.maxHp,
          defeatedBy: null
        }));

        const room = {
          pin,
          title: String(msg.roomTitle || 'Viễn Chinh Săn 20 Quái Thú A.I').trim().slice(0, 80) || 'Viễn Chinh Săn 20 Quái Thú A.I',
          topic,
          hostWs: ws,
          hostIp,
          timeLimitSec,
          questions,
          players: new Map(),
          departedPlayers: [],
          teams: {
            A: { key: 'A', name: 'Phe A', hp: 100, maxHp: 100, ap: 1, score: 0, kills: 0, totalDamageDealt: 0, defeatedMonsters: [], creatureId: null },
            B: { key: 'B', name: 'Phe B', hp: 100, maxHp: 100, ap: 1, score: 0, kills: 0, totalDamageDealt: 0, defeatedMonsters: [], creatureId: null }
          },
          expedition: {
            board: boardCopy,
            currentTileIdx: 0,
            allCleared: false,
            aiBrain: new MatchDinoAiBrain(),
            lastAiTelemetry: null
          },
          teamHadHumans: { A: false, B: false },
          state: 'lobby',
          pausedFrom: null,
          pausedRemainingSec: 0,
          phaseEndsAt: 0,
          phaseTimer: null,
          phaseCallback: null,
          botTimers: [],
          currentIndex: -1,
          creatureVotes: new Map(),
          currentAnswers: new Map(),
          skillVotes: new Map(),
          questionStartedAt: 0
        };

        rooms.set(pin, room);
        ws.meta = { role: 'host', pin, playerId: null, clientIp };

        sendJson(ws, {
          type: 'ROOM_CREATED',
          pin,
          roomTitle: room.title,
          topic,
          questionCount: questions.length,
          timeLimitSec,
          hostIp,
          joinUrl,
          qrDataUrl,
          interfaces: lanList,
          avatars: PLAYER_AVATARS,
          expedition: buildExpeditionSnapshot(room)
        });

        broadcastRoomLobby(room);
      }

      // 1B. KIỂM TRA MÃ PIN 6 SỐ
      else if (msg.type === 'CHECK_PIN') {
        const pin = String(msg.pin || '').trim();
        if (!/^\d{6}$/.test(pin)) {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Mã PIN phải gồm đúng 6 chữ số!' });
        }
        const room = rooms.get(pin);
        if (!room) {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Không tìm thấy phòng với mã PIN này!' });
        }
        if (room.state === 'finished') {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Phòng thi đấu này đã kết thúc!' });
        }
        if (room.state !== 'lobby') {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Phòng đang trong hành trình săn Boss, vui lòng đợi ván mới!' });
        }
        sendJson(ws, {
          type: 'PIN_VERIFIED',
          pin: room.pin,
          roomTitle: room.title,
          avatars: PLAYER_AVATARS,
          teamCounts: {
            A: getTeamPlayers(room, 'A').length,
            B: getTeamPlayers(room, 'B').length
          }
        });
      }

      // 2. NGƯỜI CHƠI VÀO PHÒNG
      else if (msg.type === 'PLAYER_JOIN') {
        const pin = String(msg.pin || '').trim();
        const nickname = String(msg.nickname || '').trim().slice(0, 24);
        const rawAvatar = String(msg.avatar || '🧬').trim();
        const avatar = PLAYER_AVATARS.includes(rawAvatar) ? rawAvatar : '🧬';
        const room = rooms.get(pin);

        if (!/^\d{6}$/.test(pin) || !room) {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Không tìm thấy phòng với mã PIN 6 số này!' });
        }
        if (!nickname) {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Vui lòng nhập Biệt danh của bạn!' });
        }
        if (room.state === 'finished') {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Phòng thi đấu này đã kết thúc!' });
        }
        if (room.state !== 'lobby') {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Trận đấu đã bắt đầu, không thể thêm người mới giữa trận!' });
        }

        const dup = getPlayersArray(room).some(
          (p) => p.nickname.toLowerCase() === nickname.toLowerCase()
        );
        if (dup) {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Biệt danh này đã có người sử dụng trong phòng!' });
        }

        const countA = getTeamPlayers(room, 'A').length;
        const countB = getTeamPlayers(room, 'B').length;
        const assignedTeam =
          msg.preferredTeam === 'A' || msg.preferredTeam === 'B'
            ? msg.preferredTeam
            : countA <= countB
            ? 'A'
            : 'B';

        const playerId = `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const player = {
          id: playerId,
          nickname,
          avatar,
          team: assignedTeam,
          isBot: false,
          ws,
          clientIp,
          score: 0,
          correctCount: 0,
          streak: 0,
          bestStreak: 0,
          totalTimeMs: 0,
          history: []
        };

        room.players.set(playerId, player);
        ws.meta = { role: 'player', pin, playerId, clientIp };

        sendJson(ws, {
          type: 'JOINED_SUCCESS',
          pin,
          playerId,
          nickname,
          avatar,
          team: assignedTeam,
          roomTitle: room.title,
          roomState: room.state,
          avatars: PLAYER_AVATARS
        });

        broadcastRoomLobby(room);
      }

      // 2B. ĐỔI PHE TRONG SẢNH CHỜ
      else if (msg.type === 'PLAYER_SWITCH_TEAM') {
        const room = rooms.get(ws.meta.pin);
        if (!room || ws.meta.role !== 'player') return;
        if (room.state !== 'lobby') {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Chỉ được đổi phe khi đang ở trong Sảnh chờ!' });
        }
        const player = room.players.get(ws.meta.playerId);
        if (!player) return;
        const nextTeam = msg.team === 'B' ? 'B' : 'A';
        player.team = nextTeam;
        sendJson(ws, { type: 'TEAM_SWITCHED', team: nextTeam });
        broadcastRoomLobby(room);
      }

      // 2C. ĐỔI BIỆT DANH & AVATAR TRONG SẢNH CHỜ
      else if (msg.type === 'PLAYER_UPDATE_PROFILE') {
        const room = rooms.get(ws.meta.pin);
        if (!room || ws.meta.role !== 'player') return;
        if (room.state !== 'lobby') {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Chỉ được đổi biệt danh & icon trong Sảnh chờ!' });
        }
        const player = room.players.get(ws.meta.playerId);
        if (!player) return;

        const nextNick = String(msg.nickname || '').trim().slice(0, 24);
        const nextAvatar = PLAYER_AVATARS.includes(msg.avatar) ? msg.avatar : player.avatar;
        if (!nextNick) {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Biệt danh không được để trống!' });
        }

        const dup = getPlayersArray(room).some(
          (p) => p.id !== player.id && p.nickname.toLowerCase() === nextNick.toLowerCase()
        );
        if (dup) {
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Biệt danh này đã được sử dụng trong phòng!' });
        }

        player.nickname = nextNick;
        player.avatar = nextAvatar;
        sendJson(ws, { type: 'PROFILE_UPDATED', nickname: nextNick, avatar: nextAvatar });
        broadcastRoomLobby(room);
      }

      // 2D. HOST THÊM / XÓA BOT ĐỒNG ĐỘI HỖ TRỢ DEMO NHANH
      else if (msg.type === 'HOST_ADD_BOT') {
        const room = rooms.get(ws.meta.pin);
        if (!room || ws.meta.role !== 'host' || room.state !== 'lobby') return;
        const team = msg.team === 'B' ? 'B' : 'A';
        const botIndex = getPlayersArray(room).filter((p) => p.isBot).length + 1;
        const botNames = ['HunterBot', 'RexPartner', 'TriceraAlly', 'StegoMate', 'SpinoScout', 'CosmosAlly'];
        const botId = `bot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const botAvatar = PLAYER_AVATARS[botIndex % PLAYER_AVATARS.length];
        room.players.set(botId, {
          id: botId,
          nickname: `${botNames[(botIndex - 1) % botNames.length]} #${botIndex}`,
          avatar: botAvatar,
          team,
          isBot: true,
          ws: null,
          clientIp: '127.0.0.1',
          score: 0,
          correctCount: 0,
          streak: 0,
          bestStreak: 0,
          totalTimeMs: 0,
          history: []
        });
        broadcastRoomLobby(room);
      }

      else if (msg.type === 'HOST_REMOVE_PLAYER') {
        const room = rooms.get(ws.meta.pin);
        if (!room || ws.meta.role !== 'host' || room.state !== 'lobby') return;
        const target = room.players.get(msg.playerId);
        if (!target) return;
        if (target.ws) {
          sendJson(target.ws, { type: 'ROOM_CLOSED', message: 'Chủ phòng đã mời bạn rời sảnh chờ.' });
        }
        room.players.delete(target.id);
        broadcastRoomLobby(room);
      }

      // 2E. RỜI PHÒNG -> XÉT XỬ THUA BỎ CUỘC TỨC THÌ NẾU CẢ ĐỘI RỜI GIỮA CHỪNG!
      else if (msg.type === 'PLAYER_LEAVE') {
        const { role, pin, playerId } = ws.meta || {};
        const room = rooms.get(pin);
        if (!room || role !== 'player' || !playerId) return;

        const quitter = room.players.get(playerId);
        ws.meta = { role: null, pin: null, playerId: null, clientIp };
        if (!quitter) return;

        room.players.delete(playerId);
        if (room.state !== 'lobby') {
          room.departedPlayers.push({ ...quitter, ws: null, departed: true });
        }
        sendJson(ws, { type: 'LEFT_ROOM_OK' });
        broadcastRoomLobby(room);

        if (room.state !== 'lobby' && room.state !== 'finished') {
          checkAndResolveTeamForfeit(room, quitter);
        }
      }

      // 3. HOST BẮT ĐẦU HÀNH TRÌNH SĂN 20 QUÁI THÚ A.I
      else if (msg.type === 'HOST_START_GAME') {
        const room = rooms.get(ws.meta.pin);
        if (!room || ws.meta.role !== 'host' || room.state !== 'lobby') return;

        const countA = getTeamPlayers(room, 'A').length;
        const countB = getTeamPlayers(room, 'B').length;
        if (countA < 1 || countB < 1) {
          return sendJson(ws, {
            type: 'ERROR_MSG',
            message: 'Mỗi phe (Phe A và Phe B) cần ít nhất 1 người chơi trước khi bắt đầu!'
          });
        }

        room.teamHadHumans = {
          A: getHumanPlayers(room, 'A').length > 0,
          B: getHumanPlayers(room, 'B').length > 0
        };

        startCreatureVoting(room);
      }

      // 4. BÌNH CHỌN CHIẾN THẦN ĐẠI DIỆN
      else if (msg.type === 'PLAYER_VOTE_CREATURE') {
        const room = rooms.get(ws.meta.pin);
        if (!room || room.state !== 'creature_vote') return;
        const player = room.players.get(ws.meta.playerId);
        if (!player) return;

        const cid = Number(msg.creatureId);
        if (!REPRESENTATIVE_CREATURES.some((c) => c.maDaiDien === cid)) return;

        room.creatureVotes.set(player.id, cid);
        broadcastCreatureVoteProgress(room);
        maybeAdvancePhaseEarly(room);
      }

      // 5. NỘP ĐÁP ÁN CÂU HỎI KHI BOSS TẤN CÔNG
      else if (msg.type === 'PLAYER_SUBMIT_ANSWER') {
        const room = rooms.get(ws.meta.pin);
        if (!room || room.state !== 'question') return;
        const player = room.players.get(ws.meta.playerId);
        if (!player) return;
        recordPlayerAnswer(room, player, Number(msg.optionIndex));
      }

      // 6. BẦU CHỌN KỸ NĂNG HOẶC 🎲 XÚC XẮC GAMBLING TẤT TAY AP!
      else if (msg.type === 'PLAYER_VOTE_SKILL') {
        const room = rooms.get(ws.meta.pin);
        if (!room || room.state !== 'action_vote') return;
        const player = room.players.get(ws.meta.playerId);
        if (!player) return;

        const teamState = room.teams[player.team];
        const creature = getCreatureById(teamState.creatureId);
        const skills = buildSkillsWithGambling(creature, teamState.ap);
        const skill = skills.find((s) => s.maSkill === Number(msg.skillId));
        if (!skill) return;

        if (!isSkillAffordableForTeam(skill, teamState.ap)) {
          const reqAp = skill.isGambling ? skill.minApRequired : skill.apCost;
          return sendJson(ws, {
            type: 'ERROR_MSG',
            message: `Phe ${player.team} hiện có ${teamState.ap} AP, cần tối thiểu ${reqAp} AP để chọn ${skill.tenSkill}!`
          });
        }

        room.skillVotes.set(player.id, {
          skillId: skill.maSkill,
          votedAt: Date.now()
        });
        broadcastSkillVoteProgress(room);
        maybeAdvancePhaseEarly(room);
      }

      // 7. TẠM DỪNG / TIẾP TỤC
      else if (msg.type === 'HOST_PAUSE_GAME') {
        const room = rooms.get(ws.meta.pin);
        if (!room || ws.meta.role !== 'host') return;
        if (['lobby', 'finished', 'paused'].includes(room.state)) return;

        if (room.phaseTimer) {
          clearTimeout(room.phaseTimer);
          room.phaseTimer = null;
        }
        room.pausedFrom = room.state;
        room.pausedRemainingSec = Math.max(1, (room.phaseEndsAt - Date.now()) / 1000);
        room.state = 'paused';

        const pauseMsg = {
          type: 'GAME_PAUSED',
          pausedFrom: room.pausedFrom,
          remainingSec: Math.ceil(room.pausedRemainingSec)
        };
        sendJson(room.hostWs, pauseMsg);
        for (const p of room.players.values()) {
          if (!p.isBot && p.ws) sendJson(p.ws, pauseMsg);
        }
      }

      else if (msg.type === 'HOST_RESUME_GAME') {
        const room = rooms.get(ws.meta.pin);
        if (!room || ws.meta.role !== 'host' || room.state !== 'paused') return;

        room.state = room.pausedFrom;
        const remSec = Math.max(1, room.pausedRemainingSec || 5);
        const cb = room.phaseCallback;
        room.pausedFrom = null;

        if (cb) {
          schedulePhaseTimer(room, remSec, cb);
        }

        const resumeMsg = {
          type: 'GAME_RESUMED',
          state: room.state,
          remainingSec: Math.ceil(remSec)
        };
        sendJson(room.hostWs, resumeMsg);
        for (const p of room.players.values()) {
          if (!p.isBot && p.ws) sendJson(p.ws, resumeMsg);
        }
      }

      // 8. HOST CHUYỂN NHANH PHA HIỆN TẠI
      else if (msg.type === 'HOST_NEXT_STEP') {
        const room = rooms.get(ws.meta.pin);
        if (!room || ws.meta.role !== 'host') return;

        if (room.state === 'creature_vote') {
          finishCreatureVoting(room);
        } else if (room.state === 'creature_result') {
          dispatchQuestion(room, 0);
        } else if (room.state === 'question') {
          revealCurrentQuestion(room);
        } else if (room.state === 'reveal') {
          startActionVoting(room);
        } else if (room.state === 'action_vote') {
          resolveBattleRound(room);
        } else if (room.state === 'battle_result') {
          if (room.expedition.allCleared || room.currentIndex + 1 >= room.questions.length) {
            finishMatch(room);
          } else {
            dispatchQuestion(room, room.currentIndex + 1);
          }
        }
      }
    });

    ws.on('close', () => {
      const { role, pin, playerId } = ws.meta || {};
      if (!pin || !rooms.has(pin)) return;
      const room = rooms.get(pin);

      if (role === 'host') {
        clearRoomTimers(room);
        for (const p of room.players.values()) {
          if (!p.isBot && p.ws) {
            sendJson(p.ws, { type: 'ROOM_CLOSED', message: 'Chủ phòng đã đóng phòng thi đấu.' });
          }
        }
        rooms.delete(pin);
      } else if (role === 'player' && playerId && room.players.has(playerId)) {
        const quitter = room.players.get(playerId);
        room.players.delete(playerId);

        if (room.state === 'lobby') {
          broadcastRoomLobby(room);
        } else if (room.state !== 'finished') {
          room.departedPlayers.push({ ...quitter, ws: null, departed: true });
          broadcastRoomLobby(room);
          checkAndResolveTeamForfeit(room, quitter);
        }
      }
    });
  });

  console.log('[Kahoot LAN 20-Monster AI Gauntlet TCP/WS] Sẵn sàng tại ws://0.0.0.0:5000/ws-kahoot');
}

module.exports = { attachKahootLanServer, REPRESENTATIVE_CREATURES, PLAYER_AVATARS, GAMBLE_SKILL_ID };
