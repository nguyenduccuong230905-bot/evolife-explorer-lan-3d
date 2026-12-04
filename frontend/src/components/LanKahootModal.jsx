// ============================================================================
// frontend/src/components/LanKahootModal.jsx
// Đấu Trường LAN 2 Đội (Phe A vs Phe B) — Hợp nhất toàn diện:
//   1. Giao diện Mã PIN 6 số (3 bước), Chọn Icon Avatar người dùng, Sảnh chờ
//      chia 2 đội Phe A (Đỏ) & Phe B (Xanh), Đổi Phe, Đổi Biệt danh/Icon,
//      Tạm dừng trận đấu & Bầu chọn Kỹ năng Công/Thủ (từ thiết kế của bạn A).
//   2. Ngân hàng 1.081+ câu hỏi EvoLife Explorer trên RAM Pool (không dùng quiz cũ).
//   3. Đấu trường 3D Khủng long với Tuyệt kỹ Special & Hoạt ảnh Chiến thắng
//      cảm hứng từ Jurassic Park Builder trên màn hình Host (Zero-3D trên điện thoại!).
//   4. Cơ chế Xử Thắng / Thua tức thì nếu toàn bộ thành viên 1 đội bỏ ngang giữa chừng!
// ============================================================================

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { API_BASE, WS_KAHOOT_URL } from '../config/api';
import { evolifeSfx } from '../utils/evolifeSoundEngine';

const LanBattleArena3D = React.lazy(() => import('./LanBattleArena3D'));

const DEFAULT_AVATARS = ['🧬', '🦖', '🦕', '🐙', '🦋', '🚀', '🦈', '🦣'];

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
  const [role, setRole] = useState(initialPin || standalonePlayerMode ? 'player' : 'select'); // 'select' | 'host' | 'player'
  const [stage, setStage] = useState('setup');
  // stages: 'setup' | 'lobby' | 'creature_vote' | 'creature_result' | 'question' | 'reveal' | 'action_vote' | 'battle_result' | 'finished'

  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isMuted, setIsMuted] = useState(evolifeSfx.muted);

  // Cấu hình tạo phòng của Host
  const [roomTitle, setRoomTitle] = useState('Đấu Trường Khủng Long EvoLife');
  const [topic, setTopic] = useState('all');
  const [questionCount, setQuestionCount] = useState(10);
  const [timeLimitSec, setTimeLimitSec] = useState(15);

  // Trạng thái phòng & 2 Phe (Phe A vs Phe B)
  const [pin, setPin] = useState(initialPin || '');
  const [joinUrl, setJoinUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [interfaces, setInterfaces] = useState([]);
  const [selectedIp, setSelectedIp] = useState('');
  const [avatars, setAvatars] = useState(DEFAULT_AVATARS);
  const [players, setPlayers] = useState([]);
  const [teamsState, setTeamsState] = useState({
    A: { key: 'A', name: 'Phe A', hp: 100, maxHp: 100, score: 0, ap: 0, creatureId: null, creatureName: null, creatureIcon: null, modelUrl: null, archetype: null },
    B: { key: 'B', name: 'Phe B', hp: 100, maxHp: 100, score: 0, ap: 0, creatureId: null, creatureName: null, creatureIcon: null, modelUrl: null, archetype: null }
  });

  // Thanh máu trễ (Ghost-HP trail của bạn A) & Rung thẻ khi trúng đòn
  const [ghostHp, setGhostHp] = useState({ A: 100, B: 100 });
  const [hitShake, setHitShake] = useState({ A: false, B: false });
  const prevHpRef = useRef({ A: 100, B: 100 });

  // Giao diện 2 bước vào phòng của bạn A: Bước 1 Nhập PIN -> Bước 2 Chọn Biệt danh & Avatar
  const [joinStep, setJoinStep] = useState('pin'); // 'pin' | 'profile'
  const [verifiedRoomInfo, setVerifiedRoomInfo] = useState(null);
  const [nickname, setNickname] = useState(defaultNickname || '');
  const [selectedAvatar, setSelectedAvatar] = useState('🧬');
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [myTeam, setMyTeam] = useState('A');

  // Hộp thoại đổi Biệt danh & Avatar ngay trong Sảnh chờ (tính năng của bạn A)
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editNickname, setEditNickname] = useState('');
  const [editAvatar, setEditAvatar] = useState('🧬');

  // Tạm dừng trận đấu (Pause Overlay của bạn A)
  const [isPaused, setIsPaused] = useState(false);

  // Đồng hồ đếm ngược dùng chung các pha
  const [timeLeft, setTimeLeft] = useState(15);

  // Pha 1: Bình chọn Sinh vật Đại diện
  const [creaturesCatalog, setCreaturesCatalog] = useState([]);
  const [creatureVoteProg, setCreatureVoteProg] = useState({
    summary: { teamA: { voted: 0, total: 0 }, teamB: { voted: 0, total: 0 } },
    myTeamTally: null,
    myVote: null
  });
  const [selectedCreaturesPair, setSelectedCreaturesPair] = useState({ A: null, B: null });

  // Pha 2: Trả lời câu hỏi EvoLife (1.081 câu RAM Pool)
  const [qData, setQData] = useState(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [revealData, setRevealData] = useState(null);
  const [myOption, setMyOption] = useState(null);
  const [myLockedMs, setMyLockedMs] = useState(null);
  const [myResult, setMyResult] = useState(null);

  // Pha 3: Bầu chọn Kỹ năng Công / Thủ & Giải quyết giao tranh 3D
  const [battleVoteInit, setBattleVoteInit] = useState(null);
  const [skillVoteProg, setSkillVoteProg] = useState({
    summary: { A: { voted: 0, total: 0 }, B: { voted: 0, total: 0 } },
    votes: [],
    leading: null,
    mySkillId: null,
    ap: 0
  });
  const [battleResult, setBattleResult] = useState(null);

  // Kết thúc trận đấu (Thắng KO / Thắng Điểm / Thắng Bỏ Cuộc Forfeit!)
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

  // Hiệu ứng Ghost-HP tụt trễ 650ms & rung thẻ Phe khi mất máu (chuẩn style của bạn A!)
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

  // Đồng hồ đếm ngược mượt mà + âm thanh tích tắc 5 giây cuối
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
          setRoomTitle(msg.roomTitle || 'Đấu Trường EvoLife LAN');
          if (msg.avatars?.length) setAvatars(msg.avatars);
          setStage('lobby');
          setErrorMsg('');
          setInfoMsg(`Đã vào phòng thành công — Bạn thuộc Phe ${msg.team}!`);
          evolifeSfx.lobbyJoin();
        } else if (msg.type === 'ROOM_LOBBY_STATE') {
          setPlayers(msg.players || []);
          if (msg.teams) setTeamsState(msg.teams);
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
          setTimeLeft(msg.durationSec || 4);
          setStage('creature_result');
          evolifeSfx.playCreatureRoar(msg.teamA?.maDaiDien, 0.85);
        } else if (msg.type === 'NEW_QUESTION') {
          setQData(msg);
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
          setTimeLeft(Math.ceil(msg.durationSec || 7));
          setStage('battle_result');
          // Trên điện thoại (Zero-3D) phát luôn tiếng kêu khủng long & chiêu thức!
          if (role === 'player') {
            const mySide = msg.myTeam === 'B' ? msg.teamB : msg.teamA;
            if (mySide?.skill?.isSpecial) {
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
          setIsPaused(false);
          setStage('finished');
          if (msg.forfeit) {
            evolifeSfx.forfeitAlert();
          }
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

  // Đổi IP Card mạng LAN trên Host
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

  // Bước 1 của bạn A: Kiểm tra mã PIN 6 chữ số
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

  // Bước 2 của bạn A: Chọn Biệt danh & Icon Avatar rồi vào Sảnh chờ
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

  // Chuẩn bị thông tin 2 sinh vật cho Đấu trường 3D trên Host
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

  // ==========================================================================
  // COMPONENT CON: BẢNG ĐIỂM 2 ĐỘI + THANH MÁU GHOST-HP (KẾ THỪA BẠN A)
  // ==========================================================================
  const renderTwoTeamScoreboard = () => {
    if (['setup', 'lobby'].includes(stage)) return null;

    const renderSideCard = (letter) => {
      const t = teamsState[letter] || { hp: 100, maxHp: 100, score: 0, ap: null };
      const isA = letter === 'A';
      const isMine = role === 'player' && myTeam === letter;
      const hpPct = Math.max(0, Math.min(100, (t.hp / Math.max(1, t.maxHp)) * 100));
      const ghostPct = Math.max(hpPct, Math.min(100, ((ghostHp[letter] ?? t.hp) / Math.max(1, t.maxHp)) * 100));
      const shaking = hitShake[letter];

      return (
        <div
          className={`relative rounded-2xl p-3.5 md:p-4 bg-[#0f172a]/90 border-t-4 border transition-transform ${
            isA
              ? 'border-t-[#ff6b6b] border-rose-500/35'
              : 'border-t-[#5271ff] border-blue-500/35'
          } ${isMine ? 'ring-2 ring-yellow-400/70' : ''} ${shaking ? 'animate-bounce' : ''}`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2">
              <span className={`font-orbitron font-black text-sm md:text-base ${isA ? 'text-[#ff6b6b]' : 'text-[#7aa2ff]'}`}>
                {isA ? '🔴 PHE A' : '🔵 PHE B'}
              </span>
              {isMine && (
                <span className="px-2 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-400/60 text-[10px] font-orbitron font-bold text-yellow-300">
                  Phe bạn
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs font-orbitron font-bold">
              <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-cyan-300">
                Điểm {t.score}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300">
                {t.ap === null || t.ap === undefined ? '🔒 ? AP' : `⚡ ${t.ap} AP`}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-exo text-gray-200 mb-1.5">
            <span className="font-bold truncate">
              {t.creatureIcon || '❔'} {t.creatureName || 'Đang bình chọn Chiến thần...'}
            </span>
            <span className="font-orbitron font-bold text-white">
              HP {t.hp}/{t.maxHp}
            </span>
          </div>

          {/* Thanh HP có lớp Ghost-HP màu vàng trắng tụt chậm chuẩn thiết kế của bạn A */}
          <div className="relative w-full h-3.5 rounded-full bg-slate-950 border border-white/15 overflow-hidden">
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
      {/* =================================================================== */}
      {/* THANH TIÊU ĐỀ TRÊN CÙNG (BRAND + ÂM THANH + RỜI PHÒNG / TẠM DỪNG) */}
      {/* =================================================================== */}
      <div className="w-full px-4 md:px-6 py-3 bg-black/60 border-b border-neonCyan/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/30 to-cyan-500/30 border border-neonCyan/60 flex items-center justify-center font-orbitron font-black text-neonCyan">
            EL
          </div>
          <div>
            <h2 className="font-orbitron font-bold text-sm md:text-lg text-neonCyan tracking-wider uppercase">
              EvoLife LAN · Đấu Trường 2 Đội (Phe A vs Phe B)
            </h2>
            <p className="text-[11px] font-exo text-gray-400">
              {role === 'player'
                ? 'Sảnh 2 Đội & Tay cầm Siêu nhẹ Zero-3D · Xét thắng thua bỏ cuộc tức thì'
                : 'Ngân hàng 1.081+ câu hỏi EvoLife RAM Pool · Đấu trường 3D Jurassic Special'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Nút bật/tắt âm thanh */}
          <button
            onClick={toggleSoundMute}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-neonCyan/40 text-xs font-orbitron text-neonCyan hover:bg-neonCyan/15 transition-all"
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {isMuted ? '🔇 Tắt tiếng' : '🔊 Âm thanh'}
          </button>

          {/* Nút Tạm dừng của Chủ phòng trong lúc trận đang chạy (của bạn A) */}
          {role === 'host' && !['setup', 'lobby', 'finished'].includes(stage) && (
            <button
              onClick={handleTogglePause}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 hover:bg-amber-500 hover:text-black font-orbitron text-xs font-bold transition-all"
            >
              {isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
            </button>
          )}

          {/* Nút Rời phòng của Người chơi (nếu cả đội rời giữa chừng -> đội kia thắng ngay!) */}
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

      {/* Thông báo lỗi hoặc xác nhận */}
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

      {/* Bảng điểm 2 Phe xuyên suốt trận đấu */}
      {renderTwoTeamScoreboard()}

      {/* =================================================================== */}
      {/* LỚP PHỦ TẠM DỪNG TRẬN ĐẤU (#pause-overlay CỦA BẠN A) */}
      {/* =================================================================== */}
      {isPaused && (
        <div className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#101829] border-2 border-amber-400 rounded-2xl p-8 text-center space-y-4 shadow-[0_0_35px_rgba(251,191,36,0.3)]">
            <div className="inline-block px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-orbitron text-xs font-bold">
              ⏸ TẠM DỪNG
            </div>
            <h3 className="font-orbitron font-black text-2xl text-white">
              Trận đấu đang tạm dừng
            </h3>
            <p className="font-exo text-sm text-gray-300">
              {role === 'host'
                ? 'Đồng hồ của toàn phòng đã được đóng băng. Bấm Tiếp tục khi hai đội đã sẵn sàng!'
                : 'Chủ phòng đang tạm dừng trận đấu. Vui lòng chờ chủ phòng bấm Tiếp tục...'}
            </p>
            {role === 'host' && (
              <button
                onClick={handleTogglePause}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-orbitron font-extrabold transition-all"
              >
                ▶ TIẾP TỤC TRẬN ĐẤU
              </button>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MÀN 0: CHỌN VAI TRÒ (CHỦ PHÒNG HOST HOẶC NGƯỜI CHƠI NHẬP PIN) */}
      {/* =================================================================== */}
      {role === 'select' && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 gap-8">
          <div className="text-center max-w-2xl">
            <span className="px-3.5 py-1 rounded-full bg-neonCyan/15 border border-neonCyan/40 font-orbitron text-xs text-neonCyan uppercase">
              Mạng nội bộ LAN · Đại chiến Khủng long 2 Phe
            </span>
            <h3 className="font-orbitron font-black text-2xl md:text-4xl text-white mt-3 mb-2">
              SẢNH ĐẤU ĐỒNG ĐỘI EVOLIFE LAN
            </h3>
            <p className="font-exo text-gray-300 text-sm">
              Chia 2 đội <strong className="text-[#ff6b6b]">Phe A</strong> vs <strong className="text-[#7aa2ff]">Phe B</strong>, chọn Icon cá nhân, trả lời câu hỏi từ Ngân hàng 1.081 câu để tích AP và tung Tuyệt kỹ Khủng long 3D!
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
                Mở Sảnh chờ 2 Đội (Phe A & Phe B), phát mã PIN 6 số + QR Wi-Fi, điều khiển ván đấu và trình chiếu Đấu trường 3D Jurassic Special trên màn hình lớn.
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
                Nhập mã PIN 6 chữ số → Chọn Biệt danh & Icon đại diện (🧬 🦖 🦕 🐙 🦋 🚀) → Tự do chuyển đổi Phe A / Phe B trong sảnh chờ!
              </p>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VAI TRÒ NGƯỜI CHƠI — BƯỚC NHẬP MÃ PIN & CHỌN ICON CỦA BẠN A */}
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

              {/* 3 bước hướng dẫn trực quan từ thiết kế gốc của bạn A */}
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
                  <span>Chọn Phe A / Phe B trong sảnh chờ và sẵn sàng chiến đấu</span>
                </div>
              </div>
            </div>
          ) : (
            /* BƯỚC 2: CHỌN BIỆT DANH & ICON AVATAR (#profile-panel CỦA BẠN A) */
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
                    placeholder="Ví dụ: Khủng Long Bạo Chúa"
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
      {/* HOST BƯỚC 1: THIẾT LẬP PHÒNG (CHỌN BỘ ĐỀ 1.081 CÂU EVOLIFE) */}
      {/* =================================================================== */}
      {role === 'host' && stage === 'setup' && (
        <div className="flex-1 flex items-center justify-center p-4 md:p-8">
          <div className="w-full max-w-xl bg-[#101829] border border-neonCyan/45 rounded-3xl p-6 md:p-8 space-y-5 shadow-[0_0_35px_rgba(0,245,255,0.15)]">
            <h3 className="font-orbitron font-bold text-xl text-neonCyan uppercase">
              ⚙️ Tạo Phòng Đấu Trường 2 Đội (Phe A vs Phe B)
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
                Bộ câu hỏi từ Ngân hàng 1.081+ câu của EvoLife Explorer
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
                <label className="block font-exo text-xs text-gray-400 uppercase mb-1">Số hiệp đấu (Câu hỏi)</label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full bg-[#090e1a] border border-gray-700 focus:border-neonCyan rounded-xl px-4 py-2.5 font-exo text-sm outline-none"
                >
                  <option value={5}>5 hiệp (Demo nhanh)</option>
                  <option value={10}>10 hiệp (Chuẩn lớp học)</option>
                  <option value={15}>15 hiệp (Đấu giải)</option>
                </select>
              </div>
              <div>
                <label className="block font-exo text-xs text-gray-400 uppercase mb-1">Thời gian trả lời</label>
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
      {/* SẢNH CHỜ 2 ĐỘI (PHE A vs PHE B) — KẾ THỪA TRỌN VẸN GIAO DIỆN BẠN A */}
      {/* =================================================================== */}
      {stage === 'lobby' && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-5">
          {/* Header Sảnh Chờ (Tên phòng, Mã PIN 6 số, QR LAN & Các nút điều khiển) */}
          <div className="bg-[#11192c] border border-slate-700/90 rounded-3xl p-5 md:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
            <div className="space-y-2 flex-1">
              <span className="text-[11px] font-orbitron text-emerald-300 uppercase tracking-widest">
                SẢNH CHỜ ĐẤU ĐỘI MẠNG LAN
              </span>
              <h3 className="font-orbitron font-black text-2xl md:text-3xl text-white">
                {roomTitle}
              </h3>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-xs font-exo text-emerald-200">
                  {canHostStart
                    ? '✅ Cả 2 phe đã đủ quân số — Sẵn sàng bắt đầu!'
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

            {/* Khối Mã PIN 6 số nổi bật + QR Code (trên Host) */}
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

          {/* Thanh tác vụ trong Sảnh chờ (Đổi biệt danh/avatar cho Player | Bắt đầu cho Host) */}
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
                  Bạn có thể tự do chuyển đổi giữa Phe A và Phe B trước khi Chủ phòng bắt đầu!
                </span>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-exo text-gray-400 mr-1">Hỗ trợ test thiếu người:</span>
                  <button
                    type="button"
                    onClick={() => handleAddBot('A')}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-exo font-bold text-rose-200"
                  >
                    + 🤖 Thêm máy Phe A
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBot('B')}
                    className="px-3 py-1.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/30 border border-blue-400/40 text-xs font-exo font-bold text-blue-200"
                  >
                    + 🤖 Thêm máy Phe B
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
                  ▶ BẮT ĐẦU TRẬN ĐẤU
                </button>
              </>
            )}
          </div>

          {/* Panel Đổi Biệt danh & Icon ngay trong Sảnh chờ (giống #profile-panel của bạn A) */}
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

          {/* HAI CỘT PHÂN ĐỘI: PHE A (VIỀN ĐỎ) & PHE B (VIỀN XANH) CHUẨN THIẾT KẾ CỦA BẠN A */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { key: 'A', title: 'Phe A', list: teamAPlayers, topBorder: 'border-t-[#ff6b6b]', accentText: 'text-[#ff6b6b]', btnCls: 'border-[#ff6b6b]/60 hover:bg-[#ff6b6b]/20 text-rose-200' },
              { key: 'B', title: 'Phe B', list: teamBPlayers, topBorder: 'border-t-[#5271ff]', accentText: 'text-[#7aa2ff]', btnCls: 'border-[#5271ff]/60 hover:bg-[#5271ff]/20 text-blue-200' }
            ].map((teamCol) => {
              const isMyCurrentTeam = role === 'player' && myTeam === teamCol.key;
              return (
                <article
                  key={teamCol.key}
                  className={`bg-[#11192c] rounded-3xl border border-slate-800 border-t-4 ${teamCol.topBorder} p-5 flex flex-col justify-between min-h-[270px] shadow-lg`}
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
                                title="Mời khỏi sảnh"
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
      {/* PHA 1: BÌNH CHỌN CHIẾN THẦN SINH VẬT ĐẠI DIỆN CHO TỪNG PHE */}
      {/* =================================================================== */}
      {(stage === 'creature_vote' || stage === 'creature_result') && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-5">
          <div className="bg-[#11192c] border border-neonCyan/40 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-orbitron text-neonCyan uppercase">
                {stage === 'creature_vote' ? '🦖 PHA 1: BÌNH CHỌN SINH VẬT ĐẠI DIỆN' : '⚔️ ĐÃ CHỐT CHIẾN THẦN 2 PHE!'}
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
                  <LanBattleArena3D creatureA={arenaCreatureA} creatureB={arenaCreatureB} />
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
      {/* PHA 2: ĐẤU TRÍ CÂU HỎI EVOLIFE (1.081 CÂU) ĐỂ TÍCH ĐIỂM & NẠP AP */}
      {/* =================================================================== */}
      {(stage === 'question' || stage === 'reveal') && qData && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-5">
          {role === 'host' ? (
            <>
              <div className="flex flex-wrap items-center justify-between bg-[#11192c] border border-neonCyan/35 rounded-2xl px-5 py-3 gap-3">
                <span className="font-orbitron font-bold text-sm text-neonCyan">
                  🧠 HIỆP {qData.questionIndex + 1} / {qData.totalQuestions} · ĐẤU TRÍ NẠP NĂNG LƯỢNG AP
                </span>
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
                      ⚡ Kết Quả Nạp AP Hiệp Này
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
            /* MÀN HÌNH ĐIỆN THOẠI HỌC SINH (SIÊU NHẸ ZERO-3D) */
            <div className="space-y-4">
              {stage === 'question' ? (
                <>
                  <div className="flex items-center justify-between bg-[#11192c] px-4 py-2.5 rounded-xl border border-slate-700">
                    <span className="font-orbitron text-xs text-gray-300">
                      Hiệp {qData.questionIndex + 1}/{qData.totalQuestions}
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
                      <h4 className="font-orbitron font-bold text-xl text-neonCyan">ĐÃ GHI NHẬN ĐÁP ÁN!</h4>
                      {myLockedMs !== null && (
                        <p className="font-exo text-sm text-gray-300">
                          Phản xạ trong <strong className="text-emerald-300">{(myLockedMs / 1000).toFixed(2)}s</strong>
                        </p>
                      )}
                      <p className="font-exo text-xs text-gray-400">Chờ chốt điểm để nạp AP cho Chiến thần của phe bạn...</p>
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
                      {myResult.isCorrect ? 'CHÍNH XÁC!' : 'CHƯA ĐÚNG RỒI!'}
                    </h3>
                    <p className="font-orbitron font-bold text-lg text-neonCyan">
                      +{myResult.pointsEarned} điểm cá nhân · Phe {myTeam} nhận{' '}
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
      {/* PHA 3: BẦU CHỌN KỸ NĂNG CÔNG / THỦ (CỦA BẠN A) & ĐẤU TRƯỜNG 3D JPB */}
      {/* =================================================================== */}
      {(stage === 'action_vote' || stage === 'battle_result') && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-4">
          <div className="bg-[#11192c] border border-amber-400/45 rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-orbitron font-bold text-xs md:text-sm text-amber-300 uppercase">
                {stage === 'action_vote'
                  ? '⚔️ PHA CHIẾN ĐẤU: BẦU CHỌN TUYỆT KỸ CÔNG / THỦ'
                  : '🔥 ĐẠI CHIẾN KHỦNG LONG 3D — KẾT QUẢ GIAO TRANH!'}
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
                  {stage === 'action_vote' ? 'Khóa chiêu ngay ⚡' : 'Hiệp tiếp theo ⏭'}
                </button>
              )}
            </div>
          </div>

          {/* MÀN HÌNH HOST: HIỂN THỊ ĐẤU TRƯỜNG 3D JURASSIC PARK BUILDER TRỰC TIẾP! */}
          {role === 'host' && (
            <>
              <Suspense fallback={<div className="h-80 rounded-2xl bg-slate-900 animate-pulse" />}>
                <LanBattleArena3D
                  creatureA={arenaCreatureA}
                  creatureB={arenaCreatureB}
                  battleResult={stage === 'battle_result' ? battleResult : null}
                />
              </Suspense>

              {stage === 'battle_result' && battleResult && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in-up">
                  {[
                    { key: 'A', data: battleResult.teamA, title: '🔴 Phe A', border: 'border-[#ff6b6b]/60' },
                    { key: 'B', data: battleResult.teamB, title: '🔵 Phe B', border: 'border-[#5271ff]/60' }
                  ].map((side) => (
                    <div key={side.key} className={`bg-[#11192c] border ${side.border} rounded-2xl p-4 space-y-1.5`}>
                      <div className="flex items-center justify-between">
                        <span className="font-orbitron font-bold text-sm text-white">
                          {side.title}: {side.data?.skill?.tenSkill}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-800 font-orbitron text-xs text-amber-300">
                          -{side.data?.skill?.apCost || 0} AP
                        </span>
                      </div>
                      <p className="font-exo text-xs text-gray-300">
                        Nhận sát thương: <strong className="text-rose-400">-{side.data?.damageTaken || 0} HP</strong> ·{' '}
                        Chặn được: <strong className="text-cyan-300">{side.data?.blocked || 0}</strong> ·{' '}
                        Hồi phục: <strong className="text-emerald-300">+{side.data?.healed || 0} HP</strong>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* MÀN HÌNH ĐIỆN THOẠI NGƯỜI CHƠI: 2 CỘT CÔNG / THỦ CHUẨN BẠN A */}
          {role === 'player' && stage === 'action_vote' && battleVoteInit && (
            <div className="space-y-4">
              <div className="bg-[#11192c] border border-slate-700 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs font-exo">
                <span>
                  Chiến thần phe bạn: <strong>{battleVoteInit.creature?.bieuTuong} {battleVoteInit.creature?.tenDaiDien}</strong>
                </span>
                <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 font-orbitron font-bold">
                  Năng lượng Phe {myTeam}: ⚡ {skillVoteProg.ap} AP
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { type: 'ATTACK', label: '⚔ Cột Kỹ Năng Tấn Công', border: 'border-rose-500/40' },
                  { type: 'DEFEND', label: '🛡 Cột Kỹ Năng Phòng Thủ', border: 'border-blue-500/40' }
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
                                    SPECIAL JPB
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

                            {/* Chips thông số giống giao diện của bạn A */}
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

                            {/* Thanh tiến độ phiếu bầu của đồng đội */}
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
            </div>
          )}

          {/* MÀN HÌNH ĐIỆN THOẠI KHI CHIẾU KẾT QUẢ ĐÁNH NHAU */}
          {role === 'player' && stage === 'battle_result' && battleResult && (
            <div className="max-w-lg mx-auto bg-[#11192c] border-2 border-amber-400/60 rounded-2xl p-6 text-center space-y-3 animate-fade-in-up">
              <div className="text-4xl">🦖⚔️🦏</div>
              <h4 className="font-orbitron font-black text-xl text-amber-300">
                KẾT QUẢ GIAO TRANH HIỆP {battleResult.roundNumber}
              </h4>
              <p className="font-exo text-sm text-white">
                🔴 Phe A dùng <strong>{battleResult.teamA?.skill?.tenSkill}</strong> (Còn <strong>{battleResult.teamA?.hp} HP</strong>)
              </p>
              <p className="font-exo text-sm text-white">
                🔵 Phe B dùng <strong>{battleResult.teamB?.skill?.tenSkill}</strong> (Còn <strong>{battleResult.teamB?.hp} HP</strong>)
              </p>
              <p className="text-xs font-exo text-neonCyan">
                Hãy nhìn lên màn hình chính để xem hoạt ảnh Tuyệt kỹ 3D!
              </p>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* MÀN KẾT THÚC TRẬN ĐẤU (THẮNG KO / ĐIỂM / XỬ THẮNG BỎ CUỘC FORFEIT!) */}
      {/* =================================================================== */}
      {stage === 'finished' && finishSummary && (
        <div className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6 space-y-5 animate-fade-in-up">
          {/* Nếu là Host -> Hiển thị Hoạt ảnh Ăn Mừng Chiến Thắng 3D kiểu Jurassic Park Builder! */}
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
                heightClass="h-[260px] md:h-[310px]"
              />
            </Suspense>
          )}

          {/* Hộp thông báo Chiến thắng / Xử thắng do đối phương bỏ cuộc giữa chừng */}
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
                : '🏆 KẾT QUẢ CHUNG CUỘC ĐẤU TRƯỜNG 2 ĐỘI'}
            </div>

            <h3 className="font-orbitron font-black text-2xl md:text-4xl text-white">
              {finishSummary.winnerTeam
                ? `🎉 PHE ${finishSummary.winnerTeam} GIÀNH CHIẾN THẮNG!`
                : finishSummary.aborted
                ? '⚠️ TRẬN ĐẤU ĐÃ DỪNG'
                : '🤝 HAI PHE HÒA KỊCH TÍNH!'}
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
                  ? '🌟 CHÚC MỪNG ĐỘI CỦA BẠN ĐÃ CHIẾN THẮNG!'
                  : '💪 ĐỘI BẠN ĐÃ CHIẾN ĐẤU HẾT MÌNH!'}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 text-left">
              {[
                { key: 'A', data: finishSummary.teamA, border: 'border-[#ff6b6b]' },
                { key: 'B', data: finishSummary.teamB, border: 'border-[#5271ff]' }
              ].map((t) => (
                <div key={t.key} className={`p-4 rounded-2xl bg-[#090e1a] border-l-4 ${t.border} flex items-center justify-between`}>
                  <div>
                    <p className="font-orbitron font-bold text-base text-white">
                      {t.key === 'A' ? '🔴 Phe A' : '🔵 Phe B'} · {t.data?.creatureIcon} {t.data?.creatureName}
                    </p>
                    <p className="font-exo text-xs text-gray-400">
                      Tổng điểm câu hỏi: <strong className="text-neonCyan">{t.data?.score ?? 0}</strong>
                    </p>
                  </div>
                  <div className="font-orbitron font-black text-xl text-emerald-300">
                    {t.data?.hp ?? 0} HP
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bảng Vinh Danh Cá Nhân Xuất Sắc */}
          {finishSummary.leaderboard?.length > 0 && (
            <div className="bg-[#11192c] border border-slate-800 rounded-2xl p-5 space-y-2.5">
              <h4 className="font-orbitron font-bold text-sm text-neonCyan uppercase">
                🏅 Bảng Xếp Hạng Cá Nhân Toàn Phòng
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
              {role === 'host' ? '🔄 TẠO PHÒNG MỚI' : '🏠 VỀ MÀN HÌNH NHẬP PIN'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LanKahootModal;
