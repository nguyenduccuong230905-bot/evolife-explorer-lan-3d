// ============================================================================
// backend/lan/aiCommentator.js
// BÌNH LUẬN VIÊN A.I (P6): sau mỗi hiệp viết 1 câu tiếng Việt làm phụ đề trong đấu trường
// ----------------------------------------------------------------------------
// - Tóm tắt hiệp thành JSON gọn (đội nào trả lời đúng, chiêu, sát thương, boss chọn gì,
//   máu còn lại), gửi cho Gemini (khóa GEMINI_API_KEY trong backend/.env, chỉ dùng ở máy chủ).
// - Yêu cầu: đúng 1 câu ≤ 20 chữ, giọng bình luận thể thao, không chê bai, không bịa số liệu.
// - Kiểm tra lại câu trả về: quá dài, có số không nằm trong dữ liệu, sai định dạng -> bỏ.
// - Dự phòng: quá 4 giây, mất mạng, không có khóa hoặc câu không đạt -> chọn câu mẫu có sẵn.
//   (Cảnh đánh kéo dài ít nhất 7 giây và phụ đề chỉ hiện khi đánh xong, nên lớp không phải chờ.)
// - Mặc định dùng gemini-flash-lite-latest: bản nhanh nhất, gần như không "suy nghĩ" trước khi trả lời.
//   Đổi model bằng biến GEMINI_MODEL trong .env nếu muốn.
// - Không giọng đọc, không âm thanh. Khóa API không bao giờ được gửi xuống trình duyệt.
// ============================================================================

const DEFAULT_MODEL = 'gemini-flash-lite-latest';
const DEFAULT_TIMEOUT_MS = 4000;
const MAX_WORDS = 20; // Số chữ yêu cầu trong lời nhắc
const MAX_WORDS_ACCEPTED = 24; // Nới nhẹ khi kiểm tra để không bỏ oan câu dài hơn 1-2 chữ
const MOODS = ['hype', 'tense', 'funny'];

const getApiKey = () => process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
const isGeminiConfigured = () => Boolean(getApiKey());

const SYSTEM_PROMPT = [
  'Bạn là bình luận viên thể thao của trò chơi giáo dục EvoLife: hai phe học sinh trả lời câu hỏi',
  'để lấy điểm hành động rồi cùng đánh các boss sinh vật cổ đại trên bàn cờ 20 ô.',
  'Bạn nhận dữ liệu JSON của 1 hiệp đấu. Hãy viết ĐÚNG 1 câu tiếng Việt, tối đa 20 chữ,',
  'giọng hào hứng như bình luận thể thao.',
  'Chỉ dùng thông tin và con số có trong JSON, không bịa thêm.',
  'Không chê bai hay chế giễu đội nào, không nhắc tên học sinh, không dùng emoji.',
  'Trả về JSON đúng dạng {"text": "<câu bình luận>", "mood": "hype" | "tense" | "funny"}:',
  'hype khi có pha bùng nổ (hạ boss, sát thương lớn, trả lời đúng hết),',
  'tense khi gay cấn (máu thấp, bị hạ gục, boss tung tuyệt kỹ hoặc bắt bài),',
  'funny khi có tình huống hài hước (xúc xắc phản phệ, bật khiên hụt, cả hai đội cùng sai).'
].join(' ');

// ----------------------------------------------------------------------------
// 1. TÓM TẮT HIỆP THÀNH JSON GỌN (chỉ số liệu cấp đội, không có tên học sinh)
// ----------------------------------------------------------------------------
const MOVE_LABELS = { SPECIAL: 'Tuyệt kỹ', ATTACK: 'Đánh', DEFEND: 'Thủ', GAMBLE: 'Xúc xắc' };
const ACTION_LABELS = { NORMAL_STRIKE: 'Đánh thường', FORTIFY_GUARD: 'Bật khiên', BOSS_SPECIAL: 'Tuyệt kỹ' };

const cleanName = (s) =>
  String(s || '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// Lý do boss: bỏ phần điểm Q trong ngoặc, đổi mũi tên thành chữ cho dễ đọc
const cleanReason = (s) =>
  String(s || '')
    .replace(/\s*\(điểm[^)]*\)\.?/g, '')
    .replace(/\s*→\s*/g, ' nên ')
    .replace(/\s+/g, ' ')
    .trim();

function buildRoundSummary(ctx) {
  const team = (letter) => {
    const t = ctx.teams[letter];
    const ev = ctx.evals[letter];
    const res = ctx.results[letter];
    const quiz = (ctx.quiz && ctx.quiz[letter]) || { correct: 0, total: 0 };
    const entry = {
      ten: t.name || `Phe ${letter}`,
      sinh_vat: cleanName(ctx.creatureNames[letter]),
      tra_loi_dung: `${quiz.correct}/${quiz.total}`,
      thang_cau_hoi: Boolean(ctx.quiz && ctx.quiz.faster === letter),
      chieu: MOVE_LABELS[ev.moveCategory] || ev.moveCategory,
      ten_chieu: cleanName(ev.skill && ev.skill.tenSkill),
      gay_cho_boss: ev.damageToBoss,
      mat_mau: res.damageTaken,
      mau_con: res.hp,
      bi_ha_guc: Boolean(res.knockedDownRecovered),
      so_boss_da_ha: t.kills
    };
    if (res.diceResult) {
      entry.xuc_xac = res.diceResult.dice;
      entry.xuc_xac_xuyen_giap = Boolean(res.diceResult.pierceAllArmor);
      entry.xuc_xac_phan_phe = res.diceResult.selfBacklash > 0;
    }
    return entry;
  };

  const A = ctx.teams.A;
  const B = ctx.teams.B;
  let leaderLetter = null;
  if (A.kills !== B.kills) leaderLetter = A.kills > B.kills ? 'A' : 'B';
  else if (A.score !== B.score) leaderLetter = A.score > B.score ? 'A' : 'B';

  return {
    hiep: ctx.roundNumber,
    tong_so_hiep: ctx.totalRounds,
    boss: {
      ten: cleanName(ctx.boss.name),
      o: ctx.boss.tileIndex,
      nuoc_di: ACTION_LABELS[ctx.bossAction] || ctx.bossAction,
      ly_do: cleanReason(ctx.bossReason),
      nhan_sat_thuong: ctx.totalDamageOnBoss,
      mau_con: ctx.bossHpAfter,
      bi_ha: Boolean(ctx.bossDefeated),
      doi_ha_boss: ctx.bossDefeated && ctx.killWinner ? ctx.teams[ctx.killWinner].name || `Phe ${ctx.killWinner}` : null
    },
    phe_A: team('A'),
    phe_B: team('B'),
    doi_dan_dau: leaderLetter ? ctx.teams[leaderLetter].name || `Phe ${leaderLetter}` : null,
    ca_hai_doi_sai_het: Boolean(ctx.quiz && ctx.quiz.A && ctx.quiz.B && ctx.quiz.A.correct === 0 && ctx.quiz.B.correct === 0),
    // Không gửi cho Gemini: dùng để chọn câu mẫu và màu viền phụ đề
    _meta: { leaderLetter, killWinner: ctx.killWinner || null, bossActionCode: ctx.bossAction }
  };
}

// ----------------------------------------------------------------------------
// 2. CÂU MẪU DỰ PHÒNG THEO TÌNH HUỐNG (34 câu, 14 tình huống, xét theo thứ tự ưu tiên)
//    Lớp học LAN có thể không có Internet, nên câu mẫu là chế độ chính chứ không chỉ là dự phòng:
//    câu có chèn tên chiêu, sát thương, số chiến công thật của hiệp, và không lặp lại 3 câu gần nhất.
// ----------------------------------------------------------------------------
const TEMPLATES = {
  boss_defeated: {
    mood: 'hype',
    lines: [
      '{doi} tung {chieu}, {boss} gục ngã trước sức mạnh tri thức!',
      'Hạ gục {boss}! {doi} ghi thêm một chiến công trên bàn cờ!',
      '{boss} đã ngã xuống, cả đoàn thám hiểm tiến thêm một ô!',
      'Cú đánh quyết định {dmg} sát thương thuộc về {doi}, {boss} không trụ nổi!',
      '{doi} kết liễu {boss}, nâng tổng số chiến công lên {kills}!',
      '{chieu} của {doi} khép lại hành trình của {boss}!'
    ]
  },
  special_knock: {
    mood: 'tense',
    lines: [
      '{doi} gục ngã trước tuyệt kỹ của {boss}, nhưng sẽ đứng dậy ngay!',
      'Tuyệt kỹ của {boss} quá khủng khiếp, {doi} phải hồi sức lại từ đầu!'
    ]
  },
  shield_caught: {
    mood: 'tense',
    lines: [
      'Boss đọc vị hoàn hảo, khiên dựng lên đúng lúc {doi} tung tuyệt kỹ!',
      'Tuyệt kỹ của {doi} va phải khiên hóa thạch, {boss} đã đoán trước!',
      '{boss} bắt bài {doi}, pha phản đòn khiến cả sân nín thở!'
    ]
  },
  dice_big: {
    mood: 'hype',
    lines: [
      'Xúc xắc định mệnh mỉm cười, {doi} xuyên thủng mọi lớp giáp!',
      '{doi} cược tất tay và thắng lớn, {boss} choáng váng!'
    ]
  },
  dice_backlash: {
    mood: 'funny',
    lines: [
      'Xúc xắc quay lưng, {doi} tự vấp ngã trong pha cược liều!',
      'Canh bạc của {doi} phản chủ, may mà vẫn còn đứng vững!'
    ]
  },
  knockdown: {
    mood: 'tense',
    lines: [
      '{doi} bị hạ gục, nhưng tinh thần chiến đấu vẫn còn nguyên!',
      'Một pha ngã ngựa của {doi}, trận đấu bước vào giai đoạn căng thẳng!'
    ]
  },
  shield_whiff: {
    mood: 'funny',
    lines: [
      '{boss} dựng khiên chờ mãi mà chẳng phe nào thèm tấn công!',
      'Khiên của {boss} đứng gác một mình, hai phe đều đang phòng thủ!'
    ]
  },
  comeback: {
    mood: 'hype',
    lines: [
      '{doi} vươn lên dẫn đầu, cuộc đua đổi chiều ngoạn mục!',
      'Lật ngược thế cờ! {doi} chính thức chiếm ngôi đầu!'
    ]
  },
  both_wrong: {
    mood: 'funny',
    lines: [
      'Câu hỏi quá hóc búa, cả hai phe cùng nhìn nhau bối rối!',
      'Cả sân cùng trượt, chắc {boss} đang cười thầm!'
    ]
  },
  perfect: {
    mood: 'hype',
    lines: [
      '{doi} trả lời đúng hết, sức mạnh tri thức tuôn trào!',
      'Không một câu sai, {doi} đang chơi quá xuất sắc!'
    ]
  },
  boss_special: {
    mood: 'tense',
    lines: [
      '{boss} tung tuyệt kỹ, cả hai phe chao đảo!',
      'Một đòn càn quét từ {boss}, hai phe cần giữ vững đội hình!'
    ]
  },
  big_damage: {
    mood: 'hype',
    lines: [
      '{doi} giáng đòn {dmg} sát thương, {boss} rung chuyển!',
      'Cú đánh {dmg} sát thương của {doi} khiến cả sân bùng nổ!'
    ]
  },
  low_hp: {
    mood: 'tense',
    lines: [
      '{doi} chỉ còn {hp} máu, từng câu trả lời lúc này đều quý giá!',
      'Máu của {doi} chỉ còn {hp}, hiệp tới sẽ rất nghẹt thở!'
    ]
  },
  default: {
    mood: 'tense',
    lines: [
      'Hai phe tiếp tục bào mòn {boss}, trận chiến còn rất dài!',
      '{boss} vẫn trụ vững, hai phe cần thêm những câu trả lời chính xác!',
      'Một hiệp giằng co, chưa ai chịu nhường ai trên bàn cờ!'
    ]
  }
};

const TEMPLATE_COUNT = Object.values(TEMPLATES).reduce((n, t) => n + t.lines.length, 0);

// Xác định tình huống nổi bật nhất của hiệp và đội được nhắc tới
function detectSituation(summary, state = {}) {
  const A = summary.phe_A;
  const B = summary.phe_B;
  const action = summary._meta.bossActionCode;
  const pick = (cond) => (cond(A) ? A : cond(B) ? B : null);
  const strongest = A.gay_cho_boss >= B.gay_cho_boss ? A : B;

  if (summary.boss.bi_ha && summary.boss.doi_ha_boss) {
    const killer = summary._meta.killWinner === 'B' ? B : A;
    return {
      key: 'boss_defeated',
      team: summary.boss.doi_ha_boss,
      dmg: killer.gay_cho_boss,
      chieu: killer.ten_chieu || killer.chieu,
      kills: killer.so_boss_da_ha
    };
  }
  const knocked = pick((t) => t.bi_ha_guc);
  if (action === 'BOSS_SPECIAL' && knocked) return { key: 'special_knock', team: knocked.ten };
  const specialTeam = pick((t) => t.chieu === 'Tuyệt kỹ');
  if (action === 'FORTIFY_GUARD' && specialTeam) return { key: 'shield_caught', team: specialTeam.ten };
  const bigDice = pick((t) => t.xuc_xac && t.xuc_xac_xuyen_giap);
  if (bigDice) return { key: 'dice_big', team: bigDice.ten };
  const badDice = pick((t) => t.xuc_xac && t.xuc_xac_phan_phe);
  if (badDice) return { key: 'dice_backlash', team: badDice.ten };
  if (knocked) return { key: 'knockdown', team: knocked.ten };
  if (action === 'FORTIFY_GUARD' && A.gay_cho_boss === 0 && B.gay_cho_boss === 0) {
    return { key: 'shield_whiff', team: null };
  }
  if (summary.doi_dan_dau && state.lastLeader && state.lastLeader !== summary.doi_dan_dau) {
    return { key: 'comeback', team: summary.doi_dan_dau };
  }
  if (summary.ca_hai_doi_sai_het) return { key: 'both_wrong', team: null };
  const perfect = pick((t) => {
    const [c, n] = t.tra_loi_dung.split('/').map(Number);
    return n > 0 && c === n;
  });
  if (perfect) return { key: 'perfect', team: perfect.ten };
  if (action === 'BOSS_SPECIAL') return { key: 'boss_special', team: null };
  if (strongest.gay_cho_boss >= 40) return { key: 'big_damage', team: strongest.ten, dmg: strongest.gay_cho_boss };
  const low = pick((t) => t.mau_con <= 30);
  if (low) return { key: 'low_hp', team: low.ten, hp: low.mau_con };
  return { key: 'default', team: null };
}

function pickFallback(summary, { rng = Math.random, state = {} } = {}) {
  const sit = detectSituation(summary, state);
  const group = TEMPLATES[sit.key];
  // Câu "nâng tổng số chiến công lên {kills}" chỉ hợp khi đội đã hạ từ 2 boss trở lên
  const usable = group.lines.map((_, i) => i).filter((i) => !group.lines[i].includes('{kills}') || sit.kills >= 2);
  // Bắt đầu từ 1 câu ngẫu nhiên, bỏ qua các câu đã dùng trong 3 hiệp gần nhất
  const recent = state.recentTemplates || [];
  const start = Math.floor(rng() * usable.length);
  let idx = usable[start];
  for (let k = 0; k < usable.length; k += 1) {
    const cand = usable[(start + k) % usable.length];
    if (!recent.includes(`${sit.key}:${cand}`)) {
      idx = cand;
      break;
    }
  }
  const text = group.lines[idx]
    .replace(/\{doi\}/g, sit.team || summary.doi_dan_dau || 'Hai phe')
    .replace(/\{boss\}/g, summary.boss.ten || 'Boss')
    .replace(/\{chieu\}/g, sit.chieu || 'đòn quyết định')
    .replace(/\{dmg\}/g, String(sit.dmg ?? ''))
    .replace(/\{kills\}/g, String(sit.kills ?? ''))
    .replace(/\{hp\}/g, String(sit.hp ?? ''));
  return { text, mood: group.mood, templateId: `${sit.key}:${idx}`, situation: sit.key };
}

// ----------------------------------------------------------------------------
// 3. KIỂM TRA CÂU GEMINI TRẢ VỀ
// ----------------------------------------------------------------------------
function numbersIn(text) {
  return (String(text).match(/\d+/g) || []).map(Number);
}

function validateCommentary(raw, summary) {
  if (!raw || typeof raw.text !== 'string') return null;
  let text = raw.text
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/^["'“”\s]+|["'“”\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return null;
  const words = text.split(' ').filter(Boolean);
  if (words.length > MAX_WORDS_ACCEPTED) return null;
  const enders = (text.match(/[.!?…]+/g) || []).length;
  if (enders > 2) return null; // Nhiều hơn 1 câu
  // Không bịa số: mọi con số trong câu phải có trong dữ liệu hiệp
  const known = new Set(numbersIn(JSON.stringify({ ...summary, _meta: undefined })));
  if (numbersIn(text).some((n) => !known.has(n))) return null;
  const mood = MOODS.includes(raw.mood) ? raw.mood : null;
  return { text, mood };
}

function parseModelJson(textOut) {
  if (!textOut) return null;
  try {
    return JSON.parse(textOut);
  } catch {
    const m = String(textOut).match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      return JSON.parse(m[0]);
    } catch {
      return null;
    }
  }
}

// ----------------------------------------------------------------------------
// 4. GỌI GEMINI (REST generateContent; khóa gửi qua header, không nằm trong URL)
// ----------------------------------------------------------------------------
async function requestGemini(summary, { apiKey, model, fetchImpl, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const payload = { ...summary };
    delete payload._meta;
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: JSON.stringify(payload) }] }],
          // maxOutputTokens tính cả phần "suy nghĩ" của model: để 1024 cho chắc, câu trả lời chỉ ~40 token
          generationConfig: { temperature: 0.9, maxOutputTokens: 1024, responseMimeType: 'application/json' }
        })
      }
    );
    if (!res.ok) {
      const err = new Error(`Gemini trả về mã ${res.status}`);
      err.code = 'http';
      throw err;
    }
    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const textOut = parts.map((p) => p.text || '').join('');
    return parseModelJson(textOut);
  } finally {
    clearTimeout(timer);
  }
}

// ----------------------------------------------------------------------------
// 5. HÀM CHÍNH: luôn trả về 1 câu (Gemini nếu đạt, không thì câu mẫu)
// options: { apiKey, model, timeoutMs, fetchImpl, rng, state }
//   state: trí nhớ nhỏ của phòng (đội dẫn đầu hiệp trước, câu mẫu vừa dùng)
// ----------------------------------------------------------------------------
async function generateCommentary(summary, options = {}) {
  const state = options.state || {};
  const apiKey = options.apiKey !== undefined ? options.apiKey : getApiKey();
  const model = options.model || process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const timeoutMs = Number(options.timeoutMs || process.env.COMMENTATOR_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl || (typeof fetch === 'function' ? fetch : null);

  const finish = (result) => {
    state.lastLeader = summary.doi_dan_dau || state.lastLeader || null;
    return { ...result, leader: summary._meta.leaderLetter };
  };
  const fallback = (why) => {
    const fb = pickFallback(summary, { rng: options.rng, state });
    state.recentTemplates = [...(state.recentTemplates || []), fb.templateId].slice(-3);
    return finish({ text: fb.text, mood: fb.mood, source: 'fallback', reason: why });
  };

  if (!apiKey || !fetchImpl) return fallback('no_key');
  try {
    const raw = await requestGemini(summary, { apiKey, model, fetchImpl, timeoutMs });
    const ok = validateCommentary(raw, summary);
    if (!ok) return fallback('invalid');
    const mood = ok.mood || TEMPLATES[detectSituation(summary, state).key].mood;
    return finish({ text: ok.text, mood, source: 'gemini' });
  } catch (err) {
    if (err && err.name !== 'AbortError') {
      console.warn('[Bình luận viên A.I] Dùng câu mẫu vì Gemini lỗi:', err.code === 'http' ? err.message : err.name);
    }
    return fallback(err && err.name === 'AbortError' ? 'timeout' : 'error');
  }
}

module.exports = {
  DEFAULT_MODEL,
  DEFAULT_TIMEOUT_MS,
  MAX_WORDS,
  MAX_WORDS_ACCEPTED,
  isGeminiConfigured,
  TEMPLATES,
  TEMPLATE_COUNT,
  SYSTEM_PROMPT,
  buildRoundSummary,
  detectSituation,
  pickFallback,
  validateCommentary,
  parseModelJson,
  generateCommentary
};
