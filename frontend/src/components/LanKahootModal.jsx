// ============================================================================
// frontend/src/components/LanKahootModal.jsx
// ĐẤU TRƯỜNG LAN 2 ĐỘI VIỄN CHINH SĂN 20 QUÁI THÚ A.I (KIỂU BÀN CỜ MONOPOLY)
// ----------------------------------------------------------------------------
// - Giữ trọn vẹn Sảnh chờ 2 Đội (Phe A vs Phe B), Mã PIN 6 số, Chọn Biệt danh &
//   Icon người dùng, Đổi Phe, Tạm dừng/Tiếp tục của bạn A + Cơ chế xử thắng
//   tức thì khi 1 đội tất cả thành viên bỏ ngang giữa chừng.
// - Chuẩn 1 trận 20 Câu hỏi từ Ngân hàng 1.081+ câu EvoLife RAM Pool.
// - Bàn cờ 20 Sinh vật A.I học chiến thuật (3 ô đầu làm phép thử thăm dò, càng
//   về sau A.I càng khôn: đón lõng Thủ trước Special, xả Special khi người chơi
//   yếu nhất).
// - Tích hợp nút 🎲 XÚC XẮC ĐỊNH MỆNH (GAMBLING — Cược tất tay toàn bộ AP hiện
//   tại, tối thiểu = AP của chiêu Special, tung 3 viên xúc xắc bí ẩn).
// - Cuối trận vinh danh ĐỘI HẠ GỤC ĐƯỢC NHIỀU SINH VẬT NHẤT!
// ============================================================================

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { API_BASE, WS_KAHOOT_URL } from '../config/api';
import { evolifeSfx } from '../utils/evolifeSoundEngine';

const LanBattleArena3D = React.lazy(() => import('./LanBattleArena3D'));

const DEFAULT_AVATARS = ['🧬', '🦖', '🦕', '🐙', '🦋', '🚀', '🦈', '🦣'];
const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

const OPTION_STYLES = [
  { shape: '▲', bg: 'bg-rose-600/90 hover:bg-rose-500 border-rose-400', dim: 'bg-rose-950/40 border-rose-900 opacity-45' },
  { shape: '◆', bg: 'bg-blue-600/90 hover:bg-blue-500 border-blue-400', dim: 'bg-blue-950/40 border-blue-900 opacity-45' },
  { shape: '●', bg: 'bg-amber-500/90 hover:bg-amber-400 border-amber-300', dim: 'bg-amber-950/40 border-amber-900 opacity-45' },
  { shape: '■', bg: 'bg-emerald-600/90 hover:bg-emerald-500 border-emerald-400', dim: 'bg-emerald-950/40 border-emerald-900 opacity-45' }
];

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

  // Cấu hình tạo phòng của Host — Mặc định chuẩn 20 câu hỏi theo yêu cầu!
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

  // Giao diện 2 bước vào phòng của bạn A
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
    setExpedition(null);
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

  // ==========================================================================
  // DẢI BÀN CỜ VIỄN CHINH 20 Ô SINH VẬT KIỂU CỜ TỶ PHÚ MONOPOLY
  // ==========================================================================
  const renderMonopolyExpeditionStrip = () => {
    if (['setup', 'lobby'].includes(stage) || !expedition?.board) return null;

    return (
      <div className="w-full max-w-5xl mx-auto px-4 pt-2.5">
        <div className="bg-[#0e1526]/95 border border-amber-400/35 rounded-2xl p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-orbitron">
            <span className="text-amber-300 font-bold">
              🎲 BÀN CỜ VIỄN CHINH 20 SINH VẬT A.I (Ô #{Math.min(20, (expedition.currentTileIdx || 0) + 1)}/20)
            </span>
            <div className="flex items-center gap-3 font-exo text-xs">
              <span className="text-gray-400">🔍 Ô 1-3: Phép thử A.I</span>
              <span className="text-cyan-300">🧠 Ô 4-9: Thích nghi</span>
              <span className="text-purple-300">👑 Ô 10-20: Bậc thầy bắt bài</span>
            </div>
          </div>

          <div className="grid grid-cols-10 md:grid-cols-20 gap-1">
            {expedition.board.map((tile) => {
              const slainByA = tile.defeatedBy === 'A';
              const slainByB = tile.defeatedBy === 'B';
              const isCur = tile.isCurrent;

              let cls = 'bg-slate-900/90 border-slate-700 text-gray-400';
              if (slainByA) cls = 'bg-rose-950/85 border-[#ff6b6b] text-rose-200';
              else if (slainByB) cls = 'bg-blue-950/85 border-[#5271ff] text-blue-200';
              else if (isCur) cls = 'bg-amber-500/30 border-amber-300 text-white ring-2 ring-amber-400 animate-pulse';

              return (
                <div
                  key={tile.tileIndex}
                  title={`Ô #${tile.tileIndex}: ${tile.name} (AI IQ ${tile.iqLevel}%)`}
                  className={`relative rounded-lg border px-1 py-1 text-center flex flex-col items-center justify-center min-h-[42px] transition-all ${cls}`}
                >
                  <span className="text-[9px] font-orbitron opacity-75">#{tile.tileIndex}</span>
                  <span className="text-sm leading-none">{tile.icon}</span>
                  {(slainByA || slainByB) && (
                    <span
                      className={`mt-0.5 px-1 rounded text-[8px] font-orbitron font-black ${
                        slainByA ? 'bg-[#ff6b6b] text-black' : 'bg-[#5271ff] text-white'
                      }`}
                    >
                      {slainByA ? 'A' : 'B'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================================================
  // BẢNG ĐIỂM 2 ĐỘI: SỐ SINH VẬT HẠ GỤC 💀 + GHOST-HP + ĐIỂM HÀNH ĐỘNG AP
  // ==========================================================================
  const renderTwoTeamScoreboard = () => {
    if (['setup', 'lobby'].includes(stage)) return null;

    const renderSideCard = (letter) => {
      const t = teamsState[letter] || { hp: 100, maxHp: 100, score: 0, kills: 0, ap: null };
      const isA = letter === 'A';
      const isMine = role === 'player' && myTeam === letter;
      const hpPct = Math.max(0, Math.min(100, (t.hp / Math.max(1, t.maxHp)) * 100));
      const ghostPct = Math.max(hpPct, Math.min(100, ((ghostHp[letter] ?? t.hp) / Math.max(1, t.maxHp)) * 100));
      const shaking = hitShake[letter];

      return (
        <div
          className={`relative rounded-2xl p-3.5 bg-[#0f172a]/90 border-t-4 border transition-transform ${
            isA ? 'border-t-[#ff6b6b] border-rose-500/35' : 'border-t-[#5271ff] border-blue-500/35'
          } ${isMine ? 'ring-2 ring-yellow-400/70' : ''} ${shaking ? 'animate-bounce' : ''}`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
            <div className="flex items-center gap-2">
              <span className={`font-orbitron font-black text-sm md:text-base ${isA ? 'text-[#ff6b6b]' : 'text-[#7aa2ff]'}`}>
                {isA ? '🔴 PHE A' : '🔵 PHE B'}
              </span>
              {isMine && (
                <span className="px-2 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-400/60 text-[10px] font-orbitron font-bold text-yellow-300">
                  Đội bạn
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-xs font-orbitron font-bold">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-emerald-300">
                💀 Hạ {t.kills || 0} quái
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-cyan-300">
                {t.score} đ
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300">
                {t.ap === null || t.ap === undefined ? '🔒 ? AP' : `⚡ ${t.ap} AP`}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-exo text-gray-200 mb-1">
            <span className="font-bold truncate">
              {t.creatureIcon || '❔'} {t.creatureName || 'Đang bình chọn Chiến thần...'}
            </span>
            <span className="font-orbitron font-bold text-white">
              HP {t.hp}/{t.maxHp}
            </span>
          </div>

          <div className="relative w-full h-3 rounded-full bg-slate-950 border border-white/15 overflow-hidden">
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
        </div>
      );
    };

    return (
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-3 px-4 pt-3">
        {renderSideCard('A')}
        {renderSideCard('B')}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[120] bg-[#080d1a]/95 backdrop-blur-xl flex flex-col overflow-y-auto text-white">
      {/* THANH TIÊU ĐỀ TRÊN CÙNG */}
      <div className="w-full px-4 md:px-6 py-3 bg-black/60 border-b border-neonCyan/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/30 to-cyan-500/30 border border-neonCyan/60 flex items-center justify-center font-orbitron font-black text-neonCyan">
            AI
          </div>
          <div>
            <h2 className="font-orbitron font-bold text-sm md:text-lg text-neonCyan tracking-wider uppercase">
              EvoLife LAN · Săn 20 Quái Thú A.I Học Chiến Thuật
            </h2>
            <p className="text-[11px] font-exo text-gray-400">
              {role === 'player'
                ? 'Trả lời nạp AP · Bầu Kỹ năng & Xúc xắc Gambling · Đua số sinh vật hạ gục'
                : 'Chuẩn 20 câu hỏi · Markov + Q-Learning A.I khôn dần qua từng ô bàn cờ'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleSoundMute}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-neonCyan/40 text-xs font-orbitron text-neonCyan hover:bg-neonCyan/15 transition-all"
          >
            {isMuted ? '🔇 Tắt tiếng' : '🔊 Âm thanh'}
          </button>

          {role === 'host' && !['setup', 'lobby', 'finished'].includes(stage) && (
            <button
              onClick={handleTogglePause}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 hover:bg-amber-500 hover:text-black font-orbitron text-xs font-bold transition-all"
            >
              {isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
            </button>
          )}

          {role === 'player' && stage !== 'setup' && (
            <button
              onClick={handleLeaveRoom}
              className="px-3.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/60 text-rose-200 hover:bg-rose-500 hover:text-white font-orbitron text-xs font-bold transition-all"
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
              className="px-3 py-1.5 rounded-xl border border-gray-600 text-xs font-exo text-gray-300 hover:text-white"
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
              className="px-3.5 py-1.5 rounded-xl bg-red-500/20 border border-red-500/60 text-red-300 hover:bg-red-500 hover:text-white font-orbitron text-xs font-bold transition-all"
            >
              ✕ ĐÓNG
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="mx-auto mt-3 px-5 py-2.5 bg-red-500/20 border border-red-500 rounded-xl text-red-200 font-exo text-sm max-w-xl text-center">
          ⚠️ {errorMsg}
        </div>
      )}
      {infoMsg && !errorMsg && (
        <div className="mx-auto mt-3 px-5 py-2 bg-emerald-500/20 border border-emerald-400/60 rounded-xl text-emerald-200 font-exo text-sm max-w-xl text-center">
          ✅ {infoMsg}
        </div>
      )}

      {renderTwoTeamScoreboard()}
      {renderMonopolyExpeditionStrip()}

      {/* LỚP PHỦ TẠM DỪNG TRẬN ĐẤU */}
      {isPaused && (
        <div className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#101829] border-2 border-amber-400 rounded-2xl p-8 text-center space-y-4 shadow-[0_0_35px_rgba(251,191,36,0.3)]">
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
        <div className="flex-1 flex flex-col items-center justify-center p-6 gap-8">
          <div className="text-center max-w-2xl">
            <span className="px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/50 font-orbitron text-xs text-amber-300 uppercase">
              A.I Q-Learning + Markov · Bàn Cờ 20 Quái Thú · Xúc Xắc Gambling
            </span>
            <h3 className="font-orbitron font-black text-2xl md:text-4xl text-white mt-3 mb-2">
              VIỄN CHINH SĂN QUÁI THÚ A.I MẠNG LAN
            </h3>
            <p className="font-exo text-gray-300 text-sm">
              Hai đội <strong className="text-[#ff6b6b]">Phe A</strong> và <strong className="text-[#7aa2ff]">Phe B</strong> vượt qua <strong>20 câu hỏi</strong> trên bàn cờ 20 sinh vật A.I ngày càng thông minh, thử vận may với <strong>3 viên xúc xắc Gambling</strong> và tranh ngôi <strong>Đội hạ gục nhiều sinh vật nhất</strong>!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
            <button
              onClick={() => {
                evolifeSfx.click();
                setRole('host');
                setStage('setup');
              }}
              className="p-7 rounded-2xl bg-gradient-to-br from-neonCyan/15 to-blue-950/40 border-2 border-neonCyan/60 hover:border-neonCyan text-left transition-all hover:scale-[1.02] shadow-[0_0_25px_rgba(0,245,255,0.15)]"
            >
              <div className="text-4xl mb-3">🖥️</div>
              <h4 className="font-orbitron font-bold text-xl text-neonCyan mb-2">
                TẠO PHÒNG CHỦ (HOST)
              </h4>
              <p className="font-exo text-sm text-gray-300 leading-relaxed">
                Mở Sảnh chờ 2 Đội, phát mã PIN 6 số + QR Wi-Fi, chiếu Bàn cờ 20 Quái thú A.I, Bộ não A.I học chiêu trực tiếp và Đấu trường 3D.
              </p>
            </button>

            <button
              onClick={() => {
                evolifeSfx.click();
                setRole('player');
                setJoinStep('pin');
                setStage('setup');
              }}
              className="p-7 rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-950/40 border-2 border-emerald-400/60 hover:border-emerald-300 text-left transition-all hover:scale-[1.02] shadow-[0_0_25px_rgba(16,185,129,0.18)]"
            >
              <div className="text-4xl mb-3">🔢</div>
              <h4 className="font-orbitron font-bold text-xl text-emerald-300 mb-2">
                NHẬP MÃ PIN VÀO PHÒNG
              </h4>
              <p className="font-exo text-sm text-gray-300 leading-relaxed">
                Nhập mã PIN 6 số → Chọn Biệt danh & Icon (🧬 🦖 🦕 🐙 🦋 🚀) → Chia Phe A / Phe B, trả lời nạp AP, xả Tuyệt kỹ hoặc Cược 3 xúc xắc Gambling!
              </p>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* NGƯỜI CHƠI: GIAO DIỆN MÃ PIN 6 SỐ & CHỌN ICON AVATAR CỦA BẠN A */}
      {/* =================================================================== */}
      {role === 'player' && stage === 'setup' && (
        <div className="flex-1 flex items-center justify-center p-4">
          {joinStep === 'pin' ? (
            <div className="w-full max-w-md bg-[#11192c] border border-emerald-400/45 rounded-3xl p-7 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.6)] space-y-5">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-exo font-bold text-xs mb-2">
                  🎮 Tham gia ngay không cần đăng nhập
                </span>
                <h3 className="font-orbitron font-black text-2xl text-white">
                  Vào phòng bằng mã PIN
                </h3>
                <p className="font-exo text-sm text-gray-400 mt-1">
                  Nhập mã PIN 6 số đang hiển thị trên màn hình của chủ phòng.
                </p>
              </div>

              <form onSubmit={handleVerifyPinStep} className="space-y-4">
                <div>
                  <label className="block font-exo text-xs font-bold text-gray-300 uppercase mb-1.5">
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
                    className="w-full bg-[#090e1a] border-2 border-emerald-400/60 focus:border-emerald-300 rounded-2xl py-4 px-4 text-center font-orbitron font-black text-3xl tracking-[0.28em] text-white tabular-nums outline-none shadow-inner"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-orbitron font-extrabold text-base transition-all shadow-[0_0_20px_rgba(16,185,129,0.45)]"
                >
                  Tiếp tục →
                </button>
              </form>

              <div className="pt-4 border-t border-slate-800 space-y-2.5 text-sm font-exo text-gray-300">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/25 text-emerald-300 font-orbitron font-bold text-xs flex items-center justify-center">
                    1
                  </span>
                  <span>Nhập đúng mã PIN gồm 6 chữ số</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/25 text-emerald-300 font-orbitron font-bold text-xs flex items-center justify-center">
                    2
                  </span>
                  <span>Chọn biệt danh & icon người dùng yêu thích</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/25 text-emerald-300 font-orbitron font-bold text-xs flex items-center justify-center">
                    3
                  </span>
                  <span>Chọn Phe A / Phe B trong sảnh chờ và săn 20 Quái thú A.I</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-md bg-[#11192c] border border-neonCyan/45 rounded-3xl p-7 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.6)] space-y-5">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-neonCyan/15 text-neonCyan font-orbitron text-xs font-bold">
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
                <h3 className="font-orbitron font-black text-2xl text-white">
                  Chọn biệt danh và avatar
                </h3>
                {verifiedRoomInfo && (
                  <p className="font-exo text-sm text-emerald-300 mt-1">
                    Phòng: <strong>{verifiedRoomInfo.roomTitle}</strong> · PIN <strong>{verifiedRoomInfo.pin}</strong>
                  </p>
                )}
              </div>

              <form onSubmit={handleJoinRoomSubmit} className="space-y-5">
                <div>
                  <label className="block font-exo text-xs font-bold text-gray-300 uppercase mb-1.5">
                    Biệt danh hiển thị trong đội
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    placeholder="Ví dụ: Thợ Săn Khủng Long"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    autoFocus
                    className="w-full bg-[#090e1a] border-2 border-slate-700 focus:border-neonCyan rounded-2xl px-4 py-3 font-exo font-bold text-base text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block font-exo text-xs font-bold text-gray-300 uppercase mb-2">
                    Chọn Icon người dùng (Avatar)
                  </label>
                  <div className="grid grid-cols-4 gap-2.5">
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
                          className={`py-3 rounded-2xl text-2xl border-2 transition-all ${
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
                  className="w-full py-3.5 rounded-2xl bg-neonCyan hover:bg-white text-slate-950 font-orbitron font-extrabold text-base transition-all shadow-[0_0_20px_rgba(0,245,255,0.4)]"
                >
                  Vào Sảnh Chờ 2 Đội 🚀
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* HOST BƯỚC 1: THIẾT LẬP PHÒNG (MẶC ĐỊNH CHUẨN 1 TRẬN 20 CÂU HỎI!) */}
      {/* =================================================================== */}
      {role === 'host' && stage === 'setup' && (
        <div className="flex-1 flex items-center justify-center p-4 md:p-8">
          <div className="w-full max-w-xl bg-[#101829] border border-neonCyan/45 rounded-3xl p-6 md:p-8 space-y-5 shadow-[0_0_35px_rgba(0,245,255,0.15)]">
            <h3 className="font-orbitron font-bold text-xl text-neonCyan uppercase">
              ⚙️ Thiết Lập Hành Trình Săn 20 Quái Thú A.I
            </h3>

            <div>
              <label className="block font-exo text-xs text-gray-400 uppercase mb-1">Tên phòng thi đấu</label>
              <input
                type="text"
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                className="w-full bg-[#090e1a] border border-gray-700 focus:border-neonCyan rounded-xl px-4 py-2.5 font-exo text-sm outline-none"
              />
            </div>

            <div>
              <label className="block font-exo text-xs text-gray-400 uppercase mb-1">
                Bộ câu hỏi từ Ngân hàng 1.081+ câu EvoLife Explorer
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full bg-[#090e1a] border border-gray-700 focus:border-neonCyan rounded-xl px-4 py-2.5 font-exo text-sm outline-none"
              >
                <option value="all">🌟 Toàn bộ Thế giới Cổ sinh & Vũ trụ (1.081 câu)</option>
                <option value="mesozoic">🦖 Chuyên đề Khủng long Đại Trung Sinh (190 câu)</option>
                <option value="paleozoic">🦂 Đại Cổ Sinh: Sinh vật Biển cổ & Rừng Than Đá</option>
                <option value="cenozoic">🦣 Đại Tân Sinh & Kỷ Băng Hà (Voi Ma Mút, Hổ Răng Kiếm)</option>
                <option value="cosmos">🪐 Thiên văn, Các Hành tinh & Hố đen (120 câu)</option>
                <option value="neutral">🧠 Kho câu hỏi Neutral Tiến hóa & Địa chất (151 câu)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-exo text-xs text-gray-400 uppercase mb-1">Quy mô trận đấu</label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full bg-[#090e1a] border border-amber-400/60 focus:border-neonCyan rounded-xl px-4 py-2.5 font-exo text-sm outline-none"
                >
                  <option value={20}>20 câu hỏi (Chuẩn 20 Ô Bàn Cờ A.I)</option>
                  <option value={15}>15 câu hỏi (Hành trình rút gọn)</option>
                  <option value={10}>10 câu hỏi (Demo nhanh trên lớp)</option>
                </select>
              </div>
              <div>
                <label className="block font-exo text-xs text-gray-400 uppercase mb-1">Thời gian mỗi câu</label>
                <select
                  value={timeLimitSec}
                  onChange={(e) => setTimeLimitSec(Number(e.target.value))}
                  className="w-full bg-[#090e1a] border border-gray-700 focus:border-neonCyan rounded-xl px-4 py-2.5 font-exo text-sm outline-none"
                >
                  <option value={12}>12 giây (Kịch tính)</option>
                  <option value={15}>15 giây (Tiêu chuẩn)</option>
                  <option value={25}>25 giây (Thư thả)</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-purple-950/30 border border-purple-400/35 text-xs font-exo text-purple-200 leading-relaxed">
              🧠 <strong>Cơ chế A.I Học Chiến Thuật:</strong> 3 sinh vật đầu tiên đóng vai <em>Phép thử thăm dò</em> thói quen của 2 đội. Càng về các ô sau, Quái thú A.I càng khôn (Markov + Q-Learning): biết bật Khiên trước chiêu Special và rình lúc người chơi yếu nhất để tung Tuyệt kỹ!
            </div>

            <button
              onClick={handleCreateRoom}
              className="w-full py-3.5 bg-neonCyan text-slate-950 font-orbitron font-extrabold rounded-xl hover:bg-white transition-all shadow-[0_0_20px_rgba(0,245,255,0.4)]"
            >
              🚀 MỞ SẢNH CHỜ 2 PHE & PHÁT MÃ PIN
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SẢNH CHỜ 2 ĐỘI (PHE A vs PHE B) — KẾ THỪA GIAO DIỆN BẠN A */}
      {/* =================================================================== */}
      {stage === 'lobby' && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-5">
          <div className="bg-[#11192c] border border-slate-700/90 rounded-3xl p-5 md:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
            <div className="space-y-2 flex-1">
              <span className="text-[11px] font-orbitron text-emerald-300 uppercase tracking-widest">
                SẢNH CHỜ VIỄN CHINH 20 QUÁI THÚ A.I · {questionCount} CÂU HỎI
              </span>
              <h3 className="font-orbitron font-black text-2xl md:text-3xl text-white">
                {roomTitle}
              </h3>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-xs font-exo text-emerald-200">
                  {canHostStart
                    ? '✅ Cả 2 phe đã đủ quân số — Sẵn sàng xuất phát trên Bàn cờ 20 Quái thú!'
                    : '⏳ Đang chờ người chơi — Mỗi phe (Phe A & Phe B) cần ít nhất 1 người'}
                </span>
                {role === 'player' && (
                  <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-600 text-xs font-exo text-white">
                    Hồ sơ của bạn: <strong>{selectedAvatar} {nickname}</strong> ({myTeam === 'A' ? '🔴 Phe A' : '🔵 Phe B'})
                  </span>
                )}
              </div>

              {role === 'host' && joinUrl && (
                <div className="pt-2 space-y-2">
                  <div className="text-xs font-mono text-neonCyan bg-[#090e1a] border border-neonCyan/30 rounded-xl px-3 py-2 inline-block break-all">
                    🔗 {joinUrl}
                  </div>
                  {interfaces.length > 1 && (
                    <div className="flex items-center gap-2 text-xs font-exo text-gray-400">
                      <span>Card mạng LAN:</span>
                      <select
                        value={selectedIp}
                        onChange={(e) => handleSwitchLanIp(e.target.value)}
                        className="bg-[#090e1a] border border-gray-700 rounded px-2 py-1 text-white"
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

            <div className="flex flex-wrap items-center gap-4 self-stretch lg:self-auto justify-between">
              <div className="bg-[#090e1a] border-2 border-emerald-400/50 rounded-2xl px-5 py-3 text-center">
                <span className="block text-[10px] font-orbitron text-gray-400 uppercase tracking-widest">
                  MÃ PHÒNG (PIN)
                </span>
                <strong className="font-orbitron font-black text-3xl md:text-4xl tracking-[0.2em] text-emerald-300 tabular-nums">
                  {pin}
                </strong>
              </div>

              {role === 'host' && qrDataUrl && (
                <div className="bg-[#090e1a] p-2.5 rounded-2xl border border-neonCyan/35 text-center">
                  <img src={qrDataUrl} alt="QR LAN" className="w-24 h-24 rounded-lg mx-auto" />
                  <span className="block text-[10px] font-exo text-neonCyan mt-1">Quét QR vào nhanh</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#11192c]/80 border border-slate-800 rounded-2xl px-5 py-3.5">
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
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-exo font-bold text-sm text-white transition-all"
                >
                  ✏️ Đổi biệt danh / avatar
                </button>
                <span className="text-xs font-exo text-gray-400">
                  Hai phe cùng hợp kích 20 Quái thú A.I — Đội nào kết liễu được nhiều sinh vật hơn sẽ vô địch!
                </span>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-exo text-gray-400 mr-1">Hỗ trợ demo thiếu người:</span>
                  <button
                    type="button"
                    onClick={() => handleAddBot('A')}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-exo font-bold text-rose-200"
                  >
                    + 🤖 Thêm đồng đội máy Phe A
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBot('B')}
                    className="px-3 py-1.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/30 border border-blue-400/40 text-xs font-exo font-bold text-blue-200"
                  >
                    + 🤖 Thêm đồng đội máy Phe B
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleStartGame}
                  disabled={!canHostStart}
                  className={`px-7 py-2.5 rounded-xl font-orbitron font-extrabold text-sm transition-all ${
                    canHostStart
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.5)] cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  ▶ XUẤT PHÁT HÀNH TRÌNH
                </button>
              </>
            )}
          </div>

          {role === 'player' && isEditProfileOpen && (
            <form
              onSubmit={handleSaveEditedProfile}
              className="bg-[#131d33] border-2 border-neonCyan/50 rounded-2xl p-5 space-y-4 animate-fade-in-up"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-orbitron font-bold text-sm text-neonCyan uppercase">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <input
                  type="text"
                  maxLength={24}
                  value={editNickname}
                  onChange={(e) => setEditNickname(e.target.value)}
                  placeholder="Nhập biệt danh mới..."
                  className="w-full bg-[#090e1a] border border-slate-600 focus:border-neonCyan rounded-xl px-4 py-2.5 font-exo font-bold text-white outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  {avatars.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setEditAvatar(icon)}
                      className={`w-11 h-11 rounded-xl text-xl border-2 transition-all ${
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
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-orbitron font-bold text-xs"
              >
                💾 Lưu thay đổi
              </button>
            </form>
          )}

          {/* HAI CỘT PHÂN ĐỘI PHE A & PHE B */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { key: 'A', title: 'Phe A', list: teamAPlayers, topBorder: 'border-t-[#ff6b6b]', accentText: 'text-[#ff6b6b]', btnCls: 'border-[#ff6b6b]/60 hover:bg-[#ff6b6b]/20 text-rose-200' },
              { key: 'B', title: 'Phe B', list: teamBPlayers, topBorder: 'border-t-[#5271ff]', accentText: 'text-[#7aa2ff]', btnCls: 'border-[#5271ff]/60 hover:bg-[#5271ff]/20 text-blue-200' }
            ].map((teamCol) => {
              const isMyCurrentTeam = role === 'player' && myTeam === teamCol.key;
              return (
                <article
                  key={teamCol.key}
                  className={`bg-[#11192c] rounded-3xl border border-slate-800 border-t-4 ${teamCol.topBorder} p-5 flex flex-col justify-between min-h-[260px] shadow-lg`}
                >
                  <div>
                    <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
                      <h4 className={`font-orbitron font-black text-xl ${teamCol.accentText}`}>
                        {teamCol.key === 'A' ? '🔴 Phe A' : '🔵 Phe B'}
                      </h4>
                      <span className="px-3 py-1 rounded-full bg-slate-800 font-exo font-bold text-xs text-gray-300">
                        {teamCol.list.length} người
                      </span>
                    </div>

                    {teamCol.list.length === 0 ? (
                      <p className="text-center font-exo text-sm text-gray-500 py-10">
                        Chưa có thành viên nào trong {teamCol.title}
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {teamCol.list.map((p) => (
                          <li
                            key={p.id}
                            className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[#090e1a] border ${
                              p.id === myPlayerId ? 'border-emerald-400/70' : 'border-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-xl">
                                {p.avatar || '🧬'}
                              </span>
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                              <span className="font-exo font-bold text-sm text-white">
                                {p.nickname}
                                {p.id === myPlayerId && (
                                  <em className="ml-2 not-italic text-xs text-emerald-300">(Bạn)</em>
                                )}
                              </span>
                            </div>
                            {role === 'host' && (
                              <button
                                type="button"
                                onClick={() => handleRemovePlayer(p.id)}
                                className="text-xs text-gray-500 hover:text-rose-400 px-2"
                              >
                                ✕
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {role === 'player' && (
                    <button
                      type="button"
                      disabled={isMyCurrentTeam}
                      onClick={() => handleSwitchTeam(teamCol.key)}
                      className={`mt-5 w-full py-2.5 rounded-xl border font-orbitron font-bold text-xs transition-all ${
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
      )}

      {/* =================================================================== */}
      {/* PHA 1: BÌNH CHỌN CHIẾN THẦN ĐỒNG HÀNH TRÊN BÀN CỜ */}
      {/* =================================================================== */}
      {(stage === 'creature_vote' || stage === 'creature_result') && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-5">
          <div className="bg-[#11192c] border border-neonCyan/40 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-orbitron text-neonCyan uppercase">
                {stage === 'creature_vote'
                  ? '🦖 PHA 1: CHỌN CHIẾN THẦN ĐỒNG HÀNH SĂN 20 QUÁI THÚ A.I'
                  : '⚔️ HAI CHIẾN THẦN ĐÃ SẴN SÀNG XUẤT PHÁT TẠI Ô #1!'}
              </span>
              <p className="font-exo text-xs text-gray-300 mt-0.5">
                Phe A đã bầu: <strong>{creatureVoteProg.summary.teamA?.voted || 0}/{creatureVoteProg.summary.teamA?.total || 0}</strong> ·{' '}
                Phe B đã bầu: <strong>{creatureVoteProg.summary.teamB?.voted || 0}/{creatureVoteProg.summary.teamB?.total || 0}</strong>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-orbitron font-black text-2xl text-amber-300">⏳ {timeLeft}s</span>
              {role === 'host' && (
                <button
                  onClick={handleHostNextStep}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-orbitron text-xs"
                >
                  Chốt ngay ⏭
                </button>
              )}
            </div>
          </div>

          {stage === 'creature_result' ? (
            <div className="space-y-4 animate-fade-in-up">
              {role === 'host' && (
                <Suspense fallback={<div className="h-64 rounded-2xl bg-slate-900 animate-pulse" />}>
                  <LanBattleArena3D
                    creatureA={arenaCreatureA}
                    creatureB={arenaCreatureB}
                    currentBoss={activeBoss}
                  />
                </Suspense>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'A', data: selectedCreaturesPair.A, label: '🔴 CHIẾN THẦN PHE A', border: 'border-[#ff6b6b]' },
                  { key: 'B', data: selectedCreaturesPair.B, label: '🔵 CHIẾN THẦN PHE B', border: 'border-[#5271ff]' }
                ].map((side) => (
                  <div key={side.key} className={`bg-[#11192c] border-2 ${side.border} rounded-2xl p-5 text-center space-y-2`}>
                    <span className="text-xs font-orbitron text-gray-400">{side.label}</span>
                    <div className="text-5xl">{side.data?.bieuTuong || '🦖'}</div>
                    <h4 className="font-orbitron font-black text-xl text-white">{side.data?.tenDaiDien}</h4>
                    <p className="text-xs font-exo text-neonCyan">{side.data?.roleTag}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {creaturesCatalog.map((c) => {
                const isSelected = creatureVoteProg.myVote === c.maDaiDien;
                const teamVotes = creatureVoteProg.myTeamTally?.[c.maDaiDien] || 0;
                const specialSkill = c.skills?.find((s) => s.isSpecial);

                return (
                  <div
                    key={c.maDaiDien}
                    onClick={() => role === 'player' && handleVoteCreature(c.maDaiDien)}
                    className={`rounded-2xl p-4 bg-[#11192c] border-2 transition-all flex flex-col justify-between ${
                      role === 'player' ? 'cursor-pointer hover:scale-[1.02]' : ''
                    } ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-950/25 shadow-[0_0_20px_rgba(16,185,129,0.35)]'
                        : 'border-slate-800 hover:border-neonCyan/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-3xl">{c.bieuTuong}</span>
                        {teamVotes > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-orbitron text-[10px] font-bold">
                            {teamVotes} phiếu
                          </span>
                        )}
                      </div>
                      <h4 className="font-orbitron font-bold text-sm text-white">{c.tenDaiDien}</h4>
                      <p className="text-[11px] font-exo text-neonCyan mb-2">{c.roleTag}</p>
                      {specialSkill && (
                        <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] font-exo text-amber-200">
                          ⚡ <strong>{specialSkill.tenSkill}</strong> ({specialSkill.apCost} AP · {specialSkill.attackPower} DMG)
                        </div>
                      )}
                    </div>

                    {role === 'player' && (
                      <div className="mt-3 pt-2 border-t border-slate-800 text-center font-orbitron text-xs font-bold text-emerald-300">
                        {isSelected ? '✓ BẠN ĐÃ CHỌN' : 'BẦU CHỌN'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* PHA 2: QUÁI THÚ A.I TẤN CÔNG BẰNG CÂU HỎI -> TRẢ LỜI ĐÚNG NẠP AP */}
      {/* =================================================================== */}
      {(stage === 'question' || stage === 'reveal') && qData && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-4">
          {role === 'host' ? (
            <>
              <div className="flex flex-wrap items-center justify-between bg-[#11192c] border border-neonCyan/35 rounded-2xl px-5 py-3 gap-3">
                <div>
                  <span className="font-orbitron font-bold text-sm text-neonCyan">
                    🧠 CÂU HỎI {qData.questionIndex + 1} / {qData.totalQuestions}
                  </span>
                  {activeBoss && (
                    <p className="text-xs font-exo text-amber-300">
                      Đang chạm trán Ô #{activeBoss.tileIndex}: <strong>{activeBoss.icon} {activeBoss.name}</strong> ({activeBoss.currentHp}/{activeBoss.maxHp} HP · AI IQ {activeBoss.iqLevel}%)
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  {stage === 'question' && (
                    <span className="font-exo text-sm text-gray-300">
                      Đã trả lời: <strong className="text-emerald-300">{answeredCount}/{players.length}</strong>
                    </span>
                  )}
                  <span className={`font-orbitron font-black text-2xl ${timeLeft <= 5 ? 'text-rose-500 animate-pulse' : 'text-neonCyan'}`}>
                    ⏳ {timeLeft}s
                  </span>
                  <button
                    onClick={handleHostNextStep}
                    className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-orbitron text-xs"
                  >
                    {stage === 'question' ? 'Chốt đáp án ⏭' : 'Qua bầu chiêu ⚔️'}
                  </button>
                </div>
              </div>

              <div className="bg-[#11192c] border border-neonCyan/40 rounded-2xl p-6 text-center">
                <h3 className="font-exo font-bold text-xl md:text-2xl text-white leading-relaxed">
                  {qData.question}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {qData.options.map((opt, idx) => {
                  const st = OPTION_STYLES[idx % 4];
                  const isCorrect = stage === 'reveal' && revealData?.correctAnswer === idx;
                  const count = stage === 'reveal' ? revealData?.optionCounts?.[idx] || 0 : null;
                  const cls =
                    stage === 'reveal'
                      ? isCorrect
                        ? `${st.bg} ring-4 ring-white`
                        : st.dim
                      : st.bg;

                  return (
                    <div
                      key={idx}
                      className={`p-4 md:p-5 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all ${cls}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold">{st.shape}</span>
                        <span className="font-exo font-bold text-base md:text-lg">{opt}</span>
                      </div>
                      {stage === 'reveal' && (
                        <span className="px-3 py-1 rounded-lg bg-black/45 font-orbitron font-bold text-xs whitespace-nowrap">
                          {isCorrect ? '✓ ĐÚNG · ' : ''}
                          {count} chọn
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {stage === 'reveal' && revealData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in-up">
                  <div className="bg-emerald-950/35 border border-emerald-400/45 rounded-2xl p-4 space-y-2">
                    <h4 className="font-orbitron font-bold text-xs text-emerald-300 uppercase">
                      ⚡ Điểm Hành Động (AP) Nạp Được Sau Đòn Hỏi Của Boss
                    </h4>
                    <p className="font-exo text-sm text-white">
                      🔴 Phe A: Đúng <strong>{revealData.teamRound?.A?.correct}</strong> · TB{' '}
                      <strong>{revealData.teamRound?.A?.average}</strong> đ →{' '}
                      <strong className="text-amber-300">+{revealData.teamRound?.A?.apEarned} AP</strong>
                    </p>
                    <p className="font-exo text-sm text-white">
                      🔵 Phe B: Đúng <strong>{revealData.teamRound?.B?.correct}</strong> · TB{' '}
                      <strong>{revealData.teamRound?.B?.average}</strong> đ →{' '}
                      <strong className="text-amber-300">+{revealData.teamRound?.B?.apEarned} AP</strong>
                    </p>
                  </div>
                  <div className="bg-purple-950/30 border border-purple-400/40 rounded-2xl p-4">
                    <h4 className="font-orbitron font-bold text-xs text-purple-300 uppercase mb-1">
                      📖 Giải Thích Khoa Học EvoLife
                    </h4>
                    <p className="font-exo text-xs md:text-sm text-gray-200 leading-relaxed">
                      {revealData.explanation}
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              {stage === 'question' ? (
                <>
                  <div className="flex items-center justify-between bg-[#11192c] px-4 py-2.5 rounded-xl border border-slate-700">
                    <span className="font-orbitron text-xs text-amber-300">
                      Câu {qData.questionIndex + 1}/{qData.totalQuestions} · {qData.currentBoss?.icon} {qData.currentBoss?.name}
                    </span>
                    <span className={`font-orbitron font-black text-xl ${timeLeft <= 5 ? 'text-rose-500 animate-pulse' : 'text-neonCyan'}`}>
                      ⏳ {timeLeft}s
                    </span>
                  </div>

                  <div className="bg-[#11192c] border border-slate-700 rounded-2xl p-4 text-center">
                    <p className="font-exo font-bold text-base md:text-lg text-white">{qData.question}</p>
                  </div>

                  {myOption === null ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {qData.options.map((opt, idx) => {
                        const st = OPTION_STYLES[idx % 4];
                        return (
                          <button
                            key={idx}
                            onClick={() => handlePlayerAnswer(idx)}
                            className={`p-5 rounded-2xl border-2 flex items-center gap-3 text-left active:scale-95 transition-transform ${st.bg}`}
                          >
                            <span className="text-3xl font-bold">{st.shape}</span>
                            <span className="font-exo font-bold text-base md:text-lg">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="bg-[#11192c] border border-neonCyan/40 rounded-2xl p-8 text-center space-y-3">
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
                    className={`max-w-lg mx-auto p-6 rounded-2xl border-2 text-center space-y-3 animate-fade-in-up ${
                      myResult.isCorrect
                        ? 'bg-emerald-950/60 border-emerald-400'
                        : 'bg-rose-950/60 border-rose-500'
                    }`}
                  >
                    <div className="text-4xl">{myResult.isCorrect ? '🎉' : '💥'}</div>
                    <h3 className="font-orbitron font-black text-2xl">
                      {myResult.isCorrect ? 'TRẢ LỜI CHÍNH XÁC!' : 'HỤT MẤT RỒI!'}
                    </h3>
                    <p className="font-orbitron font-bold text-lg text-neonCyan">
                      +{myResult.pointsEarned} đ · Phe {myTeam} nạp{' '}
                      <span className="text-amber-300">+{myResult.myTeamStat?.apEarned || 0} AP</span>!
                    </p>
                    <p className="font-exo text-xs text-gray-200 bg-black/35 p-3 rounded-xl">
                      {myResult.explanation}
                    </p>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* PHA 3: BẦU KỸ NĂNG + 🎲 GAMBLING 3 XÚC XẮC & GIAO TRANH BOSS A.I */}
      {/* =================================================================== */}
      {(stage === 'action_vote' || stage === 'battle_result') && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-4">
          <div className="bg-[#11192c] border border-amber-400/45 rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-orbitron font-bold text-xs md:text-sm text-amber-300 uppercase">
                {stage === 'action_vote'
                  ? `⚔️ HIỆP ${battleVoteInit?.roundNumber || 1}/${battleVoteInit?.totalRounds || 20}: BẦU CHIÊU HOẶC CƯỢC XÚC XẮC SĂN BOSS!`
                  : `🔥 KẾT QUẢ GIAO TRANH HIỆP ${battleResult?.roundNumber || 1} TRÊN BÀN CỜ A.I`}
              </span>
              <p className="font-exo text-xs text-gray-300">
                Phe A đã chọn: <strong>{skillVoteProg.summary.A?.voted || 0}/{skillVoteProg.summary.A?.total || 0}</strong> ·{' '}
                Phe B đã chọn: <strong>{skillVoteProg.summary.B?.voted || 0}/{skillVoteProg.summary.B?.total || 0}</strong>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-orbitron font-black text-2xl text-amber-300">⏳ {timeLeft}s</span>
              {role === 'host' && (
                <button
                  onClick={handleHostNextStep}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 font-orbitron text-xs"
                >
                  {stage === 'action_vote' ? 'Khóa chiêu ngay ⚡' : 'Câu tiếp theo ⏭'}
                </button>
              )}
            </div>
          </div>

          {/* MÀN HÌNH HOST: ĐẤU TRƯỜNG 3D + BẢNG PHÂN TÍCH BỘ NÃO A.I HỌC CHIẾN THUẬT */}
          {role === 'host' && (
            <>
              <Suspense fallback={<div className="h-80 rounded-2xl bg-slate-900 animate-pulse" />}>
                <LanBattleArena3D
                  creatureA={arenaCreatureA}
                  creatureB={arenaCreatureB}
                  currentBoss={activeBoss}
                  battleResult={stage === 'battle_result' ? battleResult : null}
                />
              </Suspense>

              {/* Khung hiển thị trực tiếp Bộ não Markov + Q-Learning của A.I */}
              <div className="bg-purple-950/35 border border-purple-400/45 rounded-2xl p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-orbitron font-bold text-xs text-purple-300 uppercase">
                    🧠 BỘ NÃO A.I HỌC CHIẾN THUẬT (MARKOV + Q-LEARNING TELEMETRY)
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-500/25 border border-purple-400/50 font-orbitron text-[10px] text-amber-200">
                    {stage === 'battle_result' && battleResult?.bossDecision
                      ? `IQ ${battleResult.bossDecision.iqLevel}% · ${battleResult.bossDecision.aiTier}`
                      : `IQ ${aiPreview?.iqLevel || activeBoss?.iqLevel || 20}% · ${aiPreview?.aiTier || activeBoss?.aiTier || 'PROBE'}`}
                  </span>
                </div>

                {stage === 'battle_result' && battleResult?.bossDecision ? (
                  <p className="font-exo text-xs md:text-sm text-gray-200">
                    👉 <strong>Quyết định của {battleResult.bossBefore?.name}:</strong> {battleResult.bossDecision.reasoning}
                  </p>
                ) : (
                  <p className="font-exo text-xs text-gray-300">
                    A.I đang đọc thói quen 2 Phe — Dự báo Phe A tung Special:{' '}
                    <strong className="text-amber-300">{Math.round((aiPreview?.predA?.pSpecial || 0) * 100)}%</strong> ·{' '}
                    Dự báo Phe B tung Special:{' '}
                    <strong className="text-amber-300">{Math.round((aiPreview?.predB?.pSpecial || 0) * 100)}%</strong>
                  </p>
                )}
              </div>

              {stage === 'battle_result' && battleResult && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in-up">
                  {[
                    { key: 'A', data: battleResult.teamA, title: '🔴 Phe A', border: 'border-[#ff6b6b]/60' },
                    { key: 'B', data: battleResult.teamB, title: '🔵 Phe B', border: 'border-[#5271ff]/60' }
                  ].map((side) => (
                    <div key={side.key} className={`bg-[#11192c] border ${side.border} rounded-2xl p-4 space-y-1.5`}>
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <span className="font-orbitron font-bold text-sm text-white">
                          {side.title}: {side.data?.skill?.tenSkill}
                          {side.data?.diceResult && (
                            <span className="ml-2 text-amber-300">
                              [{side.data.diceResult.dice.join('·')}]
                            </span>
                          )}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-800 font-orbitron text-xs text-amber-300">
                          -{side.data?.apSpent || 0} AP
                        </span>
                      </div>
                      <p className="font-exo text-xs text-gray-300">
                        Gây lên Boss: <strong className="text-amber-300">{side.data?.damageToBoss || 0} DMG</strong> ·{' '}
                        Mất máu: <strong className="text-rose-400">-{side.data?.damageTaken || 0} HP</strong> ·{' '}
                        Tổng hạ gục: <strong className="text-emerald-300">💀 {side.data?.kills || 0}</strong>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* MÀN HÌNH ĐIỆN THOẠI NGƯỜI CHƠI: CÔNG / THỦ / SPECIAL + 🎲 XÚC XẮC GAMBLING TẤT TAY AP! */}
          {role === 'player' && stage === 'action_vote' && battleVoteInit && (
            <div className="space-y-4">
              <div className="bg-[#11192c] border border-slate-700 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs font-exo">
                <span>
                  Mục tiêu Ô #{battleVoteInit.currentBoss?.tileIndex}:{' '}
                  <strong className="text-amber-300">
                    {battleVoteInit.currentBoss?.icon} {battleVoteInit.currentBoss?.name} ({battleVoteInit.currentBoss?.currentHp} HP · IQ {battleVoteInit.currentBoss?.iqLevel}%)
                  </strong>
                </span>
                <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 font-orbitron font-bold">
                  Điểm Hành Động Phe {myTeam}: ⚡ {skillVoteProg.ap} AP
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { type: 'ATTACK', label: '⚔ Kỹ Năng Tấn Công & Special', border: 'border-rose-500/40' },
                  { type: 'DEFEND', label: '🛡 Kỹ Năng Phòng Thủ & Hồi Máu', border: 'border-blue-500/40' }
                ].map((col) => {
                  const skillsList = (battleVoteInit.skills || []).filter((s) => s.loaiSkill === col.type);
                  const totalTeamMembers = Math.max(1, skillVoteProg.summary?.[myTeam]?.total || 1);

                  return (
                    <div key={col.type} className={`bg-[#11192c] border ${col.border} rounded-2xl p-4 space-y-3`}>
                      <h4 className="font-orbitron font-bold text-sm text-white">{col.label}</h4>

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
                            className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all space-y-2 ${
                              lacksAp
                                ? 'bg-slate-900/50 border-slate-800 opacity-50 cursor-not-allowed'
                                : isMine
                                ? 'bg-emerald-950/40 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                                : sk.isSpecial
                                ? 'bg-amber-950/25 border-amber-400/70 hover:border-amber-300'
                                : 'bg-[#090e1a] border-slate-700 hover:border-neonCyan'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="font-orbitron font-bold text-sm text-white">
                                {sk.isSpecial ? '🌟 ' : ''}
                                {sk.tenSkill}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {sk.isSpecial && (
                                  <span className="px-2 py-0.5 rounded bg-amber-400 text-black font-orbitron font-black text-[10px]">
                                    SPECIAL
                                  </span>
                                )}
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
                                {lacksAp && (
                                  <span className="px-2 py-0.5 rounded bg-slate-700 text-gray-300 font-exo text-[10px]">
                                    Thiếu AP
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5 text-[11px] font-exo font-bold">
                              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                                {sk.apCost === 0 ? '0 AP (Miễn phí)' : `${sk.apCost} AP`}
                              </span>
                              {sk.attackPower > 0 && (
                                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
                                  Sát thương {sk.attackPower}
                                </span>
                              )}
                              {sk.defensePower > 0 && (
                                <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300">
                                  Chặn {sk.defensePower}
                                </span>
                              )}
                              {sk.xuyenGiap > 0 && (
                                <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
                                  Xuyên giáp {sk.xuyenGiap}
                                </span>
                              )}
                              {sk.phanDon > 0 && (
                                <span className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-300">
                                  Phản đòn {sk.phanDon}
                                </span>
                              )}
                              {sk.hoiMau > 0 && (
                                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                                  Hồi {sk.hoiMau} HP
                                </span>
                              )}
                            </div>

                            <p className="text-xs font-exo text-gray-400">{sk.moTa}</p>

                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div style={{ width: `${pct}%` }} className="h-full bg-emerald-400 transition-all" />
                              </div>
                              <span className="text-[11px] font-orbitron text-gray-300">{vCount} phiếu</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* THẺ ĐẶC BIỆT THỨ 5: 🎲 XÚC XẮC GAMBLING (CƯỢC TẤT TAY TOÀN BỘ AP HIỆN TẠI!) */}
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
                    className={`w-full text-left p-4 rounded-3xl border-2 transition-all space-y-2 ${
                      lacksAp
                        ? 'bg-slate-900/50 border-slate-800 opacity-50 cursor-not-allowed'
                        : isMine
                        ? 'bg-gradient-to-r from-amber-950/70 via-purple-950/70 to-amber-950/70 border-amber-300 shadow-[0_0_25px_rgba(251,191,36,0.45)]'
                        : 'bg-gradient-to-r from-amber-950/40 via-[#131830] to-purple-950/40 border-amber-400/70 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">🎲🎲🎲</span>
                        <span className="font-orbitron font-black text-sm md:text-base text-amber-300">
                          XÚC XẮC ĐỊNH MỆNH — GAMBLING TẤT TAY AP!
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-orbitron font-black text-[10px]">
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

                    <p className="text-xs font-exo text-gray-200">
                      Tung <strong>3 viên xúc xắc bí ẩn</strong> dốc sạch toàn bộ AP hiện có — Đòn đánh bất định không con A.I nào đoán trước được, vận mệnh hoàn toàn nằm ở 3 mặt xúc xắc!
                    </p>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div style={{ width: `${pct}%` }} className="h-full bg-amber-400 transition-all" />
                      </div>
                      <span className="text-[11px] font-orbitron text-amber-200">{vCount} phiếu</span>
                    </div>
                  </button>
                );
              })()}
            </div>
          )}

          {/* MÀN HÌNH ĐIỆN THOẠI KHI CHIẾU KẾT QUẢ GIAO TRANH + XÚC XẮC */}
          {role === 'player' && stage === 'battle_result' && battleResult && (
            <div className="max-w-lg mx-auto bg-[#11192c] border-2 border-amber-400/60 rounded-2xl p-6 text-center space-y-3 animate-fade-in-up">
              {(() => {
                const mySide = myTeam === 'B' ? battleResult.teamB : battleResult.teamA;
                return (
                  <>
                    {mySide?.diceResult ? (
                      <div className="space-y-1">
                        <div className="text-xs font-orbitron text-amber-300 uppercase">
                          🎲 KẾT QUẢ 3 XÚC XẮC CỦA ĐỘI BẠN (CƯỢC {mySide.apSpent} AP)
                        </div>
                        <div className="flex justify-center gap-3 text-4xl text-amber-300 py-1">
                          {mySide.diceResult.dice.map((d, i) => (
                            <span key={i} className="px-3 py-1 rounded-xl bg-slate-900 border border-amber-400">
                              {DICE_FACES[(d - 1) % 6]}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-4xl">{battleResult.bossDefeated ? '💀🎉' : '🦖⚔️'}</div>
                    )}

                    <h4 className="font-orbitron font-black text-xl text-amber-300">
                      {battleResult.bossDefeated
                        ? `PHE ${battleResult.killWinner} ĐÃ KẾT LIỄU ${battleResult.bossBefore?.name}!`
                        : `GIAO TRANH VỚI ${battleResult.bossBefore?.name}`}
                    </h4>

                    <p className="font-exo text-sm text-white">
                      Đội bạn gây <strong className="text-amber-300">{mySide?.damageToBoss || 0} DMG</strong> lên Boss ·{' '}
                      Tổng quái đã hạ: <strong className="text-emerald-300">💀 {mySide?.kills || 0}</strong>
                    </p>

                    {battleResult.marchToNextBoss && battleResult.nextBoss && (
                      <p className="text-xs font-exo text-emerald-300 bg-emerald-950/40 border border-emerald-400/40 rounded-xl p-2.5">
                        👣 Hai chiến thần đang lắc người tiến sang Ô #{battleResult.nextBoss.tileIndex}:{' '}
                        <strong>{battleResult.nextBoss.icon} {battleResult.nextBoss.name} (IQ {battleResult.nextBoss.iqLevel}%)</strong>!
                      </p>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* MÀN VINH DANH CHUNG CUỘC — ĐỘI HẠ GỤC ĐƯỢC NHIỀU SINH VẬT A.I NHẤT! */}
      {/* =================================================================== */}
      {stage === 'finished' && finishSummary && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-5 animate-fade-in-up">
          {role === 'host' && (
            <Suspense fallback={<div className="h-72 rounded-2xl bg-slate-900 animate-pulse" />}>
              <LanBattleArena3D
                creatureA={
                  finishSummary.teamA
                    ? {
                        maDaiDien: finishSummary.teamA.creatureId,
                        creatureId: finishSummary.teamA.creatureId,
                        tenDaiDien: finishSummary.teamA.creatureName,
                        bieuTuong: finishSummary.teamA.creatureIcon,
                        modelUrl: finishSummary.teamA.modelUrl,
                        archetype: finishSummary.teamA.archetype
                      }
                    : arenaCreatureA
                }
                creatureB={
                  finishSummary.teamB
                    ? {
                        maDaiDien: finishSummary.teamB.creatureId,
                        creatureId: finishSummary.teamB.creatureId,
                        tenDaiDien: finishSummary.teamB.creatureName,
                        bieuTuong: finishSummary.teamB.creatureIcon,
                        modelUrl: finishSummary.teamB.modelUrl,
                        archetype: finishSummary.teamB.archetype
                      }
                    : arenaCreatureB
                }
                winnerTeam={finishSummary.winnerTeam}
                isForfeit={Boolean(finishSummary.forfeit)}
                heightClass="h-[250px] md:h-[300px]"
              />
            </Suspense>
          )}

          <div
            className={`rounded-3xl p-6 md:p-8 border-2 text-center space-y-3 shadow-2xl ${
              finishSummary.forfeit
                ? 'bg-gradient-to-br from-amber-950/70 via-[#11192c] to-emerald-950/70 border-amber-400'
                : 'bg-[#11192c] border-yellow-400'
            }`}
          >
            <div className="inline-block px-4 py-1 rounded-full bg-yellow-400/20 border border-yellow-300 font-orbitron font-bold text-xs text-yellow-300 uppercase">
              {finishSummary.forfeit
                ? '🏳️ XỬ THẮNG DO ĐỐI PHƯƠNG BỎ CUỘC GIỮA CHỪNG'
                : '🏆 BẢNG VINH DANH THỢ SĂN QUÁI THÚ A.I CHUNG CUỘC'}
            </div>

            <h3 className="font-orbitron font-black text-2xl md:text-4xl text-white">
              {finishSummary.winnerTeam
                ? `👑 PHE ${finishSummary.winnerTeam} VÔ ĐỊCH HÀNH TRÌNH!`
                : finishSummary.aborted
                ? '⚠️ TRẬN ĐẤU ĐÃ DỪNG'
                : '🤝 HAI ĐỘI ĐỒNG HẠNG KỶ LỤC!'}
            </h3>

            <p className="font-exo text-sm md:text-base text-emerald-200 max-w-2xl mx-auto">
              {finishSummary.reason}
            </p>

            {role === 'player' && finishSummary.didMyTeamWin !== null && (
              <div
                className={`inline-block px-5 py-2 rounded-2xl font-orbitron font-bold text-sm ${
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

            {/* Thống kê Chiến công Hạ gục Sinh vật của Phe A & Phe B */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 text-left">
              {[
                { key: 'A', data: finishSummary.teamA, border: 'border-[#ff6b6b]' },
                { key: 'B', data: finishSummary.teamB, border: 'border-[#5271ff]' }
              ].map((t) => (
                <div key={t.key} className={`p-4 rounded-2xl bg-[#090e1a] border-l-4 ${t.border} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-orbitron font-bold text-base text-white">
                        {t.key === 'A' ? '🔴 Phe A' : '🔵 Phe B'} · {t.data?.creatureIcon} {t.data?.creatureName}
                      </p>
                      <p className="font-exo text-xs text-gray-400">
                        Tổng sát thương: <strong className="text-amber-300">{t.data?.totalDamageDealt ?? 0} DMG</strong> ·{' '}
                        Điểm câu hỏi: <strong className="text-neonCyan">{t.data?.score ?? 0}</strong>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block font-orbitron font-black text-2xl text-emerald-300">
                        💀 {t.data?.kills ?? 0}
                      </span>
                      <span className="text-[10px] font-exo text-gray-400">Sinh vật hạ gục</span>
                    </div>
                  </div>

                  {t.data?.defeatedMonsters?.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800">
                      {t.data.defeatedMonsters.map((m) => (
                        <span
                          key={m.tileIndex}
                          className="px-2 py-0.5 rounded-md bg-slate-800 text-[11px] font-exo text-gray-200"
                        >
                          #{m.tileIndex} {m.icon} {m.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {finishSummary.leaderboard?.length > 0 && (
            <div className="bg-[#11192c] border border-slate-800 rounded-2xl p-5 space-y-2.5">
              <h4 className="font-orbitron font-bold text-sm text-neonCyan uppercase">
                🏅 Bảng Xếp Hạng Cá Nhân Trả Lời Xuất Sắc
              </h4>
              <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                {finishSummary.leaderboard.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-4 py-2 rounded-xl bg-[#090e1a] border border-slate-800 text-sm"
                  >
                    <span className="font-exo font-bold text-white">
                      #{item.rank} {item.avatar} {item.nickname}{' '}
                      <span className={item.team === 'A' ? 'text-[#ff6b6b]' : 'text-[#7aa2ff]'}>
                        [Phe {item.team}]
                      </span>
                      {item.departed && (
                        <span className="ml-2 text-xs text-rose-400">(Đã rời giữa chừng)</span>
                      )}
                    </span>
                    <span className="font-orbitron font-bold text-neonCyan">
                      {item.score} đ ({item.correctCount} đúng)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-center pb-4">
            <button
              onClick={() => {
                evolifeSfx.click();
                resetToJoinHome('');
              }}
              className="px-8 py-3 rounded-2xl bg-neonCyan hover:bg-white text-slate-950 font-orbitron font-extrabold transition-all"
            >
              {role === 'host' ? '🔄 MỞ HÀNH TRÌNH MỚI' : '🏠 VỀ MÀN HÌNH NHẬP PIN'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LanKahootModal;
