// ============================================================================
// frontend/src/utils/evolifeSoundEngine.js
// Hệ thống Âm thanh Hợp nhất cho EvoLife Explorer & Đấu trường LAN 2 Đội:
//   1. Kho âm thanh Sinh vật & Thiên thể ElevenLabs (.mp3) phủ kín 93/93 thực thể.
//   2. Hiệu ứng đòn chém / va chạm vật lý (.mp3).
//   3. Bộ tổng hợp âm thanh giao diện Sảnh chờ, Mã PIN, Đổi Phe, Đếm ngược,
//      Khóa đáp án, Đúng/Sai, Khiên chắn, Hồi máu, Bỏ cuộc & Chiến thắng (Web Audio).
// ============================================================================

const SLASH_MP3_LIST = [
  '/sounds/battle/Wind_cut_slash_from__#1-1795279847760.mp3',
  '/sounds/battle/Wind_cut_slash_from__#2-1795279847762.mp3',
  '/sounds/battle/Wind_cut_slash_from__#3-1795279847763.mp3',
  '/sounds/battle/Wind_cut_slash_from__#4-1795279847764.mp3'
];

const MEAT_CUBE_SOUNDS = [
  '/sounds/MeatCube/come-on-meat.mp3',
  '/sounds/MeatCube/hitting-the-meat.mp3',
  '/sounds/MeatCube/human-flesh-cartilaginous-meat-branch.mp3',
  '/sounds/MeatCube/predator-eats-meat.mp3',
  '/sounds/MeatCube/sound-cut-the-tendon-on-the-meat.mp3',
  '/sounds/MeatCube/the-sound-of-eating-meat.mp3',
  '/sounds/MeatCube/the-sound-of-roasting-meat-on-an-open-flame.mp3',
  '/sounds/MeatCube/the-sound-where-we-tear-the-tendon-from-the-meat.mp3',
  '/sounds/MeatCube/they-took-a-piece-of-fresh-meat-in-hand.mp3'
];

// Tra cứu danh sách file .mp3 cho mọi ID sinh vật & thiên thể (1..999)
export function getCreatureSoundUrls(creatureId) {
  if (creatureId === 'meat_cube' || Number(creatureId) === 777) {
    return MEAT_CUBE_SOUNDS;
  }

  const id = Number(creatureId);
  if (Number.isNaN(id)) return [];

  // Các sinh vật nguyên bản có thu âm riêng
  if (id === 7) return ['/sounds/Trilobite/Trilobite_walking_so_#1-1776995784879.mp3'];
  if (id === 8) {
    return [
      '/sounds/T-rex/T-rex roar.mp3',
      '/sounds/T-rex/jurassic_movie_T-Rex_#1-1776418285608.mp3'
    ];
  }
  if (id === 9) return ['/sounds/orthoceras/Jet_propulsion_water_#3-1776998951274.mp3'];
  if (id === 10) return ['/sounds/Eurypterus/Eurypterus_walking_so_#1-1776995784879.mp3'];
  if (id === 11) return ['/sounds/meganeura/meganeura_wings_flap_#4-1778214336576.mp3'];

  // Ánh xạ chuẩn xác từ gói âm thanh ElevenLabs (201..264 & 301..312)
  if ((id >= 201 && id <= 264) || (id >= 301 && id <= 312)) {
    return [`/sounds/sfx_elevenlabs/${id}.mp3`];
  }

  // Các loài cổ điển ánh xạ sang tiếng gầm cùng họ giải phẫu trong kho ElevenLabs
  if (id >= 1 && id <= 6) return [`/sounds/sfx_elevenlabs/${201 + (id % 3)}.mp3`];
  if (id === 12) return ['/sounds/sfx_elevenlabs/229.mp3']; // Dimetrodon -> Synapsid Permian
  if (id === 99) return ['/sounds/sfx_elevenlabs/238.mp3']; // Mosasaurus -> Thủy quái biển sâu
  if (id === 100) return ['/sounds/sfx_elevenlabs/244.mp3']; // Spinosaurus -> Đại thú chân thú
  if (id === 101) return ['/sounds/sfx_elevenlabs/256.mp3']; // Megalodon -> Thủy quái đại dương
  if (id === 102) return ['/sounds/sfx_elevenlabs/237.mp3']; // Brachiosaurus -> Sauropod cổ dài
  if (id === 103) return ['/sounds/sfx_elevenlabs/254.mp3']; // Smilodon -> Thú săn mồi răng kiếm
  if (id === 999) return ['/sounds/sfx_elevenlabs/260.mp3']; // Tổ tiên loài người

  return ['/sounds/T-rex/T-rex roar.mp3'];
}

// Các file tiếng sinh vật to nhỏ chênh nhau tới ~17 dB (file 'T-rex roar.mp3' còn bị vỡ tiếng).
// Đã đo từng file bằng ffmpeg (bộ lọc ebur128, chuẩn EBU R128) ngày 24/12/2026: file nào có mức to nhất
// (cửa sổ 400 ms) vượt -18 LUFS thì giảm đúng phần vượt (dB) ở bảng dưới; file nhỏ hơn giữ nguyên.
const CREATURE_SOUND_GAIN_DB = {
  '/sounds/T-rex/T-rex roar.mp3': -11.2, // Tyrannosaurus rex
  '/sounds/sfx_elevenlabs/307.mp3': -9.3, // Sagittarius A* (Supermassive Black Hole)
  '/sounds/sfx_elevenlabs/241.mp3': -9.1, // Allosaurus fragilis
  '/sounds/sfx_elevenlabs/230.mp3': -7.9, // Inostrancevia alexandri
  '/sounds/sfx_elevenlabs/221.mp3': -7.7, // Stethacanthus altonensis
  '/sounds/sfx_elevenlabs/254.mp3': -6.9, // Andrewsarchus mongoliensis, Smilodon fatalis
  '/sounds/sfx_elevenlabs/206.mp3': -6.3, // Pikaia gracilens
  '/sounds/sfx_elevenlabs/244.mp3': -6.3, // Diplodocus carnegii, Spinosaurus aegyptiacus
  '/sounds/sfx_elevenlabs/310.mp3': -5.7, // Uranus
  '/sounds/sfx_elevenlabs/309.mp3': -5.5, // Venus
  '/sounds/T-rex/jurassic_movie_T-Rex_#1-1776418285608.mp3': -4.5, // Tyrannosaurus rex
  '/sounds/sfx_elevenlabs/302.mp3': -4.5, // The Moon (Luna)
  '/sounds/sfx_elevenlabs/306.mp3': -4.4, // Chicxulub Impactor
  '/sounds/sfx_elevenlabs/237.mp3': -4.0, // Postosuchus kirkpatricki, Brachiosaurus altithorax
  '/sounds/sfx_elevenlabs/240.mp3': -3.9, // Eudimorphodon ranzii
  '/sounds/sfx_elevenlabs/203.mp3': -2.9, // Chemoautotrophic Archaea, Early Eukaryote, Anomalocaris canadensis
  '/sounds/orthoceras/Jet_propulsion_water_#3-1776998951274.mp3': -2.5, // Orthoceras
  '/sounds/sfx_elevenlabs/238.mp3': -1.4, // Shonisaurus sikanniensis, Mosasaurus hoffmannii
  '/sounds/sfx_elevenlabs/253.mp3': -1.3, // Gastornis gigantea
  '/sounds/Eurypterus/Eurypterus_walking_so_#1-1776995784879.mp3': -1.0, // Eurypterus remipes
  '/sounds/Trilobite/Trilobite_walking_so_#1-1776995784879.mp3': -1.0, // Trilobite
  '/sounds/sfx_elevenlabs/218.mp3': -0.7, // Dunkleosteus terrelli
  '/sounds/sfx_elevenlabs/261.mp3': -0.5, // Mammuthus primigenius
  '/sounds/sfx_elevenlabs/236.mp3': -0.4, // Plateosaurus engelhardti
  '/sounds/sfx_elevenlabs/212.mp3': -0.2, // Promissum pulchrum
  '/sounds/sfx_elevenlabs/214.mp3': -0.2, // Pterygotus anglicus
  '/sounds/sfx_elevenlabs/245.mp3': -0.1, // Liopleurodon ferox
};

// Âm lượng thực khi phát 1 file tiếng sinh vật, đã trừ phần vượt mức -18 LUFS
export function getCreatureSoundVolume(url, volume = 0.85) {
  const gainDb = CREATURE_SOUND_GAIN_DB[url] || 0;
  return Math.max(0, Math.min(1, volume * Math.pow(10, gainDb / 20)));
}

// Trong trận, tiếng sinh vật phát tối đa 4,5 s rồi nhỏ dần trong 0,4 s: file T-rex dài 15 s có tiếng gầm
// thứ hai ở giây 5,5; file Bọ ba thùy, Bọ cạp biển là tiếng bò dài 14 s.
const CREATURE_SOUND_MAX_MS = 4500;
const CREATURE_SOUND_FADE_MS = 400;

class EvoLifeSoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.audioCache = new Map();
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
  }

  toggleMuted() {
    this.muted = !this.muted;
    return this.muted;
  }

  _ensure() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, dur, type = 'triangle', gainVal = 0.14, delay = 0, slideTo = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.025);
  }

  playMp3(url, volume = 0.8) {
    if (this.muted || !url || typeof Audio === 'undefined') return null;
    try {
      let audio = this.audioCache.get(url);
      if (!audio) {
        audio = new Audio(url);
        this.audioCache.set(url, audio);
      }
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.currentTime = 0;
      // Đánh số lần phát để lệnh nhỏ dần của lần trước không cắt nhầm lần phát mới
      audio.evoPlayId = (audio.evoPlayId || 0) + 1;
      audio.play().catch(() => {});
      return audio;
    } catch {
      return null;
    }
  }

  // Phát tiếng gầm thật từ ElevenLabs MP3 của sinh vật
  playCreatureRoar(creatureId, volume = 0.85) {
    const urls = getCreatureSoundUrls(creatureId);
    if (!urls.length) return;
    const picked = urls[Math.floor(Math.random() * urls.length)];
    const audio = this.playMp3(picked, getCreatureSoundVolume(picked, volume));
    if (audio) this._fadeOutAfter(audio, CREATURE_SOUND_MAX_MS, CREATURE_SOUND_FADE_MS);
  }

  // Sau maxMs thì nhỏ dần trong fadeMs rồi dừng; bỏ qua nếu file đã phát hết hoặc đã được phát lại
  _fadeOutAfter(audio, maxMs, fadeMs) {
    const playId = audio.evoPlayId;
    const steps = 8;
    setTimeout(() => {
      if (audio.evoPlayId !== playId || audio.paused) return;
      const startVolume = audio.volume;
      let step = 0;
      const timer = setInterval(() => {
        if (audio.evoPlayId !== playId || audio.paused) {
          clearInterval(timer);
          return;
        }
        step += 1;
        if (step >= steps) {
          clearInterval(timer);
          audio.pause();
          return;
        }
        audio.volume = startVolume * (1 - step / steps);
      }, fadeMs / steps);
    }, Math.max(0, maxMs - fadeMs));
  }

  playSlashImpact(volume = 0.72) {
    const picked = SLASH_MP3_LIST[Math.floor(Math.random() * SLASH_MP3_LIST.length)];
    this.playMp3(picked, volume);
  }

  // --- Âm thanh Sảnh chờ, Mã PIN & Phân đội (Phong cách bạn A + Larp5) ---
  click() {
    this._tone(580, 0.065, 'sine', 0.08);
  }

  pinKey() {
    this._tone(680, 0.055, 'triangle', 0.09, 0, 760);
  }

  lobbyJoin() {
    this._tone(440, 0.09, 'triangle', 0.12, 0);
    this._tone(587.33, 0.14, 'triangle', 0.14, 0.07);
  }

  teamSwitch(team = 'A') {
    if (team === 'A') {
      this._tone(392, 0.08, 'triangle', 0.12, 0);
      this._tone(523.25, 0.13, 'triangle', 0.14, 0.06);
    } else {
      this._tone(349.23, 0.08, 'triangle', 0.12, 0);
      this._tone(466.16, 0.13, 'triangle', 0.14, 0.06);
    }
  }

  countdownTick(urgent = false) {
    this._tone(urgent ? 880 : 620, urgent ? 0.09 : 0.055, urgent ? 'square' : 'sine', urgent ? 0.1 : 0.06);
  }

  answerLock() {
    this._tone(493.88, 0.07, 'triangle', 0.12, 0);
    this._tone(659.25, 0.1, 'triangle', 0.13, 0.05);
  }

  quizCorrect() {
    this._tone(523.25, 0.11, 'triangle', 0.14, 0);
    this._tone(659.25, 0.11, 'triangle', 0.14, 0.08);
    this._tone(783.99, 0.18, 'triangle', 0.16, 0.16);
  }

  quizWrong() {
    this._tone(240, 0.16, 'sawtooth', 0.1, 0, 170);
    this._tone(175, 0.22, 'sawtooth', 0.1, 0.14, 130);
  }

  voteSkill() {
    this._tone(510, 0.07, 'sine', 0.1, 0, 680);
  }

  // Âm thanh lắc 3 viên xúc xắc Gambling kịch tính
  diceRoll() {
    for (let i = 0; i < 6; i++) {
      this._tone(360 + (i % 3) * 140, 0.055, 'triangle', 0.11, i * 0.08, 620);
    }
    this._tone(784, 0.18, 'sine', 0.15, 0.52);
  }

  // Tiếng đáp một bước quân cờ xuống mặt ô bàn cờ
  marchStep() {
    this._tone(185, 0.075, 'triangle', 0.13, 0, 92);
    this._tone(340, 0.035, 'sine', 0.06, 0.008, 220);
  }

  attack(creatureId = null) {
    this._tone(240, 0.18, 'sawtooth', 0.16, 0, 75);
    this._tone(120, 0.24, 'square', 0.12, 0.05, 48);
    this.playSlashImpact(0.65);
    if (creatureId) {
      setTimeout(() => this.playCreatureRoar(creatureId, 0.72), 80);
    }
  }

  special(creatureId = null) {
    this._tone(220, 0.25, 'sawtooth', 0.15, 0, 660);
    this._tone(440, 0.32, 'triangle', 0.17, 0.18, 110);
    this._tone(130, 0.35, 'square', 0.13, 0.26, 55);
    if (creatureId) {
      this.playCreatureRoar(creatureId, 0.92);
    }
    setTimeout(() => this.playSlashImpact(0.85), 320);
  }

  shield() {
    this._tone(380, 0.12, 'sine', 0.12, 0, 620);
    this._tone(620, 0.2, 'triangle', 0.12, 0.08, 760);
  }

  counter() {
    this._tone(720, 0.09, 'square', 0.12, 0, 320);
    this._tone(540, 0.14, 'sawtooth', 0.14, 0.07, 190);
  }

  heal() {
    this._tone(440, 0.14, 'sine', 0.12, 0);
    this._tone(554, 0.14, 'sine', 0.12, 0.09);
    this._tone(659, 0.22, 'sine', 0.14, 0.18);
  }

  forfeitAlert() {
    this._tone(440, 0.14, 'sawtooth', 0.14, 0, 330);
    this._tone(587.33, 0.18, 'triangle', 0.16, 0.14, 880);
  }

  victory(winnerCreatureId = null) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone(f, 0.22, 'triangle', 0.16, i * 0.11);
    });
    if (winnerCreatureId) {
      setTimeout(() => this.playCreatureRoar(winnerCreatureId, 0.9), 260);
    }
  }

  defeat() {
    [392.0, 349.23, 311.13, 261.63].forEach((f, i) => {
      this._tone(f, 0.22, 'sawtooth', 0.11, i * 0.13);
    });
  }
}

export const evolifeSfx = new EvoLifeSoundEngine();
