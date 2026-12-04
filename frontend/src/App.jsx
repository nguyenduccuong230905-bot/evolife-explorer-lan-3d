// ============================================================================
// App.jsx — Component gốc (Root Component) của ứng dụng EvoLife Explorer
// Quản lý trạng thái toàn cục (State), xác thực JWT, đồng bộ tiến trình với
// Backend và điều phối hiển thị giữa Địa cầu 3D, Môi trường Đảo 3D, ERD và Modal.
// ============================================================================

import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import GlobeComponent from './components/GlobeComponent';
import GroundEnvironment from './components/GroundEnvironment';
import LoginRegisterScreen from './components/LoginRegisterScreen';
import ERDPage from './components/ERDPage';
import QuizModal from './components/QuizModal';
import StoreModal from './components/StoreModal';
import InventoryModal from './components/InventoryModal';
import AdminDashboard from './components/AdminDashboard';
import LanKahootModal from './components/LanKahootModal';
import PlanetMiniMap from './components/PlanetMiniMap';
import { creaturesData } from './data/creatures.js';
import { CELESTIAL_BODIES } from './data/celestialBodies.js';
import { API_BASE } from './config/api';

const API_USER_URL = `${API_BASE}/api/user`;

function App() {
  // --- 1. State điều hướng & hiển thị ---
  const [currentPeriod, setCurrentPeriod] = useState('Cambrian');
  const [selectedPlanetId, setSelectedPlanetId] = useState('earth');
  const [viewMode, setViewMode] = useState('globe'); // 'globe' | 'ground' | 'erd'
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [searchedCreature, setSearchedCreature] = useState(null);
  const [creatureScales, setCreatureScales] = useState({});

  // --- 2. State điều khiển các cửa sổ Popup (Modal) ---
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [isStoreOpen, setIsStoreOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isLanKahootOpen, setIsLanKahootOpen] = useState(false);
  const [quizCreature, setQuizCreature] = useState(null);

  // Phát hiện học sinh quét mã QR mạng LAN (?pin=123456) -> Vào thẳng Tay cầm siêu nhẹ Zero-3D!
  const [quickJoinPin, setQuickJoinPin] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('pin') || '';
    }
    return '';
  });
  const [guestLanMode, setGuestLanMode] = useState(() => Boolean(quickJoinPin));

  // --- 3. State dữ liệu người chơi (Đồng bộ với MySQL qua Backend) ---
  const [quizPoints, setQuizPointsState] = useState(0);
  const [unlockedVips, setUnlockedVipsState] = useState([]);

  // Hàm dùng chung để gửi tiến trình mới lên Backend lưu vào MySQL
  const syncProgressToServer = async (payload) => {
    if (!isAuthenticated) return;
    try {
      const token = localStorage.getItem('evolife_token');
      await fetch(`${API_USER_URL}/save-progress`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      console.error('Lỗi đồng bộ tiến trình:', e);
    }
  };

  // Cập nhật điểm Quiz (State + localStorage + Server)
  const setQuizPoints = (newPoints) => {
    const value = typeof newPoints === 'function' ? newPoints(quizPoints) : newPoints;
    setQuizPointsState(value);
    localStorage.setItem('evolife_quiz_points', value.toString());
    syncProgressToServer({ quiz_points: value });
  };

  // Cập nhật danh sách sinh vật VIP đã mở khóa (State + localStorage + Server)
  const setUnlockedVips = (newVips) => {
    const value = typeof newVips === 'function' ? newVips(unlockedVips) : newVips;
    setUnlockedVipsState(value);
    localStorage.setItem('evolife_unlocked_vips', JSON.stringify(value));
    syncProgressToServer({ unlocked_vips: value });
  };

  // --- 4. Xử lý tìm kiếm & chọn sinh vật ---
  const handleCreatureSearch = (period, creatureId) => {
    let correctPeriod = period;
    for (const group of creaturesData) {
      if (group.creatures.find(c => c.id === creatureId)) {
        correctPeriod = group.period;
        break;
      }
    }
    setCurrentPeriod(correctPeriod);
    if (correctPeriod === 'Cosmos') {
      const matchedBody = CELESTIAL_BODIES.find((b) => b.entityId === creatureId);
      if (matchedBody) setSelectedPlanetId(matchedBody.id);
    } else {
      setSelectedPlanetId('earth');
    }
    setViewMode('ground');
    setSearchedCreature({ period: correctPeriod, id: creatureId, _ts: Date.now() });
  };

  // Chuyển nhanh qua các Hành tinh / Thiên thể từ Mini-Map cuối góc phải màn hình
  const handleSelectPlanetFromMiniMap = (body) => {
    setSelectedPlanetId(body.id);
    if (body.id === 'earth') {
      const nextP = currentPeriod === 'Cosmos' ? 'Cretaceous' : currentPeriod;
      setCurrentPeriod(nextP);
      setViewMode('globe');
    } else {
      setCurrentPeriod('Cosmos');
      if (viewMode === 'ground' && body.entityId) {
        setSearchedCreature({ period: 'Cosmos', id: body.entityId, _ts: Date.now() });
      } else {
        setViewMode('globe');
      }
    }
  };

  // --- 5. Kiểm tra Token và tải dữ liệu người dùng khi mở ứng dụng ---
  useEffect(() => {
    const loadProgress = async (token) => {
      try {
        const res = await fetch(`${API_USER_URL}/progress`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const points = data.quiz_points || 0;
          const vips = data.unlocked_vips || [];

          setQuizPointsState(points);
          setUnlockedVipsState(vips);
          localStorage.setItem('evolife_quiz_points', points.toString());
          localStorage.setItem('evolife_unlocked_vips', JSON.stringify(vips));
        }
      } catch (e) {
        console.error('Lỗi khi tải tiến trình từ server:', e);
      } finally {
        setIsCheckingAuth(false);
      }
    };

    const token = localStorage.getItem('evolife_token');
    if (token) {
      setIsAuthenticated(true);
      loadProgress(token);
    } else {
      setIsCheckingAuth(false);
    }
  }, [isAuthenticated]);

  // --- 6. Đăng xuất ---
  const handleLogout = () => {
    localStorage.removeItem('evolife_token');
    localStorage.removeItem('evolife_user');
    setIsAuthenticated(false);
  };

  // Kiểm tra quyền Admin từ thông tin user đã lưu
  const currentUser = (() => {
    try {
      const raw = localStorage.getItem('evolife_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  // --- 7. Render chế độ Tay cầm Học sinh Siêu Nhẹ (Zero-3D) nếu quét QR LAN ---
  if (guestLanMode) {
    return (
      <LanKahootModal
        isOpen={true}
        standalonePlayerMode={true}
        initialPin={quickJoinPin}
        onClose={() => {
          setGuestLanMode(false);
          setQuickJoinPin('');
          if (typeof window !== 'undefined' && window.location.search) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        }}
      />
    );
  }

  // --- 8. Render theo trạng thái xác thực ---
  if (isCheckingAuth) {
    return (
      <div className="w-full h-screen bg-sciDark flex flex-col items-center justify-center gap-4 text-neonCyan font-orbitron">
        <div className="relative w-16 h-16 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-neonCyan/20"></div>
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-neonCyan border-r-neonPurple animate-spin"></div>
        </div>
        <p className="text-lg tracking-widest uppercase animate-pulse">Đang đồng bộ dữ liệu máy chủ EvoLife...</p>
        <p className="text-xs text-gray-400 font-exo">Đang nạp cấu hình 3D & Ngân hàng 1.081+ câu hỏi...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="relative w-full h-screen">
        <LoginRegisterScreen onAuthSuccess={() => setIsAuthenticated(true)} />
        <button
          onClick={() => setGuestLanMode(true)}
          className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-2xl bg-gradient-to-r from-neonPurple to-cyan-500 text-white font-orbitron text-xs font-bold shadow-[0_0_25px_rgba(167,139,250,0.5)] hover:scale-105 transition-all"
        >
          📱 VÀO NHANH PHÒNG KAHOOT LAN (NHẬP PIN)
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-sciDark overflow-hidden select-none">
      {/* Nền sao vũ trụ */}
      <div className="stars-bg"></div>

      {/* Thanh điều hướng trên cùng */}
      <Header
        isZoomedIn={viewMode === 'ground'}
        onLogout={handleLogout}
        currentPeriod={currentPeriod}
        onPeriodChange={setCurrentPeriod}
        onCreatureSearch={handleCreatureSearch}
        onOpenERD={() => setViewMode('erd')}
        onBackToGlobe={() => setViewMode('globe')}
        onOpenQuiz={() => { setQuizCreature(null); setIsQuizOpen(true); }}
        onOpenLanKahoot={() => setIsLanKahootOpen(true)}
        onOpenStore={() => setIsStoreOpen(true)}
        onOpenInventory={() => setIsInventoryOpen(true)}
        quizPoints={quizPoints}
      />

      {/* Modal Đấu trường Kahoot Mạng LAN (TCP/WebSocket) */}
      <LanKahootModal
        isOpen={isLanKahootOpen}
        onClose={() => setIsLanKahootOpen(false)}
        defaultNickname={currentUser?.username || ''}
      />

      {/* Modal Trắc nghiệm (Quiz) */}
      <QuizModal
        isOpen={isQuizOpen}
        onClose={() => { setIsQuizOpen(false); setQuizCreature(null); }}
        quizPoints={quizPoints}
        setQuizPoints={setQuizPoints}
        quizCreature={quizCreature}
        unlockedVips={unlockedVips}
      />

      {/* Modal Cửa hàng Tiến hóa (Store) */}
      <StoreModal
        isOpen={isStoreOpen}
        onClose={() => setIsStoreOpen(false)}
        quizPoints={quizPoints}
        setQuizPoints={setQuizPoints}
        unlockedVips={unlockedVips}
        setUnlockedVips={setUnlockedVips}
      />

      {/* Modal Túi đồ / Bộ sưu tập VIP (Inventory) */}
      <InventoryModal
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
        unlockedVips={unlockedVips}
        onSelectCreature={(period, id) => {
          setIsInventoryOpen(false);
          handleCreatureSearch(period, id);
        }}
      />

      {/* Lớp phủ hiệu ứng tối góc (Vignette) */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(10,10,31,0.85)_100%)] z-0 pointer-events-none"></div>

      {/* Vùng hiển thị chính theo viewMode */}
      {viewMode === 'erd' ? (
        <ERDPage onBack={() => setViewMode('globe')} />
      ) : viewMode === 'globe' ? (
        <div className="animate-fade-in-rapid w-full h-full">
          <GlobeComponent
            currentPeriod={currentPeriod}
            selectedPlanetId={selectedPlanetId}
            onDeepZoom={() => setViewMode('ground')}
            onCreatureClick={(creature) => handleCreatureSearch(creature._period || currentPeriod, creature.id)}
            unlockedVips={unlockedVips}
          />
        </div>
      ) : (
        <GroundEnvironment
          currentPeriod={currentPeriod}
          onBackToGlobe={() => setViewMode('globe')}
          searchedCreature={searchedCreature}
          targetSizeOverride={searchedCreature ? creatureScales[searchedCreature.id] : null}
          creatureScales={creatureScales}
          setCreatureScales={setCreatureScales}
          unlockedVips={unlockedVips}
          onStartQuiz={(creature) => { setQuizCreature(creature); setIsQuizOpen(true); }}
        />
      )}

      {/* Mini-Map Radar Vũ Trụ ở cuối góc phải màn hình để chuyển nhanh giữa 13 Hành tinh */}
      {viewMode !== 'erd' && (
        <PlanetMiniMap
          selectedPlanetId={selectedPlanetId}
          onSelectPlanet={handleSelectPlanetFromMiniMap}
          viewMode={viewMode}
        />
      )}

      {/* Nút mở Admin Dashboard (Chỉ hiển thị cho tài khoản Admin) */}
      {currentUser?.role === 'admin' && (
        <button
          onClick={() => setIsAdminOpen(true)}
          className="fixed bottom-4 left-4 z-50 px-4 py-2 rounded-xl bg-gradient-to-r from-yellow-600 to-amber-500 text-black font-orbitron text-xs font-bold shadow-[0_0_20px_rgba(234,179,8,0.4)] hover:shadow-[0_0_30px_rgba(234,179,8,0.6)] hover:scale-105 transition-all duration-200 border border-yellow-400/50"
        >
          👑 Admin Dashboard
        </button>
      )}

      {/* Modal Admin Dashboard */}
      {isAdminOpen && <AdminDashboard onClose={() => setIsAdminOpen(false)} />}
    </div>
  );
}

export default App;
