// ============================================================================
// backend/lan/udpServer.js — Module Mở Rộng Mạng Nội Bộ (LAN) Qua Giao Thức UDP
// Sử dụng thư viện 'dgram' tích hợp sẵn trong nhân Node.js (Zero-Dependency).
// Nhiệm vụ:
//   1. Phát sóng UDP Broadcast Beacon để các máy trong LAN tự tìm thấy phòng học.
//   2. Nhận và chuyển tiếp gói tin Nhị phân 24-byte (Tọa độ 3D, Góc xoay Globe, Buzzer).
//   3. Lọc bỏ các gói tin đến muộn (Out-of-order) bằng Sequence Number.
// ============================================================================

const dgram = require('dgram');
const os = require('os');

const UDP_PORT = Number(process.env.UDP_PORT) || 41234;
const BROADCAST_ADDR = '255.255.255.255';
const MAGIC_BYTE = 0xEF; // Chữ ký nhận diện gói tin của EvoLife Explorer

// Định nghĩa các loại gói tin UDP (Packet Types)
const PACKET_TYPES = {
  LAN_BEACON: 0x01,     // Quảng bá tự động tìm máy chủ phòng học trong LAN
  GLOBE_SYNC: 0x02,     // Đồng bộ góc xoay Địa cầu 3D (Giáo viên -> Học sinh)
  ISLAND_MOVE: 0x03,    // Đồng bộ bước di chuyển trên Đảo 3D [x, z]
  ROAR_EMOTE: 0x04,     // Phát tiếng kêu sinh vật 3D đồng bộ toàn phòng
  QUIZ_BUZZER: 0x05,    // Tín hiệu bấm chuông giành quyền trả lời Quiz (< 2ms)
  HEARTBEAT_PING: 0x06  // Kiểm tra độ trễ mạng nội bộ (RTT Ping)
};

// Lưu danh sách các máy trạm đang hoạt động trong mạng LAN
// Key: "ip:port" -> Value: { userId, ip, port, periodId, lastSeq, lastSeen }
const lanClients = new Map();

// Hàm lấy địa chỉ IPv4 nội bộ của máy chủ trong mạng LAN (VD: 192.168.1.100)
function getLocalLanIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

function startUdpLanServer() {
  const udpSocket = dgram.createSocket('udp4');

  udpSocket.on('error', (err) => {
    console.error('[UDP LAN Server] Lỗi socket:', err.message);
  });

  // Xử lý khi có gói tin UDP (Datagram) bay tới cổng 41234
  udpSocket.on('message', (msg, rinfo) => {
    // 1. Kiểm tra kích thước tối thiểu (24 bytes) và Magic Byte (0xEF)
    if (msg.length < 24 || msg.readUInt8(0) !== MAGIC_BYTE) return;

    const packetType = msg.readUInt8(1);
    const seqNum = msg.readUInt16BE(2);
    const userId = msg.readUInt16BE(8);
    const periodId = msg.readUInt8(10);

    const clientKey = `${rinfo.address}:${rinfo.port}`;
    const existingClient = lanClients.get(clientKey);

    // 2. Chống gói tin đến muộn (Out-of-Order Protection):
    // Nếu gói tọa độ có Sequence Number nhỏ hơn gói mới nhất đã nhận -> Bỏ qua ngay!
    if (
      existingClient &&
      (packetType === PACKET_TYPES.GLOBE_SYNC || packetType === PACKET_TYPES.ISLAND_MOVE) &&
      seqNum <= existingClient.lastSeq &&
      existingClient.lastSeq - seqNum < 30000
    ) {
      return;
    }

    // 3. Cập nhật trạng thái máy trạm vào bảng quản lý LAN
    lanClients.set(clientKey, {
      userId,
      ip: rinfo.address,
      port: rinfo.port,
      periodId,
      lastSeq: seqNum,
      lastSeen: Date.now()
    });

    // 4. Nếu là gói PING kiểm tra độ trễ -> Phản hồi ngay lập tức về máy gửi
    if (packetType === PACKET_TYPES.HEARTBEAT_PING) {
      udpSocket.send(msg, rinfo.port, rinfo.address);
      return;
    }

    // 5. Chuyển tiếp (Relay) gói tin tới toàn bộ máy trạm khác trong cùng Kỷ địa chất
    for (const [key, client] of lanClients.entries()) {
      if (key !== clientKey && client.periodId === periodId) {
        udpSocket.send(msg, client.port, client.ip);
      }
    }
  });

  // Khi UDP Server khởi động thành công -> Bật chế độ Broadcast tìm phòng tự động
  udpSocket.on('listening', () => {
    udpSocket.setBroadcast(true);
    const localIp = getLocalLanIP();
    console.log(`[UDP LAN Server] Sẵn sàng tại udp://${localIp}:${UDP_PORT}`);

    // Định kỳ mỗi 2 giây phát sóng gói tin LAN_BEACON ra toàn mạng nội bộ
    setInterval(() => {
      const beaconPayload = JSON.stringify({
        magic: 'EVOLIFE_LAN_V1',
        serverIp: localIp,
        httpPort: Number(process.env.PORT) || 5000,
        udpPort: UDP_PORT,
        activePlayers: lanClients.size
      });
      const buf = Buffer.from(beaconPayload);
      udpSocket.send(buf, 0, buf.length, UDP_PORT, BROADCAST_ADDR);
    }, 2000);
  });

  // Dọn dẹp các máy trạm không phản hồi quá 15 giây
  setInterval(() => {
    const now = Date.now();
    for (const [key, client] of lanClients.entries()) {
      if (now - client.lastSeen > 15000) {
        lanClients.delete(key);
      }
    }
  }, 5000);

  udpSocket.bind(UDP_PORT);
  return udpSocket;
}

module.exports = { startUdpLanServer, getLocalLanIP, PACKET_TYPES };
