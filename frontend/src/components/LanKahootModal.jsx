// ============================================================================
// frontend/src/components/LanKahootModal.jsx
// ĐẤU TRƯỜNG LAN 2 ĐỘI VIỄN CHINH SĂN 20 QUÁI THÚ A.I (BỐ CỤC 1366x768 KHÔNG CUỘN)
// ----------------------------------------------------------------------------
// - Giữ nguyên 100% logic WebSocket, state, sảnh chờ 2 đội, PIN 6 số, Gambling.
// - Tối ưu cho 1366x768 không cuộn trang ở bất kỳ pha nào, nhưng không cắt nội
//   dung: danh sách người chơi ở sảnh chờ (30+ người/bot) và bảng điểm cuối trận
//   cuộn mượt trong khung riêng (min-h-0 overflow-y-auto).
// - Hai thẻ đội gộp thành 1 hàng mỏng (tên con, thanh HP + Ghost-HP, AP, số hạ).
// - Bàn cờ 20 ô thu thành 1 thanh tiến trình mỏng 20 đốt (ô hiện tại sáng lên).
// - Pha câu hỏi của Host: nửa trên là Đấu trường 3D (camera sau lưng, giữ nguyên
//   WebGL instance xuyên suốt trận), nửa dưới là câu hỏi + 4 đáp án.
// - Bảng "Bộ não A.I" chuyển thành lớp phủ nhỏ ở góc trên-trái Đấu trường 3D.
// ============================================================================

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { API_BASE, WS_KAHOOT_URL } from '../config/api';
import { evolifeSfx } from '../utils/evolifeSoundEngine';
import CreatureThumb from './CreatureThumb';

const LanBattleArena3D = React.lazy(() => import('./LanBattleArena3D'));

const DEFAULT_AVATARS = ['🧬', '🦖', '🦕', '🐙', '🦋', '🚀', '🦈', '🦣'];
const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

const OPTION_STYLES = [
  { shape: '▲', bg: 'bg-rose-600/90 hover:bg-rose-500 border-rose-400', dim: 'bg-rose-950/40 border-rose-900 opacity-45' },
  { shape: '◆', bg: 'bg-blue-600/90 hover:bg-blue-500 border-blue-400', dim: 'bg-blue-950/40 border-blue-900 opacity-45' },
  { shape: '●', bg: 'bg-amber-500/90 hover:bg-amber-400 border-amber-300', dim: 'bg-amber-950/40 border-amber-900 opacity-45' },
  { shape: '■', bg: 'bg-emerald-600/90 hover:bg-emerald-500 border-emerald-400', dim: 'bg-emerald-950/40 border-emerald-900 opacity-45' }
];

const HOST_ARENA_STAGES = [
  'creature_result',
  'question',
  'reveal',
  'action_vote',
  'battle_result',
  'finished'
];

// Nhãn tiếng Việt cho ô Bộ não A.I (dùng khi message cũ chưa có nhãn)
const AI_TIER_LABELS = { PROBE: 'Thăm dò', ADAPTIVE: 'Thích nghi', APEX: 'Bậc thầy' };
const AI_ACTION_LABELS = {
  NORMAL_STRIKE: 'Đánh thường',
  FORTIFY_GUARD: 'Bật khiên',
  BOSS_SPECIAL: 'Tuyệt kỹ boss'
};

const LanKahootModal = ({
  isOpen,
  onClose,
  initialPin = '',
  standalonePlayerMode = false,
  defaultNickname = ''
}) => {
  const [role, setRole] = useState(initialPin || standalonePlayerMode ? 'player' : 'select');
  const [stage, setStage] = useState('setup');
  // stages: 'setup' | 'lobby' | 'creature_vote' | 'creature_result' | 'question' | 'reveal' | 'action_vote' | 'battle_result' | 'finished'

  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isMuted, setIsMuted] = useState(evolifeSfx.muted);

  // Cấu hình tạo phòng của Host
  const [roomTitle, setRoomTitle] = useState('Viễn Chinh Săn 20 Quái Thú A.I');
  const [topic, setTopic] = useState('all');
  const [questionCount, setQuestionCount] = useState(20);
  const [timeLimitSec, setTimeLimitSec] = useState(15);

  // Trạng thái phòng & 2 Phe (Phe A vs Phe B)
  const [pin, setPin] = useState(initialPin || '');
  const [joinUrl, setJoinUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [interfaces, setInterfaces] = useState([]);
  const [selectedIp, setSelectedIp] = useState('');
  const [avatars, setAvatars] = useState(DEFAULT_AVATARS);
  const [players, setPlayers] = useState([]);
  const [expedition, setExpedition] = useState(null);
  const [aiPreview, setAiPreview] = useState(null);

  const [teamsState, setTeamsState] = useState({
    A: { key: 'A', name: 'Phe A', hp: 100, maxHp: 100, score: 0, kills: 0, totalDamageDealt: 0, defeatedMonsters: [], ap: 1, creatureId: null, creatureName: null, creatureIcon: null, modelUrl: null, archetype: null },
    B: { key: 'B', name: 'Phe B', hp: 100, maxHp: 100, score: 0, kills: 0, totalDamageDealt: 0, defeatedMonsters: [], ap: 1, creatureId: null, creatureName: null, creatureIcon: null, modelUrl: null, archetype: null }
  });

  // Ghost-HP trail & hit shake
  const [ghostHp, setGhostHp] = useState({ A: 100, B: 100 });
  const [hitShake, setHitShake] = useState({ A: false, B: false });
  const prevHpRef = useRef({ A: 100, B: 100 });

  // Giao diện 2 bước vào phòng
  const [joinStep, setJoinStep] = useState('pin'); // 'pin' | 'profile'
  const [verifiedRoomInfo, setVerifiedRoomInfo] = useState(null);
  const [nickname, setNickname] = useState(defaultNickname || '');
  const [selectedAvatar, setSelectedAvatar] = useState('🧬');
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [myTeam, setMyTeam] = useState('A');

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editNickname, setEditNickname] = useState('');
  const [editAvatar, setEditAvatar] = useState('🧬');

  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);

  // Pha 1: Bình chọn Chiến thần
  const [creaturesCatalog, setCreaturesCatalog] = useState([]);
  const [creatureVoteProg, setCreatureVoteProg] = useState({
    summary: { teamA: { voted: 0, total: 0 }, teamB: { voted: 0, total: 0 } },
    myTeamTally: null,
    myVote: null
  });
  const [selectedCreaturesPair, setSelectedCreaturesPair] = useState({ A: null, B: null });

  // Pha 2: Trả lời câu hỏi khi Boss tấn công
  const [qData, setQData] = useState(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [revealData, setRevealData] = useState(null);
  const [myOption, setMyOption] = useState(null);
  const [myLockedMs, setMyLockedMs] = useState(null);
  const [myResult, setMyResult] = useState(null);

  // Pha 3: Bầu kỹ năng + Xúc xắc Gambling & Giải quyết đấu Boss A.I
  const [battleVoteInit, setBattleVoteInit] = useState(null);
  const [skillVoteProg, setSkillVoteProg] = useState({
    summary: { A: { voted: 0, total: 0 }, B: { voted: 0, total: 0 } },
    votes: [],
    leading: null,
    mySkillId: null,
    ap: 0
  });
  const [battleResult, setBattleResult] = useState(null);
  const [finishSummary, setFinishSummary] = useState(null);
  // Bình luận viên A.I (P6): câu phụ đề mới nhất và nút bật/tắt ở sảnh chờ (chỉ màn hình giáo viên)
  const [commentary, setCommentary] = useState(null);
  const [commentatorOn, setCommentatorOn] = useState(true);
  const [commentatorMode, setCommentatorMode] = useState('mau');

  const wsRef = useRef(null);
  const countdownRef = useRef(null);

  const cleanupSocket = () => {
    clearInterval(countdownRef.current);
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  useEffect(() => {
    const curA = teamsState.A?.hp ?? 100;
    const curB = teamsState.B?.hp ?? 100;
    const prevA = prevHpRef.current.A;
    const prevB = prevHpRef.current.B;

    if (curA < prevA) {
      setHitShake((s) => ({ ...s, A: true }));
      setTimeout(() => setHitShake((s) => ({ ...s, A: false })), 500);
    }
    if (curB < prevB) {
      setHitShake((s) => ({ ...s, B: true }));
      setTimeout(() => setHitShake((s) => ({ ...s, B: false })), 500);
    }
    prevHpRef.current = { A: curA, B: curB };

    const tid = setTimeout(() => {
      setGhostHp({ A: curA, B: curB });
    }, 620);
    return () => clearTimeout(tid);
  }, [teamsState.A?.hp, teamsState.B?.hp]);

  useEffect(() => {
    if (!isOpen) {
      cleanupSocket();
      return;
    }
    if (initialPin) {
      setRole('player');
      setPin(initialPin);
      setJoinStep('pin');
      setStage('setup');
    } else if (!standalonePlayerMode) {
      setRole('select');
      setStage('setup');
    }
    setErrorMsg('');
    setInfoMsg('');
    return () => cleanupSocket();
  }, [isOpen, initialPin, standalonePlayerMode]);

  useEffect(() => {
    clearInterval(countdownRef.current);
    const timedStages = ['creature_vote', 'creature_result', 'question', 'reveal', 'action_vote', 'battle_result'];
    if (!isPaused && timedStages.includes(stage) && timeLeft > 0) {
      countdownRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) return 0;
          const next = prev - 1;
          if ((stage === 'question' || stage === 'action_vote') && next <= 5 && next > 0) {
            evolifeSfx.countdownTick(next <= 3);
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(countdownRef.current);
  }, [stage, isPaused, qData, battleVoteInit]);

  const resetToJoinHome = (msgText = '') => {
    cleanupSocket();
    setStage('setup');
    setJoinStep('pin');
    setVerifiedRoomInfo(null);
    setFinishSummary(null);
    setBattleResult(null);
    setCommentary(null);
    setExpedition(null);
    setAiPreview(null);
    setIsPaused(false);
    if (msgText) setInfoMsg(msgText);
  };

  const ensureSocketConnected = () =>
    new Promise((resolve, reject) => {
      if (wsRef.current && wsRef.current.readyState === 1) {
        return resolve(wsRef.current);
      }
      cleanupSocket();
      const ws = new WebSocket(WS_KAHOOT_URL);
      wsRef.current = ws;

      ws.onopen = () => resolve(ws);
      ws.onerror = () => reject(new Error('Không thể kết nối tới Máy chủ LAN (cổng 5000).'));
      ws.onmessage = (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }

        if (msg.type === 'ERROR_MSG') {
          setErrorMsg(msg.message);
          evolifeSfx.quizWrong();
        } else if (msg.type === 'ROOM_CREATED') {
          setPin(msg.pin);
          setJoinUrl(msg.joinUrl);
          setQrDataUrl(msg.qrDataUrl);
          setInterfaces(msg.interfaces || []);
          setSelectedIp(msg.hostIp || '');
          if (msg.avatars?.length) setAvatars(msg.avatars);
          if (msg.expedition) setExpedition(msg.expedition);
          setPlayers([]);
          setFinishSummary(null);
          setBattleResult(null);
          setAiPreview(null);
          setGhostHp({ A: 100, B: 100 });
          prevHpRef.current = { A: 100, B: 100 };
          setStage('lobby');
          evolifeSfx.lobbyJoin();
        } else if (msg.type === 'PIN_VERIFIED') {
          setVerifiedRoomInfo(msg);
          if (msg.avatars?.length) setAvatars(msg.avatars);
          setJoinStep('profile');
          setErrorMsg('');
          evolifeSfx.click();
        } else if (msg.type === 'JOINED_SUCCESS') {
          setMyPlayerId(msg.playerId);
          setMyTeam(msg.team);
          setNickname(msg.nickname);
          setSelectedAvatar(msg.avatar);
          setRoomTitle(msg.roomTitle || 'Viễn Chinh Săn 20 Quái Thú A.I');
          if (msg.avatars?.length) setAvatars(msg.avatars);
          setStage('lobby');
          setErrorMsg('');
          setInfoMsg(`Đã vào sảnh chờ — Bạn thuộc Phe ${msg.team}!`);
          evolifeSfx.lobbyJoin();
        } else if (msg.type === 'ROOM_LOBBY_STATE') {
          setPlayers(msg.players || []);
          if (msg.teams) setTeamsState(msg.teams);
          if (msg.expedition) setExpedition(msg.expedition);
          if (msg.roomTitle) setRoomTitle(msg.roomTitle);
          if (msg.myTeam) setMyTeam(msg.myTeam);
          if (msg.myNickname) setNickname(msg.myNickname);
          if (msg.myAvatar) setSelectedAvatar(msg.myAvatar);
          setIsPaused(Boolean(msg.isPaused));
          if (typeof msg.commentatorEnabled === 'boolean') setCommentatorOn(msg.commentatorEnabled);
          if (msg.commentatorMode) setCommentatorMode(msg.commentatorMode);
        } else if (msg.type === 'TEAM_SWITCHED') {
          setMyTeam(msg.team);
          setInfoMsg(`Đã chuyển sang Phe ${msg.team}!`);
          evolifeSfx.teamSwitch(msg.team);
        } else if (msg.type === 'PROFILE_UPDATED') {
          setNickname(msg.nickname);
          setSelectedAvatar(msg.avatar);
          setIsEditProfileOpen(false);
          setInfoMsg('Đã cập nhật biệt danh và icon đại diện!');
          evolifeSfx.click();
        } else if (msg.type === 'LEFT_ROOM_OK') {
          resetToJoinHome('Bạn đã rời khỏi phòng thi đấu.');
        } else if (msg.type === 'CREATURE_VOTE_STARTED') {
          setCreaturesCatalog(msg.creatures || []);
          if (msg.expedition) setExpedition(msg.expedition);
          setTimeLeft(msg.durationSec || 20);
          setBattleResult(null);
          setCommentary(null);
          setFinishSummary(null);
          setInfoMsg('');
          setErrorMsg('');
          setStage('creature_vote');
          evolifeSfx.lobbyJoin();
        } else if (msg.type === 'CREATURE_VOTE_PROGRESS') {
          setCreatureVoteProg((prev) => ({
            ...prev,
            summary: msg.summary || prev.summary,
            myTeamTally: msg.myTeamTally ?? prev.myTeamTally,
            myVote: msg.myVote !== undefined ? msg.myVote : prev.myVote
          }));
        } else if (msg.type === 'CREATURE_VOTE_FINISHED') {
          setSelectedCreaturesPair({ A: msg.teamA, B: msg.teamB });
          if (msg.expedition) setExpedition(msg.expedition);
          setTimeLeft(msg.durationSec || 4);
          setStage('creature_result');
          evolifeSfx.playCreatureRoar(msg.teamA?.maDaiDien, 0.85);
        } else if (msg.type === 'NEW_QUESTION') {
          setQData(msg);
          if (msg.expedition) setExpedition(msg.expedition);
          setTimeLeft(msg.timeLimitSec);
          setAnsweredCount(0);
          setRevealData(null);
          setStage('question');
        } else if (msg.type === 'PLAYER_NEW_QUESTION') {
          setQData(msg);
          setTimeLeft(msg.timeLimitSec);
          setMyOption(null);
          setMyLockedMs(null);
          setMyResult(null);
          setStage('question');
        } else if (msg.type === 'ANSWER_LOCKED') {
          setMyLockedMs(msg.responseTimeMs);
          evolifeSfx.answerLock();
        } else if (msg.type === 'ANSWER_COUNT_UPDATED') {
          setAnsweredCount(msg.answeredCount);
        } else if (msg.type === 'QUESTION_REVEALED') {
          setRevealData(msg);
          setTimeLeft(msg.durationSec || 5);
          setStage('reveal');
          evolifeSfx.quizCorrect();
        } else if (msg.type === 'PLAYER_QUESTION_RESULT') {
          setMyResult(msg);
          setTimeLeft(msg.durationSec || 5);
          setStage('reveal');
          if (msg.isCorrect) evolifeSfx.quizCorrect();
          else evolifeSfx.quizWrong();
        } else if (msg.type === 'BATTLE_ACTION_STARTED') {
          setBattleVoteInit(msg);
          if (msg.expedition) setExpedition(msg.expedition);
          if (msg.aiPreview) setAiPreview(msg.aiPreview);
          setSkillVoteProg((prev) => ({ ...prev, mySkillId: null, ap: msg.ap ?? prev.ap }));
          setTimeLeft(msg.durationSec || 22);
          setStage('action_vote');
          evolifeSfx.click();
        } else if (msg.type === 'BATTLE_VOTE_PROGRESS') {
          setSkillVoteProg((prev) => ({
            ...prev,
            summary: msg.summary || prev.summary,
            votes: msg.votes || prev.votes,
            leading: msg.leading || prev.leading,
            mySkillId: msg.mySkillId !== undefined ? msg.mySkillId : prev.mySkillId,
            ap: msg.ap !== undefined ? msg.ap : prev.ap
          }));
        } else if (msg.type === 'BATTLE_RESOLVED') {
          setBattleResult(msg);
          if (msg.expedition) setExpedition(msg.expedition);
          setTimeLeft(Math.ceil(msg.durationSec || 7));
          setStage('battle_result');
          if (role === 'player') {
            const mySide = msg.myTeam === 'B' ? msg.teamB : msg.teamA;
            if (mySide?.skill?.isGambling) {
              evolifeSfx.diceRoll();
            } else if (mySide?.skill?.isSpecial) {
              evolifeSfx.special(mySide.creature?.maDaiDien);
            } else if (mySide?.action === 'ATTACK') {
              evolifeSfx.attack(mySide.creature?.maDaiDien);
            } else {
              evolifeSfx.shield();
            }
          }
        } else if (msg.type === 'COMMENTARY_READY') {
          // Máy chủ chỉ gửi cho màn hình giáo viên; đấu trường hiện câu này khi chiếu xong chuỗi đòn
          setCommentary({ ...msg, key: `${msg.roundNumber}_${Date.now()}` });
        } else if (msg.type === 'GAME_PAUSED') {
          setIsPaused(true);
          setTimeLeft(msg.remainingSec || timeLeft);
        } else if (msg.type === 'GAME_RESUMED') {
          setIsPaused(false);
          setTimeLeft(msg.remainingSec || timeLeft);
        } else if (msg.type === 'GAME_FINISHED' || msg.type === 'PLAYER_GAME_FINISHED') {
          setFinishSummary(msg);
          if (msg.expedition) setExpedition(msg.expedition);
          setIsPaused(false);
          setStage('finished');
          if (msg.forfeit) evolifeSfx.forfeitAlert();
          if (role === 'player') {
            if (msg.didMyTeamWin) {
              const winCid = msg.winnerTeam === 'A' ? msg.teamA?.creatureId : msg.teamB?.creatureId;
              evolifeSfx.victory(winCid);
            } else if (msg.didMyTeamWin === false) {
              evolifeSfx.defeat();
            }
          }
        } else if (msg.type === 'ROOM_CLOSED') {
          resetToJoinHome('');
          setErrorMsg(msg.message || 'Chủ phòng đã đóng phòng thi đấu.');
        }
      };
    });

  const handleSwitchLanIp = async (newIp) => {
    setSelectedIp(newIp);
    try {
      const clientPort = window.location.port || '5173';
      const res = await fetch(
        `${API_BASE}/api/lan/network-info?pin=${pin}&host=${encodeURIComponent(newIp)}&clientPort=${clientPort}`
      );
      if (res.ok) {
        const info = await res.json();
        setJoinUrl(info.joinUrl);
        setQrDataUrl(info.qrDataUrl);
      }
    } catch {}
  };

  const handleCreateRoom = async () => {
    setErrorMsg('');
    setInfoMsg('');
    try {
      const ws = await ensureSocketConnected();
      ws.send(
        JSON.stringify({
          type: 'HOST_CREATE_ROOM',
          roomTitle,
          topic,
          questionCount,
          timeLimitSec,
          clientPort: window.location.port || '5173'
        })
      );
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleVerifyPinStep = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const cleanPin = pin.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      setErrorMsg('Mã PIN phải gồm đúng 6 chữ số!');
      return;
    }
    try {
      const ws = await ensureSocketConnected();
      ws.send(JSON.stringify({ type: 'CHECK_PIN', pin: cleanPin }));
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleJoinRoomSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!nickname.trim()) {
      setErrorMsg('Biệt danh không được để trống!');
      return;
    }
    try {
      const ws = await ensureSocketConnected();
      ws.send(
        JSON.stringify({
          type: 'PLAYER_JOIN',
          pin: pin.trim(),
          nickname: nickname.trim(),
          avatar: selectedAvatar
        })
      );
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleSwitchTeam = (targetTeam) => {
    setErrorMsg('');
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'PLAYER_SWITCH_TEAM', team: targetTeam }));
    }
  };

  const handleSaveEditedProfile = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!editNickname.trim()) {
      setErrorMsg('Biệt danh không được để trống!');
      return;
    }
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(
        JSON.stringify({
          type: 'PLAYER_UPDATE_PROFILE',
          nickname: editNickname.trim(),
          avatar: editAvatar
        })
      );
    }
  };

  const handleLeaveRoom = () => {
    evolifeSfx.click();
    if (wsRef.current?.readyState === 1 && role === 'player') {
      wsRef.current.send(JSON.stringify({ type: 'PLAYER_LEAVE' }));
      resetToJoinHome('Bạn đã rời khỏi phòng thi đấu.');
    } else {
      resetToJoinHome('');
    }
  };

  const handleAddBot = (team) => {
    evolifeSfx.click();
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'HOST_ADD_BOT', team }));
    }
  };

  const handleToggleCommentator = () => {
    evolifeSfx.click();
    const next = !commentatorOn;
    setCommentatorOn(next);
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'HOST_SET_COMMENTATOR', enabled: next }));
    }
  };

  const handleRemovePlayer = (playerId) => {
    evolifeSfx.click();
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'HOST_REMOVE_PLAYER', playerId }));
    }
  };

  const handleStartGame = () => {
    setErrorMsg('');
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'HOST_START_GAME' }));
    }
  };

  const handleTogglePause = () => {
    evolifeSfx.click();
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(
        JSON.stringify({ type: isPaused ? 'HOST_RESUME_GAME' : 'HOST_PAUSE_GAME' })
      );
    }
  };

  const handleHostNextStep = () => {
    evolifeSfx.click();
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'HOST_NEXT_STEP' }));
    }
  };

  const handleVoteCreature = (creatureId) => {
    evolifeSfx.voteSkill();
    setCreatureVoteProg((prev) => ({ ...prev, myVote: creatureId }));
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'PLAYER_VOTE_CREATURE', creatureId }));
    }
  };

  const handlePlayerAnswer = (idx) => {
    if (myOption !== null || !wsRef.current) return;
    setMyOption(idx);
    wsRef.current.send(JSON.stringify({ type: 'PLAYER_SUBMIT_ANSWER', optionIndex: idx }));
  };

  const handleVoteSkill = (skillId) => {
    setErrorMsg('');
    evolifeSfx.voteSkill();
    setSkillVoteProg((prev) => ({ ...prev, mySkillId: skillId }));
    if (wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'PLAYER_VOTE_SKILL', skillId }));
    }
  };

  const toggleSoundMute = () => {
    const next = evolifeSfx.toggleMuted();
    setIsMuted(next);
  };

  if (!isOpen) return null;

  const teamAPlayers = players.filter((p) => p.team === 'A');
  const teamBPlayers = players.filter((p) => p.team === 'B');
  const canHostStart = teamAPlayers.length >= 1 && teamBPlayers.length >= 1;

  const arenaCreatureA =
    (stage === 'finished' && finishSummary?.teamA
      ? {
          maDaiDien: finishSummary.teamA.creatureId,
          creatureId: finishSummary.teamA.creatureId,
          tenDaiDien: finishSummary.teamA.creatureName,
          bieuTuong: finishSummary.teamA.creatureIcon,
          modelUrl: finishSummary.teamA.modelUrl,
          archetype: finishSummary.teamA.archetype
        }
      : null) ||
    selectedCreaturesPair.A ||
    (teamsState.A?.creatureId
      ? {
          maDaiDien: teamsState.A.creatureId,
          creatureId: teamsState.A.creatureId,
          tenDaiDien: teamsState.A.creatureName,
          bieuTuong: teamsState.A.creatureIcon,
          modelUrl: teamsState.A.modelUrl,
          archetype: teamsState.A.archetype
        }
      : null);

  const arenaCreatureB =
    (stage === 'finished' && finishSummary?.teamB
      ? {
          maDaiDien: finishSummary.teamB.creatureId,
          creatureId: finishSummary.teamB.creatureId,
          tenDaiDien: finishSummary.teamB.creatureName,
          bieuTuong: finishSummary.teamB.creatureIcon,
          modelUrl: finishSummary.teamB.modelUrl,
          archetype: finishSummary.teamB.archetype
        }
      : null) ||
    selectedCreaturesPair.B ||
    (teamsState.B?.creatureId
      ? {
          maDaiDien: teamsState.B.creatureId,
          creatureId: teamsState.B.creatureId,
          tenDaiDien: teamsState.B.creatureName,
          bieuTuong: teamsState.B.creatureIcon,
          modelUrl: teamsState.B.modelUrl,
          archetype: teamsState.B.archetype
        }
      : null);

  const activeBoss = expedition?.currentBoss || qData?.currentBoss || battleVoteInit?.currentBoss || null;

  // Dữ liệu ô "Bộ não A.I" ở góc trên-trái Đấu trường 3D (P5):
  // - Lúc bầu chiêu: thanh dự đoán nước đi của 2 phe
  // - Lúc đánh: boss chọn gì, vì sao; đánh xong thì hiện đoán đúng/sai và thưởng/phạt
  // - Lúc trả lời câu hỏi: tóm tắt hiệp vừa rồi
  const aiOverlayData = (() => {
    if (stage === 'finished') return null;
    const tierVN = (t) => AI_TIER_LABELS[t] || t || 'Thăm dò';
    const toRow = (team, p) =>
      p
        ? {
            team,
            top: p.top || null,
            probs: {
              SPECIAL: p.pSpecial || 0,
              ATTACK: p.pAttack || 0,
              DEFEND: p.pDefend || 0,
              GAMBLE: p.pGamble || 0
            }
          }
        : null;
    const fromDecision = (d, extra) => ({
      badge: `IQ ${d.iqLevel}% · ${d.tierLabel || tierVN(d.aiTier)}`,
      rows: [toRow('A', d.predictions?.teamA), toRow('B', d.predictions?.teamB)].filter(Boolean),
      decision: {
        label: d.actionLabel || AI_ACTION_LABELS[d.action] || d.action,
        specialName: d.action === 'BOSS_SPECIAL' ? d.specialName || null : null,
        reasoning: d.reasoning,
        explore: Boolean(d.explore)
      },
      checks: d.predictionCheck || null,
      reward: typeof d.reward === 'number' ? { value: d.reward, reason: d.rewardReason || '' } : null,
      stats: d.matchStats || null,
      ...extra
    });

    if (stage === 'battle_result' && battleResult?.bossDecision) {
      return fromDecision(battleResult.bossDecision, {
        mode: 'result',
        title: `Hiệp ${battleResult.roundNumber}`,
        deferOutcome: true,
        roundKey: battleResult.roundNumber
      });
    }
    if (stage === 'action_vote' && aiPreview) {
      return {
        mode: 'predict',
        badge: `IQ ${aiPreview.iqLevel ?? activeBoss?.iqLevel ?? 20}% · ${
          aiPreview.tierLabel || tierVN(aiPreview.aiTier || activeBoss?.aiTier)
        }`,
        title: 'Boss đoán hiệp này',
        rows: [toRow('A', aiPreview.predA), toRow('B', aiPreview.predB)].filter(Boolean),
        stats: aiPreview.matchStats || null
      };
    }
    if ((stage === 'question' || stage === 'reveal') && battleResult?.bossDecision) {
      return fromDecision(battleResult.bossDecision, {
        mode: 'recap',
        title: `Hiệp ${battleResult.roundNumber} vừa rồi`,
        rows: []
      });
    }
    if (activeBoss) {
      return {
        mode: 'idle',
        badge: `IQ ${activeBoss.iqLevel}% · ${tierVN(activeBoss.aiTier)}`,
        text: `${activeBoss.stageLabel} — đang quan sát thói quen ra đòn của 2 đội`
      };
    }
    return null;
  })();

  // ==========================================================================
  // HAI THẺ ĐỘI GỘP THÀNH MỘT HÀNG MỎNG: TÊN CON, THANH HP, AP, SỐ QUÁI ĐÃ HẠ
  // ==========================================================================
  const renderMergedThinTeamBar = () => {
    if (['setup', 'lobby'].includes(stage)) return null;

    const renderTeamHalf = (letter) => {
      const t = teamsState[letter] || { hp: 100, maxHp: 100, score: 0, kills: 0, ap: null };
      const isA = letter === 'A';
      const isMine = role === 'player' && myTeam === letter;
      const hpPct = Math.max(0, Math.min(100, (t.hp / Math.max(1, t.maxHp)) * 100));
      const ghostPct = Math.max(hpPct, Math.min(100, ((ghostHp[letter] ?? t.hp) / Math.max(1, t.maxHp)) * 100));
      const shaking = hitShake[letter];

      return (
        <div
          className={`flex items-center gap-2 px-3 py-1 rounded-xl bg-[#0f172a]/95 border transition-transform min-w-0 ${
            isA ? 'border-rose-500/45' : 'border-blue-500/45'
          } ${isMine ? 'ring-1 ring-yellow-400/80' : ''} ${shaking ? 'animate-bounce' : ''}`}
        >
          <span className={`font-orbitron font-black text-xs whitespace-nowrap ${isA ? 'text-[#ff6b6b]' : 'text-[#7aa2ff]'}`}>
            {isA ? '🔴 A' : '🔵 B'}
          </span>

          <span className="font-exo font-bold text-xs text-white truncate max-w-[145px] lg:max-w-[180px]" title={t.creatureName || 'Đang chọn...'}>
            <CreatureThumb id={t.creatureId} emoji={t.creatureIcon || '❔'} size={22} className="align-middle mr-1" />
            {t.creatureName || 'Đang chọn...'}
          </span>

          <div className="flex-1 min-w-[72px] flex items-center gap-1.5">
            <div className="relative flex-1 h-2.5 rounded-full bg-slate-950 border border-white/15 overflow-hidden">
              <div
                style={{ width: `${ghostPct}%` }}
                className="absolute inset-y-0 left-0 bg-amber-300/65 transition-all duration-700 ease-out"
              />
              <div
                style={{ width: `${hpPct}%` }}
                className={`relative h-full transition-all duration-300 ${
                  hpPct > 50
                    ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                    : hpPct > 25
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                    : 'bg-gradient-to-r from-red-600 to-rose-400'
                }`}
              />
            </div>
            <span className="font-orbitron font-bold text-[10px] text-gray-200 whitespace-nowrap tabular-nums">
              {t.hp}/{t.maxHp}
            </span>
          </div>

          <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 font-orbitron font-bold text-[10px] text-amber-300 whitespace-nowrap tabular-nums">
            {t.ap === null || t.ap === undefined ? '? AP' : `⚡${t.ap} AP`}
          </span>

          <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 font-orbitron font-bold text-[10px] text-emerald-300 whitespace-nowrap tabular-nums">
            💀 {t.kills || 0}
          </span>
        </div>
      );
    };

    return (
      <div className="w-full max-w-6xl mx-auto px-4 pt-1.5 shrink-0">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {renderTeamHalf('A')}
          {renderTeamHalf('B')}
        </div>
      </div>
    );
  };

  // ==========================================================================
  // BÀN CỜ 20 Ô THU THÀNH MỘT THANH TIẾN TRÌNH MỎNG (Ô HIỆN TẠI SÁNG LÊN)
  // ==========================================================================
  const renderThinMonopolyProgressBar = () => {
    if (['setup', 'lobby'].includes(stage) || !expedition?.board) return null;
    const totalTiles = expedition.board.length || 20;
    const curTileNum = Math.min(totalTiles, (expedition.currentTileIdx || 0) + 1);

    return (
      <div className="w-full max-w-6xl mx-auto px-4 pt-1 shrink-0">
        <div className="bg-[#0e1526]/95 border border-slate-700/80 rounded-xl px-3 py-1 flex items-center gap-2.5">
          <span className="font-orbitron font-bold text-[10px] text-amber-300 whitespace-nowrap">
            🎲 Ô {curTileNum}/{totalTiles}
          </span>

          <div
            className="flex-1 grid gap-1 items-center"
            style={{ gridTemplateColumns: `repeat(${totalTiles}, minmax(0, 1fr))` }}
          >
            {expedition.board.map((tile) => {
              const slainByA = tile.defeatedBy === 'A';
              const slainByB = tile.defeatedBy === 'B';
              const isCur = tile.isCurrent;

              let segCls = 'bg-slate-800/90 border-slate-700 text-gray-400 h-4';
              if (isCur) {
                segCls =
                  'bg-amber-400 border-amber-100 text-slate-950 font-black ring-2 ring-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)] h-5';
              } else if (slainByA) {
                segCls = 'bg-rose-500/85 border-rose-300 text-white font-bold h-4';
              } else if (slainByB) {
                segCls = 'bg-blue-500/85 border-blue-300 text-white font-bold h-4';
              }

              return (
                <div
                  key={tile.tileIndex}
                  className={`group relative rounded border text-[9px] font-orbitron flex items-center justify-center transition-all select-none ${segCls}`}
                >
                  {slainByA ? 'A' : slainByB ? 'B' : tile.tileIndex}
                  {/* Rê chuột vào ô để xem sinh vật của ô đó */}
                  <div className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-50 hidden group-hover:flex items-center gap-2 w-56 p-2 rounded-xl bg-[#0b1222]/95 border border-slate-600 shadow-xl text-left">
                    <CreatureThumb id={tile.creatureId} emoji={tile.icon} size={44} alt={tile.name} />
                    <div className="min-w-0 font-exo">
                      <p className="text-xs font-normal text-gray-400">Ô #{tile.tileIndex} · IQ {tile.iqLevel}%</p>
                      <p className="text-sm font-bold text-white leading-tight">{tile.name}</p>
                      {tile.defeatedBy && <p className="text-xs font-normal text-gray-300">Hạ bởi Phe {tile.defeatedBy}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const isHostArenaActive = role === 'host' && HOST_ARENA_STAGES.includes(stage);

  return (
    <div className="fixed inset-0 z-[120] bg-[#080d1a]/95 backdrop-blur-xl flex flex-col overflow-hidden text-white">
      {/* THANH TIÊU ĐỀ TRÊN CÙNG GỌN GÀNG */}
      <div className="w-full px-4 md:px-5 py-2 bg-black/60 border-b border-neonCyan/30 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500/30 to-cyan-500/30 border border-neonCyan/60 flex items-center justify-center font-orbitron font-black text-xs text-neonCyan shrink-0">
            AI
          </div>
          <div className="min-w-0">
            <h2 className="font-orbitron font-bold text-sm text-neonCyan truncate">
              Đấu trường EvoLife
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleSoundMute}
            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-neonCyan/40 text-xs font-orbitron text-neonCyan hover:bg-neonCyan/15 transition-all"
          >
            {isMuted ? '🔇 Tắt tiếng' : '🔊 Âm thanh'}
          </button>

          {role === 'host' && !['setup', 'lobby', 'finished'].includes(stage) && (
            <button
              onClick={handleTogglePause}
              className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400/60 text-amber-200 hover:bg-amber-500 hover:text-black font-orbitron text-xs font-bold transition-all"
            >
              {isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
            </button>
          )}

          {role === 'player' && stage !== 'setup' && (
            <button
              onClick={handleLeaveRoom}
              className="px-3 py-1 rounded-lg bg-rose-500/20 border border-rose-400/60 text-rose-200 hover:bg-rose-500 hover:text-white font-orbitron text-xs font-bold transition-all"
            >
              🚪 Rời phòng
            </button>
          )}

          {!standalonePlayerMode && stage === 'setup' && role !== 'select' && (
            <button
              onClick={() => {
                cleanupSocket();
                setRole('select');
                setJoinStep('pin');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className="px-2.5 py-1 rounded-lg border border-gray-600 text-xs font-exo text-gray-300 hover:text-white"
            >
              ← Đổi vai trò
            </button>
          )}

          {onClose && (
            <button
              onClick={() => {
                cleanupSocket();
                onClose();
              }}
              className="px-3 py-1 rounded-lg bg-red-500/20 border border-red-500/60 text-red-300 hover:bg-red-500 hover:text-white font-orbitron text-xs font-bold transition-all"
            >
              ✕ ĐÓNG
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="mx-auto mt-1.5 px-4 py-1.5 bg-red-500/20 border border-red-500 rounded-xl text-red-200 font-exo text-xs max-w-xl text-center shrink-0">
          ⚠️ {errorMsg}
        </div>
      )}
      {infoMsg && !errorMsg && (
        <div className="mx-auto mt-1.5 px-4 py-1.5 bg-emerald-500/20 border border-emerald-400/60 rounded-xl text-emerald-200 font-exo text-xs max-w-xl text-center shrink-0">
          ✅ {infoMsg}
        </div>
      )}

      {renderMergedThinTeamBar()}
      {renderThinMonopolyProgressBar()}

      {/* LỚP PHỦ TẠM DỪNG TRẬN ĐẤU */}
      {isPaused && (
        <div className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#101829] border-2 border-amber-400 rounded-2xl p-7 text-center space-y-4 shadow-[0_0_35px_rgba(251,191,36,0.3)]">
            <div className="inline-block px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-orbitron text-xs font-bold">
              ⏸ TẠM DỪNG
            </div>
            <h3 className="font-orbitron font-black text-2xl text-white">
              Hành trình đang tạm dừng
            </h3>
            <p className="font-exo text-sm text-gray-300">
              {role === 'host'
                ? 'Đồng hồ toàn phòng đã đóng băng. Bấm Tiếp tục khi hai đội sẵn sàng!'
                : 'Chủ phòng đang tạm dừng trận đấu. Vui lòng chờ chủ phòng bấm Tiếp tục...'}
            </p>
            {role === 'host' && (
              <button
                onClick={handleTogglePause}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-orbitron font-extrabold transition-all"
              >
                ▶ TIẾP TỤC HÀNH TRÌNH
              </button>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MÀN 0: CHỌN VAI TRÒ */}
      {/* =================================================================== */}
      {role === 'select' && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-4 gap-6">
          <div className="text-center max-w-2xl">
            <h3 className="font-orbitron font-black text-2xl md:text-3xl text-white">
              Đấu trường EvoLife
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full max-w-3xl">
            <button
              onClick={() => {
                evolifeSfx.click();
                setRole('host');
                setStage('setup');
              }}
              className="p-6 rounded-2xl bg-[#11192c] border-2 border-slate-700 hover:border-neonCyan text-left transition-all"
            >
              {/* Biểu tượng màn hình máy chiếu */}
              <svg className="w-8 h-8 mb-3 text-neonCyan" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="3" width="20" height="14" rx="2" />
                <path d="M8 21h8M12 17v4" />
              </svg>
              <h4 className="font-orbitron font-bold text-lg text-neonCyan mb-1.5">
                Tạo phòng
              </h4>
              <p className="font-exo text-sm text-gray-300 leading-relaxed">
                Chiếu lên máy chiếu, cả lớp cùng chơi
              </p>
            </button>

            <button
              onClick={() => {
                evolifeSfx.click();
                setRole('player');
                setJoinStep('pin');
                setStage('setup');
              }}
              className="p-6 rounded-2xl bg-[#11192c] border-2 border-slate-700 hover:border-neonCyan text-left transition-all"
            >
              {/* Biểu tượng điện thoại */}
              <svg className="w-8 h-8 mb-3 text-neonCyan" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="6" y="2" width="12" height="20" rx="2.5" />
                <path d="M11 18h2" />
              </svg>
              <h4 className="font-orbitron font-bold text-lg text-neonCyan mb-1.5">
                Vào phòng
              </h4>
              <p className="font-exo text-sm text-gray-300 leading-relaxed">
                Nhập mã PIN trên màn hình giáo viên
              </p>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* NGƯỜI CHƠI: GIAO DIỆN MÃ PIN 6 SỐ & CHỌN ICON AVATAR */}
      {/* =================================================================== */}
      {role === 'player' && stage === 'setup' && (
        <div className="flex-1 min-h-0 flex flex-col p-4 overflow-y-auto">
          <div className="my-auto mx-auto w-full max-w-md shrink-0">
          {joinStep === 'pin' ? (
            <div className="w-full max-w-md bg-[#11192c] border border-emerald-400/45 rounded-3xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.6)] space-y-4">
              <div>
                <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-exo font-bold text-xs mb-1.5">
                  🎮 Tham gia ngay không cần đăng nhập
                </span>
                <h3 className="font-orbitron font-black text-xl text-white">
                  Vào phòng bằng mã PIN
                </h3>
                <p className="font-exo text-xs text-gray-400 mt-0.5">
                  Nhập mã PIN 6 số đang hiển thị trên màn hình của chủ phòng.
                </p>
              </div>

              <form onSubmit={handleVerifyPinStep} className="space-y-3.5">
                <div>
                  <label className="block font-exo text-xs font-bold text-gray-300 uppercase mb-1">
                    Mã PIN 6 chữ số
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={6}
                    placeholder="000000"
                    value={pin}
                    onChange={(e) => {
                      evolifeSfx.pinKey();
                      setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                    }}
                    className="w-full bg-[#090e1a] border-2 border-emerald-400/60 focus:border-emerald-300 rounded-2xl py-3 px-4 text-center font-orbitron font-black text-3xl tracking-[0.28em] text-white tabular-nums outline-none shadow-inner"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-orbitron font-extrabold text-sm transition-all shadow-[0_0_20px_rgba(16,185,129,0.45)]"
                >
                  Tiếp tục →
                </button>
              </form>

              <div className="pt-3 border-t border-slate-800 space-y-2 text-xs font-exo text-gray-300">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/25 text-emerald-300 font-orbitron font-bold text-[10px] flex items-center justify-center">
                    1
                  </span>
                  <span>Nhập đúng mã PIN gồm 6 chữ số</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/25 text-emerald-300 font-orbitron font-bold text-[10px] flex items-center justify-center">
                    2
                  </span>
                  <span>Chọn biệt danh & icon người dùng yêu thích</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/25 text-emerald-300 font-orbitron font-bold text-[10px] flex items-center justify-center">
                    3
                  </span>
                  <span>Chọn Phe A / Phe B trong sảnh chờ và săn 20 Quái thú A.I</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-md bg-[#11192c] border border-neonCyan/45 rounded-3xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.6)] space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-0.5 rounded-full bg-neonCyan/15 text-neonCyan font-orbitron text-xs font-bold">
                  Bước 2 / 2 · Hồ sơ người chơi
                </span>
                <button
                  type="button"
                  onClick={() => setJoinStep('pin')}
                  className="text-xs font-exo text-gray-400 hover:text-white"
                >
                  ← Đổi mã PIN
                </button>
              </div>

              <div>
                <h3 className="font-orbitron font-black text-xl text-white">
                  Chọn biệt danh và avatar
                </h3>
                {verifiedRoomInfo && (
                  <p className="font-exo text-xs text-emerald-300 mt-0.5">
                    Phòng: <strong>{verifiedRoomInfo.roomTitle}</strong> · PIN <strong>{verifiedRoomInfo.pin}</strong>
                  </p>
                )}
              </div>

              <form onSubmit={handleJoinRoomSubmit} className="space-y-4">
                <div>
                  <label className="block font-exo text-xs font-bold text-gray-300 uppercase mb-1">
                    Biệt danh hiển thị trong đội
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    placeholder="Ví dụ: Thợ Săn Khủng Long"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    autoFocus
                    className="w-full bg-[#090e1a] border-2 border-slate-700 focus:border-neonCyan rounded-2xl px-4 py-2.5 font-exo font-bold text-sm text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block font-exo text-xs font-bold text-gray-300 uppercase mb-1.5">
                    Chọn Icon người dùng (Avatar)
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {avatars.map((icon) => {
                      const active = selectedAvatar === icon;
                      return (
                        <button
                          key={icon}
                          type="button"
                          onClick={() => {
                            evolifeSfx.click();
                            setSelectedAvatar(icon);
                          }}
                          className={`py-2.5 rounded-2xl text-2xl border-2 transition-all ${
                            active
                              ? 'bg-emerald-500/25 border-emerald-400 scale-105 shadow-[0_0_15px_rgba(16,185,129,0.45)]'
                              : 'bg-[#090e1a] border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {icon}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-neonCyan hover:bg-white text-slate-950 font-orbitron font-extrabold text-sm transition-all shadow-[0_0_20px_rgba(0,245,255,0.4)]"
                >
                  Vào Sảnh Chờ 2 Đội 🚀
                </button>
              </form>
            </div>
          )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* HOST BƯỚC 1: THIẾT LẬP PHÒNG */}
      {/* =================================================================== */}
      {role === 'host' && stage === 'setup' && (
        <div className="flex-1 min-h-0 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-[#101829] border border-neonCyan/45 rounded-3xl p-6 space-y-4 shadow-[0_0_35px_rgba(0,245,255,0.15)]">
            <h3 className="font-orbitron font-bold text-lg text-neonCyan">
              Thiết lập hành trình săn 20 quái thú A.I
            </h3>

            <div>
              <label className="block font-exo text-sm text-gray-400 mb-1">Tên phòng thi đấu</label>
              <input
                type="text"
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                className="w-full bg-[#090e1a] border border-gray-700 focus:border-neonCyan rounded-xl px-3.5 py-2 font-exo text-sm outline-none"
              />
            </div>

            <div>
              <label className="block font-exo text-sm text-gray-400 mb-1">
                Chủ đề câu hỏi EvoLife Explorer
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full bg-[#090e1a] border border-gray-700 focus:border-neonCyan rounded-xl px-3.5 py-2 font-exo text-sm outline-none"
              >
                <option value="all">🌟 Toàn bộ Thế giới Cổ sinh & Vũ trụ</option>
                <option value="mesozoic">🦖 Chuyên đề Khủng long Đại Trung Sinh</option>
                <option value="paleozoic">🦂 Đại Cổ Sinh: Sinh vật Biển cổ & Rừng Than Đá</option>
                <option value="cenozoic">🦣 Đại Tân Sinh & Kỷ Băng Hà (Voi Ma Mút, Hổ Răng Kiếm)</option>
                <option value="cosmos">🪐 Thiên văn, Các Hành tinh & Hố đen</option>
                <option value="neutral">🧠 Tiến hóa & Địa chất tổng hợp</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block font-exo text-sm text-gray-400 mb-1">Quy mô trận đấu</label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full bg-[#090e1a] border border-gray-700 focus:border-neonCyan rounded-xl px-3.5 py-2 font-exo text-sm outline-none"
                >
                  <option value={20}>20 câu hỏi (Chuẩn 20 Ô Bàn Cờ)</option>
                  <option value={30}>30 câu hỏi (Săn tới Đại Trùm Ô 20)</option>
                  <option value={15}>15 câu hỏi (Hành trình rút gọn)</option>
                  <option value={10}>10 câu hỏi (Demo nhanh trên lớp)</option>
                </select>
              </div>
              <div>
                <label className="block font-exo text-sm text-gray-400 mb-1">Thời gian mỗi câu</label>
                <select
                  value={timeLimitSec}
                  onChange={(e) => setTimeLimitSec(Number(e.target.value))}
                  className="w-full bg-[#090e1a] border border-gray-700 focus:border-neonCyan rounded-xl px-3.5 py-2 font-exo text-sm outline-none"
                >
                  <option value={12}>12 giây (Kịch tính)</option>
                  <option value={15}>15 giây (Tiêu chuẩn)</option>
                  <option value={25}>25 giây (Thư thả)</option>
                </select>
              </div>
            </div>

            {/* Phần giải thích dài để trong "Cách chơi", mặc định thu gọn */}
            <details className="rounded-xl border border-slate-700 px-3 py-2 text-sm font-exo text-gray-300">
              <summary className="cursor-pointer text-neonCyan">Cách chơi</summary>
              <p className="mt-2 leading-relaxed">
                <strong>Cơ chế A.I học chiến thuật:</strong> 3 ô đầu thăm dò thói quen của 2 đội; càng về các ô sau Quái thú A.I càng khôn, biết bật Khiên đón lõng Special và phản kích lúc đội yếu máu.
              </p>
            </details>

            <button
              onClick={handleCreateRoom}
              className="w-full py-3 bg-neonCyan text-slate-950 font-orbitron font-extrabold rounded-xl hover:bg-white transition-all shadow-[0_0_20px_rgba(0,245,255,0.4)]"
            >
              Tạo phòng
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SẢNH CHỜ 2 ĐỘI — DANH SÁCH NGƯỜI CHƠI CUỘN TRONG KHUNG RIÊNG (30+ BOT) */}
      {/* =================================================================== */}
      {stage === 'lobby' && (
        <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-4 py-3 overflow-y-auto md:overflow-hidden flex flex-col">
          <div className="my-auto md:my-0 w-full shrink-0 md:shrink md:flex-1 md:min-h-0 flex flex-col gap-3">
          {role === 'host' ? (
            // Chế độ trình chiếu: mã PIN và QR thật to ở giữa để cả lớp đọc và quét được từ cuối phòng
            <div className="bg-[#11192c] border border-slate-700/90 rounded-2xl px-6 py-4 flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-12 shadow-xl shrink-0">
              <div className="flex flex-col items-center text-center gap-2 min-w-0">
                <span className="text-sm font-orbitron text-gray-400 uppercase tracking-widest">Mã phòng</span>
                <strong className="font-orbitron font-black text-[96px] leading-none tracking-[0.12em] text-white tabular-nums">
                  {pin}
                </strong>
                <h3 className="font-exo font-bold text-xl text-white truncate max-w-xl mt-1">
                  {roomTitle} <span className="font-normal text-gray-400">· {questionCount} câu hỏi</span>
                </h3>
                <span
                  className={`px-3 py-0.5 rounded-full border text-sm font-exo ${
                    canHostStart ? 'bg-neonCyan/10 border-neonCyan/60 text-neonCyan' : 'bg-slate-800 border-slate-600 text-gray-300'
                  }`}
                >
                  {canHostStart
                    ? 'Cả 2 phe đã đủ quân số — Sẵn sàng xuất phát!'
                    : 'Đang chờ người chơi — Mỗi phe cần ít nhất 1 người'}
                </span>
                {joinUrl && (
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                    <div className="text-sm font-mono text-neonCyan bg-[#090e1a] border border-neonCyan/30 rounded-lg px-2.5 py-1 break-all">
                      {joinUrl}
                    </div>
                    {interfaces.length > 1 && (
                      <div className="flex items-center gap-1.5 text-sm font-exo text-gray-400">
                        <span>LAN:</span>
                        <select
                          value={selectedIp}
                          onChange={(e) => handleSwitchLanIp(e.target.value)}
                          className="bg-[#090e1a] border border-gray-700 rounded px-2 py-0.5 text-white"
                        >
                          {interfaces.map((iface) => (
                            <option key={iface.address} value={iface.address}>
                              {iface.name}: {iface.address} {iface.isVirtual ? '(Ảo)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {qrDataUrl && (
                // QR gốc màu xanh trên nền tối: đảo thành đen trên trắng cho điện thoại quét dễ hơn
                <div className="bg-white p-3 rounded-2xl shrink-0">
                  <img
                    src={qrDataUrl}
                    alt="QR vào phòng"
                    className="block w-72 h-72"
                    style={{ imageRendering: 'pixelated', filter: 'invert(1) grayscale(1) contrast(1.6)' }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#11192c] border border-slate-700/90 rounded-2xl p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-xl shrink-0">
              <div className="space-y-1.5 w-full lg:w-auto flex-1 min-w-0">
                <span className="text-xs font-exo text-gray-400">
                  Sảnh chờ · {questionCount} câu hỏi
                </span>
                <h3 className="font-orbitron font-black text-xl md:text-2xl text-white truncate">
                  {roomTitle}
                </h3>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-xs font-exo text-emerald-200">
                    {canHostStart
                      ? 'Cả 2 phe đã đủ quân số — Sẵn sàng xuất phát!'
                      : 'Đang chờ người chơi — Mỗi phe cần ít nhất 1 người'}
                  </span>
                  {role === 'player' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-xs font-exo text-white">
                      Bạn: <strong>{selectedAvatar} {nickname}</strong> ({myTeam === 'A' ? '🔴 Phe A' : '🔵 Phe B'})
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="bg-[#090e1a] border-2 border-emerald-400/50 rounded-2xl px-4 py-2 text-center">
                  <span className="block text-[10px] font-orbitron text-gray-400 uppercase tracking-widest">
                    MÃ PHÒNG (PIN)
                  </span>
                  <strong className="font-orbitron font-black text-3xl tracking-[0.2em] text-emerald-300 tabular-nums">
                    {pin}
                  </strong>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#11192c]/80 border border-slate-800 rounded-xl px-4 py-2.5 shrink-0">
            {role === 'player' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    evolifeSfx.click();
                    setEditNickname(nickname);
                    setEditAvatar(selectedAvatar);
                    setIsEditProfileOpen((v) => !v);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-exo font-bold text-xs text-white transition-all"
                >
                  ✏️ Đổi biệt danh / avatar
                </button>
                <span className="text-xs font-exo text-gray-400">
                  Hai phe cùng hợp kích 20 Quái thú A.I — Đội kết liễu nhiều sinh vật hơn sẽ vô địch!
                </span>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddBot('A')}
                    className="px-3 py-1 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-exo font-bold text-rose-200"
                  >
                    + Bot Phe A
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBot('B')}
                    className="px-3 py-1 rounded-xl bg-blue-500/15 hover:bg-blue-500/30 border border-blue-400/40 text-xs font-exo font-bold text-blue-200"
                  >
                    + Bot Phe B
                  </button>
                  {/* Bình luận viên A.I (P6): 1 câu phụ đề sau mỗi hiệp trên màn chiếu, không có giọng đọc */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={commentatorOn}
                    data-commentator-toggle={commentatorOn ? 'on' : 'off'}
                    onClick={handleToggleCommentator}
                    title={
                      commentatorMode === 'gemini'
                        ? 'Máy chủ viết câu bình luận bằng Gemini; lỗi mạng thì dùng câu mẫu có sẵn'
                        : 'Máy chủ chưa có khóa Gemini nên dùng câu mẫu có sẵn'
                    }
                    className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-600 text-xs font-exo font-bold text-white"
                  >
                    <span
                      className={`relative inline-block w-8 h-4 rounded-full transition-colors ${
                        commentatorOn ? 'bg-neonCyan' : 'bg-slate-600'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${
                          commentatorOn ? 'left-[1.125rem]' : 'left-0.5'
                        }`}
                      />
                    </span>
                    Bình luận viên A.I
                    <span className="font-normal text-gray-400">
                      {!commentatorOn ? '· tắt' : commentatorMode === 'gemini' ? '· Gemini' : '· câu mẫu'}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleStartGame}
                  disabled={!canHostStart}
                  className={`px-8 py-2.5 rounded-xl font-orbitron font-extrabold text-sm transition-all ${
                    canHostStart
                      ? 'bg-neonCyan hover:bg-white text-slate-950 shadow-[0_0_20px_rgba(0,245,255,0.45)] cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Bắt đầu
                </button>
              </>
            )}
          </div>

          {role === 'player' && isEditProfileOpen && (
            <form
              onSubmit={handleSaveEditedProfile}
              className="bg-[#131d33] border-2 border-neonCyan/50 rounded-2xl p-3.5 space-y-2.5 shrink-0"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-orbitron font-bold text-xs text-neonCyan uppercase">
                  Đổi biệt danh và icon người dùng
                </h4>
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(false)}
                  className="text-xs text-gray-400 hover:text-white"
                >
                  ✕ Đóng
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                <input
                  type="text"
                  maxLength={24}
                  value={editNickname}
                  onChange={(e) => setEditNickname(e.target.value)}
                  placeholder="Nhập biệt danh mới..."
                  className="w-full bg-[#090e1a] border border-slate-600 focus:border-neonCyan rounded-xl px-3 py-2 font-exo font-bold text-sm text-white outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {avatars.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setEditAvatar(icon)}
                      className={`w-9 h-9 rounded-xl text-lg border-2 transition-all ${
                        editAvatar === icon
                          ? 'bg-emerald-500/25 border-emerald-400 scale-105'
                          : 'bg-[#090e1a] border-slate-700'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-orbitron font-bold text-xs"
              >
                💾 Lưu thay đổi
              </button>
            </form>
          )}

          {/* HAI CỘT PHÂN ĐỘI PHE A & PHE B — CUỘN ĐỘC LẬP BÊN TRONG KHI ĐÔNG NGƯỜI (30+ BOT) */}
          <div className="md:flex-1 md:min-h-0 grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: 'A', title: 'Phe A', list: teamAPlayers, topBorder: 'border-t-[#ff6b6b]', accentText: 'text-[#ff6b6b]', btnCls: 'border-[#ff6b6b]/60 hover:bg-[#ff6b6b]/20 text-rose-200' },
              { key: 'B', title: 'Phe B', list: teamBPlayers, topBorder: 'border-t-[#5271ff]', accentText: 'text-[#7aa2ff]', btnCls: 'border-[#5271ff]/60 hover:bg-[#5271ff]/20 text-blue-200' }
            ].map((teamCol) => {
              const isMyCurrentTeam = role === 'player' && myTeam === teamCol.key;
              return (
                <article
                  key={teamCol.key}
                  className={`md:h-full md:min-h-0 bg-[#11192c] rounded-2xl border border-slate-800 border-t-4 ${teamCol.topBorder} p-4 flex flex-col shadow-lg`}
                >
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-800 shrink-0">
                    <h4 className={`font-orbitron font-black text-lg ${teamCol.accentText}`}>
                      {teamCol.key === 'A' ? '🔴 Phe A' : '🔵 Phe B'}
                    </h4>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-800 font-exo font-bold text-xs text-gray-300">
                      {teamCol.list.length} người
                    </span>
                  </div>

                  {teamCol.list.length === 0 ? (
                    <div className="py-4 md:py-0 md:flex-1 md:min-h-0 flex items-center justify-center font-exo text-sm text-gray-500">
                      Chưa có thành viên nào trong {teamCol.title}
                    </div>
                  ) : (
                    <ul className="max-h-48 md:max-h-none md:flex-1 md:min-h-0 overflow-y-auto pr-1.5 space-y-2">
                      {teamCol.list.map((p) => (
                        <li
                          key={p.id}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl bg-[#090e1a] border ${
                            p.id === myPlayerId ? 'border-emerald-400/70' : 'border-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-lg shrink-0">
                              {p.avatar || '🧬'}
                            </span>
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] shrink-0" />
                            <span className="font-exo font-bold text-sm text-white truncate">
                              {p.nickname}
                              {p.id === myPlayerId && (
                                <em className="ml-1.5 not-italic text-xs text-emerald-300">(Bạn)</em>
                              )}
                            </span>
                          </div>
                          {role === 'host' && (
                            <button
                              type="button"
                              onClick={() => handleRemovePlayer(p.id)}
                              className="text-xs text-gray-500 hover:text-rose-400 px-2 shrink-0"
                            >
                              ✕
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  {role === 'player' && (
                    <button
                      type="button"
                      disabled={isMyCurrentTeam}
                      onClick={() => handleSwitchTeam(teamCol.key)}
                      className={`mt-3 w-full py-2 rounded-xl border font-orbitron font-bold text-xs transition-all shrink-0 ${
                        isMyCurrentTeam
                          ? 'bg-slate-800/50 border-slate-700 text-gray-500 cursor-default'
                          : teamCol.btnCls
                      }`}
                    >
                      {isMyCurrentTeam ? `✓ Đang ở ${teamCol.title}` : `⇄ Chuyển vào ${teamCol.title}`}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PHA 1 (CHƯA VÀO SÂN 3D): BÌNH CHỌN 8 CHIẾN THẦN */}
      {/* =================================================================== */}
      {(stage === 'creature_vote' || (role === 'player' && stage === 'creature_result')) && (
        <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-4 py-2.5 flex flex-col gap-2.5">
          <div className="bg-[#11192c] border border-neonCyan/40 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div>
              <span className="text-sm font-orbitron text-neonCyan font-bold">
                {stage === 'creature_vote'
                  ? 'Pha 1: Chọn chiến thần đồng hành săn 20 quái thú A.I'
                  : 'Hai chiến thần đã sẵn sàng xuất phát tại ô #1!'}
              </span>
              <p className="font-exo text-xs text-gray-300">
                Phe A đã bầu: <strong>{creatureVoteProg.summary.teamA?.voted || 0}/{creatureVoteProg.summary.teamA?.total || 0}</strong> ·{' '}
                Phe B đã bầu: <strong>{creatureVoteProg.summary.teamB?.voted || 0}/{creatureVoteProg.summary.teamB?.total || 0}</strong>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-orbitron font-black text-xl text-amber-300">⏳ {timeLeft}s</span>
              {role === 'host' && (
                <button
                  onClick={handleHostNextStep}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-orbitron text-xs"
                >
                  Chốt ngay ⏭
                </button>
              )}
            </div>
          </div>

          {stage === 'creature_result' ? (
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
              <div className="my-auto mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-3xl shrink-0">
                {[
                  { key: 'A', data: selectedCreaturesPair.A, label: 'Chiến thần Phe A', border: 'border-[#ff6b6b]' },
                  { key: 'B', data: selectedCreaturesPair.B, label: 'Chiến thần Phe B', border: 'border-[#5271ff]' }
                ].map((side) => (
                  <div key={side.key} className={`bg-[#11192c] border-2 ${side.border} rounded-2xl p-5 text-center flex flex-col items-center gap-1.5`}>
                    <span className="text-sm font-exo text-gray-400">{side.label}</span>
                    <CreatureThumb id={side.data?.maDaiDien} emoji={side.data?.bieuTuong || '🦖'} size={112} alt={side.data?.tenDaiDien || ''} />
                    <h4 className="font-orbitron font-black text-lg text-white">{side.data?.tenDaiDien}</h4>
                    <p className="text-sm font-exo text-neonCyan">{side.data?.roleTag}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {creaturesCatalog.map((c) => {
                  const isSelected = creatureVoteProg.myVote === c.maDaiDien;
                  const teamVotes = creatureVoteProg.myTeamTally?.[c.maDaiDien] || 0;
                  const specialSkill = c.skills?.find((s) => s.isSpecial);

                  return (
                    <div
                      key={c.maDaiDien}
                      onClick={() => role === 'player' && handleVoteCreature(c.maDaiDien)}
                      className={`group relative rounded-2xl p-3 bg-[#11192c] border-2 transition-all flex flex-col items-center text-center ${
                        role === 'player' ? 'cursor-pointer hover:border-neonCyan/70' : ''
                      } ${
                        isSelected
                          ? 'border-neonCyan bg-neonCyan/10'
                          : 'border-slate-800 hover:border-neonCyan/45'
                      }`}
                    >
                      {teamVotes > 0 && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-neonCyan/15 text-neonCyan font-exo text-xs font-bold">
                          {teamVotes} phiếu
                        </span>
                      )}
                      <CreatureThumb id={c.maDaiDien} emoji={c.bieuTuong} size={96} alt={c.tenDaiDien} />
                      <h4 className="font-orbitron font-bold text-sm text-white truncate w-full mt-1">{c.tenDaiDien}</h4>
                      <p className="text-sm font-exo text-neonCyan truncate w-full">{c.roleTag}</p>

                      {/* Thông số chiêu Special chỉ hiện khi rê chuột vào thẻ */}
                      {specialSkill && (
                        <div className="pointer-events-none absolute inset-x-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-xl bg-[#0b1222]/95 border border-amber-400/40 text-xs font-exo text-amber-200 leading-snug text-left">
                          <strong>{specialSkill.tenSkill}</strong> ({specialSkill.apCost} AP · {specialSkill.attackPower} DMG)
                        </div>
                      )}

                      {role === 'player' && (
                        <div className="mt-2 pt-1.5 border-t border-slate-800 w-full text-center font-orbitron text-xs font-bold text-neonCyan">
                          {isSelected ? '✓ Bạn đã chọn' : 'Bầu chọn'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* KHUNG HOST THỐNG NHẤT GIỮ NGUYÊN 1 INSTANCE 3D ARENA XUYÊN SUỐT TRẬN */}
      {/* =================================================================== */}
      {isHostArenaActive && (
        <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-4 pt-1.5 pb-2.5 flex flex-col gap-2">
          {/* Thanh trạng thái hiệp cho creature_result / action_vote / battle_result */}
          {stage === 'creature_result' && (
            <div className="bg-[#11192c] border border-neonCyan/40 rounded-xl px-4 py-2 flex items-center justify-between gap-2 shrink-0">
              <span className="text-sm font-orbitron font-bold text-neonCyan">
                Hai chiến thần đã sẵn sàng xuất phát tại ô #1!
              </span>
              <div className="flex items-center gap-3">
                <span className="font-orbitron font-black text-lg text-amber-300">⏳ {timeLeft}s</span>
                <button
                  onClick={handleHostNextStep}
                  className="px-3.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-orbitron text-xs"
                >
                  Vào câu hỏi 1 ⏭
                </button>
              </div>
            </div>
          )}

          {(stage === 'action_vote' || stage === 'battle_result') && (
            <div className="bg-[#11192c] border border-amber-400/45 rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-orbitron font-bold text-xs text-amber-300 uppercase">
                  {stage === 'action_vote'
                    ? `⚔️ HIỆP ${battleVoteInit?.roundNumber || 1}/${battleVoteInit?.totalRounds || 20}: BẦU CHIÊU & XÚC XẮC`
                    : `🔥 GIAO TRANH HIỆP ${battleResult?.roundNumber || 1}`}
                </span>
                <span className="font-exo text-xs text-gray-300">
                  Phe A bầu: <strong>{skillVoteProg.summary.A?.voted || 0}/{skillVoteProg.summary.A?.total || 0}</strong> ·{' '}
                  Phe B bầu: <strong>{skillVoteProg.summary.B?.voted || 0}/{skillVoteProg.summary.B?.total || 0}</strong>
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-orbitron font-black text-lg text-amber-300">⏳ {timeLeft}s</span>
                <button
                  onClick={handleHostNextStep}
                  className="px-3.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-orbitron text-xs"
                >
                  {stage === 'action_vote' ? 'Khóa chiêu ngay ⚡' : 'Câu tiếp theo ⏭'}
                </button>
              </div>
            </div>
          )}

          {/* VÙNG ĐẤU TRƯỜNG 3D — LUÔN GIỮ CÙNG MỘT VỊ TRÍ CÂY REACT (KHÔNG UNMOUNT) */}
          <div
            key="host-persistent-arena"
            className={
              stage === 'finished'
                ? 'h-[210px] shrink-0'
                : stage === 'question' || stage === 'reveal'
                ? 'flex-1 min-h-[225px]'
                : 'flex-1 min-h-[260px]'
            }
          >
            <Suspense fallback={<div className="w-full h-full rounded-2xl bg-slate-900 animate-pulse" />}>
              <LanBattleArena3D
                creatureA={arenaCreatureA}
                creatureB={arenaCreatureB}
                currentBoss={activeBoss}
                battleResult={stage === 'battle_result' ? battleResult : null}
                winnerTeam={stage === 'finished' ? finishSummary?.winnerTeam : null}
                isForfeit={stage === 'finished' ? Boolean(finishSummary?.forfeit) : false}
                aiOverlay={aiOverlayData}
                commentary={commentatorOn ? commentary : null}
                heightClass="h-full"
              />
            </Suspense>
          </div>

          {/* NỬA DƯỚI KHI Ở PHA CÔNG BỐ 2 CHIẾN THẦN */}
          {stage === 'creature_result' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
              {[
                { key: 'A', data: selectedCreaturesPair.A, label: '🔴 Phe A', border: 'border-[#ff6b6b]' },
                { key: 'B', data: selectedCreaturesPair.B, label: '🔵 Phe B', border: 'border-[#5271ff]' }
              ].map((side) => (
                <div key={side.key} className={`bg-[#11192c] border ${side.border} rounded-xl px-4 py-2.5 flex items-center gap-3`}>
                  <div className="text-3xl">{side.data?.bieuTuong || '🦖'}</div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-orbitron text-gray-400 uppercase">{side.label}</span>
                    <h4 className="font-orbitron font-black text-base text-white truncate">{side.data?.tenDaiDien}</h4>
                    <p className="text-xs font-exo text-neonCyan truncate">{side.data?.roleTag}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* NỬA DƯỚI Ở PHA CÂU HỎI & CÔNG BỐ ĐÁP ÁN: CÂU HỎI + 4 ĐÁP ÁN */}
          {(stage === 'question' || stage === 'reveal') && qData && (
            <div className="shrink-0 space-y-2">
              <div className="bg-[#11192c] border border-neonCyan/35 rounded-xl px-4 py-2.5 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-orbitron font-bold text-xs text-neonCyan whitespace-nowrap">
                      🧠 CÂU {qData.questionIndex + 1}/{qData.totalQuestions}
                    </span>
                    {activeBoss && (
                      <span className="text-xs font-exo text-amber-300 truncate">
                        · Ô #{activeBoss.tileIndex}: <strong><CreatureThumb id={activeBoss.creatureId} emoji={activeBoss.icon} size={20} className="align-middle mr-0.5" /> {activeBoss.name}</strong> ({activeBoss.currentHp}/{activeBoss.maxHp} HP)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {stage === 'question' && (
                      <span className="font-exo text-xs text-gray-300">
                        Đã trả lời: <strong className="text-emerald-300">{answeredCount}/{players.length}</strong>
                      </span>
                    )}
                    <span className={`font-orbitron font-black text-lg ${timeLeft <= 5 ? 'text-rose-500 animate-pulse' : 'text-neonCyan'}`}>
                      ⏳ {timeLeft}s
                    </span>
                    <button
                      onClick={handleHostNextStep}
                      className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 font-orbitron text-xs"
                    >
                      {stage === 'question' ? 'Chốt đáp án ⏭' : 'Qua bầu chiêu ⚔️'}
                    </button>
                  </div>
                </div>

                <h3 className="font-exo font-bold text-base md:text-lg text-white leading-snug">
                  {qData.question}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {qData.options.map((opt, idx) => {
                  const st = OPTION_STYLES[idx % 4];
                  const isCorrect = stage === 'reveal' && revealData?.correctAnswer === idx;
                  const count = stage === 'reveal' ? revealData?.optionCounts?.[idx] || 0 : null;
                  const cls =
                    stage === 'reveal'
                      ? isCorrect
                        ? `${st.bg} ring-2 ring-white`
                        : st.dim
                      : st.bg;

                  return (
                    <div
                      key={idx}
                      className={`px-3.5 py-2.5 rounded-xl border-2 flex items-center justify-between gap-2.5 transition-all ${cls}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg font-bold shrink-0">{st.shape}</span>
                        <span className="font-exo font-bold text-sm md:text-base leading-snug">{opt}</span>
                      </div>
                      {stage === 'reveal' && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-black/45 font-orbitron font-bold text-[11px] whitespace-nowrap shrink-0">
                          {isCorrect ? '✓ ĐÚNG · ' : ''}
                          {count} chọn
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {stage === 'reveal' && revealData && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                  <div className="md:col-span-5 bg-emerald-950/35 border border-emerald-400/45 rounded-xl px-3.5 py-2 flex flex-col justify-center">
                    <div className="font-exo text-xs text-white flex flex-wrap items-center justify-between gap-2">
                      <span>
                        🔴 Phe A: Đúng <strong>{revealData.teamRound?.A?.correct}</strong> →{' '}
                        <strong className="text-amber-300">+{revealData.teamRound?.A?.apEarned} AP</strong>
                      </span>
                      <span>
                        🔵 Phe B: Đúng <strong>{revealData.teamRound?.B?.correct}</strong> →{' '}
                        <strong className="text-amber-300">+{revealData.teamRound?.B?.apEarned} AP</strong>
                      </span>
                    </div>
                  </div>
                  <div className="md:col-span-7 bg-purple-950/30 border border-purple-400/40 rounded-xl px-3.5 py-1.5 max-h-[54px] overflow-y-auto">
                    <p className="font-exo text-xs text-gray-200 leading-snug">
                      <strong className="text-purple-300">📖 Giải thích: </strong>
                      {revealData.explanation}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* DẢI TÓM TẮT SÁT THƯƠNG HIỆP ĐẤU Ở PHA GIAO TRANH */}
          {stage === 'battle_result' && battleResult && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 shrink-0">
              {[
                { key: 'A', data: battleResult.teamA, title: '🔴 Phe A', border: 'border-[#ff6b6b]/60' },
                { key: 'B', data: battleResult.teamB, title: '🔵 Phe B', border: 'border-[#5271ff]/60' }
              ].map((side) => (
                <div key={side.key} className={`bg-[#11192c] border ${side.border} rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-orbitron font-bold text-xs text-white truncate">
                      {side.title}: {side.data?.skill?.tenSkill}
                      {side.data?.diceResult && (
                        <span className="ml-1.5 text-amber-300">
                          [{side.data.diceResult.dice.join('·')}]
                        </span>
                      )}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 font-orbitron text-[10px] text-amber-300 whitespace-nowrap">
                      -{side.data?.apSpent || 0} AP
                    </span>
                  </div>
                  <span className="font-exo text-xs text-gray-300 whitespace-nowrap">
                    Boss: <strong className="text-amber-300">{side.data?.damageToBoss || 0} DMG</strong> ·{' '}
                    Mất: <strong className="text-rose-400">-{side.data?.damageTaken || 0} HP</strong> ·{' '}
                    Hạ: <strong className="text-emerald-300">💀 {side.data?.kills || 0}</strong>
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* NỬA DƯỚI MÀN VINH DANH CUỐI TRẬN CỦA HOST — BẢNG XẾP HẠNG CUỘN ĐỘC LẬP */}
          {stage === 'finished' && finishSummary && (
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div
                className={`lg:col-span-7 min-h-0 rounded-2xl p-4 border-2 flex flex-col justify-between gap-2 ${
                  finishSummary.forfeit
                    ? 'bg-gradient-to-br from-amber-950/70 via-[#11192c] to-emerald-950/70 border-amber-400'
                    : 'bg-[#11192c] border-yellow-400'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-300 font-orbitron font-bold text-[10px] text-yellow-300 uppercase">
                      {finishSummary.forfeit ? '🏳️ XỬ THẮNG DO BỎ CUỘC' : '🏆 VINH DANH CHUNG CUỘC'}
                    </span>
                    <h3 className="font-orbitron font-black text-xl md:text-2xl text-white mt-1">
                      {finishSummary.winnerTeam
                        ? `👑 PHE ${finishSummary.winnerTeam} VÔ ĐỊCH HÀNH TRÌNH!`
                        : finishSummary.aborted
                        ? '⚠️ TRẬN ĐẤU ĐÃ DỪNG'
                        : '🤝 HAI ĐỘI ĐỒNG HẠNG KỶ LỤC!'}
                    </h3>
                  </div>

                  <button
                    onClick={() => {
                      evolifeSfx.click();
                      resetToJoinHome('');
                    }}
                    className="px-4 py-2 rounded-xl bg-neonCyan hover:bg-white text-slate-950 font-orbitron font-extrabold text-xs transition-all shrink-0"
                  >
                    🔄 MỞ HÀNH TRÌNH MỚI
                  </button>
                </div>

                <p className="font-exo text-xs text-emerald-200 shrink-0">
                  {finishSummary.reason}
                </p>
                {finishSummary.aiStats?.total > 0 && (
                  <p className="font-exo text-xs text-[#e7e5e4] shrink-0" data-ai-final="1">
                    AI đã đoán đúng{' '}
                    <strong className="text-[#f59e0b]">
                      {finishSummary.aiStats.correct}/{finishSummary.aiStats.total}
                    </strong>{' '}
                    nước đi của lớp
                    <span className="text-gray-400">
                      {' '}(đoán bừa chỉ được khoảng {Math.round(finishSummary.aiStats.randomExpected)})
                    </span>
                  </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 min-h-0 flex-1">
                  {[
                    { key: 'A', data: finishSummary.teamA, border: 'border-[#ff6b6b]' },
                    { key: 'B', data: finishSummary.teamB, border: 'border-[#5271ff]' }
                  ].map((t) => (
                    <div key={t.key} className={`p-3 rounded-xl bg-[#090e1a] border-l-4 ${t.border} flex flex-col min-h-0`}>
                      <div className="flex items-center justify-between gap-2 shrink-0">
                        <div className="min-w-0">
                          <p className="font-orbitron font-bold text-xs text-white truncate">
                            {t.key === 'A' ? '🔴 Phe A' : '🔵 Phe B'} · {t.data?.creatureIcon} {t.data?.creatureName}
                          </p>
                          <p className="font-exo text-[11px] text-gray-400">
                            ST: <strong className="text-amber-300">{t.data?.totalDamageDealt ?? 0}</strong> ·{' '}
                            Điểm: <strong className="text-neonCyan">{t.data?.score ?? 0}</strong>
                          </p>
                        </div>
                        <span className="font-orbitron font-black text-lg text-emerald-300 whitespace-nowrap">
                          💀 {t.data?.kills ?? 0}
                        </span>
                      </div>

                      {t.data?.defeatedMonsters?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5 pt-1.5 border-t border-slate-800 overflow-y-auto min-h-0">
                          {t.data.defeatedMonsters.map((m) => (
                            <span
                              key={m.tileIndex}
                              className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-exo text-gray-200"
                            >
                              #{m.tileIndex} <CreatureThumb id={m.creatureId} emoji={m.icon} size={16} className="align-middle" /> {m.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 min-h-0 bg-[#11192c] border border-slate-800 rounded-2xl p-3.5 flex flex-col">
                <h4 className="font-orbitron font-bold text-xs text-neonCyan uppercase mb-2 shrink-0">
                  🏅 Bảng Xếp Hạng Cá Nhân ({finishSummary.leaderboard?.length || 0})
                </h4>
                <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1.5">
                  {(finishSummary.leaderboard || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#090e1a] border border-slate-800 text-xs"
                    >
                      <span className="font-exo font-bold text-white truncate pr-2">
                        #{item.rank} {item.avatar} {item.nickname}{' '}
                        <span className={item.team === 'A' ? 'text-[#ff6b6b]' : 'text-[#7aa2ff]'}>
                          [Phe {item.team}]
                        </span>
                        {item.departed && (
                          <span className="ml-1 text-[10px] text-rose-400">(Rời)</span>
                        )}
                      </span>
                      <span className="font-orbitron font-bold text-neonCyan whitespace-nowrap">
                        {item.score} đ ({item.correctCount}✓)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* GIAO DIỆN NGƯỜI CHƠI (PLAYER) Ở PHA CÂU HỎI, BẦU CHIÊU & CUỐI TRẬN */}
      {/* =================================================================== */}
      {role === 'player' && (stage === 'question' || stage === 'reveal') && qData && (
        <div className="flex-1 min-h-0 w-full max-w-4xl mx-auto px-4 py-3 overflow-y-auto flex flex-col">
          <div className="my-auto w-full shrink-0 flex flex-col gap-3">
          {stage === 'question' ? (
            <>
              <div className="flex items-center justify-between bg-[#11192c] px-4 py-2 rounded-xl border border-slate-700 shrink-0">
                <span className="font-orbitron text-xs text-amber-300">
                  Câu {qData.questionIndex + 1}/{qData.totalQuestions} · <CreatureThumb id={qData.currentBoss?.creatureId} emoji={qData.currentBoss?.icon} size={20} className="align-middle" /> {qData.currentBoss?.name}
                </span>
                <span className={`font-orbitron font-black text-xl ${timeLeft <= 5 ? 'text-rose-500 animate-pulse' : 'text-neonCyan'}`}>
                  ⏳ {timeLeft}s
                </span>
              </div>

              <div className="bg-[#11192c] border border-slate-700 rounded-2xl p-4 text-center shrink-0">
                <p className="font-exo font-bold text-base md:text-lg text-white">{qData.question}</p>
              </div>

              {myOption === null ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {qData.options.map((opt, idx) => {
                    const st = OPTION_STYLES[idx % 4];
                    return (
                      <button
                        key={idx}
                        onClick={() => handlePlayerAnswer(idx)}
                        className={`p-4 rounded-2xl border-2 flex items-center gap-3 text-left active:scale-95 transition-transform ${st.bg}`}
                      >
                        <span className="text-2xl font-bold">{st.shape}</span>
                        <span className="font-exo font-bold text-base">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-[#11192c] border border-neonCyan/40 rounded-2xl p-7 text-center space-y-2.5">
                  <div className="text-4xl animate-bounce">⚡</div>
                  <h4 className="font-orbitron font-bold text-xl text-neonCyan">ĐÃ KHÓA ĐÁP ÁN!</h4>
                  {myLockedMs !== null && (
                    <p className="font-exo text-sm text-gray-300">
                      Phản xạ trong <strong className="text-emerald-300">{(myLockedMs / 1000).toFixed(2)}s</strong>
                    </p>
                  )}
                  <p className="font-exo text-xs text-gray-400">Chờ nạp Điểm Hành Động (AP) để săn Quái thú A.I...</p>
                </div>
              )}
            </>
          ) : (
            myResult && (
              <div
                className={`max-w-lg w-full mx-auto p-5 rounded-2xl border-2 text-center space-y-2.5 ${
                  myResult.isCorrect
                    ? 'bg-emerald-950/60 border-emerald-400'
                    : 'bg-rose-950/60 border-rose-500'
                }`}
              >
                <div className="text-3xl">{myResult.isCorrect ? '🎉' : '💥'}</div>
                <h3 className="font-orbitron font-black text-xl">
                  {myResult.isCorrect ? 'TRẢ LỜI CHÍNH XÁC!' : 'HỤT MẤT RỒI!'}
                </h3>
                <p className="font-orbitron font-bold text-base text-neonCyan">
                  +{myResult.pointsEarned} đ · Phe {myTeam} nạp{' '}
                  <span className="text-amber-300">+{myResult.myTeamStat?.apEarned || 0} AP</span>!
                </p>
                <p className="font-exo text-xs text-gray-200 bg-black/35 p-3 rounded-xl max-h-28 overflow-y-auto">
                  {myResult.explanation}
                </p>
              </div>
            )
          )}
          </div>
        </div>
      )}

      {role === 'player' && (stage === 'action_vote' || stage === 'battle_result') && (
        <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 py-2.5 flex flex-col gap-2.5">
          <div className="bg-[#11192c] border border-amber-400/45 rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div>
              <span className="font-orbitron font-bold text-xs text-amber-300 uppercase">
                {stage === 'action_vote'
                  ? `⚔️ HIỆP ${battleVoteInit?.roundNumber || 1}/${battleVoteInit?.totalRounds || 20}: BẦU CHIÊU HOẶC CƯỢC XÚC XẮC!`
                  : `🔥 KẾT QUẢ GIAO TRANH HIỆP ${battleResult?.roundNumber || 1}`}
              </span>
              <p className="font-exo text-xs text-gray-300">
                Phe A đã chọn: <strong>{skillVoteProg.summary.A?.voted || 0}/{skillVoteProg.summary.A?.total || 0}</strong> ·{' '}
                Phe B đã chọn: <strong>{skillVoteProg.summary.B?.voted || 0}/{skillVoteProg.summary.B?.total || 0}</strong>
              </p>
            </div>
            <span className="font-orbitron font-black text-xl text-amber-300">⏳ {timeLeft}s</span>
          </div>

          {stage === 'action_vote' && battleVoteInit && (
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5">
              <div className="bg-[#11192c] border border-slate-700 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-exo">
                <span>
                  Mục tiêu Ô #{battleVoteInit.currentBoss?.tileIndex}:{' '}
                  <strong className="text-amber-300">
                    <CreatureThumb id={battleVoteInit.currentBoss?.creatureId} emoji={battleVoteInit.currentBoss?.icon} size={20} className="align-middle" /> {battleVoteInit.currentBoss?.name} ({battleVoteInit.currentBoss?.currentHp} HP · IQ {battleVoteInit.currentBoss?.iqLevel}%)
                  </strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 font-orbitron font-bold">
                  Phe {myTeam}: ⚡ {skillVoteProg.ap} AP
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { type: 'ATTACK', label: '⚔ Kỹ Năng Tấn Công & Special', border: 'border-rose-500/40' },
                  { type: 'DEFEND', label: '🛡 Kỹ Năng Phòng Thủ & Hồi Máu', border: 'border-blue-500/40' }
                ].map((col) => {
                  const skillsList = (battleVoteInit.skills || []).filter((s) => s.loaiSkill === col.type);
                  const totalTeamMembers = Math.max(1, skillVoteProg.summary?.[myTeam]?.total || 1);

                  return (
                    <div key={col.type} className={`bg-[#11192c] border ${col.border} rounded-2xl p-3 space-y-2`}>
                      <h4 className="font-orbitron font-bold text-xs text-white">{col.label}</h4>

                      {skillsList.map((sk) => {
                        const lacksAp = sk.apCost > skillVoteProg.ap;
                        const isMine = skillVoteProg.mySkillId === sk.maSkill;
                        const isLeading = skillVoteProg.leading?.skillId === sk.maSkill && (skillVoteProg.leading?.votes || 0) > 0;
                        const vCount = skillVoteProg.votes?.find((v) => v.skillId === sk.maSkill)?.votes || 0;
                        const pct = Math.min(100, Math.round((vCount / totalTeamMembers) * 100));

                        return (
                          <button
                            key={sk.maSkill}
                            type="button"
                            disabled={lacksAp}
                            onClick={() => handleVoteSkill(sk.maSkill)}
                            className={`w-full text-left p-2.5 rounded-xl border-2 transition-all space-y-1.5 ${
                              lacksAp
                                ? 'bg-slate-900/50 border-slate-800 opacity-50 cursor-not-allowed'
                                : isMine
                                ? 'bg-emerald-950/40 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                                : sk.isSpecial
                                ? 'bg-amber-950/25 border-amber-400/70 hover:border-amber-300'
                                : 'bg-[#090e1a] border-slate-700 hover:border-neonCyan'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="font-orbitron font-bold text-xs text-white">
                                {sk.isSpecial ? '🌟 ' : ''}
                                {sk.tenSkill}
                              </span>
                              <div className="flex items-center gap-1">
                                {sk.isSpecial && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-black font-orbitron font-black text-[9px]">
                                    SPECIAL
                                  </span>
                                )}
                                {isLeading && (
                                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/25 text-cyan-200 font-exo font-bold text-[10px]">
                                    Dẫn đầu
                                  </span>
                                )}
                                {isMine && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-black font-exo font-bold text-[10px]">
                                    Bạn chọn
                                  </span>
                                )}
                                {lacksAp && (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-700 text-gray-300 font-exo text-[10px]">
                                    Thiếu AP
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1 text-[10px] font-exo font-bold">
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                                {sk.apCost === 0 ? '0 AP' : `${sk.apCost} AP`}
                              </span>
                              {sk.attackPower > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                                  ST {sk.attackPower}
                                </span>
                              )}
                              {sk.defensePower > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300">
                                  Chặn {sk.defensePower}
                                </span>
                              )}
                              {sk.xuyenGiap > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">
                                  Xuyên {sk.xuyenGiap}
                                </span>
                              )}
                              {sk.phanDon > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300">
                                  Phản {sk.phanDon}
                                </span>
                              )}
                              {sk.hoiMau > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                                  +{sk.hoiMau} HP
                                </span>
                              )}
                            </div>

                            <p className="text-[11px] font-exo text-gray-400 leading-snug">{sk.moTa}</p>

                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div style={{ width: `${pct}%` }} className="h-full bg-emerald-400 transition-all" />
                              </div>
                              <span className="text-[10px] font-orbitron text-gray-300">{vCount} phiếu</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {(() => {
                const gambleSk = (battleVoteInit.skills || []).find((s) => s.isGambling);
                if (!gambleSk) return null;
                const minReq = gambleSk.minApRequired || 3;
                const lacksAp = skillVoteProg.ap < minReq;
                const isMine = skillVoteProg.mySkillId === gambleSk.maSkill;
                const isLeading = skillVoteProg.leading?.skillId === gambleSk.maSkill && (skillVoteProg.leading?.votes || 0) > 0;
                const totalTeamMembers = Math.max(1, skillVoteProg.summary?.[myTeam]?.total || 1);
                const vCount = skillVoteProg.votes?.find((v) => v.skillId === gambleSk.maSkill)?.votes || 0;
                const pct = Math.min(100, Math.round((vCount / totalTeamMembers) * 100));

                return (
                  <button
                    type="button"
                    disabled={lacksAp}
                    onClick={() => handleVoteSkill(gambleSk.maSkill)}
                    className={`w-full text-left p-3 rounded-2xl border-2 transition-all space-y-1.5 ${
                      lacksAp
                        ? 'bg-slate-900/50 border-slate-800 opacity-50 cursor-not-allowed'
                        : isMine
                        ? 'bg-gradient-to-r from-amber-950/70 via-purple-950/70 to-amber-950/70 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.4)]'
                        : 'bg-gradient-to-r from-amber-950/40 via-[#131830] to-purple-950/40 border-amber-400/70 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">🎲🎲🎲</span>
                        <span className="font-orbitron font-black text-xs md:text-sm text-amber-300">
                          XÚC XẮC ĐỊNH MỆNH — GAMBLING TẤT TAY AP!
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-orbitron font-black text-[10px]">
                          {lacksAp ? `CẦN ≥ ${minReq} AP` : `CƯỢC HẾT ${skillVoteProg.ap} AP`}
                        </span>
                        {isLeading && (
                          <span className="px-2 py-0.5 rounded bg-cyan-500/25 text-cyan-200 font-exo font-bold text-[10px]">
                            Dẫn đầu
                          </span>
                        )}
                        {isMine && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500 text-black font-exo font-bold text-[10px]">
                            Bạn chọn
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] font-exo text-gray-200">
                      Tung 3 viên xúc xắc bí ẩn dốc sạch toàn bộ AP hiện có — sát thương bất định không con A.I nào đoán trước được!
                    </p>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div style={{ width: `${pct}%` }} className="h-full bg-amber-400 transition-all" />
                      </div>
                      <span className="text-[10px] font-orbitron text-amber-200">{vCount} phiếu</span>
                    </div>
                  </button>
                );
              })()}
            </div>
          )}

          {stage === 'battle_result' && battleResult && (
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
              <div className="my-auto mx-auto max-w-lg w-full shrink-0 bg-[#11192c] border-2 border-amber-400/60 rounded-2xl p-5 text-center space-y-2.5">
                {(() => {
                  const mySide = myTeam === 'B' ? battleResult.teamB : battleResult.teamA;
                  return (
                    <>
                      {mySide?.diceResult ? (
                        <div className="space-y-1">
                          <div className="text-xs font-orbitron text-amber-300 uppercase">
                            🎲 KẾT QUẢ 3 XÚC XẮC CỦA ĐỘI BẠN (CƯỢC {mySide.apSpent} AP)
                          </div>
                          <div className="flex justify-center gap-3 text-3xl text-amber-300 py-1">
                            {mySide.diceResult.dice.map((d, i) => (
                              <span key={i} className="px-2.5 py-1 rounded-xl bg-slate-900 border border-amber-400">
                                {DICE_FACES[(d - 1) % 6]}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-3xl">{battleResult.bossDefeated ? '💀🎉' : '🦖⚔️'}</div>
                      )}

                      <h4 className="font-orbitron font-black text-lg text-amber-300">
                        {battleResult.bossDefeated
                          ? `PHE ${battleResult.killWinner} ĐÃ KẾT LIỄU ${battleResult.bossBefore?.name}!`
                          : `GIAO TRANH VỚI ${battleResult.bossBefore?.name}`}
                      </h4>

                      <p className="font-exo text-sm text-white">
                        Đội bạn gây <strong className="text-amber-300">{mySide?.damageToBoss || 0} DMG</strong> lên Boss ·{' '}
                        Tổng quái đã hạ: <strong className="text-emerald-300">💀 {mySide?.kills || 0}</strong>
                      </p>

                      {battleResult.marchToNextBoss && battleResult.nextBoss && (
                        <p className="text-xs font-exo text-emerald-300 bg-emerald-950/40 border border-emerald-400/40 rounded-xl p-2">
                          👣 Hai chiến thần đang tiến sang Ô #{battleResult.nextBoss.tileIndex}:{' '}
                          <strong><CreatureThumb id={battleResult.nextBoss.creatureId} emoji={battleResult.nextBoss.icon} size={20} className="align-middle" /> {battleResult.nextBoss.name} (IQ {battleResult.nextBoss.iqLevel}%)</strong>!
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {role === 'player' && stage === 'finished' && finishSummary && (
        <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 py-3 overflow-y-auto lg:overflow-hidden flex flex-col">
          <div className="my-auto lg:my-0 w-full shrink-0 lg:shrink lg:flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-7 lg:min-h-0 bg-[#11192c] border-2 border-yellow-400 rounded-2xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <span className="inline-block px-3 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-300 font-orbitron font-bold text-[10px] text-yellow-300 uppercase">
                {finishSummary.forfeit ? '🏳️ XỬ THẮNG DO BỎ CUỘC' : '🏆 KẾT QUẢ CHUNG CUỘC'}
              </span>
              <h3 className="font-orbitron font-black text-2xl text-white">
                {finishSummary.winnerTeam
                  ? `👑 PHE ${finishSummary.winnerTeam} VÔ ĐỊCH!`
                  : '🤝 HAI ĐỘI ĐỒNG HẠNG!'}
              </h3>
              <p className="font-exo text-xs text-emerald-200">{finishSummary.reason}</p>
              {finishSummary.aiStats?.total > 0 && (
                <p className="font-exo text-xs text-[#e7e5e4] shrink-0" data-ai-final="1">
                  AI đã đoán đúng{' '}
                  <strong className="text-[#f59e0b]">
                    {finishSummary.aiStats.correct}/{finishSummary.aiStats.total}
                  </strong>{' '}
                  nước đi của lớp
                  <span className="text-gray-400">
                    {' '}(đoán bừa chỉ được khoảng {Math.round(finishSummary.aiStats.randomExpected)})
                  </span>
                </p>
              )}
              {finishSummary.didMyTeamWin !== null && (
                <div
                  className={`inline-block px-4 py-1.5 rounded-xl font-orbitron font-bold text-xs ${
                    finishSummary.didMyTeamWin
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-rose-500/30 border border-rose-400 text-rose-200'
                  }`}
                >
                  {finishSummary.didMyTeamWin
                    ? '🌟 ĐỘI CỦA BẠN HẠ GỤC NHIỀU QUÁI THÚ NHẤT!'
                    : '💪 HÀNH TRÌNH QUẢ CẢM — HẸN PHỤC THÙ VÁN SAU!'}
                </div>
              )}
            </div>

            <button
              onClick={() => {
                evolifeSfx.click();
                resetToJoinHome('');
              }}
              className="w-full py-2.5 rounded-xl bg-neonCyan hover:bg-white text-slate-950 font-orbitron font-extrabold text-xs transition-all shrink-0"
            >
              🏠 VỀ MÀN HÌNH NHẬP PIN
            </button>
          </div>

          <div className="lg:col-span-5 lg:min-h-0 bg-[#11192c] border border-slate-800 rounded-2xl p-4 flex flex-col">
            <h4 className="font-orbitron font-bold text-xs text-neonCyan uppercase mb-2 shrink-0">
              🏅 Bảng Xếp Hạng Cá Nhân ({finishSummary.leaderboard?.length || 0})
            </h4>
            <div className="max-h-60 lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto space-y-1.5 pr-1.5">
              {(finishSummary.leaderboard || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#090e1a] border border-slate-800 text-xs"
                >
                  <span className="font-exo font-bold text-white truncate pr-2">
                    #{item.rank} {item.avatar} {item.nickname} [Phe {item.team}]
                  </span>
                  <span className="font-orbitron font-bold text-neonCyan whitespace-nowrap">
                    {item.score} đ
                  </span>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LanKahootModal;
