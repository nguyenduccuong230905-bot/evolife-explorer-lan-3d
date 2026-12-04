// ============================================================================
// data/celestialBodies.js — Danh Sách Đầy Đủ 13 Hành Tinh & Thiên Thể Vũ Trụ
// Dùng chung cho Bản đồ Vũ trụ 3D (GlobeComponent), Sa bàn 3D (GroundEnvironment)
// và Mini-Map Radar ở góc dưới bên phải màn hình (PlanetMiniMap).
// ============================================================================

export const CELESTIAL_BODIES = [
  {
    id: 'earth',
    name: 'Trái Đất Cổ Đại',
    shortName: 'Trái Đất',
    subtitle: '13 Kỷ Địa Chất · 6 Khu Sinh Thái',
    icon: '🌍',
    modelUrl: '/models/planets/earth_prehistoric.glb',
    entityId: null,
    accent: '#00f5ff',
    orbitR: 38,
    orbitDeg: 210,
    zones: {
      Zone_Panthalassa: {
        title: 'Khu 1: Siêu Đại Dương Panthalassa',
        desc: 'Đại dương cổ bao phủ 70% hành tinh — cái nôi của LUCA, Bọ ba thùy, Orthoceras, Shonisaurus và Siêu cá mập Megalodon.',
        filterRegions: ['Ocean']
      },
      Zone_Laurentia: {
        title: 'Khu 2: Thềm Lục Địa Bắc (Laurentia & Laurasia)',
        desc: 'Vùng lục địa phương Bắc trù phú, nơi lưu giữ hóa thạch Burgess Shale, Tiktaalik, T-Rex, Triceratops và Brachiosaurus.',
        filterRegions: ['NorthAmerica', 'Europe']
      },
      Zone_Gondwana: {
        title: 'Khu 3: Siêu Lục Địa Nam (Gondwana)',
        desc: 'Khối lục địa phương Nam gồm Châu Phi, Nam Mỹ, Úc — quê hương của Spinosaurus, Titanoboa, Lucy và Stromatolite.',
        filterRegions: ['Africa', 'SouthAmerica', 'Asia']
      },
      Zone_TethysSea: {
        title: 'Khu 4: Biển Nội Địa Tethys Ấm Áp',
        desc: 'Vùng biển nhiệt đới giàu rạn san hô cổ, nơi Mosasaurus, Cá voi cổ Basilosaurus và Cúc đá thống trị.',
        filterRegions: ['Ocean', 'Europe', 'Africa']
      },
      Zone_VolcanicRift: {
        title: 'Khu 5: Đới Đứt Gãy & Bẫy Dung Nham',
        desc: 'Vùng kiến tạo núi lửa mãnh liệt gắn liền với các cuộc Đại tuyệt chủng và sự trỗi dậy của Khủng long.',
        filterRegions: ['Asia', 'Europe', 'NorthAmerica']
      },
      Zone_PolarCaps: {
        title: 'Khu 6: Đới Lạnh & Thảo Nguyên Băng Hà',
        desc: 'Vùng vĩ độ cao trải qua Quả cầu tuyết Trái Đất và Kỷ Băng Hà Đệ Tứ của Voi Ma mút lông xoăn, Tê giác lông mượt.',
        filterRegions: ['Asia', 'Europe', 'SouthAmerica']
      }
    }
  },
  {
    id: 'sun',
    name: 'Mặt Trời (Sol)',
    shortName: 'Mặt Trời',
    subtitle: 'Ngôi Sao Mẹ · 4 Khu Nhiệt Hạch',
    icon: '☀️',
    modelUrl: '/models/planets/sun.glb',
    entityId: 301,
    accent: '#facc15',
    orbitR: 0,
    orbitDeg: 0,
    zones: {
      Zone_Photosphere: {
        title: 'Khu 1: Quang Cầu Sôi Sục (5.500°C)',
        desc: 'Bề mặt phát sáng gồm hàng triệu ô đối lưu Plasma truyền năng lượng từ lõi nhiệt hạch 15 triệu °C.',
        filterIds: [301, 309]
      },
      Zone_SolarFlare: {
        title: 'Khu 2: Tai Lửa & Bão Từ Mặt Trời',
        desc: 'Những vòm Plasma khổng lồ uốn theo đường sức từ, phóng thích năng lượng cực đại ra không gian.',
        filterIds: [301, 312]
      },
      Zone_SunspotMagnetic: {
        title: 'Khu 3: Cụm Vết Đen Từ Trường Đậm Đặc',
        desc: 'Vùng từ trường cực mạnh kìm hãm dòng đối lưu khiến nhiệt độ thấp hơn xung quanh (~3.800°C).',
        filterIds: [301, 309]
      },
      Zone_PolarCorona: {
        title: 'Khu 4: Vành Nhật Hoa & Gió Mặt Trời',
        desc: 'Tầng khí quyển ngoài nóng tới 1–2 triệu °C thổi dòng hạt tích điện trùm khắp Hệ Mặt Trời.',
        filterIds: [301, 308]
      }
    }
  },
  {
    id: 'venus',
    name: 'Sao Kim (Venus)',
    shortName: 'Sao Kim',
    subtitle: 'Hành Tinh Nhà Kính 465°C · 4 Khu',
    icon: '🟡',
    modelUrl: '/models/planets/venus.glb',
    entityId: 309,
    accent: '#fde047',
    orbitR: 23,
    orbitDeg: 55,
    zones: {
      Zone_SulfuricClouds: {
        title: 'Khu 1: Tầng Mây Mưa Axit Sunfuric',
        desc: 'Khí quyển dày 96,5% CO₂ giữ chặt nhiệt lượng khiến bề mặt Sao Kim nóng chảy được cả chì (465°C).',
        filterIds: [309, 301]
      },
      Zone_IshtarTerra: {
        title: 'Khu 2: Đại Cao Nguyên Phương Bắc Ishtar Terra',
        desc: 'Lục địa cao nguyên rộng ngang nước Úc sở hữu dãy núi Maxwell Montes cao 11 km.',
        filterIds: [309, 303]
      },
      Zone_AphroditeTerra: {
        title: 'Khu 3: Khối Lục Địa Xích Đạo Aphrodite',
        desc: 'Vùng địa hình nứt gãy khổng lồ trải dài hơn 10.000 km dọc xích đạo Sao Kim.',
        filterIds: [309]
      },
      Zone_MaatMonsVolcano: {
        title: 'Khu 4: Ngọn Núi Lửa Hoạt Động Maat Mons',
        desc: 'Núi lửa khiên cao 8 km có dấu hiệu phun trào dung nham mới được radar tàu Magellan ghi nhận.',
        filterIds: [309, 306]
      }
    }
  },
  {
    id: 'moon',
    name: 'Mặt Trăng (Luna)',
    shortName: 'Mặt Trăng',
    subtitle: 'Vệ Tinh Tự Nhiên · 4 Khu Bề Mặt',
    icon: '🌕',
    modelUrl: '/models/planets/moon.glb',
    entityId: 302,
    accent: '#cbd5e1',
    orbitR: 44,
    orbitDeg: 238,
    zones: {
      Zone_MareTranquillitatis: {
        title: 'Khu 1: Biển Tĩnh Lặng (Mare Tranquillitatis)',
        desc: 'Đồng bằng dung nham bazan sẫm màu — nơi tàu Apollo 11 đặt bước chân đầu tiên của nhân loại năm 1969.',
        filterIds: [302, 999]
      },
      Zone_TychoCrater: {
        title: 'Khu 2: Miệng Hố Va Chạm Trẻ Tycho',
        desc: 'Hố thiên thạch rộng 85 km nổi bật với hệ thống tia đất đá sáng màu bắn tỏa dài hàng nghìn km.',
        filterIds: [302, 306]
      },
      Zone_SouthPoleAitken: {
        title: 'Khu 3: Bồn Địa Nam Cực – Aitken',
        desc: 'Một trong những hố va chạm lớn nhất Hệ Mặt Trời, chứa băng nước vĩnh cửu trong đáy các miệng hố tối.',
        filterIds: [302, 308]
      },
      Zone_LunarHighlands: {
        title: 'Khu 4: Cao Nguyên Đá Cổ Anorthosite',
        desc: 'Lớp vỏ nguyên thủy sáng màu hơn 4,4 tỷ năm tuổi hình thành sau vụ va chạm với hành tinh Theia.',
        filterIds: [302, 301]
      }
    }
  },
  {
    id: 'mars',
    name: 'Sao Hỏa (Mars)',
    shortName: 'Sao Hỏa',
    subtitle: 'Hành Tinh Đỏ · 5 Khu Địa Chất',
    icon: '🔴',
    modelUrl: '/models/planets/mars.glb',
    entityId: 303,
    accent: '#fb7185',
    orbitR: 54,
    orbitDeg: 135,
    zones: {
      Zone_OlympusMons: {
        title: 'Khu 1: Siêu Núi Lửa Olympus Mons',
        desc: 'Ngọn núi lửa hình khiên cao 21,9 km — đỉnh núi cao nhất toàn Hệ Mặt Trời (gấp gần 2,5 lần đỉnh Everest).',
        filterIds: [303, 306]
      },
      Zone_VallesMarineris: {
        title: 'Khu 2: Đại Hẻm Núi Valles Marineris',
        desc: 'Hệ thống hẻm núi kiến tạo dài 4.000 km, sâu tới 7 km cắt ngang đường xích đạo Hành tinh Đỏ.',
        filterIds: [303, 309]
      },
      Zone_JezeroCrater: {
        title: 'Khu 3: Châu Thổ Hồ Cổ Jezero',
        desc: 'Lòng hồ nước lỏng cổ đại 3,7 tỷ năm trước — nơi tàu tự hành Perseverance săn tìm dấu vết vi sinh vật cổ.',
        filterIds: [303, 1, 3]
      },
      Zone_PolarIceMars: {
        title: 'Khu 4: Chỏm Băng Khô & Nước Hai Cực',
        desc: 'Lớp băng vĩnh cửu kết hợp giữa băng nước và CO₂ đóng băng thay đổi kích thước theo mùa.',
        filterIds: [303, 311]
      },
      Zone_TharsisPlains: {
        title: 'Khu 5: Cao Nguyên Bụi Oxit Sắt Tharsis',
        desc: 'Bình nguyên bazan phủ bụi Hematit (Fe₂O₃) tạo nên sắc đỏ rực đặc trưng của Sao Hỏa.',
        filterIds: [303, 302]
      }
    }
  },
  {
    id: 'asteroid',
    name: 'Thiên Thạch Chicxulub',
    shortName: 'Chicxulub',
    subtitle: 'Tiểu Hành Tinh K-Pg · 4 Khu Cấu Trúc',
    icon: '☄️',
    modelUrl: '/models/planets/asteroid_chicxulub.glb',
    entityId: 306,
    accent: '#f97316',
    orbitR: 64,
    orbitDeg: 315,
    zones: {
      Zone_IridiumCore: {
        title: 'Khu 1: Nhân Kim Loại Giàu Nguyên Tố Iridi',
        desc: 'Nguồn gốc tạo nên lớp bụi dị thường Iridi phủ khắp địa tầng K-Pg 66 triệu năm trước trên toàn Trái Đất.',
        filterIds: [306, 8, 246]
      },
      Zone_CarbonCrust: {
        title: 'Khu 2: Vỏ Chondrite Carbon Nguyên Thủy',
        desc: 'Vật chất đá cổ đại còn nguyên vẹn từ thuở sơ khai hình thành Hệ Mặt Trời 4,6 tỷ năm trước.',
        filterIds: [306, 308]
      },
      Zone_ImpactCrater: {
        title: 'Khu 3: Hố Sẹo Va Chạm Liên Tiểu Hành Tinh',
        desc: 'Dấu vết các vụ đụng độ dữ dội trong Vành đai Tiểu hành tinh trước khi lệch quỹ đạo về phía Trái Đất.',
        filterIds: [306, 304]
      },
      Zone_PlasmaBurnEdge: {
        title: 'Khu 4: Rìa Nóng Chảy Xung Kích 20 km/s',
        desc: 'Mặt trước nén khí quyển nóng hàng chục nghìn độ giải phóng 100 triệu Megaton TNT.',
        filterIds: [306, 248, 99]
      }
    }
  },
  {
    id: 'jupiter',
    name: 'Sao Mộc (Jupiter)',
    shortName: 'Sao Mộc',
    subtitle: 'Vua Hành Tinh · 4 Khu Khí Quyển',
    icon: '🟠',
    modelUrl: '/models/planets/jupiter.glb',
    entityId: 304,
    accent: '#fb923c',
    orbitR: 75,
    orbitDeg: 25,
    zones: {
      Zone_GreatRedSpot: {
        title: 'Khu 1: Đại Hồng Đốm (Vết Đỏ Lớn)',
        desc: 'Cơn siêu bão xoáy nghịch khổng lồ lớn hơn cả Trái Đất đã cuộn xoáy dữ dội suốt hơn 350 năm qua.',
        filterIds: [304, 311]
      },
      Zone_EquatorialZone: {
        title: 'Khu 2: Đới Mây Amoniac Sáng Xích Đạo',
        desc: 'Các tầng mây tinh thể Amoniac trắng muốt che phủ biển Hydro kim loại lỏng bên dưới.',
        filterIds: [304, 305]
      },
      Zone_NorthTemperateBelt: {
        title: 'Khu 3: Lá Chắn Hấp Dẫn Hút Thiên Thạch',
        desc: 'Trường hấp dẫn khổng lồ của Sao Mộc làm chệch hướng vô số sao chổi lao vào Hệ Mặt Trời trong.',
        filterIds: [304, 306, 308]
      },
      Zone_AuroraPoles: {
        title: 'Khu 4: Vùng Cực Quang Từ Quyển Mạnh Nhất',
        desc: 'Từ trường mạnh gấp 20.000 lần Trái Đất tạo ra vòng cực quang tia X không bao giờ tắt.',
        filterIds: [304, 311]
      }
    }
  },
  {
    id: 'europa',
    name: 'Mặt Trăng Băng Europa',
    shortName: 'Europa',
    subtitle: 'Đại Dương Ngầm Sao Mộc · 4 Khu Băng',
    icon: '🧊',
    modelUrl: '/models/planets/europa.glb',
    entityId: 311,
    accent: '#38bdf8',
    orbitR: 80,
    orbitDeg: 52,
    zones: {
      Zone_SmoothIceShell: {
        title: 'Khu 1: Vỏ Băng Nước Siêu Mịn Trẻ Tuổi',
        desc: 'Bề mặt băng dày ~20 km hầu như không có hố thiên thạch cổ vì liên tục được tái tạo từ đại dương ngầm.',
        filterIds: [311, 304]
      },
      Zone_RedLineaeFractures: {
        title: 'Khu 2: Mạng Lưới Khe Nứt Đỏ (Lineae)',
        desc: 'Những vết rạn dài hàng nghìn km nhuốm muối khoáng và hợp chất lưu huỳnh trồi lên từ lòng biển ấm.',
        filterIds: [311, 1, 2]
      },
      Zone_ChaosIceRafts: {
        title: 'Khu 3: Địa Hình Hỗn Loạn Conamara Chaos',
        desc: 'Các tảng băng vỡ xoay trôi nổi rồi đóng băng lại trên túi nước ấm nông bên dưới vỏ băng.',
        filterIds: [311]
      },
      Zone_SouthWaterPlumes: {
        title: 'Khu 4: Mạch Phun Cột Nước Nam Cực',
        desc: 'Các cột hơi nước phun cao 200 km vào vũ trụ — cơ hội vàng để tàu Europa Clipper lấy mẫu tìm sự sống!',
        filterIds: [311, 1]
      }
    }
  },
  {
    id: 'saturn',
    name: 'Sao Thổ (Saturn)',
    shortName: 'Sao Thổ',
    subtitle: 'Chúa Tể Vành Đai · 5 Khu Khí & Băng',
    icon: '🪐',
    modelUrl: '/models/planets/saturn.glb',
    entityId: 305,
    accent: '#fcd34d',
    orbitR: 88,
    orbitDeg: 170,
    zones: {
      Zone_HexagonPole: {
        title: 'Khu 1: Siêu Bão Lục Giác Cực Bắc',
        desc: 'Luồng phản lực khí quyển hình lục giác 6 cạnh đều kỳ bí rộng 30.000 km ở cực Bắc Sao Thổ.',
        filterIds: [305, 310]
      },
      Zone_InnerIceRing: {
        title: 'Khu 2: Hệ Vành Đai Băng Trong (A & B)',
        desc: 'Hàng tỷ tảng băng nước tinh khiết quay quanh Sao Thổ bên trong giới hạn Roche.',
        filterIds: [305, 308]
      },
      Zone_OuterRocheRing: {
        title: 'Khu 3: Vành Ngoài & Quỹ Đạo Titan/Enceladus',
        desc: 'Vùng rìa vành đai gắn liền vệ tinh Enceladus và thế giới hồ metan lỏng Titan.',
        filterIds: [305, 311]
      },
      Zone_GoldenBands: {
        title: 'Khu 4: Đới Khí Hydro – Heli Ánh Vàng',
        desc: 'Khối khí khổng lồ nhẹ đến mức khối lượng riêng trung bình (0,687 g/cm³) nhỏ hơn nước.',
        filterIds: [305, 304]
      },
      Zone_EquatorialStorm: {
        title: 'Khu 5: Đới Gió Siêu Thanh Xích Đạo',
        desc: 'Những cơn gió xích đạo gào thét với vận tốc lên tới 1.800 km/h.',
        filterIds: [305, 310]
      }
    }
  },
  {
    id: 'uranus',
    name: 'Sao Thiên Vương (Uranus)',
    shortName: 'Thiên Vương',
    subtitle: 'Hành Tinh Băng Nghiêng 98° · 4 Khu',
    icon: '🔵',
    modelUrl: '/models/planets/uranus.glb',
    entityId: 310,
    accent: '#22d3ee',
    orbitR: 98,
    orbitDeg: 278,
    zones: {
      Zone_MethaneHaze: {
        title: 'Khu 1: Khí Quyển Băng Metan Xanh Ngọc (-224°C)',
        desc: 'Khí Metan hấp thụ ánh sáng đỏ và phản xạ sắc xanh lam ngọc lạnh giá nhất Hệ Mặt Trời.',
        filterIds: [310, 305]
      },
      Zone_TiltedSunlitPole: {
        title: 'Khu 2: Cực Đón Nắng Liên Tục 42 Năm',
        desc: 'Do trục nghiêng 97,8 độ nằm ngang, mỗi cực của Sao Thiên Vương hướng thẳng về Mặt Trời suốt 42 năm!',
        filterIds: [310]
      },
      Zone_DarkWinterPole: {
        title: 'Khu 3: Cực Mùa Đông Bóng Tối 42 Năm',
        desc: 'Bán cầu đối diện chìm trong đêm lạnh băng giá kéo dài nửa thế kỷ Trái Đất.',
        filterIds: [310, 308]
      },
      Zone_VerticalEpsilonRing: {
        title: 'Khu 4: Hệ 13 Vành Đai Đứng Dọc Tối Màu',
        desc: 'Hệ thống vành đai hẹp quay vuông góc mặt phẳng quỹ đạo như vòng ngắm bia bắn.',
        filterIds: [310, 305]
      }
    }
  },
  {
    id: 'halley',
    name: 'Sao Chổi Halley (1P/Halley)',
    shortName: 'Halley',
    subtitle: 'Sao Chổi Chu Kỳ 76 Năm · 4 Khu',
    icon: '🌠',
    modelUrl: '/models/planets/comet_halley.glb',
    entityId: 308,
    accent: '#67e8f9',
    orbitR: 102,
    orbitDeg: 112,
    zones: {
      Zone_IcyNucleus: {
        title: 'Khu 1: Nhân Băng Bẩn Hình Củ Lạc (15×8 km)',
        desc: 'Khối băng nước, CO, amoniac trộn bụi silicat tối màu bảo quản vật chất nguyên thủy 4,6 tỷ năm.',
        filterIds: [308, 306]
      },
      Zone_SublimationJets: {
        title: 'Khu 2: Vùng Thăng Hoa Khí Phun Dưới Nắng',
        desc: 'Khi tiến gần Mặt Trời, băng thăng hoa trực tiếp thành hơi phụt ra tạo đầu sao chổi (Coma) rộng 100.000 km.',
        filterIds: [308, 301]
      },
      Zone_IonTailBlue: {
        title: 'Khu 3: Đuôi Khí Ion Xanh Thẳng Tắp',
        desc: 'Bị gió Mặt Trời thổi bạt luôn hướng thẳng ngược chiều Mặt Trời dài hàng chục triệu km.',
        filterIds: [308, 301]
      },
      Zone_DustTailGold: {
        title: 'Khu 4: Đuôi Bụi Ánh Vàng Uốn Cong',
        desc: 'Các hạt bụi silicat rơi lại dọc quỹ đạo tạo nên mưa sao băng Eta Aquariids và Orionids hàng năm trên Trái Đất.',
        filterIds: [308, 306]
      }
    }
  },
  {
    id: 'pulsar',
    name: 'Sao Neutron Pulsar',
    shortName: 'Pulsar',
    subtitle: 'Ngọn Hải Đăng Vũ Trụ · 5 Khu Từ Quyển',
    icon: '💫',
    modelUrl: '/models/planets/pulsar.glb',
    entityId: 312,
    accent: '#e879f9',
    orbitR: 112,
    orbitDeg: 342,
    zones: {
      Zone_NeutronCrust: {
        title: 'Khu 1: Vỏ Sắt Tinh Thể & Lõi Siêu Đặc (20 km)',
        desc: 'Một thìa cà phê vật chất tại đây nặng hơn 1 tỷ tấn, tự quay hàng trăm vòng mỗi giây sau vụ nổ Siêu tân tinh!',
        filterIds: [312, 307]
      },
      Zone_MagneticHotspots: {
        title: 'Khu 2: Hai Cực Từ Nghìn Tỷ Gauss',
        desc: 'Từ trường mạnh gấp hàng nghìn tỷ lần Trái Đất gia tốc hạt hạ nguyên tử tới tốc độ cận ánh sáng.',
        filterIds: [312]
      },
      Zone_RadiationBeamNorth: {
        title: 'Khu 3: Chùm Tia Bức Xạ Bắc (Ngọn Hải Đăng)',
        desc: 'Luồng sóng vô tuyến và tia Gamma quét qua không gian đều đặn chuẩn xác hơn cả đồng hồ nguyên tử.',
        filterIds: [312, 307]
      },
      Zone_RadiationBeamSouth: {
        title: 'Khu 4: Chùm Tia Đối Cực Nam',
        desc: 'Chùm tia đối xứng lệch trục quay tạo hiệu ứng xung nhịp (Pulse) mỗi khi quét ngang hướng Trái Đất.',
        filterIds: [312]
      },
      Zone_MagnetosphereArcs: {
        title: 'Khu 5: Vòng Cung Từ Quyển Đồng Quay',
        desc: 'Vùng plasma bị khóa cứng quay theo từ trường siêu mạnh xung quanh xích đạo sao neutron.',
        filterIds: [312, 301]
      }
    }
  },
  {
    id: 'blackhole',
    name: 'Hố Đen Sagittarius A*',
    shortName: 'Hố Đen Sgr A*',
    subtitle: 'Tâm Dải Ngân Hà · 5 Khu Không-Thời Gian',
    icon: '🕳️',
    modelUrl: '/models/planets/black_hole.glb',
    entityId: 307,
    accent: '#c084fc',
    orbitR: 114,
    orbitDeg: 205,
    zones: {
      Zone_EventHorizon: {
        title: 'Khu 1: Chân Trời Sự Kiện (Bán Kính Schwarzschild)',
        desc: 'Ranh giới một chiều không lối thoát rộng ~24 triệu km chứa khối lượng gấp 4,3 triệu lần Mặt Trời.',
        filterIds: [307, 312]
      },
      Zone_PhotonSphere: {
        title: 'Khu 2: Vòng Cầu Photon Bẻ Cong Ánh Sáng',
        desc: 'Vùng trường hấp dẫn cực đại uốn cong tia sáng chạy thành quỹ đạo tròn tạo nên chiếc bóng hố đen.',
        filterIds: [307]
      },
      Zone_AccretionDiskInner: {
        title: 'Khu 3: Đĩa Bồi Tụ Trong Siêu Nhiệt',
        desc: 'Vật chất khí quay tiệm cận tốc độ ánh sáng ma sát nóng hàng tỷ độ phát bức xạ tia X chói lòa.',
        filterIds: [307, 312]
      },
      Zone_AccretionDiskOuter: {
        title: 'Khu 4: Đĩa Bồi Tụ Khí & Bụi Sao Vòng Ngoài',
        desc: 'Đám mây vật chất từ các ngôi sao bị lực thủy triều xé toạc xoáy trôn ốc tiến dần vào tâm hố đen.',
        filterIds: [307, 301]
      },
      Zone_RelativisticJet: {
        title: 'Khu 5: Chùm Tia Vật Chất Tương Đối Tính',
        desc: 'Hai cột hạt năng lượng cao phóng dọc trục từ trường hai cực xuyên thẳng hàng nghìn năm ánh sáng.',
        filterIds: [307, 312]
      }
    }
  }
];
