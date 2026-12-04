// ============================================================================
// LoginRegisterScreen.jsx — Màn hình Đăng nhập / Đăng ký / Quên mật khẩu
// Component này là "cổng vào" ứng dụng — người dùng PHẢI đăng nhập trước khi
// sử dụng EvoLife Explorer. Hỗ trợ 3 chế độ: Login, Register, Forgot Password.
// ============================================================================

// === IMPORT THƯ VIỆN ===

// React: thư viện UI chính
// useState: Hook tạo biến trạng thái — khi thay đổi, component tự re-render
import React, { useState } from 'react';

// axios: thư viện HTTP client phổ biến — giúp gọi API dễ dàng hơn fetch()
// Tự động parse JSON response, tự throw error khi status ≥ 400
import axios from 'axios';
import { API_BASE } from '../config/api';

// ============================================================================
// COMPONENT: LoginRegisterScreen
// Props:
//   - onAuthSuccess: callback function được gọi khi đăng nhập thành công
//     → App.jsx sẽ set isAuthenticated = true và hiển thị giao diện chính
// ============================================================================
const LoginRegisterScreen = ({ onAuthSuccess }) => {

  // =========================================================================
  // === QUẢN LÝ STATE ===
  // =========================================================================

  // viewMode: Chế độ form hiện tại
  // 'login' = đăng nhập | 'register' = đăng ký | 'forgot' = quên mật khẩu
  // Mặc định là 'login' — người dùng thấy form đăng nhập đầu tiên
  const [viewMode, setViewMode] = useState('login');

  // formData: Object chứa dữ liệu các ô input — dùng pattern "controlled component"
  // (React kiểm soát giá trị input thông qua state, thay vì để DOM tự quản lý)
  // username: tên đăng nhập | email: địa chỉ email | password: mật khẩu
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });

  // errorMsg: Chuỗi thông báo lỗi/thành công hiển thị cho người dùng
  // '' (rỗng) = không hiện thông báo
  const [errorMsg, setErrorMsg] = useState('');

  // loading: Cờ cho biết đang gửi request lên server
  // true = đang xử lý (disable nút submit) | false = sẵn sàng
  const [loading, setLoading] = useState(false);

  // =========================================================================
  // === CẤU HÌNH API ===
  // =========================================================================

  // URL gốc của API xác thực — backend chạy trên localhost:5000
  // Các endpoint: /login, /register, /reset-password
  const API_URL = `${API_BASE}/api/auth`;

  // =========================================================================
  // === HÀM XỬ LÝ THAY ĐỔI INPUT ===
  // Được gọi mỗi khi người dùng gõ vào bất kỳ ô input nào
  // =========================================================================
  const handleChange = (e) => {
    // e.target.name: tên của input (username/email/password) — lấy từ attribute "name"
    // e.target.value: giá trị mới người dùng vừa gõ
    // Spread operator (...formData): giữ nguyên các trường khác, chỉ cập nhật trường đang gõ
    // [e.target.name]: Computed property name — dùng biến làm key của object
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // =========================================================================
  // === HÀM XỬ LÝ GỬI FORM (Submit) ===
  // Xử lý cả 3 chế độ: đăng nhập, đăng ký, quên mật khẩu
  // async: hàm bất đồng bộ — cho phép dùng await bên trong
  // =========================================================================
  const handleSubmit = async (e) => {
    // Ngăn hành vi mặc định của form (reload trang khi submit)
    e.preventDefault();

    // Reset thông báo lỗi trước mỗi lần submit
    setErrorMsg('');

    // Bật trạng thái loading → disable nút submit để tránh gửi trùng
    setLoading(true);

    try {
      // === CHẾ ĐỘ ĐĂNG NHẬP ===
      if (viewMode === 'login') {
        // Gọi API POST /api/auth/login với username và password
        // axios.post tự động chuyển object thành JSON và set Content-Type
        const res = await axios.post(`${API_URL}/login`, {
          username: formData.username,
          password: formData.password
        });

        // Đăng nhập thành công → Server trả về JWT token và thông tin user
        // Lưu JWT token vào localStorage — dùng cho các request tiếp theo
        // JWT (JSON Web Token): chuỗi mã hóa chứa thông tin user, có thời hạn
        localStorage.setItem('evolife_token', res.data.token);

        // Lưu thông tin user (username, role...) vào localStorage
        // JSON.stringify: chuyển object → chuỗi JSON (localStorage chỉ lưu chuỗi)
        localStorage.setItem('evolife_user', JSON.stringify(res.data.user));

        // Gọi callback onAuthSuccess → App.jsx set isAuthenticated = true
        // → Component này bị unmount, giao diện chính được hiển thị
        onAuthSuccess();

      // === CHẾ ĐỘ ĐĂNG KÝ ===
      } else if (viewMode === 'register') {
        // Gọi API POST /api/auth/register với toàn bộ formData (username, email, password)
        const res = await axios.post(`${API_URL}/register`, formData);

        // Đăng ký thành công → chuyển về chế độ Login để đăng nhập
        setViewMode('login');

        // Hiện thông báo thành công (chữ "thành công" được dùng để style xanh/đỏ bên dưới)
        setErrorMsg('Đăng ký thành công! Bạn hãy tiến hành Đăng nhập.');

        // Xóa mật khẩu đã nhập vì lý do bảo mật — giữ lại username và email
        setFormData({ ...formData, password: '' });

      // === CHẾ ĐỘ QUÊN MẬT KHẨU ===
      } else if (viewMode === 'forgot') {
        // Gọi API POST /api/auth/reset-password
        // Yêu cầu: username + email (để xác thực) + newPassword (mật khẩu mới)
        const res = await axios.post(`${API_URL}/reset-password`, {
          username: formData.username,
          email: formData.email,
          newPassword: formData.password      // Trường password ở đây là mật khẩu MỚI
        });

        // Thành công → chuyển về Login
        setViewMode('login');

        // Hiện thông báo thành công
        setErrorMsg('Đổi mật mã thành công! Bạn hãy tiến hành Đăng nhập lại.');

        // Xóa mật khẩu đã nhập
        setFormData({ ...formData, password: '' });
      }

    } catch (err) {
      // === XỬ LÝ LỖI ===
      // Kiểm tra xem lỗi có chứa response từ server không
      if (err.response && err.response.data) {
        // Server trả về lỗi có message → hiển thị cho người dùng
        // Ví dụ: "Tên đăng nhập đã tồn tại", "Sai mật khẩu"...
        setErrorMsg(err.response.data.message);
      } else {
        // Lỗi kết nối — server chưa chạy, mạng lỗi, CORS...
        setErrorMsg('Lỗi kết nối Máy chủ Backend!');
      }

    } finally {
      // finally luôn chạy dù thành công hay thất bại
      // Tắt loading → cho phép người dùng nhấn nút lại
      setLoading(false);
    }
  };

  // =========================================================================
  // === GIAO DIỆN (JSX) ===
  // =========================================================================
  return (
    // Container chính — full screen, nền tối, căn giữa nội dung
    // font-exo: font chữ chính của ứng dụng
    <div className="relative w-full h-screen bg-sciDark overflow-hidden select-none flex items-center justify-center font-exo">

      {/* === NỀN SAO (Background stars) === */}
      {/* Hiệu ứng sao lấp lánh — CSS animation được định nghĩa ở stylesheet */}
      <div className="stars-bg"></div>

      {/* === LỚP PHỦ GRADIENT (Vignette effect) === */}
      {/* Tạo hiệu ứng tối dần từ tâm ra rìa, pointer-events-none: không chặn click */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(10,10,31,0.9)_100%)] z-0 pointer-events-none"></div>

      {/* === KHUNG FORM CHÍNH === */}
      {/* z-10: nổi lên trên nền | backdrop-blur-xl: hiệu ứng mờ kính (glassmorphism) */}
      {/* border-neonCyan/30: viền xanh cyan với opacity 30% */}
      <div className="relative z-10 w-full max-w-md bg-glassBg/80 backdrop-blur-xl border border-neonCyan/30 rounded-2xl shadow-[0_0_40px_rgba(0,245,255,0.15)] overflow-hidden">

        {/* === THANH CHUYỂN ĐỔI ĐĂNG NHẬP / ĐĂNG KÝ (Tab Toggle) === */}
        {/* 2 nút tab: ĐĂNG NHẬP và ĐĂNG KÝ — nút đang active có viền dưới + nền sáng */}
        <div className="flex border-b border-neonCyan/30">
          {/* Nút tab ĐĂNG NHẬP */}
          {/* Conditional className: nếu viewMode === 'login' → style active, ngược lại → style mờ */}
          <button
            className={`flex-1 py-4 text-center font-orbitron font-bold transition-all ${viewMode === 'login' ? 'text-neonCyan bg-neonCyan/10 border-b-2 border-neonCyan shadow-[inset_0_-10px_20px_-10px_rgba(0,245,255,0.3)]' : 'text-gray-500 hover:text-gray-300'}`}
            onClick={() => { setViewMode('login'); setErrorMsg(''); }}  // Chuyển sang Login + xóa lỗi
          >
            ĐĂNG NHẬP
          </button>

          {/* Nút tab ĐĂNG KÝ */}
          <button
            className={`flex-1 py-4 text-center font-orbitron font-bold transition-all ${viewMode === 'register' ? 'text-neonCyan bg-neonCyan/10 border-b-2 border-neonCyan shadow-[inset_0_-10px_20px_-10px_rgba(0,245,255,0.3)]' : 'text-gray-500 hover:text-gray-300'}`}
            onClick={() => { setViewMode('register'); setErrorMsg(''); }} // Chuyển sang Register + xóa lỗi
          >
            ĐĂNG KÝ
          </button>
        </div>

        {/* === CẤU TRÚC FORM === */}
        {/* onSubmit={handleSubmit}: gọi hàm xử lý khi nhấn Enter hoặc click nút Submit */}
        {/* space-y-6: khoảng cách dọc 1.5rem giữa các phần tử con */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">

          {/* === TIÊU ĐỀ ỨNG DỤNG === */}
          <div className="text-center mb-6">
            {/* Logo chữ "Evo" với gradient từ cyan → tím */}
            {/* bg-clip-text + text-transparent: kỹ thuật tạo chữ gradient trong CSS */}
            <h2 className="text-3xl font-orbitron font-bold text-transparent bg-clip-text bg-gradient-to-r from-neonCyan to-neonPurple">
              Evo<span className="text-textSoft font-exo font-light text-xl">EXPLORER</span>
            </h2>

            {/* Dòng mô tả phụ — thay đổi tùy theo chế độ (forgot → text khác) */}
            <p className="text-xs text-gray-400 mt-2 tracking-widest uppercase">
              {viewMode === 'forgot' ? 'QUẢN LÝ TIỆN ÍCH' : 'Hệ Thống Phân Tích Lịch Sử'}
            </p>
          </div>

          {/* === CÁC Ô INPUT === */}
          <div className="space-y-4">

            {/* --- Ô nhập TÊN ĐĂNG NHẬP (luôn hiện ở cả 3 chế độ) --- */}
            <div>
              <label className="block text-xs font-bold text-neonPurple uppercase tracking-wider mb-2">Tên định danh</label>
              <input
                type="text"
                name="username"                    // name dùng trong handleChange để biết cập nhật trường nào
                value={formData.username}           // Controlled component: giá trị lấy từ state
                onChange={handleChange}              // Mỗi lần gõ → cập nhật state → re-render input
                placeholder="Nhập tên đăng nhập..." // Placeholder mờ khi input trống
                className="w-full bg-sciDark/80 border border-gray-600 rounded-lg px-4 py-3 text-textSoft focus:outline-none focus:border-neonCyan focus:shadow-[0_0_10px_rgba(0,245,255,0.3)] transition-all"
                required                             // HTML5 validation: bắt buộc nhập
              />
            </div>

            {/* --- Ô nhập EMAIL (chỉ hiện ở chế độ Register và Forgot) --- */}
            {/* Conditional rendering: viewMode !== 'login' → hiện ô email */}
            {viewMode !== 'login' && (
              <div>
                {/* Label thay đổi tùy chế độ: ở Forgot thêm ghi chú "(Để xác thực)" */}
                <label className="block text-xs font-bold text-neonPurple uppercase tracking-wider mb-2">Email {viewMode === 'forgot' && '(Để xác thực)'}</label>
                <input
                  type="email"                     // type="email": trình duyệt tự validate định dạng email
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Nhập địa chỉ email..."
                  className="w-full bg-sciDark/80 border border-gray-600 rounded-lg px-4 py-3 text-textSoft focus:outline-none focus:border-neonCyan focus:shadow-[0_0_10px_rgba(0,245,255,0.3)] transition-all"
                  required
                />
              </div>
            )}

            {/* --- Ô nhập MẬT KHẨU (luôn hiện, label thay đổi theo chế độ) --- */}
            <div>
              {/* Ở chế độ Forgot → label "Mật mã mới", bình thường → "Mật mã" */}
              <label className="block text-xs font-bold text-neonPurple uppercase tracking-wider mb-2">
                {viewMode === 'forgot' ? 'Mật mã mới' : 'Mật mã'}
              </label>
              <input
                type="password"                   // type="password": ẩn ký tự bằng dấu chấm
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder={viewMode === 'forgot' ? 'Mật khẩu mới...' : 'Nhập mật khẩu...'}
                className="w-full bg-sciDark/80 border border-gray-600 rounded-lg px-4 py-3 text-textSoft focus:outline-none focus:border-neonCyan focus:shadow-[0_0_10px_rgba(0,245,255,0.3)] transition-all"
                required
              />
            </div>
          </div>

          {/* === LINK "QUÊN MẬT MÃ?" (Chỉ hiện ở chế độ Login) === */}
          {viewMode === 'login' && (
            <div className="flex justify-end">
              {/* Dùng <span> thay <a> vì không navigate đến URL mới, chỉ đổi viewMode */}
              <span
                onClick={() => { setViewMode('forgot'); setErrorMsg(''); }}  // Chuyển sang chế độ Forgot
                className="text-xs text-neonCyan hover:text-white cursor-pointer transition-colors"
              >
                Quên mật mã?
              </span>
            </div>
          )}

          {/* === THÔNG BÁO LỖI / THÀNH CÔNG === */}
          {/* Chỉ hiện khi errorMsg không rỗng */}
          {/* Style động: nếu message chứa "thành công" → nền xanh, ngược lại → nền đỏ */}
          {errorMsg && (
            <div className={`p-3 rounded-lg text-sm text-center font-bold ${errorMsg.includes('thành công') ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
              {errorMsg}
            </div>
          )}

          {/* === NÚT SUBMIT === */}
          {/* disabled={loading}: vô hiệu hóa khi đang gửi request — tránh gửi trùng */}
          <button
            type="submit"
            disabled={loading}
            className="w-full relative overflow-hidden group bg-sciDark hover:bg-neonCyan border border-neonCyan text-neonCyan hover:text-sciDark font-orbitron font-bold py-4 rounded-lg transition-all duration-300 shadow-[0_0_15px_rgba(0,245,255,0.2)]"
          >
            {/* Hiệu ứng "shine" (tia sáng chạy qua) khi hover — dùng CSS animation */}
            <span className="absolute inset-0 w-1/4 h-full bg-white/30 skew-x-12 -translate-x-full group-hover:animate-[shine_0.8s_ease-out]"></span>

            {/* Text nút thay đổi tùy chế độ và trạng thái loading */}
            {/* loading → "ĐANG XỬ LÝ..." | login → "KHỞI CHẠY" | register → "GHI DANH HỒ SƠ" | forgot → "CẤP LẠI QUYỀN" */}
            {loading ? 'ĐANG XỬ LÝ...' : (viewMode === 'login' ? 'KHỞI CHẠY' : (viewMode === 'register' ? 'GHI DANH HỒ SƠ' : 'CẤP LẠI QUYỀN'))}
          </button>

          {/* === LINK QUAY LẠI ĐĂNG NHẬP (Chỉ hiện ở chế độ Forgot) === */}
          {viewMode === 'forgot' && (
            <div className="text-center pt-2">
              <span onClick={() => { setViewMode('login'); setErrorMsg(''); }} className="text-xs text-gray-400 hover:text-neonCyan cursor-pointer transition-colors border-b border-dashed border-gray-500 uppercase">
                Quay lại màn hình Đăng Nhập
              </span>
            </div>
          )}

        </form>
      </div>
    </div>
  );
};

// Export component — để App.jsx có thể import và sử dụng
export default LoginRegisterScreen;
