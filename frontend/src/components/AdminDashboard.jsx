// ======================================================================
// AdminDashboard.jsx — Trang quản trị hệ thống (Admin Panel)
// Cho phép admin xem thống kê, quản lý người dùng, và xem câu hỏi quiz.
// Giao diện sử dụng tab để chuyển đổi giữa các phần: Tổng Quan, Người Dùng, Câu Hỏi.
// ======================================================================

// === IMPORT THƯ VIỆN ===
// React: thư viện gốc xây dựng giao diện
// useState: hook tạo state cục bộ cho component (dữ liệu thay đổi → re-render)
// useEffect: hook chạy side-effect khi component mount hoặc khi dependency thay đổi
// useCallback: hook ghi nhớ (memoize) hàm để tránh tạo lại hàm mỗi lần render → tối ưu hiệu suất
import React, { useState, useEffect, useCallback } from 'react';
import { API_BASE } from '../config/api';
import { creaturesData } from '../data/creatures';
import AdminAiPanel from './AdminAiPanel'; // Tab AI boss (P5)

const ALL_SYSTEM_ENTITIES = creaturesData.flatMap((group) => group.creatures || []);
const TOTAL_SYSTEM_ENTITIES = ALL_SYSTEM_ENTITIES.length;
const TOTAL_VIP_ENTITIES = ALL_SYSTEM_ENTITIES.filter((c) => Boolean(c.isVip)).length;
const TOTAL_GEOLOGICAL_ERAS = creaturesData.filter((group) => group.period !== 'Cosmos').length;

// === HẰNG SỐ CẤU HÌNH ===
// API: URL gốc của tất cả endpoint admin trên backend (tự động nhận IP mạng LAN)
const API = `${API_BASE}/api/admin`;

// === COMPONENT CHÍNH: AdminDashboard ===
// Props:
//   - onClose: hàm callback được gọi khi admin muốn đóng dashboard (quay về trang chính)
const AdminDashboard = ({ onClose }) => {

  // === KHAI BÁO STATE VỚI useState ===
  // stats: lưu dữ liệu thống kê tổng quan (số user, số câu hỏi, tổng điểm...), ban đầu null vì chưa tải
  const [stats, setStats] = useState(null);

  // users: mảng chứa danh sách tất cả người dùng trong hệ thống
  const [users, setUsers] = useState([]);

  // quizStats: mảng chứa thống kê câu hỏi theo từng danh mục (category)
  const [quizStats, setQuizStats] = useState([]);

  // activeTab: tab đang được hiển thị, mặc định là 'overview' (tổng quan)
  const [activeTab, setActiveTab] = useState('overview');

  // loading: trạng thái đang tải dữ liệu, dùng để hiện loading spinner
  const [loading, setLoading] = useState(true);

  // editingPoints: lưu userId đang được chỉnh sửa điểm, null = không đang sửa
  const [editingPoints, setEditingPoints] = useState(null);

  // pointsInput: giá trị input điểm mà admin đang nhập vào ô chỉnh sửa
  const [pointsInput, setPointsInput] = useState('');

  // toast: thông báo ngắn hiện góc trên phải (kiểu snackbar), chứa { msg, type }
  const [toast, setToast] = useState(null);

  // === LẤY TOKEN XÁC THỰC ===
  // Lấy JWT token từ localStorage — token này được lưu khi đăng nhập thành công
  // JWT (JSON Web Token) = chuỗi mã hóa chứa thông tin user + thời hạn, dùng để xác thực API
  const token = localStorage.getItem('evolife_token');

  // Tạo object headers chung cho mọi request API
  // Authorization: Bearer <token> → gửi token JWT để backend xác minh quyền admin
  // Content-Type: application/json → cho backend biết body request là JSON
  const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };

  // === HÀM HIỂN THỊ TOAST ===
  // Hiện thông báo tạm thời (3 giây) ở góc trên phải màn hình
  // msg: nội dung thông báo, type: 'success' (xanh lá) hoặc 'error' (đỏ)
  const showToast = (msg, type = 'success') => {
    // Cập nhật state toast → React render thông báo
    setToast({ msg, type });
    // Sau 3 giây (3000ms), tự động ẩn toast bằng cách đặt về null
    setTimeout(() => setToast(null), 3000);
  };

  // === HÀM TẢI TẤT CẢ DỮ LIỆU TỪ BACKEND ===
  // useCallback: ghi nhớ hàm này, chỉ tạo lại khi dependency thay đổi (ở đây [] = không bao giờ)
  // Điều này tránh tạo hàm mới mỗi lần render → useEffect không bị trigger lại vô ích
  const fetchAll = useCallback(async () => {
    // Bật trạng thái loading trước khi gọi API
    setLoading(true);
    try {
      // Promise.all: gọi 3 API song song (đồng thời) để tối ưu tốc độ thay vì gọi tuần tự
      // - /stats: lấy thống kê tổng quan (số user, câu hỏi, tổng điểm)
      // - /users: lấy danh sách tất cả user
      // - /quiz-stats: lấy phân bổ câu hỏi theo danh mục
      const [statsRes, usersRes, quizRes] = await Promise.all([
        fetch(`${API}/stats`, { headers }),    // GET /api/admin/stats
        fetch(`${API}/users`, { headers }),    // GET /api/admin/users
        fetch(`${API}/quiz-stats`, { headers }) // GET /api/admin/quiz-stats
      ]);

      // Kiểm tra lỗi xác thực (401/403)
      if (statsRes.status === 401 || statsRes.status === 403 || usersRes.status === 401) {
        showToast('Phiên đăng nhập hết hạn hoặc không có quyền', 'error');
        setLoading(false);
        return;
      }

      // Chỉ cập nhật state nếu response OK (HTTP 200)
      // await res.json() → parse response body từ JSON thành JavaScript object
      if (statsRes.ok) setStats(await statsRes.json());
      if (usersRes.ok) {
        const data = await usersRes.json();
        setUsers(data);
      } else {
        showToast('Lỗi tải danh sách người dùng', 'error');
      }
      if (quizRes.ok) setQuizStats(await quizRes.json());
    } catch (e) {
      // Bắt lỗi mạng (server không phản hồi, lỗi CORS, v.v.)
      console.error('Admin fetch error:', e);
      showToast('Lỗi kết nối máy chủ', 'error');
    }
    // Tắt trạng thái loading sau khi hoàn tất (dù thành công hay thất bại)
    setLoading(false);
  }, []); // [] = dependency rỗng, hàm chỉ được tạo 1 lần duy nhất

  // === EFFECT: TẢI DỮ LIỆU KHI COMPONENT MOUNT ===
  // useEffect với dependency [fetchAll] → chạy fetchAll() khi component được render lần đầu
  // Vì fetchAll được useCallback bọc với [] → nó chỉ chạy 1 lần khi mount
  useEffect(() => { fetchAll(); }, [fetchAll]);

  // === HÀM CẬP NHẬT ĐIỂM NGƯỜI DÙNG ===
  // userId: ID của user cần cập nhật điểm
  const handleUpdatePoints = async (userId) => {
    try {
      // Gửi request PUT /api/admin/users/:userId/points
      // body chứa số điểm mới (parse từ string sang integer, mặc định 0 nếu NaN)
      const res = await fetch(`${API}/users/${userId}/points`, {
        method: 'PUT', headers,
        body: JSON.stringify({ points: parseInt(pointsInput) || 0 })
      });
      if (res.ok) {
        // Thành công → hiện toast, thoát chế độ chỉnh sửa, tải lại dữ liệu
        showToast('Cập nhật điểm thành công!');
        setEditingPoints(null); // Đóng ô input chỉnh sửa
        fetchAll(); // Tải lại toàn bộ dữ liệu để cập nhật giao diện
      }
    } catch (e) { showToast('Lỗi cập nhật', 'error'); } // Hiện thông báo lỗi nếu request thất bại
  };

  // === HÀM CHUYỂN ĐỔI ROLE (QUYỀN) CỦA NGƯỜI DÙNG ===
  // userId: ID user cần đổi role
  // currentRole: role hiện tại ('admin' hoặc 'user')
  const handleToggleRole = async (userId, currentRole) => {
    // Đảo ngược role: admin → user, user → admin
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      // Gửi request PUT /api/admin/users/:userId/role với role mới
      const res = await fetch(`${API}/users/${userId}/role`, {
        method: 'PUT', headers,
        body: JSON.stringify({ role: newRole })
      });
      if (res.ok) {
        // Thành công → hiện toast với role mới, tải lại dữ liệu
        showToast(`Đã đổi role thành ${newRole}`);
        fetchAll();
      }
    } catch (e) { showToast('Lỗi cập nhật role', 'error'); }
  };

  // === HÀM XÓA NGƯỜI DÙNG ===
  // userId: ID user cần xóa, username: tên hiển thị để xác nhận
  const handleDeleteUser = async (userId, username) => {
    // confirm(): hiện hộp thoại xác nhận trước khi xóa (hành động không thể hoàn tác)
    if (!confirm(`Xóa user "${username}"? Hành động này không thể hoàn tác!`)) return;
    try {
      // Gửi request DELETE /api/admin/users/:userId
      const res = await fetch(`${API}/users/${userId}`, { method: 'DELETE', headers });
      // Parse response để lấy message (có thể là thông báo lỗi từ backend)
      const data = await res.json();
      if (res.ok) {
        showToast('Đã xóa user');
        fetchAll(); // Tải lại danh sách user sau khi xóa
      } else {
        // Backend trả về lỗi (VD: không thể xóa admin chính)
        showToast(data.message, 'error');
      }
    } catch (e) { showToast('Lỗi xóa user', 'error'); }
  };

  // === ĐỊNH NGHĨA CÁC TAB ĐIỀU HƯỚNG ===
  // Mảng chứa thông tin 3 tab sidebar: id dùng để so sánh, label hiển thị, icon (emoji)
  const tabs = [
    { id: 'overview', label: '📊 Tổng Quan', icon: '📊' },   // Tab tổng quan thống kê
    { id: 'users', label: '👥 Người Dùng', icon: '👥' },      // Tab quản lý người dùng
    { id: 'quizzes', label: '📝 Câu Hỏi', icon: '📝' },      // Tab thống kê câu hỏi quiz
    { id: 'ai', label: '🤖 AI Boss', icon: '🤖' },           // Tab AI boss: tự luyện, bảng Q, đoán đúng (P5)
  ];

  // === GIAO DIỆN JSX ===
  return (
    // Container toàn màn hình, fixed position, z-index cực cao để đè lên mọi thứ
    <div className="fixed inset-0 z-[9999] flex">

      {/* === OVERLAY NỀN MỜ === */}
      {/* Lớp phủ đen mờ 70% + blur, click vào overlay → đóng dashboard */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* === CONTAINER CHÍNH CỦA DASHBOARD === */}
      {/* Bố cục flex ngang: sidebar trái + nội dung chính bên phải */}
      {/* max-w-[1400px]: giới hạn chiều rộng tối đa, mx-auto: căn giữa */}
      {/* border + shadow tạo hiệu ứng neon xanh đặc trưng sci-fi */}
      <div className="relative z-10 flex w-full h-full max-w-[1400px] mx-auto my-4 overflow-hidden rounded-2xl border border-cyan-500/30 shadow-[0_0_60px_rgba(0,255,255,0.15)]">

        {/* === SIDEBAR ĐIỀU HƯỚNG BÊN TRÁI === */}
        {/* Gradient nền tối, viền phải xanh cyan, bố cục cột dọc */}
        <div className="w-56 bg-gradient-to-b from-[#0a0a2e] to-[#0d1137] border-r border-cyan-500/20 flex flex-col">

          {/* Header sidebar: tên ứng dụng */}
          <div className="p-4 border-b border-cyan-500/20">
            {/* Tiêu đề "ADMIN" với font Orbitron (font sci-fi) */}
            <h2 className="text-cyan-400 font-orbitron text-sm font-bold tracking-wider">⚙️ ADMIN</h2>
            {/* Phụ đề nhỏ với font Exo */}
            <p className="text-gray-500 text-[10px] mt-1 font-exo">EvoLife Explorer</p>
          </div>

          {/* Navigation: danh sách các tab */}
          <nav className="flex-1 p-2 space-y-1">
            {/* Lặp qua mảng tabs để render từng nút tab */}
            {tabs.map(tab => (
              <button
                key={tab.id} // key giúp React phân biệt các phần tử trong danh sách
                onClick={() => setActiveTab(tab.id)} // Click → đổi tab active
                // className thay đổi theo trạng thái: tab đang active có nền sáng hơn + viền
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-exo font-semibold transition-all duration-200
                  ${activeTab === tab.id
                    ? 'bg-cyan-500/20 text-cyan-300 shadow-[inset_0_0_20px_rgba(0,255,255,0.1)] border border-cyan-500/30' // Style khi active
                    : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`} // Style khi inactive
              >
                {tab.label} {/* Hiển thị nhãn tab (VD: "📊 Tổng Quan") */}
              </button>
            ))}
          </nav>

          {/* Nút đóng dashboard ở cuối sidebar */}
          <div className="p-3 border-t border-cyan-500/20">
            <button
              onClick={onClose} // Gọi callback onClose để đóng dashboard
              className="w-full py-2 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 text-sm font-bold hover:bg-red-500/30 transition-all"
            >
              ✕ Đóng
            </button>
          </div>
        </div>

        {/* === VÙNG NỘI DUNG CHÍNH BÊN PHẢI === */}
        {/* flex-1: chiếm hết không gian còn lại, overflow-y-auto: cuộn dọc khi nội dung dài */}
        <div className="flex-1 bg-gradient-to-br from-[#080820] to-[#0a0a2e] overflow-y-auto p-6">

          {/* === THÔNG BÁO TOAST === */}
          {/* Chỉ hiển thị khi state toast không null (có thông báo) */}
          {toast && (
            // Toast cố định góc trên phải, màu đỏ nếu error, xanh lá nếu success
            <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl text-sm font-bold shadow-2xl animate-fade-in-rapid
              ${toast.type === 'error' ? 'bg-red-500/90 text-white' : 'bg-emerald-500/90 text-white'}`}>
              {toast.msg} {/* Nội dung thông báo */}
            </div>
          )}

          {/* === HIỂN THỊ LOADING HOẶC NỘI DUNG === */}
          {loading ? (
            // Đang tải: hiện animation nhấp nháy (animate-pulse)
            <div className="flex items-center justify-center h-full">
              <div className="text-cyan-400 font-orbitron text-lg animate-pulse">Đang tải dữ liệu...</div>
            </div>
          ) : (
            // Đã tải xong: hiển thị nội dung theo tab đang active
            // Fragment <></> cho phép trả về nhiều phần tử con mà không tạo thêm DOM node
            <>
              {/* ============================================= */}
              {/* === TAB: TỔNG QUAN HỆ THỐNG (OVERVIEW) === */}
              {/* ============================================= */}
              {/* Chỉ render khi activeTab === 'overview' VÀ stats đã có dữ liệu */}
              {activeTab === 'overview' && stats && (
                <div className="space-y-6">
                  {/* Tiêu đề với gradient text (cyan → purple) */}
                  <h1 className="text-2xl font-orbitron font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                    📊 Tổng Quan Hệ Thống
                  </h1>

                  {/* === BẢNG THỐNG KÊ 4 Ô (Stats Cards) === */}
                  {/* Grid 2 cột (mobile) hoặc 4 cột (desktop) */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Mảng 4 card thống kê, mỗi card có label, value, icon, color, glow */}
                    {[
                      { label: 'Người dùng', value: stats.totalUsers, icon: '👥', color: 'cyan', glow: 'rgba(0,255,255,0.3)' },
                      { label: 'Câu hỏi Quiz', value: stats.totalQuestions, icon: '📝', color: 'purple', glow: 'rgba(168,85,247,0.3)' },
                      { label: 'Tổng điểm hệ thống', value: stats.totalPoints?.toLocaleString(), icon: '⭐', color: 'yellow', glow: 'rgba(234,179,8,0.3)' },
                      { label: 'Đáp án', value: stats.totalOptions, icon: '✅', color: 'emerald', glow: 'rgba(16,185,129,0.3)' },
                    ].map((card, i) => (
                      <div
                        key={i}
                        // Mỗi card có viền + nền gradient khác nhau theo color
                        className={`relative overflow-hidden rounded-xl border border-${card.color}-500/30 bg-gradient-to-br from-${card.color}-500/10 to-transparent p-5`}
                        // boxShadow inline: tạo hiệu ứng phát sáng (glow) xung quanh card
                        style={{ boxShadow: `0 0 30px ${card.glow}` }}
                      >
                        {/* Icon lớn mờ ở góc trên phải (trang trí) */}
                        <div className="absolute top-2 right-3 text-3xl opacity-30">{card.icon}</div>
                        {/* Label nhỏ phía trên (VD: "Người dùng") */}
                        <p className="text-gray-400 text-xs font-exo uppercase tracking-wider">{card.label}</p>
                        {/* Giá trị lớn đậm phía dưới (VD: "150") */}
                        <p className={`text-3xl font-orbitron font-bold mt-2 text-${card.color}-400`}>{card.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* === THÔNG TIN NHANH (Quick Info) === */}
                  {/* Grid 2 cột: sinh vật + hệ thống chiến đấu */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                    {/* Card thông tin sinh vật */}
                    <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-5">
                      <h3 className="text-purple-400 font-orbitron text-sm font-bold mb-3">🦕 Sinh vật trong hệ thống</h3>
                      {/* Grid 3 cột con */}
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        {/* Số lượng thực thể, VIP và kỷ nguyên đếm trực tiếp từ dữ liệu hệ thống */}
                        {[
                          { label: 'Tổng thực thể', val: TOTAL_SYSTEM_ENTITIES },
                          { label: 'Sinh vật VIP', val: TOTAL_VIP_ENTITIES },
                          { label: 'Kỷ nguyên', val: TOTAL_GEOLOGICAL_ERAS },
                        ].map((item, i) => (
                          <div key={i} className="bg-black/40 rounded-lg p-3 text-center">
                            <p className="text-gray-500">{item.label}</p>
                            <p className="text-purple-300 font-bold text-lg mt-1">{item.val}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Card thông tin hệ thống Trắc nghiệm & Cửa hàng */}
                    <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-5">
                      <h3 className="text-yellow-400 font-orbitron text-sm font-bold mb-3">🎯 Trắc nghiệm & Cửa hàng VIP</h3>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        {[
                          { label: 'Chế độ Quiz', val: '5' },
                          { label: 'Mức độ khó', val: '3' },
                          { label: 'Vật phẩm VIP', val: TOTAL_VIP_ENTITIES },
                        ].map((item, i) => (
                          <div key={i} className="bg-black/40 rounded-lg p-3 text-center">
                            <p className="text-gray-500">{item.label}</p>
                            <p className="text-yellow-300 font-bold text-lg mt-1">{item.val}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================= */}
              {/* === TAB: QUẢN LÝ NGƯỜI DÙNG (USERS) ===       */}
              {/* ============================================= */}
              {activeTab === 'users' && (
                <div className="space-y-4">
                  {/* Header: tiêu đề + tổng số tài khoản */}
                  <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-orbitron font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                      👥 Quản Lý Người Dùng
                    </h1>
                    {/* Hiển thị tổng số tài khoản từ mảng users */}
                    <span className="text-gray-500 text-sm font-exo">{users.length} tài khoản</span>
                  </div>

                  {/* === BẢNG DANH SÁCH NGƯỜI DÙNG === */}
                  <div className="overflow-x-auto rounded-xl border border-cyan-500/20">
                    <table className="w-full text-sm">
                      {/* Tiêu đề bảng */}
                      <thead>
                        <tr className="bg-cyan-500/10 border-b border-cyan-500/20">
                          <th className="text-left p-3 text-cyan-400 font-orbitron text-xs">ID</th>
                          <th className="text-left p-3 text-cyan-400 font-orbitron text-xs">USERNAME</th>
                          <th className="text-left p-3 text-cyan-400 font-orbitron text-xs">EMAIL</th>
                          <th className="text-left p-3 text-cyan-400 font-orbitron text-xs">ROLE</th>
                          <th className="text-right p-3 text-cyan-400 font-orbitron text-xs">ĐIỂM</th>
                          <th className="text-center p-3 text-cyan-400 font-orbitron text-xs">VIP</th>
                          <th className="text-center p-3 text-cyan-400 font-orbitron text-xs">HÀNH ĐỘNG</th>
                        </tr>
                      </thead>
                      {/* Thân bảng: lặp qua mảng users */}
                      <tbody>
                        {users.map((user, idx) => (
                          // Mỗi hàng: viền dưới xám, hover sáng lên, hàng chẵn có nền tối hơn (zebra stripe)
                          <tr key={user.id} className={`border-b border-gray-800 hover:bg-white/5 transition-colors ${idx % 2 === 0 ? 'bg-black/20' : ''}`}>

                            {/* Cột ID: hiển thị dạng #1, #2, font mono cho đều chữ số */}
                            <td className="p-3 text-gray-500 font-mono">#{user.id}</td>

                            {/* Cột USERNAME: admin có icon vương miện 👑 + màu vàng */}
                            <td className="p-3">
                              <span className={`font-bold ${user.role === 'admin' ? 'text-yellow-400' : 'text-white'}`}>
                                {user.role === 'admin' && '👑 '}{user.username}
                              </span>
                            </td>

                            {/* Cột EMAIL */}
                            <td className="p-3 text-gray-400">{user.email}</td>

                            {/* Cột ROLE: badge tròn hiển thị quyền (admin = vàng, user = xám) */}
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase
                                ${user.role === 'admin' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-gray-700/50 text-gray-400 border border-gray-600'}`}>
                                {user.role}
                              </span>
                            </td>

                            {/* Cột ĐIỂM: có 2 trạng thái - đang sửa (input) hoặc hiển thị bình thường */}
                            <td className="p-3 text-right">
                              {/* Nếu đang chỉnh sửa điểm của user này → hiện input + nút xác nhận/hủy */}
                              {editingPoints === user.id ? (
                                <div className="flex items-center justify-end gap-1">
                                  {/* Ô input nhập điểm mới, autoFocus để tự động focus */}
                                  <input
                                    type="number"
                                    value={pointsInput}
                                    onChange={(e) => setPointsInput(e.target.value)} // Cập nhật state khi gõ
                                    className="w-24 bg-black/60 border border-cyan-500/40 rounded px-2 py-1 text-cyan-300 text-xs outline-none"
                                    autoFocus
                                  />
                                  {/* Nút xác nhận (✓) → gọi API cập nhật điểm */}
                                  <button onClick={() => handleUpdatePoints(user.id)} className="text-emerald-400 hover:text-emerald-300 text-xs font-bold">✓</button>
                                  {/* Nút hủy (✕) → thoát chế độ chỉnh sửa */}
                                  <button onClick={() => setEditingPoints(null)} className="text-red-400 hover:text-red-300 text-xs font-bold">✕</button>
                                </div>
                              ) : (
                                // Hiển thị bình thường: click vào điểm để bắt đầu chỉnh sửa
                                <span
                                  className="text-cyan-400 font-mono cursor-pointer hover:text-cyan-300 hover:underline"
                                  onClick={() => { setEditingPoints(user.id); setPointsInput(user.quiz_points?.toString() || '0'); }}
                                  title="Click để sửa điểm"
                                >
                                  {/* Admin chính hiển thị ∞ (vô hạn), user thường hiển thị điểm có dấu phẩy */}
                                  {user.username === 'admin' ? '∞' : (user.quiz_points || 0).toLocaleString()}
                                </span>
                              )}
                            </td>

                            {/* Cột VIP: số lượng sinh vật VIP mà user sở hữu */}
                            <td className="p-3 text-center">
                              <span className="text-purple-400 font-bold">{user.vipCount || 0}</span>
                            </td>

                            {/* Cột HÀNH ĐỘNG: nút thay đổi role + nút xóa user */}
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                {/* Nút đổi role: ⬆ nâng lên admin, ⬇ hạ xuống user */}
                                <button
                                  onClick={() => handleToggleRole(user.id, user.role)}
                                  className="px-2 py-1 rounded text-[10px] font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30 hover:bg-purple-500/30 transition-all"
                                  title={user.role === 'admin' ? 'Hạ xuống User' : 'Nâng lên Admin'}
                                >
                                  {user.role === 'admin' ? '⬇' : '⬆'}
                                </button>
                                {/* Nút xóa user: chỉ hiện cho user KHÔNG phải admin chính (tránh xóa nhầm) */}
                                {user.username !== 'admin' && (
                                  <button
                                    onClick={() => handleDeleteUser(user.id, user.username)}
                                    className="px-2 py-1 rounded text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition-all"
                                  >
                                    🗑
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ============================================= */}
              {/* === TAB: THỐNG KÊ CÂU HỎI QUIZ ===           */}
              {/* ============================================= */}
              {activeTab === 'quizzes' && (
                <div className="space-y-4">
                  <h1 className="text-2xl font-orbitron font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                    📝 Thống Kê Câu Hỏi
                  </h1>

                  {/* === BIỂU ĐỒ THANH NGANG PHÂN BỔ CÂU HỎI === */}
                  <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-5">
                    <h3 className="text-purple-400 font-orbitron text-sm font-bold mb-4">Phân bổ câu hỏi theo danh mục</h3>
                    <div className="space-y-2">
                      {/* Lặp qua từng danh mục quiz */}
                      {quizStats.map((cat, i) => {
                        // Tính phần trăm so với danh mục có nhiều câu hỏi nhất (max)
                        const maxCount = Math.max(...quizStats.map(c => c.count));
                        const pct = (cat.count / maxCount) * 100; // Tỷ lệ phần trăm để vẽ thanh
                        return (
                          <div key={i} className="flex items-center gap-3">
                            {/* Tên danh mục (cắt ngắn nếu quá dài) */}
                            <span className="text-gray-400 text-xs w-36 truncate font-exo" title={cat.category}>{cat.category}</span>
                            {/* Thanh tiến trình (progress bar) */}
                            <div className="flex-1 h-6 bg-black/40 rounded-full overflow-hidden relative">
                              {/* Thanh gradient tím → xanh, chiều rộng theo phần trăm */}
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-purple-600 to-cyan-500 transition-all duration-700"
                                style={{ width: `${pct}%` }}
                              />
                              {/* Text hiển thị số câu đè lên thanh */}
                              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white/80">
                                {cat.count} câu
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* === 2 CARD THỐNG KÊ TỔNG HỢP === */}
                  <div className="grid grid-cols-2 gap-4">
                    {/* Card tổng câu hỏi: dùng reduce() để cộng tất cả count trong quizStats */}
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">
                      <p className="text-gray-400 text-xs uppercase tracking-wider">Tổng câu hỏi</p>
                      <p className="text-4xl font-orbitron font-bold text-emerald-400 mt-2">
                        {quizStats.reduce((sum, c) => sum + c.count, 0)}
                      </p>
                    </div>
                    {/* Card tổng số danh mục: đếm bằng .length */}
                    <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">
                      <p className="text-gray-400 text-xs uppercase tracking-wider">Danh mục</p>
                      <p className="text-4xl font-orbitron font-bold text-cyan-400 mt-2">{quizStats.length}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* === TAB: AI BOSS (P5) — chỉ tải số liệu khi mở tab === */}
              {activeTab === 'ai' && <AdminAiPanel headers={headers} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// === XUẤT COMPONENT ===
// export default cho phép import AdminDashboard ở file khác bằng: import AdminDashboard from '...'
export default AdminDashboard;
