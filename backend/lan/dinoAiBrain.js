// ============================================================================
// backend/lan/dinoAiBrain.js
// BỘ NÃO A.I HỌC CHIẾN THUẬT QUA TỪNG CON SINH VẬT & TỪNG TRẬN ĐẤU
// ----------------------------------------------------------------------------
// 1. Bàn cờ Viễn chinh 20 Sinh vật (Monopoly Expedition Board):
//    - Ô 1..3  (GIAI ĐOẠN PHÉP THỬ - PROBE): Quái thăm dò để AI thu thập dữ liệu
//      thói quen tích AP, thời điểm xả Special và phản ứng khi yếu máu của người chơi.
//    - Ô 4..9  (GIAI ĐOẠN THÍCH NGHI - ADAPTIVE): Bắt đầu đọc vị Markov & Q-Table.
//    - Ô 10..20 (GIAI ĐOẠN BẬC THẦY - APEX AI): Rất khôn! Chủ động bật Khiên Thủ
//      trước khi người chơi tung Special, và rình lúc người chơi yếu nhất để xả Special!
// 2. Thuật toán A.I Kết hợp:
//    - Chuỗi Markov Có Điều Kiện (Conditional Markov Predictor): Học xác suất
//      P(PlayerMove | CanAffordSpecial, LowHP, LastQuizWon) riêng cho từng Phe.
//    - Học Tăng Cường Q-Learning (Tabular Q-Learning): Cập nhật phương trình
//      Bellman Q(s, a) <- Q(s, a) + alpha * (reward + gamma * maxQ(s') - Q(s, a))
//      và lưu bền vững xuống `backend/data/ai_dino_memory.json` qua từng trận!
// 3. Cơ chế 3 Xúc Xắc Gambling (All-in toàn bộ AP hiện tại >= Special AP):
//    - Xúc xắc 1 (Chẵn/Lẻ): Ngầm định Vận mệnh (Chẵn = May mắn, Lẻ = Xui xẻo).
//    - Xúc xắc 2 (Chẵn/Lẻ): Ngầm định Uy lực sát thương bạo phát.
//    - Xúc xắc 3 (Chẵn/Lẻ): Ngầm định Đột biến xuyên giáp / hồi phục hay sơ hở.
//    (Không tiết lộ quy luật chẵn/lẻ trên UI để giữ trọn sự bất ngờ cho người chơi!)
// ============================================================================

const fs = require('fs');
const path = require('path');

const MEMORY_FILE = path.join(__dirname, '..', 'data', 'ai_dino_memory.json');

// ============================================================================
// BÀN CỜ 20 Ô SINH VẬT KIỂU MONOPOLY (DỌC THEO LỊCH SỬ TIẾN HÓA TRÁI ĐẤT)
// Toàn bộ 20 sinh vật đều dùng model .glb thật & âm thanh .mp3 ElevenLabs thật!
// ============================================================================
const EXPEDITION_BOARD_20 = [
  // --- Ô 1..3: GIAI ĐOẠN PHÉP THỬ CHO A.I (EXPLORATION / PROBE SCOUTS) ---
  {
    tileIndex: 1,
    creatureId: 7,
    name: 'Trilobite Trinh Sát',
    icon: '🦂',
    era: 'Cambrian',
    stageLabel: 'Phép thử A.I #1',
    aiTier: 'PROBE',
    iqLevel: 18,
    maxHp: 34,
    baseAtk: 9,
    specialAtk: 16,
    guardPower: 10,
    counterDmg: 3,
    archetype: 'sprawler',
    modelUrl: '/models/blender_creatures/creature_7.glb',
    specialName: 'Giáp Gai Cổ Sinh'
  },
  {
    tileIndex: 2,
    creatureId: 9,
    name: 'Orthoceras Thăm Dò',
    icon: '🦑',
    era: 'Ordovician',
    stageLabel: 'Phép thử A.I #2',
    aiTier: 'PROBE',
    iqLevel: 26,
    maxHp: 38,
    baseAtk: 10,
    specialAtk: 18,
    guardPower: 11,
    counterDmg: 4,
    archetype: 'marine',
    modelUrl: '/models/blender_creatures/creature_9.glb',
    specialName: 'Phản Lực Mực Khổng Lồ'
  },
  {
    tileIndex: 3,
    creatureId: 10,
    name: 'Bọ Cạp Biển Eurypterus',
    icon: '🦞',
    era: 'Silurian',
    stageLabel: 'Phép thử A.I #3',
    aiTier: 'PROBE',
    iqLevel: 34,
    maxHp: 42,
    baseAtk: 11,
    specialAtk: 20,
    guardPower: 12,
    counterDmg: 5,
    archetype: 'sprawler',
    modelUrl: '/models/blender_creatures/creature_10.glb',
    specialName: 'Càng Kìm Tử Thần'
  },

  // --- Ô 4..9: GIAI ĐOẠN THÍCH NGHI (A.I BẮT ĐẦU ĐỌC VỊ NGƯỜI CHƠI) ---
  {
    tileIndex: 4,
    creatureId: 215,
    name: 'Cá Thiết Giáp Dunkleosteus',
    icon: '🐟',
    era: 'Devonian',
    stageLabel: 'A.I Học Chiêu Lv.4',
    aiTier: 'ADAPTIVE',
    iqLevel: 46,
    maxHp: 48,
    baseAtk: 13,
    specialAtk: 23,
    guardPower: 15,
    counterDmg: 6,
    archetype: 'marine',
    modelUrl: '/models/blender_creatures/creature_215.glb',
    specialName: 'Hàm Lưỡi Đoạn Đầu Đài'
  },
  {
    tileIndex: 5,
    creatureId: 11,
    name: 'Chuồn Chuồn Khổng Lồ Meganeura',
    icon: '🦟',
    era: 'Carboniferous',
    stageLabel: 'A.I Học Chiêu Lv.5',
    aiTier: 'ADAPTIVE',
    iqLevel: 54,
    maxHp: 50,
    baseAtk: 14,
    specialAtk: 24,
    guardPower: 14,
    counterDmg: 6,
    archetype: 'raptor',
    modelUrl: '/models/blender_creatures/creature_11.glb',
    specialName: 'Không Kích Rừng Than Đá'
  },
  {
    tileIndex: 6,
    creatureId: 12,
    name: 'Thằn Lằn Buồm Dimetrodon',
    icon: '🦎',
    era: 'Permian',
    stageLabel: 'A.I Học Chiêu Lv.6',
    aiTier: 'ADAPTIVE',
    iqLevel: 62,
    maxHp: 55,
    baseAtk: 15,
    specialAtk: 26,
    guardPower: 16,
    counterDmg: 7,
    archetype: 'spinosaurus',
    modelUrl: '/models/blender_creatures/creature_12.glb',
    specialName: 'Vây Buồm Nhiệt Hạch'
  },
  {
    tileIndex: 7,
    creatureId: 239,
    name: 'Thiết Giáp Gai Stegosaurus',
    icon: '🛡️',
    era: 'Jurassic',
    stageLabel: 'A.I Bắt Bài Lv.7',
    aiTier: 'ADAPTIVE',
    iqLevel: 68,
    maxHp: 60,
    baseAtk: 15,
    specialAtk: 28,
    guardPower: 20,
    counterDmg: 11,
    archetype: 'stegosaur',
    modelUrl: '/models/blender_creatures/creature_239.glb',
    specialName: 'Xoáy Đuôi Gai Thagomizer'
  },
  {
    tileIndex: 8,
    creatureId: 236,
    name: 'Dị Long Allosaurus',
    icon: '🦖',
    era: 'Jurassic',
    stageLabel: 'A.I Bắt Bài Lv.8',
    aiTier: 'ADAPTIVE',
    iqLevel: 74,
    maxHp: 64,
    baseAtk: 16,
    specialAtk: 30,
    guardPower: 18,
    counterDmg: 8,
    archetype: 'theropod',
    modelUrl: '/models/blender_creatures/creature_236.glb',
    specialName: 'Cú Bổ Rìu Răng Cưa'
  },
  {
    tileIndex: 9,
    creatureId: 247,
    name: 'Sát Thủ Velociraptor',
    icon: '⚡',
    era: 'Cretaceous',
    stageLabel: 'A.I Bắt Bài Lv.9',
    aiTier: 'ADAPTIVE',
    iqLevel: 79,
    maxHp: 66,
    baseAtk: 17,
    specialAtk: 31,
    guardPower: 19,
    counterDmg: 9,
    archetype: 'raptor',
    modelUrl: '/models/blender_creatures/creature_247.glb',
    specialName: 'Đột Kích Vuốt Liềm'
  },

  // --- Ô 10..20: GIAI ĐOẠN TINH ANH & ĐẠI TRÙM A.I (CỰC KHÔN - APEX EXPLOITATION) ---
  {
    tileIndex: 10,
    creatureId: 246,
    name: 'Tam Giác Long Triceratops',
    icon: '🦏',
    era: 'Cretaceous',
    stageLabel: 'Trùm Giữa Chặng Lv.10',
    aiTier: 'APEX',
    iqLevel: 83,
    maxHp: 74,
    baseAtk: 17,
    specialAtk: 32,
    guardPower: 24,
    counterDmg: 12,
    archetype: 'ceratopsian',
    modelUrl: '/models/blender_creatures/creature_246.glb',
    specialName: 'Thiết Thiết Tam Sừng Xung Kích'
  },
  {
    tileIndex: 11,
    creatureId: 249,
    name: 'Pháo Đài Sống Ankylosaurus',
    icon: '🐢',
    era: 'Cretaceous',
    stageLabel: 'A.I Tinh Anh Lv.11',
    aiTier: 'APEX',
    iqLevel: 85,
    maxHp: 76,
    baseAtk: 17,
    specialAtk: 32,
    guardPower: 26,
    counterDmg: 13,
    archetype: 'stegosaur',
    modelUrl: '/models/blender_creatures/creature_249.glb',
    specialName: 'Chùy Xương Phá Giáp'
  },
  {
    tileIndex: 12,
    creatureId: 242,
    name: 'Ngưu Long Carnotaurus',
    icon: '🐂',
    era: 'Cretaceous',
    stageLabel: 'A.I Tinh Anh Lv.12',
    aiTier: 'APEX',
    iqLevel: 87,
    maxHp: 78,
    baseAtk: 18,
    specialAtk: 33,
    guardPower: 20,
    counterDmg: 9,
    archetype: 'theropod',
    modelUrl: '/models/blender_creatures/creature_242.glb',
    specialName: 'Thiết Đầu Công Tốc Độ'
  },
  {
    tileIndex: 13,
    creatureId: 248,
    name: 'Chúa Trời Quetzalcoatlus',
    icon: '🦅',
    era: 'Cretaceous',
    stageLabel: 'A.I Tinh Anh Lv.13',
    aiTier: 'APEX',
    iqLevel: 89,
    maxHp: 80,
    baseAtk: 19,
    specialAtk: 34,
    guardPower: 21,
    counterDmg: 9,
    archetype: 'raptor',
    modelUrl: '/models/blender_creatures/creature_248.glb',
    specialName: 'Mỏ Giáo Bổ Nhào Siêu Thanh'
  },
  {
    tileIndex: 14,
    creatureId: 102,
    name: 'Khổng Lồ Brachiosaurus',
    icon: '🦕',
    era: 'Jurassic',
    stageLabel: 'A.I Tinh Anh Lv.14',
    aiTier: 'APEX',
    iqLevel: 90,
    maxHp: 86,
    baseAtk: 19,
    specialAtk: 35,
    guardPower: 24,
    counterDmg: 10,
    archetype: 'sauropod',
    modelUrl: '/models/blender_creatures/creature_102.glb',
    specialName: 'Địa Chấn Nghìn Tấn'
  },
  {
    tileIndex: 15,
    creatureId: 99,
    name: 'Thủy Quái Mosasaurus',
    icon: '🌊',
    era: 'Cretaceous',
    stageLabel: 'Trùm Đại Dương Lv.15',
    aiTier: 'APEX',
    iqLevel: 92,
    maxHp: 88,
    baseAtk: 20,
    specialAtk: 36,
    guardPower: 23,
    counterDmg: 10,
    archetype: 'marine',
    modelUrl: '/models/blender_creatures/creature_99.glb',
    specialName: 'Vực Thẳm Tử Thần'
  },
  {
    tileIndex: 16,
    creatureId: 250,
    name: 'Mãng Xà Titanoboa',
    icon: '🐍',
    era: 'Paleogene',
    stageLabel: 'A.I Tối Thượng Lv.16',
    aiTier: 'APEX',
    iqLevel: 93,
    maxHp: 90,
    baseAtk: 20,
    specialAtk: 36,
    guardPower: 24,
    counterDmg: 11,
    archetype: 'marine',
    modelUrl: '/models/blender_creatures/creature_250.glb',
    specialName: 'Vòng Siết Nghẹt Thở'
  },
  {
    tileIndex: 17,
    creatureId: 103,
    name: 'Mãnh Hổ Kiếm Smilodon',
    icon: '🐅',
    era: 'Quaternary',
    stageLabel: 'A.I Tối Thượng Lv.17',
    aiTier: 'APEX',
    iqLevel: 94,
    maxHp: 92,
    baseAtk: 21,
    specialAtk: 37,
    guardPower: 23,
    counterDmg: 11,
    archetype: 'raptor',
    modelUrl: '/models/blender_creatures/creature_103.glb',
    specialName: 'Song Kiếm Đoạt Mệnh'
  },
  {
    tileIndex: 18,
    creatureId: 261,
    name: 'Cự Thú Băng Hà Voi Ma Mút',
    icon: '🦣',
    era: 'Quaternary',
    stageLabel: 'A.I Tối Thượng Lv.18',
    aiTier: 'APEX',
    iqLevel: 95,
    maxHp: 96,
    baseAtk: 21,
    specialAtk: 38,
    guardPower: 26,
    counterDmg: 12,
    archetype: 'ceratopsian',
    modelUrl: '/models/blender_creatures/creature_261.glb',
    specialName: 'Bão Tuyết Ngà Băng'
  },
  {
    tileIndex: 19,
    creatureId: 100,
    name: 'Đế Vương Đầm Lầy Spinosaurus',
    icon: '🐊',
    era: 'Cretaceous',
    stageLabel: 'Á Trùm A.I Lv.19',
    aiTier: 'APEX',
    iqLevel: 97,
    maxHp: 102,
    baseAtk: 22,
    specialAtk: 40,
    guardPower: 26,
    counterDmg: 12,
    archetype: 'spinosaurus',
    modelUrl: '/models/blender_creatures/creature_100.glb',
    specialName: 'Cuồng Nộ Thủy Quái'
  },
  {
    tileIndex: 20,
    creatureId: 8,
    name: 'Bạo Chúa T-Rex Omega (A.I Tối Cao)',
    icon: '👑',
    era: 'Cretaceous',
    stageLabel: 'ĐẠI TRÙM CUỐI LV.20',
    aiTier: 'APEX',
    iqLevel: 99,
    maxHp: 118,
    baseAtk: 24,
    specialAtk: 44,
    guardPower: 28,
    counterDmg: 14,
    archetype: 'theropod',
    modelUrl: '/models/T-rex/ps1low_poly_t-rex.glb',
    specialName: 'Cú Cắn Tuyệt Chủng Omega'
  }
];

// ============================================================================
// LƯU TRỮ & ĐỌC BỘ NHỚ Q-LEARNING TÍCH LŨY QUA TỪNG TRẬN ĐẤU
// ============================================================================
const AI_ACTIONS = ['NORMAL_STRIKE', 'FORTIFY_GUARD', 'BOSS_SPECIAL'];

function loadPersistentMemory() {
  try {
    if (fs.existsSync(MEMORY_FILE)) {
      const raw = JSON.parse(fs.readFileSync(MEMORY_FILE, 'utf8'));
      if (raw && typeof raw === 'object' && raw.qTable && raw.globalMarkov) {
        return raw;
      }
    }
  } catch {}

  // Khởi tạo tri thức nền ban đầu nhẹ để AI học bồi đắp dần qua thực chiến
  return {
    matchesLearned: 0,
    totalObservations: 0,
    globalMarkov: {
      canSpecial: { SPECIAL: 2, ATTACK: 1, DEFEND: 1, GAMBLE: 1 },
      lowHpNoAp: { SPECIAL: 0, ATTACK: 2, DEFEND: 2, GAMBLE: 0 },
      normal: { SPECIAL: 0, ATTACK: 3, DEFEND: 1, GAMBLE: 0 }
    },
    qTable: {}
  };
}

let sharedPersistentMemory = loadPersistentMemory();

function savePersistentMemory() {
  try {
    fs.mkdirSync(path.dirname(MEMORY_FILE), { recursive: true });
    fs.writeFileSync(MEMORY_FILE, JSON.stringify(sharedPersistentMemory, null, 2), 'utf8');
  } catch (err) {
    console.warn('[DinoAI] Không thể ghi file bộ nhớ AI:', err.message);
  }
}

// ============================================================================
// LỚP BỘ NÃO A.I TRONG PHÒNG ĐẤU (KẾT HỢP TRÍ NHỚ TRONG TRẬN + LIÊN TRẬN)
// ============================================================================
class MatchDinoAiBrain {
  constructor() {
    this.roundObservations = 0;
    this.bossCharge = 0; // Tích nộ của Boss để xả Special đúng lúc người chơi yếu nhất
    this.lastDecisionMeta = null;

    // Theo dõi thói quen riêng của Phe A và Phe B ngay trong trận này (trọng số x3 so với lịch sử cũ)
    this.teamPatterns = {
      A: {
        canSpecial: { SPECIAL: 1, ATTACK: 1, DEFEND: 1, GAMBLE: 1 },
        lowHp: { SPECIAL: 0, ATTACK: 1, DEFEND: 1, GAMBLE: 0 },
        normal: { SPECIAL: 0, ATTACK: 2, DEFEND: 1, GAMBLE: 0 },
        totalMoves: 0,
        specialCount: 0,
        gambleCount: 0,
        defendWhenLowCount: 0
      },
      B: {
        canSpecial: { SPECIAL: 1, ATTACK: 1, DEFEND: 1, GAMBLE: 1 },
        lowHp: { SPECIAL: 0, ATTACK: 1, DEFEND: 1, GAMBLE: 0 },
        normal: { SPECIAL: 0, ATTACK: 2, DEFEND: 1, GAMBLE: 0 },
        totalMoves: 0,
        specialCount: 0,
        gambleCount: 0,
        defendWhenLowCount: 0
      }
    };
  }

  // Phân loại ngữ cảnh hiện tại của 1 đội để tra xác suất Markov
  getTeamBucket(teamHp, canAffordSpecial) {
    if (canAffordSpecial) return 'canSpecial';
    if (teamHp <= 45) return 'lowHp';
    return 'normal';
  }

  // Dự đoán xác suất người chơi đội `letter` sắp dùng SPECIAL / ATTACK / DEFEND / GAMBLE
  predictTeamProbabilities(letter, teamHp, canAffordSpecial) {
    const bucket = this.getTeamBucket(teamHp, canAffordSpecial);
    const localCounts = this.teamPatterns[letter][bucket];
    const globalKey = bucket === 'lowHp' ? 'lowHpNoAp' : bucket;
    const globalCounts = sharedPersistentMemory.globalMarkov[globalKey] || {
      SPECIAL: 1,
      ATTACK: 1,
      DEFEND: 1,
      GAMBLE: 0
    };

    // Pha trộn Bayesian: dữ liệu thực chiến của chính đội đó trong ván này có trọng số gấp 3 lần
    const combined = {
      SPECIAL: canAffordSpecial ? localCounts.SPECIAL * 3 + globalCounts.SPECIAL : 0,
      GAMBLE: canAffordSpecial ? localCounts.GAMBLE * 3 + globalCounts.GAMBLE : 0,
      ATTACK: localCounts.ATTACK * 3 + globalCounts.ATTACK,
      DEFEND: localCounts.DEFEND * 3 + globalCounts.DEFEND
    };

    const sum = Math.max(1, combined.SPECIAL + combined.GAMBLE + combined.ATTACK + combined.DEFEND);
    return {
      bucket,
      pSpecial: Number((combined.SPECIAL / sum).toFixed(2)),
      pGamble: Number((combined.GAMBLE / sum).toFixed(2)),
      pAttack: Number((combined.ATTACK / sum).toFixed(2)),
      pDefend: Number((combined.DEFEND / sum).toFixed(2))
    };
  }

  // Mã hóa Trạng thái Q-Learning S = (Cấp độ thông minh, Đe dọa Special từ người chơi, Độ suy yếu của người chơi, Nộ Boss)
  encodeQState(probSpecialThreat, playerVulnerability, bossCanSpecial) {
    const threatTag = probSpecialThreat >= 0.45 ? 'HIGH_SPEC_THREAT' : 'LOW_SPEC_THREAT';
    const vulnTag = playerVulnerability >= 0.55 ? 'PLAYER_WEAK' : 'PLAYER_HEALTHY';
    const chargeTag = bossCanSpecial ? 'BOSS_READY' : 'BOSS_CHARGING';
    return `${threatTag}|${vulnTag}|${chargeTag}`;
  }

  getQValues(stateKey) {
    if (!sharedPersistentMemory.qTable[stateKey]) {
      // Khởi tạo Q-value có hướng dẫn nhẹ nhưng sẽ được tinh chỉnh liên tục bởi Bellman update
      sharedPersistentMemory.qTable[stateKey] = {
        NORMAL_STRIKE: 5.0,
        FORTIFY_GUARD: stateKey.includes('HIGH_SPEC_THREAT') ? 9.5 : 3.0,
        BOSS_SPECIAL: stateKey.includes('PLAYER_WEAK') && stateKey.includes('BOSS_READY') ? 12.0 : 4.0
      };
    }
    return sharedPersistentMemory.qTable[stateKey];
  }

  // --------------------------------------------------------------------------
  // RA QUYẾT ĐỊNH CỦA QUÁI THÚ / BOSS A.I TRƯỚC KHI LẬT BÀI NGƯỜI CHƠI
  // (A.I tuyệt đối KHÔNG ăn gian nhìn trộm phiếu bầu hiện tại — chỉ dựa vào mô hình học!)
  // --------------------------------------------------------------------------
  chooseBossMove(currentBoss, teamAInfo, teamBInfo) {
    this.bossCharge += 1;
    const predA = this.predictTeamProbabilities('A', teamAInfo.hp, teamAInfo.canAffordSpecial);
    const predB = this.predictTeamProbabilities('B', teamBInfo.hp, teamBInfo.canAffordSpecial);

    // Xác suất ít nhất 1 trong 2 phe sắp xả đòn Special hạng nặng
    const combinedSpecialThreat = Number(
      (1 - (1 - predA.pSpecial) * (1 - predB.pSpecial)).toFixed(2)
    );

    // Đánh giá thời điểm người chơi YẾU NHẤT (HP thấp, hoặc vừa cạn AP không thể tung Special, và ít có thói quen bật Thủ)
    const vulnScoreOf = (t, pred) => {
      const hpWeak = Math.max(0, (100 - t.hp) / 100); // Máu càng thấp càng dễ tổn thương
      const apDepleted = t.ap <= 1 ? 0.35 : 0;         // Cạn AP sau khi vừa xả chiêu
      const lowGuardHabit = (1 - pred.pDefend) * 0.35; // Không có thói quen phòng thủ
      return Math.min(1, hpWeak * 0.65 + apDepleted + lowGuardHabit);
    };

    const vulnA = vulnScoreOf(teamAInfo, predA);
    const vulnB = vulnScoreOf(teamBInfo, predB);
    const maxVulnerability = Number(Math.max(vulnA, vulnB).toFixed(2));
    const weakestTeam = vulnA >= vulnB ? 'A' : 'B';

    const bossCanSpecial = this.bossCharge >= 2 || currentBoss.aiTier === 'APEX';
    const stateKey = this.encodeQState(combinedSpecialThreat, maxVulnerability, bossCanSpecial);
    const qVals = this.getQValues(stateKey);

    // Tỷ lệ khám phá ngẫu nhiên (Epsilon):
    // - 3 con đầu (PROBE): epsilon cao (0.65 -> 0.45) để làm phép thử thu thập dữ liệu người chơi!
    // - Càng về sau (Ô 4..20): epsilon giảm sát về 0.04 -> AI khai thác tối đa dữ liệu đã học!
    const iqFactor = (currentBoss.iqLevel || 30) / 100;
    const epsilon =
      currentBoss.aiTier === 'PROBE'
        ? Math.max(0.45, 0.78 - iqFactor * 0.8)
        : Math.max(0.04, 0.42 - iqFactor * 0.4);

    let chosenAction = 'NORMAL_STRIKE';
    let reasoning = '';

    if (Math.random() < epsilon) {
      // Pha Phép thử / Thăm dò (Exploration)
      const pool = bossCanSpecial ? AI_ACTIONS : ['NORMAL_STRIKE', 'FORTIFY_GUARD'];
      chosenAction = pool[Math.floor(Math.random() * pool.length)];
      reasoning =
        currentBoss.aiTier === 'PROBE'
          ? `Phép thử thăm dò (IQ ${currentBoss.iqLevel}%): Thu thập thói quen tích AP & ra chiêu của 2 Phe.`
          : `Biến chiêu ngẫu nhiên (${Math.round(epsilon * 100)}%) để tránh bị người chơi bắt bài ngược.`;
    } else {
      // Pha Khai thác Trí thông minh (Exploitation: Kết hợp Q-Table + Luật Phản Xạ Chiến Thuật)
      const candidates = bossCanSpecial ? AI_ACTIONS : ['NORMAL_STRIKE', 'FORTIFY_GUARD'];

      // Bổ sung điểm ưu tiên tình huống trực tiếp từ Markov Predictor
      const tacticalScores = {
        NORMAL_STRIKE: qVals.NORMAL_STRIKE,
        FORTIFY_GUARD:
          qVals.FORTIFY_GUARD + (combinedSpecialThreat >= 0.44 ? combinedSpecialThreat * 11 : -2),
        BOSS_SPECIAL: bossCanSpecial
          ? qVals.BOSS_SPECIAL + (maxVulnerability >= 0.52 ? maxVulnerability * 13 : 0)
          : -999
      };

      chosenAction = candidates.reduce((best, act) =>
        tacticalScores[act] > tacticalScores[best] ? act : best
      );

      if (chosenAction === 'FORTIFY_GUARD') {
        reasoning = `Bắt bài Special (${Math.round(combinedSpecialThreat * 100)}% khả năng người chơi xả Tuyệt kỹ) → Bật Khiên Hóa Thạch & Phản Đòn!`;
      } else if (chosenAction === 'BOSS_SPECIAL') {
        reasoning = `Phát hiện Phe ${weakestTeam} đang lộ điểm yếu (${Math.round(maxVulnerability * 100)}% suy yếu, xác suất Thủ thấp) → Tung Tuyệt Kỹ ${currentBoss.specialName}!`;
      } else {
        reasoning = `Q-Learning tối ưu (IQ ${currentBoss.iqLevel}%): Công kích tiêu chuẩn giữ nhịp tích Nộ chờ sơ hở.`;
      }
    }

    if (chosenAction === 'BOSS_SPECIAL') {
      this.bossCharge = 0; // Xả nộ xong nạp lại
    }

    const decision = {
      action: chosenAction,
      stateKey,
      iqLevel: currentBoss.iqLevel,
      aiTier: currentBoss.aiTier,
      targetFocus: weakestTeam,
      predictions: {
        teamA: predA,
        teamB: predB,
        combinedSpecialThreat,
        maxVulnerability
      },
      reasoning,
      learnedSamples: this.roundObservations + sharedPersistentMemory.totalObservations
    };

    this.lastDecisionMeta = {
      ...decision,
      preSnapshot: {
        A: { hp: teamAInfo.hp, canAffordSpecial: teamAInfo.canAffordSpecial },
        B: { hp: teamBInfo.hp, canAffordSpecial: teamBInfo.canAffordSpecial }
      }
    };

    return decision;
  }

  // --------------------------------------------------------------------------
  // HỌC TĂNG CƯỜNG SAU MỖI HIỆP ĐẤU (CẬP NHẬT MARKOV + PHƯƠNG TRÌNH BELLMAN Q-TABLE)
  // --------------------------------------------------------------------------
  learnFromRoundOutcome(actualMoves, rewardSignal) {
    if (!this.lastDecisionMeta) return;
    this.roundObservations += 1;
    sharedPersistentMemory.totalObservations += 1;

    // 1. Cập nhật Ma trận Markov theo hành động THỰC TẾ người chơi vừa chọn
    for (const letter of ['A', 'B']) {
      const moveCategory = actualMoves[letter]; // 'SPECIAL' | 'ATTACK' | 'DEFEND' | 'GAMBLE'
      if (!moveCategory) continue;

      const snap = this.lastDecisionMeta.preSnapshot[letter];
      const bucket = this.getTeamBucket(snap.hp, snap.canAffordSpecial);
      const teamMem = this.teamPatterns[letter];

      teamMem[bucket][moveCategory] = (teamMem[bucket][moveCategory] || 0) + 1;
      teamMem.totalMoves += 1;
      if (moveCategory === 'SPECIAL') teamMem.specialCount += 1;
      if (moveCategory === 'GAMBLE') teamMem.gambleCount += 1;
      if (moveCategory === 'DEFEND' && snap.hp <= 45) teamMem.defendWhenLowCount += 1;

      const globalKey = bucket === 'lowHp' ? 'lowHpNoAp' : bucket;
      if (sharedPersistentMemory.globalMarkov[globalKey]) {
        sharedPersistentMemory.globalMarkov[globalKey][moveCategory] =
          (sharedPersistentMemory.globalMarkov[globalKey][moveCategory] || 0) + 1;
      }
    }

    // 2. Cập nhật Q-Learning theo hiệu quả thực chiến của nước đi Boss vừa dùng
    //    Reward cao khi: Boss chặn trúng Special của người chơi, hoặc Boss tung Special trúng lúc người chơi không Thủ!
    const { stateKey, action } = this.lastDecisionMeta;
    const qRow = this.getQValues(stateKey);
    const alpha = 0.32; // Tốc độ học
    const gamma = 0.75; // Hệ số chiết khấu tương lai
    const maxNextQ = Math.max(...Object.values(qRow));
    qRow[action] = Number(
      (qRow[action] + alpha * (rewardSignal + gamma * 0.25 * maxNextQ - qRow[action])).toFixed(3)
    );

    savePersistentMemory();
  }

  finalizeMatchLearning() {
    sharedPersistentMemory.matchesLearned += 1;
    savePersistentMemory();
  }
}

// ============================================================================
// CƠ CHẾ 3 XÚC XẮC GAMBLING (ALL-IN TOÀN BỘ SỐ AP HIỆN TẠI >= AP CỦA SPECIAL)
// - Xúc xắc 1: Chẵn = May mắn | Lẻ = Xui xẻo
// - Xúc xắc 2: Chẵn = Uy lực bạo phát | Lẻ = Uy lực suy giảm
// - Xúc xắc 3: Chẵn = Đột biến xuyên 100% giáp Boss + Hồi máu | Lẻ = Phản phệ / Hở sườn
// (Tuyệt đối KHÔNG trả về chuỗi giải thích lộ luật "chẵn/lẻ" lên màn hình người chơi!)
// ============================================================================
function rollThreeGamblingDice(apSpent, baseSpecialPower = 34) {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const d3 = Math.floor(Math.random() * 6) + 1;

  const isD1Even = d1 % 2 === 0; // Xúc xắc 1: May mắn vs Xui xẻo
  const isD2Even = d2 % 2 === 0; // Xúc xắc 2: Uy lực đòn tấn công
  const isD3Even = d3 % 2 === 0; // Xúc xắc 3: Hiệu ứng xuyên giáp / hồi máu vs phản chấn

  // Tính quy mô sức mạnh theo toàn bộ lượng AP mang ra cược tất tay
  const apScale = Math.max(1, apSpent / 4);
  const rawBase = baseSpecialPower * (0.85 + 0.28 * apScale);

  // Áp dụng quy tắc Chẵn / Lẻ ngầm cho 3 viên xúc xắc
  const fortuneMult = isD1Even ? 1.25 : 0.58;
  const powerMult = isD2Even ? 1.32 + d2 * 0.04 : 0.62 + d2 * 0.03;

  let attackPower = Math.round(rawBase * fortuneMult * powerMult);
  let pierceAllArmor = false;
  let selfHeal = 0;
  let selfBacklash = 0;

  if (isD3Even) {
    pierceAllArmor = true; // Phá xuyên giáp Khiên của Boss A.I!
    if (isD1Even) {
      selfHeal = 8 + d3 * 2;
    } else {
      selfHeal = 4;
    }
  } else {
    if (!isD1Even) {
      // Đã xui ở viên 1 lại lẻ ở viên 3 -> phản chấn tự nổ mất máu!
      selfBacklash = 6 + d3;
      attackPower = Math.max(6, Math.round(attackPower * 0.75));
    }
  }

  // Trường hợp Đại Cát (cả 3 viên bí mật đều hợp vận): nổ sát thương khổng lồ!
  const evenCount = (isD1Even ? 1 : 0) + (isD2Even ? 1 : 0) + (isD3Even ? 1 : 0);
  if (evenCount === 3) {
    attackPower = Math.round(attackPower * 1.18);
  }

  return {
    dice: [d1, d2, d3],
    apSpent,
    attackPower: Math.max(5, attackPower),
    pierceAllArmor,
    selfHeal,
    selfBacklash,
    tierCode: evenCount // Chỉ dùng để chọn hiệu ứng nổ pháo sáng 3D, không lộ luật chẵn/lẻ!
  };
}

module.exports = {
  EXPEDITION_BOARD_20,
  MatchDinoAiBrain,
  rollThreeGamblingDice,
  getSharedMemorySummary: () => ({
    matchesLearned: sharedPersistentMemory.matchesLearned,
    totalObservations: sharedPersistentMemory.totalObservations
  })
};
