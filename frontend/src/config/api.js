// ============================================================================
// config/api.js — Cấu hình Địa chỉ Kết nối Tự Động cho cả Localhost & Mạng LAN
// Khi học sinh dùng điện thoại/laptop khác trong cùng Wi-Fi truy cập địa chỉ LAN
// (ví dụ http://192.168.1.100:5173), hệ thống tự động gọi API & WebSocket về
// đúng IP LAN của máy chủ Host (port 5000) mà không cần sửa code thủ công!
// ============================================================================

const getHost = () => {
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    return window.location.hostname;
  }
  return 'localhost';
};

export const API_PORT = 5000;
export const API_BASE = `http://${getHost()}:${API_PORT}`;
export const WS_KAHOOT_URL = `ws://${getHost()}:${API_PORT}/ws-kahoot`;
