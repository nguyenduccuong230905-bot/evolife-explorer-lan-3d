// ============================================================================
// backend/lan/kahootLanServer.js — Máy Chủ Đấu Trường LAN 2 Đội (TCP/WebSocket)
// Hợp nhất kiến trúc:
//   1. Sảnh chờ 2 Phe (Phe A vs Phe B), Mã PIN 6 số, Chọn Biệt danh & Icon
//      người dùng, Đổi Phe, Tạm dừng/Tiếp tục & Bầu chọn Kỹ năng (của bạn A).
//   2. Ngân hàng 1.081+ câu hỏi EvoLife Explorer trên RAM Pool (< 0.2ms, tuyệt đối
//      KHÔNG dùng bộ quiz cũ của bạn A).
//   3. Cơ chế Chiến đấu Khủng long Đại diện (HP, AP ẩn theo phe, Khiên, Xuyên giáp,
//      Phản đòn, Hồi máu & Tuyệt kỹ Special cảm hứng từ Jurassic Park Builder).
//   4. Cơ chế XỬ THẮNG / THUA TỨC THÌ (Mid-Game Team Forfeit) nếu toàn bộ người
//      chơi của 1 đội rời phòng hoặc mất kết nối giữa chừng!
// ============================================================================

const os = require('os');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');
const db = require('../config/db');
const quizRouter = require('../routes/quizzes');

const rooms = new Map(); // Key: pin (6 chữ số) -> Room Object trên RAM

// Bộ Icon đại diện người dùng kế thừa từ giao diện của bạn A (+ mở rộng cổ sinh)
const PLAYER_AVATARS = ['🧬', '🦖', '🦕', '🐙', '🦋', '🚀', '🦈', '🦣'];

// Thời lượng các pha (giây)
const CREATURE_VOTE_SECONDS = 20;
const CREATURE_REVEAL_SECONDS = 4;
const ACTION_VOTE_SECONDS = 22;
const QUESTION_REVEAL_SECONDS = 5;
const BATTLE_ANIM_SECONDS = 7;

// ============================================================================
// DANH SÁCH 8 CHIẾN THẦN SINH VẬT ĐẠI DIỆN & BỘ KỸ NĂNG CHIẾN ĐẤU
// Mỗi sinh vật gắn trực tiếp model .glb thật & âm thanh .mp3 ElevenLabs của dự án,
// gồm: 1 Công 0 AP, 1 Thủ 0 AP, 1 Chiến thuật 2 AP, 1 TUYỆT KỸ SPECIAL JPB (3-4 AP)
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
      { maSkill: 801, tenSkill: 'Cắn Xé', loaiSkill: 'ATTACK', apCost: 0, attackPower: 14, defensePower: 0, xuyenGiap: 0, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'bite', moTa: 'Cú đớp hàm răng sắc nhọn cơ bản.' },
      { maSkill: 802, tenSkill: 'Gầm Uy Hiếp', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 6, xuyenGiap: 0, phanDon: 2, hoiMau: 0, isSpecial: false, animType: 'guard', moTa: 'Tiếng gầm áp đảo giảm nhẹ sát thương.' },
      { maSkill: 803, tenSkill: 'Nghiền Giáp Xương', loaiSkill: 'ATTACK', apCost: 2, attackPower: 22, defensePower: 0, xuyenGiap: 12, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'heavy_bite', moTa: 'Lực cắn 6 tấn xuyên thủng 12 điểm giáp.' },
      { maSkill: 804, tenSkill: 'Cú Cắn Bạo Chúa (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 38, defensePower: 0, xuyenGiap: 10, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_theropod_special', moTa: 'Tuyệt kỹ Maxed JPB: Gầm vang trời, lao tới táp liên hoàn 3 đòn hủy diệt!' }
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
      { maSkill: 1001, tenSkill: 'Vuốt Thủy Quái', loaiSkill: 'ATTACK', apCost: 0, attackPower: 13, defensePower: 0, xuyenGiap: 3, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'claw', moTa: 'Vung móng vuốt khổng lồ xé giáp.' },
      { maSkill: 1002, tenSkill: 'Vây Buồm Chắn Sóng', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 7, xuyenGiap: 0, phanDon: 0, hoiMau: 2, isSpecial: false, animType: 'guard', moTa: 'Dựng vây lưng hấp thụ nhiệt và hồi 2 HP.' },
      { maSkill: 1003, tenSkill: 'Đớp Hàm Cá Sấu', loaiSkill: 'ATTACK', apCost: 2, attackPower: 23, defensePower: 0, xuyenGiap: 8, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'heavy_bite', moTa: 'Lao nhanh cắn khóa mục tiêu, xuyên 8 giáp.' },
      { maSkill: 1004, tenSkill: 'Cuồng Nộ Đầm Lầy (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 36, defensePower: 0, xuyenGiap: 14, phanDon: 0, hoiMau: 5, isSpecial: true, animType: 'jpb_spino_special', moTa: 'Tuyệt kỹ Maxed JPB: Cào song vuốt kết hợp đớp cổ và hấp thụ 5 HP!' }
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
      { maSkill: 2461, tenSkill: 'Húc Ba Sừng', loaiSkill: 'ATTACK', apCost: 0, attackPower: 11, defensePower: 0, xuyenGiap: 0, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'ram', moTa: 'Húc trực diện bằng cặp sừng dài.' },
      { maSkill: 2462, tenSkill: 'Khiên Diềm Xương Cổ', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 10, xuyenGiap: 0, phanDon: 4, hoiMau: 0, isSpecial: false, animType: 'guard', moTa: 'Diềm xương cổ chặn 10 sát thương, húc trả 4.' },
      { maSkill: 2463, tenSkill: 'Tường Sừng Bấtại', loaiSkill: 'DEFEND', apCost: 2, attackPower: 0, defensePower: 24, xuyenGiap: 0, phanDon: 12, hoiMau: 0, isSpecial: false, animType: 'fortress', moTa: 'Chĩa sừng kiên cố chặn 24 DMG và phản 12 DMG.' },
      { maSkill: 2464, tenSkill: 'Thiết Thiết Xung Kích (SPECIAL)', loaiSkill: 'ATTACK', apCost: 3, attackPower: 31, defensePower: 0, xuyenGiap: 12, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_horn_special', moTa: 'Tuyệt kỹ Maxed JPB: Dậm chân lấy đà rồi húc tung đối thủ lên không!' }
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
      { maSkill: 2471, tenSkill: 'Vuốt Liềm Xé Gió', loaiSkill: 'ATTACK', apCost: 0, attackPower: 12, defensePower: 0, xuyenGiap: 6, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'claw', moTa: 'Đòn chém nhanh xuyên 6 điểm phòng thủ.' },
      { maSkill: 2472, tenSkill: 'Nhảy Né Linh Hoạt', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 8, xuyenGiap: 0, phanDon: 0, hoiMau: 2, isSpecial: false, animType: 'guard', moTa: 'Lách người né đòn, hồi nhẹ 2 HP.' },
      { maSkill: 2473, tenSkill: 'Phục Kích Trong Bụi', loaiSkill: 'DEFEND', apCost: 2, attackPower: 0, defensePower: 16, xuyenGiap: 0, phanDon: 6, hoiMau: 8, isSpecial: false, animType: 'fortress', moTa: 'Ẩn mình hồi 8 HP và phản kích 6 DMG.' },
      { maSkill: 2474, tenSkill: 'Đột Kích Bầy Đàn (SPECIAL)', loaiSkill: 'ATTACK', apCost: 3, attackPower: 30, defensePower: 0, xuyenGiap: 20, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_raptor_special', moTa: 'Tuyệt kỹ Maxed JPB: Tung mình nhảy bổ lên lưng đối phương cào xé xuyên 20 giáp!' }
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
      { maSkill: 2391, tenSkill: 'Quật Đuôi Nặng', loaiSkill: 'ATTACK', apCost: 0, attackPower: 11, defensePower: 0, xuyenGiap: 2, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'tail', moTa: 'Xoay hông quật đuôi gai vào mục tiêu.' },
      { maSkill: 2392, tenSkill: 'Tấm Xương Lưng Chắn', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 9, xuyenGiap: 0, phanDon: 5, hoiMau: 0, isSpecial: false, animType: 'guard', moTa: 'Dựng hàng tấm xương đỡ đòn, phản 5 DMG.' },
      { maSkill: 2393, tenSkill: 'Phản Đòn Gai Nhọn', loaiSkill: 'DEFEND', apCost: 2, attackPower: 0, defensePower: 15, xuyenGiap: 0, phanDon: 18, hoiMau: 0, isSpecial: false, animType: 'fortress', moTa: 'Ai lao vào tấn công sẽ hứng trọn 18 DMG gai đuôi!' },
      { maSkill: 2394, tenSkill: 'Xoáy Đuôi Thagomizer (SPECIAL)', loaiSkill: 'ATTACK', apCost: 3, attackPower: 32, defensePower: 0, xuyenGiap: 14, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_tail_special', moTa: 'Tuyệt kỹ Maxed JPB: Xoay 360 độ quật 4 chiếc gai đuôi xuyên nát giáp!' }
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
      { maSkill: 1021, tenSkill: 'Bước Chân Nghìn Cân', loaiSkill: 'ATTACK', apCost: 0, attackPower: 11, defensePower: 0, xuyenGiap: 0, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'stomp', moTa: 'Dậm chân trước làm rung chuyển mặt đất.' },
      { maSkill: 1022, tenSkill: 'Thân Hình Đồ Sộ', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 9, xuyenGiap: 0, phanDon: 0, hoiMau: 4, isSpecial: false, animType: 'guard', moTa: 'Chịu đòn vững chãi và tự hồi 4 HP.' },
      { maSkill: 1023, tenSkill: 'Sức Sống Nguyên Sinh', loaiSkill: 'DEFEND', apCost: 3, attackPower: 0, defensePower: 18, xuyenGiap: 0, phanDon: 0, hoiMau: 16, isSpecial: false, animType: 'fortress', moTa: 'Chặn 18 sát thương và hồi phục mạnh 16 HP!' },
      { maSkill: 1024, tenSkill: 'Địa Chấn Huỷ Diệt (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 34, defensePower: 0, xuyenGiap: 8, phanDon: 0, hoiMau: 6, isSpecial: true, animType: 'jpb_stomp_special', moTa: 'Tuyệt kỹ Maxed JPB: Chồm cao hai chân trước rồi giáng sấm sét địa chấn!' }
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
      { maSkill: 9901, tenSkill: 'Táp Hàm Xoáy Nước', loaiSkill: 'ATTACK', apCost: 0, attackPower: 13, defensePower: 0, xuyenGiap: 2, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'bite', moTa: 'Lao vọt lên táp gọn mục tiêu.' },
      { maSkill: 9902, tenSkill: 'Lặn Sâu Né Đòn', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 9, xuyenGiap: 0, phanDon: 0, hoiMau: 2, isSpecial: false, animType: 'guard', moTa: 'Ẩn dưới lớp sóng giảm sát thương.' },
      { maSkill: 9903, tenSkill: 'Quẫy Đuôi Sóng Thần', loaiSkill: 'ATTACK', apCost: 2, attackPower: 22, defensePower: 0, xuyenGiap: 9, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'tail', moTa: 'Tạo cột sóng va đập xuyên 9 giáp.' },
      { maSkill: 9904, tenSkill: 'Vực Thẳm Tử Thần (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 37, defensePower: 0, xuyenGiap: 12, phanDon: 0, hoiMau: 0, isSpecial: true, animType: 'jpb_marine_special', moTa: 'Tuyệt kỹ Maxed JPB: Phóng vọt lên không trung đớp trọn mục tiêu xuống đáy biển!' }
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
      { maSkill: 2611, tenSkill: 'Quật Ngà Xoắn', loaiSkill: 'ATTACK', apCost: 0, attackPower: 12, defensePower: 0, xuyenGiap: 0, phanDon: 0, hoiMau: 0, isSpecial: false, animType: 'ram', moTa: 'Dùng cặp ngà cong hất văng đối thủ.' },
      { maSkill: 2612, tenSkill: 'Lớp Lông Băng Giá', loaiSkill: 'DEFEND', apCost: 0, attackPower: 0, defensePower: 10, xuyenGiap: 0, phanDon: 2, hoiMau: 2, isSpecial: false, animType: 'guard', moTa: 'Bộ lông dày chống chịu 10 DMG và hồi 2 HP.' },
      { maSkill: 2613, tenSkill: 'Gầm Vang Băng Tuyết', loaiSkill: 'DEFEND', apCost: 2, attackPower: 0, defensePower: 20, xuyenGiap: 0, phanDon: 8, hoiMau: 6, isSpecial: false, animType: 'fortress', moTa: ' Vừa chặn 20 DMG, phản 8 DMG vừa hồi 6 HP.' },
      { maSkill: 2614, tenSkill: 'Bão Tuyết Ngà Khổng Lồ (SPECIAL)', loaiSkill: 'ATTACK', apCost: 4, attackPower: 35, defensePower: 0, xuyenGiap: 10, phanDon: 0, hoiMau: 5, isSpecial: true, animType: 'jpb_horn_special', moTa: 'Tuyệt kỹ Maxed JPB: Rống vang Kỷ Băng Hà, càn quét bằng ngà khổng lồ và hồi 5 HP!' }
    ]
  }
];

function getCreatureById(id) {
  return (
    REPRESENTATIVE_CREATURES.find((c) => Number(c.maDaiDien) === Number(id)) ||
    REPRESENTATIVE_CREATURES[0]
  );
}

// Phát hiện và xếp hạng ưu tiên địa chỉ IPv4 LAN thật (Wi-Fi / Ethernet > VPN > Card ảo)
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

// Xây dựng trạng thái Sảnh & Bảng điểm 2 Phe (ẩn AP của phe đối phương đối với người chơi!)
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

// Lưu lịch sử phòng thi đấu LAN xuống MySQL khi kết thúc ván (Batch Insert)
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
// KẾT THÚC TRẬN ĐẤU (BÌNH THƯỜNG HOẶC DO ĐỐI PHƯƠNG BỎ CUỘC GIỮA CHỪNG)
// ============================================================================
function finishMatch(room, opts = {}) {
  if (!room || room.state === 'finished') return;
  clearRoomTimers(room);
  room.state = 'finished';

  const hpA = room.teams.A.hp;
  const hpB = room.teams.B.hp;
  const scoreA = room.teams.A.score;
  const scoreB = room.teams.B.score;

  let winnerTeam = opts.winnerTeam ?? null;
  const forfeit = Boolean(opts.forfeit);
  const forfeitTeam = opts.forfeitTeam || null;
  const aborted = Boolean(opts.aborted);
  let decidedByScore = false;

  if (!forfeit && !aborted) {
    if (hpA !== hpB) {
      winnerTeam = hpA > hpB ? 'A' : 'B';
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
      reason = 'Cả hai phe đều đã rời phòng — Trận đấu kết thúc không có đội thắng.';
    } else if (winnerTeam) {
      const winName = winnerTeam === 'A' ? 'Phe A' : 'Phe B';
      if (hpA <= 0 || hpB <= 0) {
        reason = `Chiến thần của ${winName} đã hạ đo ván đối phương trên Đấu trường 3D!`;
      } else if (decidedByScore) {
        reason = `Hai phe ngang máu (${hpA} HP) — ${winName} chiến thắng nhờ Tổng điểm Trắc nghiệm cao hơn!`;
      } else {
        reason = `${winName} giành chiến thắng chung cuộc với lượng HP áp đảo (${winnerTeam === 'A' ? hpA : hpB} HP)!`;
      }
    } else {
      reason = 'Trận đấu khép lại với tỷ số HÒA kịch tính giữa Phe A và Phe B!';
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
    decidedByScore,
    reason,
    hpA,
    hpB,
    scoreA,
    scoreB,
    teamA: {
      key: 'A',
      name: 'Phe A',
      hp: hpA,
      maxHp: room.teams.A.maxHp,
      score: scoreA,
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
      creatureId: creatureB.maDaiDien,
      creatureName: creatureB.tenDaiDien,
      creatureIcon: creatureB.bieuTuong,
      modelUrl: creatureB.modelUrl,
      archetype: creatureB.archetype
    },
    leaderboard: finalLeaderboard
  };

  sendJson(room.hostWs, {
    type: 'GAME_FINISHED',
    ...summaryPayload
  });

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
// CƠ CHẾ XÉT THẮNG THUA KHI 1 ĐỘI TẤT CẢ NGƯỜI TRONG ĐÓ BỎ NGANG GIỮA CHỪNG
// Kích hoạt ngay lập tức khi người chơi bấm "Rời phòng" hoặc đóng tab/mất mạng!
// ============================================================================
function checkAndResolveTeamForfeit(room, quitter) {
  if (!room || room.state === 'lobby' || room.state === 'finished') return false;

  // Nếu đầu trận phe đó có người thật tham gia -> đếm số người thật còn lại.
  // Nếu đầu trận phe đó chỉ có Bot (chế độ test 1 mình) -> đếm tổng thành viên còn lại của phe đó.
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

  // Nếu cả 2 phe vẫn còn người chơi, kiểm tra xem những người còn lại đã hoàn tất pha hiện tại chưa
  maybeAdvancePhaseEarly(room);
  return false;
}

function maybeAdvancePhaseEarly(room) {
  if (!room || room.state === 'paused') return;
  const humans = getHumanPlayers(room);
  if (humans.length === 0) return;

  if (room.state === 'creature_vote') {
    const allVoted = humans.every((p) => room.creatureVotes.has(p.id));
    if (allVoted) {
      setTimeout(() => finishCreatureVoting(room), 300);
    }
  } else if (room.state === 'question') {
    const allAnswered = humans.every((p) => room.currentAnswers.has(p.id));
    if (allAnswered) {
      setTimeout(() => revealCurrentQuestion(room), 300);
    }
  } else if (room.state === 'action_vote') {
    const allVoted = humans.every((p) => room.skillVotes.has(p.id));
    if (allVoted) {
      setTimeout(() => resolveBattleRound(room), 300);
    }
  }
}

// ============================================================================
// PHA 1: BÌNH CHỌN CHIẾN THẦN SINH VẬT ĐẠI DIỆN CHO PHE A & PHE B
// ============================================================================
function buildCreatureVoteProgress(room, viewerTeam = null) {
  const summary = {};
  for (const letter of ['A', 'B']) {
    const members = getTeamPlayers(room, letter);
    const votedList = members.filter((m) => room.creatureVotes.has(m.id));
    summary[`team${letter}`] = {
      voted: votedList.length,
      total: members.length
    };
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
  const hostProg = buildCreatureVoteProgress(room, null);
  sendJson(room.hostWs, { type: 'CREATURE_VOTE_PROGRESS', ...hostProg });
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
    durationSec: CREATURE_VOTE_SECONDS
  };

  sendJson(room.hostWs, {
    type: 'CREATURE_VOTE_STARTED',
    ...payloadBase
  });

  for (const p of room.players.values()) {
    if (!p.isBot && p.ws) {
      sendJson(p.ws, {
        type: 'CREATURE_VOTE_STARTED',
        ...payloadBase,
        myTeam: p.team
      });
    }
  }

  // Nếu có Bot hỗ trợ test -> Bot tự vote ngẫu nhiên sau 1.2s
  for (const p of room.players.values()) {
    if (p.isBot) {
      const t = setTimeout(() => {
        if (room.state !== 'creature_vote') return;
        const randC = REPRESENTATIVE_CREATURES[Math.floor(Math.random() * REPRESENTATIVE_CREATURES.length)];
        room.creatureVotes.set(p.id, randC.maDaiDien);
        broadcastCreatureVoteProgress(room);
        maybeAdvancePhaseEarly(room);
      }, 900 + Math.random() * 900);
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
    const fallbackIdx = letter === 'A' ? 0 : 2; // Mặc định Phe A: T-Rex, Phe B: Triceratops
    return REPRESENTATIVE_CREATURES[fallbackIdx];
  }
  let maxVotes = 0;
  for (const v of tally.values()) {
    if (v > maxVotes) maxVotes = v;
  }
  const tiedIds = [...tally.entries()].filter(([, v]) => v === maxVotes).map(([cid]) => cid);
  const chosenId = tiedIds[Math.floor(Math.random() * tiedIds.length)];
  return getCreatureById(chosenId);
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
    teamB: creatureB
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
// PHA 2: ĐẤU TRÍ TRẮC NGHIỆM EVOLIFE (1.081 CÂU RAM POOL) ĐỂ TÍCH ĐIỂM & NẠP AP
// ============================================================================
function dispatchQuestion(room, index) {
  clearRoomTimers(room);
  room.currentIndex = index;
  room.state = 'question';
  room.currentAnswers = new Map();
  room.questionStartedAt = Date.now();

  const q = room.questions[index];

  sendJson(room.hostWs, {
    type: 'NEW_QUESTION',
    questionIndex: index,
    totalQuestions: room.questions.length,
    question: q.question,
    options: q.options,
    difficulty: q.difficulty,
    timeLimitSec: room.timeLimitSec,
    totalPlayers: room.players.size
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
        myTeam: p.team
      });
    }
  }

  // Bot trả lời mô phỏng tự nhiên nếu phòng có bật Bot test
  for (const p of room.players.values()) {
    if (p.isBot) {
      const delayMs = 1500 + Math.floor(Math.random() * Math.min(4500, room.timeLimitSec * 600));
      const t = setTimeout(() => {
        if (room.state !== 'question' || room.currentIndex !== index) return;
        const willBeCorrect = Math.random() < 0.65;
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
    setTimeout(() => revealCurrentQuestion(room), 320);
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

  // Tính điểm trung bình mỗi Phe (công bằng kể cả khi 2 đội lệch sĩ số, giống công thức bạn A!)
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
    const avg = members.length > 0 ? sumPts / members.length : 0;
    return {
      totalPlayers: members.length,
      correct: correctCnt,
      sumPts,
      average: Number(avg.toFixed(1)),
      teamScoreGain: Math.round(avg)
    };
  };

  const statA = calcTeamRound('A');
  const statB = calcTeamRound('B');
  const isTie = Math.abs(statA.average - statB.average) < 0.01;

  // Thưởng AP chiến đấu: Đội thắng lượt nhận +4 AP (đủ tung Tuyệt kỹ Special!),
  // đội về nhì nếu có người trả lời đúng nhận +2 AP tích lũy, hòa > 0 nhận +3 AP mỗi bên!
  let apGainA = 0;
  let apGainB = 0;
  if (isTie) {
    if (statA.average > 0) {
      apGainA = 3;
      apGainB = 3;
    } else {
      apGainA = 1;
      apGainB = 1;
    }
  } else if (statA.average > statB.average) {
    apGainA = 4;
    apGainB = statB.correct > 0 ? 2 : 1;
  } else {
    apGainB = 4;
    apGainA = statA.correct > 0 ? 2 : 1;
  }

  room.teams.A.score += statA.teamScoreGain;
  room.teams.B.score += statB.teamScoreGain;
  room.teams.A.ap = Math.min(12, room.teams.A.ap + apGainA);
  room.teams.B.ap = Math.min(12, room.teams.B.ap + apGainB);

  const roundWinnerTeam = isTie ? null : statA.average > statB.average ? 'A' : 'B';

  broadcastRoomLobby(room);

  sendJson(room.hostWs, {
    type: 'QUESTION_REVEALED',
    questionIndex: room.currentIndex,
    totalQuestions: room.questions.length,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    optionCounts,
    roundWinnerTeam,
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
    const myTeamStat = p.team === 'A' ? { ...statA, apEarned: apGainA, ap: room.teams.A.ap } : { ...statB, apEarned: apGainB, ap: room.teams.B.ap };
    const oppTeamStat = p.team === 'A' ? { ...statB } : { ...statA }; // Ẩn AP phe đối thủ!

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
// PHA 3: BẦU CHỌN KỸ NĂNG CÔNG / THỦ & XỬ LÝ GIAO TRANH KHỦNG LONG 3D
// Giữ nguyên luật bình chọn & công thức Công/Thủ/Xuyên giáp/Phản đòn/Hồi máu của bạn A!
// ============================================================================
function decideTeamMove(room, letter) {
  const team = room.teams[letter];
  const creature = getCreatureById(team.creatureId);
  const skills = creature.skills;
  const skillById = new Map(skills.map((s) => [s.maSkill, s]));

  const members = getTeamPlayers(room, letter);
  const tallyMap = new Map();
  let totalVotes = 0;

  for (const m of members) {
    const v = room.skillVotes.get(m.id);
    if (!v) continue;
    const sk = skillById.get(Number(v.skillId));
    if (!sk || sk.apCost > team.ap) continue;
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
    const fallbackDef = skills.find((s) => s.loaiSkill === 'DEFEND' && s.apCost === 0) || skills[0];
    return {
      action: fallbackDef.loaiSkill,
      skill: fallbackDef,
      votes: 0,
      totalVotes,
      totalMembers: members.length,
      reason: 'no_votes',
      breakdown: []
    };
  }

  const actionVotes = { ATTACK: 0, DEFEND: 0 };
  for (const c of candidates) {
    actionVotes[c.skill.loaiSkill] += c.votes;
  }
  const isActionTie = actionVotes.ATTACK === actionVotes.DEFEND;
  const chosenAction = isActionTie
    ? candidates[0].skill.loaiSkill
    : actionVotes.ATTACK > actionVotes.DEFEND
    ? 'ATTACK'
    : 'DEFEND';

  const inAction = candidates.filter((c) => c.skill.loaiSkill === chosenAction);
  const chosen = inAction[0];
  const isSkillTie = inAction.length > 1 && inAction[1].votes === chosen.votes;

  return {
    action: chosenAction,
    skill: chosen.skill,
    votes: chosen.votes,
    totalVotes,
    totalMembers: members.length,
    reason: isActionTie || isSkillTie ? 'tie' : 'majority',
    breakdown: candidates.map((c) => ({ skillId: c.skill.maSkill, votes: c.votes }))
  };
}

function calculateBattleOutcome(teamAInput, teamBInput) {
  const strike = (attacker, defender) => {
    if (attacker.action !== 'ATTACK') return { damage: 0, blocked: 0, counter: 0 };
    if (defender.action !== 'DEFEND') {
      return { damage: attacker.skill.attackPower, blocked: 0, counter: 0 };
    }
    const effectiveBlock = Math.max(defender.skill.defensePower - attacker.skill.xuyenGiap, 0);
    const damage = Math.max(attacker.skill.attackPower - effectiveBlock, 0);
    return {
      damage,
      blocked: attacker.skill.attackPower - damage,
      counter: defender.skill.phanDon || 0
    };
  };

  const aHitsB = strike(teamAInput, teamBInput);
  const bHitsA = strike(teamBInput, teamAInput);

  const buildSide = (self, hitBySelf, hitByOther) => {
    const damageTaken = hitByOther.damage + hitBySelf.counter;
    const hpAfterDamage = Math.max(self.hp - damageTaken, 0);
    const healed = hpAfterDamage > 0 ? Math.min(self.skill.hoiMau || 0, self.maxHp - hpAfterDamage) : 0;
    return {
      damageDealt: hitBySelf.damage,
      damageTaken,
      counterTaken: hitBySelf.counter,
      blocked: hitByOther.blocked,
      healed: Math.max(healed, 0),
      hpBefore: self.hp,
      hp: hpAfterDamage + Math.max(healed, 0)
    };
  };

  return {
    A: buildSide(teamAInput, aHitsB, bHitsA),
    B: buildSide(teamBInput, bHitsA, aHitsB)
  };
}

function broadcastSkillVoteProgress(room) {
  const decA = decideTeamMove(room, 'A');
  const decB = decideTeamMove(room, 'B');
  const summary = {
    A: { voted: decA.totalVotes, total: decA.totalMembers },
    B: { voted: decB.totalVotes, total: decB.totalMembers }
  };

  // Host chỉ xem tiến độ số người đã bầu của 2 Phe (tránh lộ chiến thuật trên máy chiếu!)
  sendJson(room.hostWs, {
    type: 'BATTLE_VOTE_PROGRESS',
    summary
  });

  // Đồng đội cùng Phe thấy chi tiết số phiếu từng chiêu & chiêu đang dẫn đầu của phe mình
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

  sendJson(room.hostWs, {
    type: 'BATTLE_ACTION_STARTED',
    roundNumber: room.currentIndex + 1,
    totalRounds: room.questions.length,
    durationSec: ACTION_VOTE_SECONDS,
    teamA: {
      hp: room.teams.A.hp,
      maxHp: room.teams.A.maxHp,
      score: room.teams.A.score,
      creature: creatureA
    },
    teamB: {
      hp: room.teams.B.hp,
      maxHp: room.teams.B.maxHp,
      score: room.teams.B.score,
      creature: creatureB
    }
  });

  for (const p of room.players.values()) {
    if (p.isBot || !p.ws) continue;
    const myCreature = p.team === 'A' ? creatureA : creatureB;
    const oppCreature = p.team === 'A' ? creatureB : creatureA;
    sendJson(p.ws, {
      type: 'BATTLE_ACTION_STARTED',
      roundNumber: room.currentIndex + 1,
      totalRounds: room.questions.length,
      durationSec: ACTION_VOTE_SECONDS,
      myTeam: p.team,
      ap: room.teams[p.team].ap,
      hp: room.teams[p.team].hp,
      oppHp: room.teams[p.team === 'A' ? 'B' : 'A'].hp,
      creature: myCreature,
      oppCreature: {
        tenDaiDien: oppCreature.tenDaiDien,
        bieuTuong: oppCreature.bieuTuong
      },
      skills: myCreature.skills
    });
  }

  // Nếu có Bot hỗ trợ test -> Bot ưu tiên chọn chiêu mạnh nhất đủ AP!
  for (const p of room.players.values()) {
    if (p.isBot) {
      const t = setTimeout(() => {
        if (room.state !== 'action_vote') return;
        const tState = room.teams[p.team];
        const cr = getCreatureById(tState.creatureId);
        const affordable = cr.skills.filter((s) => s.apCost <= tState.ap);
        const specials = affordable.filter((s) => s.isSpecial);
        const chosen = specials.length > 0
          ? specials[0]
          : affordable[Math.floor(Math.random() * affordable.length)];
        room.skillVotes.set(p.id, { skillId: chosen.maSkill, votedAt: Date.now() });
        broadcastSkillVoteProgress(room);
        maybeAdvancePhaseEarly(room);
      }, 1100 + Math.random() * 1200);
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

  const decA = decideTeamMove(room, 'A');
  const decB = decideTeamMove(room, 'B');
  const creatureA = getCreatureById(room.teams.A.creatureId);
  const creatureB = getCreatureById(room.teams.B.creatureId);

  const outcome = calculateBattleOutcome(
    { action: decA.action, skill: decA.skill, hp: room.teams.A.hp, maxHp: room.teams.A.maxHp },
    { action: decB.action, skill: decB.skill, hp: room.teams.B.hp, maxHp: room.teams.B.maxHp }
  );

  room.teams.A.hp = outcome.A.hp;
  room.teams.B.hp = outcome.B.hp;
  room.teams.A.ap = Math.max(0, room.teams.A.ap - decA.skill.apCost);
  room.teams.B.ap = Math.max(0, room.teams.B.ap - decB.skill.apCost);

  const isMatchOver =
    room.teams.A.hp <= 0 ||
    room.teams.B.hp <= 0 ||
    room.currentIndex + 1 >= room.questions.length;

  const hasSpecial = Boolean(decA.skill.isSpecial || decB.skill.isSpecial);
  const animSec = hasSpecial ? BATTLE_ANIM_SECONDS + 1.5 : BATTLE_ANIM_SECONDS;

  broadcastRoomLobby(room);

  const buildBattlePayload = (viewerTeam = null, isHost = false) => ({
    type: 'BATTLE_RESOLVED',
    roundNumber: room.currentIndex + 1,
    totalRounds: room.questions.length,
    durationSec: animSec,
    finished: isMatchOver,
    teamA: {
      action: decA.action,
      skill: decA.skill,
      votes: decA.votes,
      voted: decA.totalVotes,
      total: decA.totalMembers,
      reason: decA.reason,
      ...outcome.A,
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
      ...outcome.B,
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
// TRÍCH XUẤT CÂU HỎI TỪ NGÂN HÀNG 1.081+ CÂU HỎI EVOLIFE RAM POOL
// (Tuyệt đối KHÔNG dùng bộ câu hỏi SQL cũ của bạn A!)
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
  // 1. API lấy IP LAN và sinh mã QR Code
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

  // 2. API kiểm tra nhanh Mã PIN 6 số (phục vụ bước 1 Nhập PIN -> bước 2 Chọn Avatar/Biệt danh của bạn A)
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

  // 3. API danh sách Chiến thần Sinh vật Đại diện
  expressApp.get('/api/lan/creatures', (_req, res) => {
    res.json(REPRESENTATIVE_CREATURES);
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

      // ----------------------------------------------------------------------
      // 1. CHỦ PHÒNG TẠO PHÒNG MỚI
      // ----------------------------------------------------------------------
      if (msg.type === 'HOST_CREATE_ROOM') {
        const pin = generatePin();
        const count = Math.min(Math.max(Number(msg.questionCount) || 10, 3), 30);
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

        const room = {
          pin,
          title: String(msg.roomTitle || 'Đấu Trường EvoLife LAN').trim().slice(0, 80) || 'Đấu Trường EvoLife LAN',
          topic,
          hostWs: ws,
          hostIp,
          timeLimitSec,
          questions,
          players: new Map(),
          departedPlayers: [],
          teams: {
            A: { key: 'A', name: 'Phe A', hp: 100, maxHp: 100, ap: 0, score: 0, creatureId: null },
            B: { key: 'B', name: 'Phe B', hp: 100, maxHp: 100, ap: 0, score: 0, creatureId: null }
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
          avatars: PLAYER_AVATARS
        });

        broadcastRoomLobby(room);
      }

      // ----------------------------------------------------------------------
      // 1B. KIỂM TRA NHANH MÃ PIN QUA SOCKET (BƯỚC 1 GIAO DIỆN MÃ PIN BẠN A)
      // ----------------------------------------------------------------------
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
          return sendJson(ws, { type: 'ERROR_MSG', message: 'Phòng đang trong trận đấu, vui lòng đợi ván mới!' });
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

      // ----------------------------------------------------------------------
      // 2. NGƯỜI CHƠI VÀO PHÒNG (CHỌN BIỆT DANH + ICON AVATAR + TỰ CHIA ĐỘI CÂN BẰNG)
      // ----------------------------------------------------------------------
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

        // Tự động phân vào Phe ít người hơn (giống logic cân bằng Phe A / Phe B của bạn A)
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

      // ----------------------------------------------------------------------
      // 2B. ĐỔI PHE TRONG SẢNH CHỜ (PHE A <-> PHE B, GIỐNG NÚT CỦA BẠN A)
      // ----------------------------------------------------------------------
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

      // ----------------------------------------------------------------------
      // 2C. ĐỔI BIỆT DANH & ICON AVATAR TRONG SẢNH CHỜ (GIỐNG NÚT CỦA BẠN A)
      // ----------------------------------------------------------------------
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

      // ----------------------------------------------------------------------
      // 2D. HOST THÊM / XÓA ĐỒNG ĐỘI MÁY (BOT HỖ TRỢ DEMO NHANH KHI THIẾU NGƯỜI)
      // ----------------------------------------------------------------------
      else if (msg.type === 'HOST_ADD_BOT') {
        const room = rooms.get(ws.meta.pin);
        if (!room || ws.meta.role !== 'host' || room.state !== 'lobby') return;
        const team = msg.team === 'B' ? 'B' : 'A';
        const botIndex = getPlayersArray(room).filter((p) => p.isBot).length + 1;
        const botNames = ['RaptorBot', 'RexAI', 'TriceraBot', 'StegoAI', 'SpinoBot', 'CosmosBot'];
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

      // ----------------------------------------------------------------------
      // 2E. NGƯỜI CHƠI CHỦ ĐỘNG BẤM "RỜI PHÒNG" (TRONG SẢNH HOẶC GIỮA TRẬN)
      // -> Nếu giữa trận mà đội đó không còn ai -> XỬ THUA BỎ CUỘC NGAY LẬP TỨC!
      // ----------------------------------------------------------------------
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

      // ----------------------------------------------------------------------
      // 3. HOST BẮT ĐẦU TRẬN ĐẤU (KIỂM TRA ĐỦ 2 ĐỘI PHE A & PHE B)
      // ----------------------------------------------------------------------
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

      // ----------------------------------------------------------------------
      // 4. BẦU CHỌN SINH VẬT ĐẠI DIỆN CỦA PHE
      // ----------------------------------------------------------------------
      else if (msg.type === 'PLAYER_VOTE_CREATURE') {
        const room = rooms.get(ws.meta.pin);
        if (!room || room.state !== 'creature_vote') return;
        const player = room.players.get(ws.meta.playerId);
        if (!player) return;

        const cid = Number(msg.creatureId);
        const valid = REPRESENTATIVE_CREATURES.some((c) => c.maDaiDien === cid);
        if (!valid) return;

        room.creatureVotes.set(player.id, cid);
        broadcastCreatureVoteProgress(room);
        maybeAdvancePhaseEarly(room);
      }

      // ----------------------------------------------------------------------
      // 5. NGƯỜI CHƠI NỘP ĐÁP ÁN CÂU HỎI EVOLIFE
      // ----------------------------------------------------------------------
      else if (msg.type === 'PLAYER_SUBMIT_ANSWER') {
        const room = rooms.get(ws.meta.pin);
        if (!room || room.state !== 'question') return;
        const player = room.players.get(ws.meta.playerId);
        if (!player) return;
        recordPlayerAnswer(room, player, Number(msg.optionIndex));
      }

      // ----------------------------------------------------------------------
      // 6. NGƯỜI CHƠI BẦU CHỌN KỸ NĂNG CÔNG / THỦ (1 BƯỚC GIỐNG BẠN A)
      // ----------------------------------------------------------------------
      else if (msg.type === 'PLAYER_VOTE_SKILL') {
        const room = rooms.get(ws.meta.pin);
        if (!room || room.state !== 'action_vote') return;
        const player = room.players.get(ws.meta.playerId);
        if (!player) return;

        const teamState = room.teams[player.team];
        const creature = getCreatureById(teamState.creatureId);
        const skill = creature.skills.find((s) => s.maSkill === Number(msg.skillId));
        if (!skill) return;

        if (skill.apCost > teamState.ap) {
          return sendJson(ws, {
            type: 'ERROR_MSG',
            message: `Phe ${player.team} hiện có ${teamState.ap} AP, chưa đủ ${skill.apCost} AP cho chiêu ${skill.tenSkill}!`
          });
        }

        room.skillVotes.set(player.id, {
          skillId: skill.maSkill,
          votedAt: Date.now()
        });
        broadcastSkillVoteProgress(room);
        maybeAdvancePhaseEarly(room);
      }

      // ----------------------------------------------------------------------
      // 7. TẠM DỪNG / TIẾP TỤC VÁN ĐẤU (CHỨC NĂNG PAUSE CỦA BẠN A)
      // ----------------------------------------------------------------------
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

      // ----------------------------------------------------------------------
      // 8. HOST BẤM CHUYỂN NHANH PHA HIỆN TẠI (CHỐT SỚM / QUA LƯỢT KẾ TIẾP)
      // ----------------------------------------------------------------------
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
          if (
            room.teams.A.hp <= 0 ||
            room.teams.B.hp <= 0 ||
            room.currentIndex + 1 >= room.questions.length
          ) {
            finishMatch(room);
          } else {
            dispatchQuestion(room, room.currentIndex + 1);
          }
        }
      }
    });

    // ------------------------------------------------------------------------
    // XỬ LÝ MẤT KẾT NỐI / ĐÓNG TAB TRÌNH DUYỆT GIỮA CHỪNG
    // ------------------------------------------------------------------------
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

  console.log('[Kahoot LAN 2-Team Battle TCP/WS] Sẵn sàng tại ws://0.0.0.0:5000/ws-kahoot');
}

module.exports = { attachKahootLanServer, REPRESENTATIVE_CREATURES, PLAYER_AVATARS };
