// Định nghĩa lưới tọa độ cho từng khu vực
// Mỗi khu vực chứa nhiều điểm tọa độ (lat, lng) ngẫu nhiên làm ô Spawn
export const REGIONS = {
  NorthAmerica: [
    { lat: 45, lng: -100 }, { lat: 35, lng: -90 }, { lat: 55, lng: -110 },
    { lat: 40, lng: -120 }, { lat: 30, lng: -105 }, { lat: 50, lng: -95 },
    { lat: 38, lng: -85 }, { lat: 48, lng: -115 }, { lat: 32, lng: -112 }
  ],
  SouthAmerica: [
    { lat: -10, lng: -60 }, { lat: -20, lng: -50 }, { lat: 0, lng: -65 },
    { lat: -30, lng: -65 }, { lat: -5, lng: -55 }, { lat: -15, lng: -70 },
    { lat: -25, lng: -55 }, { lat: -35, lng: -60 }, { lat: -40, lng: -70 }
  ],
  Europe: [
    { lat: 48, lng: 2 }, { lat: 55, lng: 10 }, { lat: 45, lng: 15 },
    { lat: 50, lng: -5 }, { lat: 40, lng: -5 }, { lat: 52, lng: 20 },
    { lat: 42, lng: 12 }, { lat: 60, lng: 15 }, { lat: 46, lng: 8 }
  ],
  Asia: [
    { lat: 30, lng: 100 }, { lat: 45, lng: 90 }, { lat: 20, lng: 80 },
    { lat: 35, lng: 110 }, { lat: 15, lng: 100 }, { lat: 50, lng: 80 },
    { lat: 25, lng: 115 }, { lat: 40, lng: 105 }, { lat: 10, lng: 105 }
  ],
  Africa: [
    { lat: 10, lng: 20 }, { lat: -10, lng: 25 }, { lat: 20, lng: 10 },
    { lat: -20, lng: 30 }, { lat: 0, lng: 15 }, { lat: 15, lng: 5 },
    { lat: -5, lng: 35 }, { lat: 25, lng: 25 }, { lat: -25, lng: 20 }
  ],
  Oceania: [
    { lat: -25, lng: 135 }, { lat: -15, lng: 140 }, { lat: -35, lng: 145 },
    { lat: -20, lng: 125 }, { lat: -30, lng: 150 }, { lat: -40, lng: 175 }, // NZ
    { lat: -10, lng: 145 }, { lat: -28, lng: 115 }, { lat: -32, lng: 130 }
  ],
  Ocean: [
    { lat: 0, lng: -150 }, { lat: -40, lng: -100 }, { lat: 20, lng: -50 },
    { lat: -10, lng: 70 }, { lat: -30, lng: 90 }, { lat: 0, lng: 180 },
    { lat: -50, lng: 0 }, { lat: 40, lng: -30 }, { lat: -20, lng: -140 },
    { lat: 10, lng: -130 }, { lat: -35, lng: -20 }, { lat: 25, lng: 160 }
  ]
};

// Hàm lấy một số tọa độ ngẫu nhiên từ 1 Châu lục mà không bị trùng lặp
export const getRandomCells = (regionName, count = 1) => {
  const cells = REGIONS[regionName];
  if (!cells) return [];
  
  // Clone và shuffle
  const shuffled = [...cells].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};
