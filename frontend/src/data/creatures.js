// ============================================================================
// data/creatures.js — Bách Khoa Toàn Thư 84 Sinh Vật Cổ Sinh & Thiên Thể Vũ Trụ
// Được chuẩn hóa theo kiến trúc Phân tầng thông minh (Tiered Content) đồng bộ với
// Backend & MySQL (14 Phân vùng: 13 Kỷ Địa chất + Không gian Đa thiên thể Cosmos).
// ============================================================================

export const creaturesData = [
  {
    "period": "Precambrian",
    "start_mya": 4600,
    "end_mya": 541,
    "era": "Hadean – Archean – Proterozoic",
    "notable_environment": "Đại dương nguyên thủy nóng bỏng, sự kiện Oxygen hóa lớn (GOE), hình thành tế bào nhân thực và những sinh vật đa bào mềm đầu tiên.",
    "creatures": [
      {
        "id": 1,
        "name_vn": "Vi khuẩn cổ xưa đầu tiên",
        "name_en": "LUCA (Last Universal Common Ancestor)",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/precambrian_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_1.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Hóa dưỡng (H₂ & CO₂)",
        "size": {
          "length_m": 0.000002,
          "height_m": 0.000002
        },
        "fossil_location": "Miệng phun thủy nhiệt đại dương",
        "continent": "Toàn cầu nguyên thủy",
        "habitat": "Miệng phun thủy nhiệt đáy biển",
        "period_mya": "3800",
        "description": "Tổ tiên chung cuối cùng của toàn bộ sinh giới trên Trái Đất, sinh sống nhờ phản ứng hóa học không cần ánh sáng Mặt Trời.",
        "description_long": "Vi khuẩn cổ xưa đầu tiên (LUCA (Last Universal Common Ancestor)) thuộc giai đoạn/không gian Precambrian (Hadean – Archean – Proterozoic), có niên đại khoảng 3800 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Hóa dưỡng (H₂ & CO₂).\n• Môi trường đặc trưng: Miệng phun thủy nhiệt đáy biển (Toàn cầu nguyên thủy).\n• Địa điểm phát hiện / Quan sát: Miệng phun thủy nhiệt đại dương.\n\nĐiểm nhấn khoa học: Tổ tiên chung cuối cùng của toàn bộ sinh giới trên Trái Đất, sinh sống nhờ phản ứng hóa học không cần ánh sáng Mặt Trời."
      },
      {
        "id": 2,
        "name_vn": "Vi khuẩn hóa dưỡng cổ",
        "name_en": "Chemoautotrophic Archaea",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/precambrian_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_2.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Hóa tổng hợp lưu huỳnh & sắt",
        "size": {
          "length_m": 0.000003,
          "height_m": 0.000003
        },
        "fossil_location": "Đai đá xanh Isua, Greenland",
        "continent": "Laurentia cổ",
        "habitat": "Đáy biển sâu thiếu oxy",
        "period_mya": "3700",
        "description": "Chuyển hóa hợp chất vô cơ độc hại từ lòng đất thành năng lượng hữu cơ đầu tiên khi tầng ozone chưa hình thành.",
        "description_long": "Vi khuẩn hóa dưỡng cổ (Chemoautotrophic Archaea) thuộc giai đoạn/không gian Precambrian (Hadean – Archean – Proterozoic), có niên đại khoảng 3700 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Hóa tổng hợp lưu huỳnh & sắt.\n• Môi trường đặc trưng: Đáy biển sâu thiếu oxy (Laurentia cổ).\n• Địa điểm phát hiện / Quan sát: Đai đá xanh Isua, Greenland.\n\nĐiểm nhấn khoa học: Chuyển hóa hợp chất vô cơ độc hại từ lòng đất thành năng lượng hữu cơ đầu tiên khi tầng ozone chưa hình thành."
      },
      {
        "id": 3,
        "name_vn": "Vi khuẩn lam kiến tạo khí quyển",
        "name_en": "Cyanobacteria",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/precambrian_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_3.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Quang hợp giải phóng O₂",
        "size": {
          "length_m": 0.000005,
          "height_m": 0.000005
        },
        "fossil_location": "Pilbara, Tây Úc",
        "continent": "Gondwana cổ",
        "habitat": "Vùng biển nông đủ sáng",
        "period_mya": "3500",
        "description": "Tác nhân gây ra Sự kiện Oxygen hóa lớn cách đây 2,4 tỷ năm, tạo nên bầu khí quyển giàu oxy và tầng ozone bảo vệ Trái Đất.",
        "description_long": "Vi khuẩn lam kiến tạo khí quyển (Cyanobacteria) thuộc giai đoạn/không gian Precambrian (Hadean – Archean – Proterozoic), có niên đại khoảng 3500 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Quang hợp giải phóng O₂.\n• Môi trường đặc trưng: Vùng biển nông đủ sáng (Gondwana cổ).\n• Địa điểm phát hiện / Quan sát: Pilbara, Tây Úc.\n\nĐiểm nhấn khoa học: Tác nhân gây ra Sự kiện Oxygen hóa lớn cách đây 2,4 tỷ năm, tạo nên bầu khí quyển giàu oxy và tầng ozone bảo vệ Trái Đất."
      },
      {
        "id": 4,
        "name_vn": "Đá trầm tích sinh học Stromatolite",
        "name_en": "Stromatolite",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/precambrian_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_4.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Quang hợp cộng sinh",
        "size": {
          "length_m": 1,
          "height_m": 0.6
        },
        "fossil_location": "Vịnh Shark, Tây Úc",
        "continent": "Gondwana cổ",
        "habitat": "Bờ biển nông có độ mặn cao",
        "period_mya": "3450",
        "description": "Cấu trúc đá phân lớp hình vòm do hàng tỷ vi khuẩn lam kết tủa canxi cacbonat qua hàng triệu năm.",
        "description_long": "Đá trầm tích sinh học Stromatolite (Stromatolite) thuộc giai đoạn/không gian Precambrian (Hadean – Archean – Proterozoic), có niên đại khoảng 3450 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Quang hợp cộng sinh.\n• Môi trường đặc trưng: Bờ biển nông có độ mặn cao (Gondwana cổ).\n• Địa điểm phát hiện / Quan sát: Vịnh Shark, Tây Úc.\n\nĐiểm nhấn khoa học: Cấu trúc đá phân lớp hình vòm do hàng tỷ vi khuẩn lam kết tủa canxi cacbonat qua hàng triệu năm."
      },
      {
        "id": 5,
        "name_vn": "Tế bào nhân thực sơ khai",
        "name_en": "Early Eukaryote",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/precambrian_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_5.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Dị dưỡng & Nội cộng sinh",
        "size": {
          "length_m": 0.00002,
          "height_m": 0.00002
        },
        "fossil_location": "Hệ tầng Gunflint, Canada",
        "continent": "Laurentia cổ",
        "habitat": "Biển nông giàu dưỡng chất",
        "period_mya": "2100",
        "description": "Hình thành qua thuyết Nội cộng sinh khi tế bào cổ nuốt vi khuẩn hiếu khí để biến thành ty thể sản xuất năng lượng.",
        "description_long": "Tế bào nhân thực sơ khai (Early Eukaryote) thuộc giai đoạn/không gian Precambrian (Hadean – Archean – Proterozoic), có niên đại khoảng 2100 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Dị dưỡng & Nội cộng sinh.\n• Môi trường đặc trưng: Biển nông giàu dưỡng chất (Laurentia cổ).\n• Địa điểm phát hiện / Quan sát: Hệ tầng Gunflint, Canada.\n\nĐiểm nhấn khoa học: Hình thành qua thuyết Nội cộng sinh khi tế bào cổ nuốt vi khuẩn hiếu khí để biến thành ty thể sản xuất năng lượng."
      },
      {
        "id": 6,
        "name_vn": "Tảo xoắn đa bào Grypania",
        "name_en": "Grypania spiralis",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/precambrian_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_6.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Quang hợp",
        "size": {
          "length_m": 0.03,
          "height_m": 0.01
        },
        "fossil_location": "Michigan (Mỹ) & Ấn Độ",
        "continent": "Laurentia cổ",
        "habitat": "Thềm lục địa biển nông",
        "period_mya": "1870",
        "description": "Một trong những hóa thạch sinh vật nhân thực đa bào dạng dải xoắn sớm nhất có thể nhìn thấy bằng mắt thường.",
        "description_long": "Tảo xoắn đa bào Grypania (Grypania spiralis) thuộc giai đoạn/không gian Precambrian (Hadean – Archean – Proterozoic), có niên đại khoảng 1870 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Quang hợp.\n• Môi trường đặc trưng: Thềm lục địa biển nông (Laurentia cổ).\n• Địa điểm phát hiện / Quan sát: Michigan (Mỹ) & Ấn Độ.\n\nĐiểm nhấn khoa học: Một trong những hóa thạch sinh vật nhân thực đa bào dạng dải xoắn sớm nhất có thể nhìn thấy bằng mắt thường."
      },
      {
        "id": 201,
        "name_vn": "Sinh vật hình đĩa Dickinsonia",
        "name_en": "Dickinsonia costata",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230f172a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e1b4b%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2338bdf8%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A5%9E%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EDickinsonia%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_201.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Hấp thụ thảm vi sinh dưới đáy biển",
        "size": {
          "length_m": 0.8,
          "height_m": 0.02
        },
        "fossil_location": "Đồi Ediacara (Nam Úc) & Biển Trắng (Nga)",
        "continent": "Gondwana",
        "habitat": "Đáy biển nông hệ Ediacara",
        "period_mya": "558",
        "description": "Động vật cổ nhất được xác nhận nhờ dấu vết phân tử cholesterol trong hóa thạch 558 triệu năm tuổi.",
        "description_long": "Sinh vật hình đĩa Dickinsonia (Dickinsonia costata) thuộc giai đoạn/không gian Precambrian (Hadean – Archean – Proterozoic), có niên đại khoảng 558 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Hấp thụ thảm vi sinh dưới đáy biển.\n• Môi trường đặc trưng: Đáy biển nông hệ Ediacara (Gondwana).\n• Địa điểm phát hiện / Quan sát: Đồi Ediacara (Nam Úc) & Biển Trắng (Nga).\n\nĐiểm nhấn khoa học: Động vật cổ nhất được xác nhận nhờ dấu vết phân tử cholesterol trong hóa thạch 558 triệu năm tuổi."
      },
      {
        "id": 202,
        "name_vn": "Lá biển cổ đại Charnia",
        "name_en": "Charnia masoni",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230f172a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e1b4b%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2338bdf8%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%AA%B6%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ECharnia%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_202.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Lọc chất dinh dưỡng hòa tan trong nước",
        "size": {
          "length_m": 0.65,
          "height_m": 0.65
        },
        "fossil_location": "Rừng Charnwood, Anh Quốc",
        "continent": "Avalonia",
        "habitat": "Đáy biển sâu tối tăm",
        "period_mya": "570",
        "description": "Sinh vật dạng lông vũ phân nhánh fractal sống dưới độ sâu không có ánh sáng nên chắc chắn không phải thực vật quang hợp.",
        "description_long": "Lá biển cổ đại Charnia (Charnia masoni) thuộc giai đoạn/không gian Precambrian (Hadean – Archean – Proterozoic), có niên đại khoảng 570 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Lọc chất dinh dưỡng hòa tan trong nước.\n• Môi trường đặc trưng: Đáy biển sâu tối tăm (Avalonia).\n• Địa điểm phát hiện / Quan sát: Rừng Charnwood, Anh Quốc.\n\nĐiểm nhấn khoa học: Sinh vật dạng lông vũ phân nhánh fractal sống dưới độ sâu không có ánh sáng nên chắc chắn không phải thực vật quang hợp."
      }
    ]
  },
  {
    "period": "Cambrian",
    "start_mya": 541,
    "end_mya": 485,
    "era": "Paleozoic (Đại Cổ Sinh)",
    "notable_environment": "Sự bùng nổ kỷ Cambri — cuộc chạy đua vũ trang tiến hóa đầu tiên tạo ra vỏ cứng, mắt kép và hầu hết các ngành động vật hiện đại.",
    "creatures": [
      {
        "id": 7,
        "name_vn": "Bọ ba thùy",
        "name_en": "Trilobite",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/trilobite-thumb.png",
        "modelUrl": "/models/blender_creatures/creature_7.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Ăn mùn bã & Săn mồi nhỏ",
        "size": {
          "length_m": 0.25,
          "height_m": 0.06
        },
        "fossil_location": "Đá phiến Burgess (Canada), Morocco",
        "continent": "Toàn cầu",
        "habitat": "Đáy biển thềm lục địa",
        "period_mya": "521-252",
        "description": "Lớp chân khớp biển thành công rực rỡ suốt 270 triệu năm, sở hữu đôi mắt làm bằng tinh thể khoáng vật Calcite đầu tiên.",
        "description_long": "Bọ ba thùy (Trilobite) thuộc giai đoạn/không gian Cambrian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 521-252 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn mùn bã & Săn mồi nhỏ.\n• Môi trường đặc trưng: Đáy biển thềm lục địa (Toàn cầu).\n• Địa điểm phát hiện / Quan sát: Đá phiến Burgess (Canada), Morocco.\n\nĐiểm nhấn khoa học: Lớp chân khớp biển thành công rực rỡ suốt 270 triệu năm, sở hữu đôi mắt làm bằng tinh thể khoáng vật Calcite đầu tiên."
      },
      {
        "id": 203,
        "name_vn": "Tôm kỳ dị Anomalocaris",
        "name_en": "Anomalocaris canadensis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23083344%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23155e75%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322d3ee%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322d3ee%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%90%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EAnomalocaris%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_203.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Siêu săn mồi đỉnh bảng",
        "size": {
          "length_m": 1,
          "height_m": 0.25
        },
        "fossil_location": "Burgess Shale, Canada",
        "continent": "Laurentia",
        "habitat": "Tầng nước mặt đại dương",
        "period_mya": "515-490",
        "description": "Chúa tể đại dương kỷ Cambri với đôi mắt kép 16.000 thấu kính, cặp càng gai trước miệng và miệng tròn xếp tấm như lát dứa.",
        "description_long": "Tôm kỳ dị Anomalocaris (Anomalocaris canadensis) thuộc giai đoạn/không gian Cambrian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 515-490 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Siêu săn mồi đỉnh bảng.\n• Môi trường đặc trưng: Tầng nước mặt đại dương (Laurentia).\n• Địa điểm phát hiện / Quan sát: Burgess Shale, Canada.\n\nĐiểm nhấn khoa học: Chúa tể đại dương kỷ Cambri với đôi mắt kép 16.000 thấu kính, cặp càng gai trước miệng và miệng tròn xếp tấm như lát dứa.",
        "isVip": true,
        "price": 800
      },
      {
        "id": 204,
        "name_vn": "Quái vật năm mắt Opabinia",
        "name_en": "Opabinia regalis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23083344%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23155e75%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322d3ee%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322d3ee%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%91%81%EF%B8%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EOpabinia%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_204.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Săn sinh vật thân mềm dưới bùn",
        "size": {
          "length_m": 0.07,
          "height_m": 0.03
        },
        "fossil_location": "British Columbia, Canada",
        "continent": "Laurentia",
        "habitat": "Đáy biển bùn mềm",
        "period_mya": "508",
        "description": "Sở hữu tới 5 con mắt trên cuống và một chiếc vòi mềm dài có kẹp gắp thức ăn đưa ngược vào miệng dưới đầu.",
        "description_long": "Quái vật năm mắt Opabinia (Opabinia regalis) thuộc giai đoạn/không gian Cambrian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 508 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn sinh vật thân mềm dưới bùn.\n• Môi trường đặc trưng: Đáy biển bùn mềm (Laurentia).\n• Địa điểm phát hiện / Quan sát: British Columbia, Canada.\n\nĐiểm nhấn khoa học: Sở hữu tới 5 con mắt trên cuống và một chiếc vòi mềm dài có kẹp gắp thức ăn đưa ngược vào miệng dưới đầu."
      },
      {
        "id": 205,
        "name_vn": "Giun gai ảo giác Hallucigenia",
        "name_en": "Hallucigenia sparsa",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23083344%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23155e75%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322d3ee%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322d3ee%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%9B%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EHallucigenia%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_205.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Ăn xác bọt biển & Vi sinh vật",
        "size": {
          "length_m": 0.05,
          "height_m": 0.02
        },
        "fossil_location": "Canada & Vân Nam (Trung Quốc)",
        "continent": "Laurentia & Hoa Nam",
        "habitat": "Rạn bọt biển cổ đại",
        "period_mya": "508",
        "description": "Hình thù kỳ dị với 7 đôi gai nhọn cứng trên lưng để tự vệ và các đôi chân mềm có móng vuốt bên dưới.",
        "description_long": "Giun gai ảo giác Hallucigenia (Hallucigenia sparsa) thuộc giai đoạn/không gian Cambrian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 508 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn xác bọt biển & Vi sinh vật.\n• Môi trường đặc trưng: Rạn bọt biển cổ đại (Laurentia & Hoa Nam).\n• Địa điểm phát hiện / Quan sát: Canada & Vân Nam (Trung Quốc).\n\nĐiểm nhấn khoa học: Hình thù kỳ dị với 7 đôi gai nhọn cứng trên lưng để tự vệ và các đôi chân mềm có móng vuốt bên dưới."
      },
      {
        "id": 206,
        "name_vn": "Cá cổ xưa nhất Pikaia",
        "name_en": "Pikaia gracilens",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23083344%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23155e75%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322d3ee%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322d3ee%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%9F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPikaia%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_206.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Ăn lọc hạt lơ lửng",
        "size": {
          "length_m": 0.05,
          "height_m": 0.01
        },
        "fossil_location": "Đá phiến Burgess, Canada",
        "continent": "Laurentia",
        "habitat": "Vùng nước ven thềm lục địa",
        "period_mya": "508",
        "description": "Đại diện tiêu biểu của ngành Dây sống (Chordata) sơ khai với dây sống chạy dọc lưng — tiền thân của động vật có xương sống.",
        "description_long": "Cá cổ xưa nhất Pikaia (Pikaia gracilens) thuộc giai đoạn/không gian Cambrian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 508 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn lọc hạt lơ lửng.\n• Môi trường đặc trưng: Vùng nước ven thềm lục địa (Laurentia).\n• Địa điểm phát hiện / Quan sát: Đá phiến Burgess, Canada.\n\nĐiểm nhấn khoa học: Đại diện tiêu biểu của ngành Dây sống (Chordata) sơ khai với dây sống chạy dọc lưng — tiền thân của động vật có xương sống."
      },
      {
        "id": 207,
        "name_vn": "Ốc vảy giáp Wiwaxia",
        "name_en": "Wiwaxia corrugata",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23083344%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23155e75%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322d3ee%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322d3ee%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%9A%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EWiwaxia%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_207.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Cạo thảm tảo dưới đáy biển",
        "size": {
          "length_m": 0.05,
          "height_m": 0.03
        },
        "fossil_location": "Canada, Úc & Trung Quốc",
        "continent": "Toàn cầu",
        "habitat": "Đáy biển nông",
        "period_mya": "510",
        "description": "Toàn thân phủ đầy vảy cứng xếp chồng như áo giáp trung cổ kèm hai hàng gai dài chĩa lên chống lại Anomalocaris.",
        "description_long": "Ốc vảy giáp Wiwaxia (Wiwaxia corrugata) thuộc giai đoạn/không gian Cambrian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 510 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Cạo thảm tảo dưới đáy biển.\n• Môi trường đặc trưng: Đáy biển nông (Toàn cầu).\n• Địa điểm phát hiện / Quan sát: Canada, Úc & Trung Quốc.\n\nĐiểm nhấn khoa học: Toàn thân phủ đầy vảy cứng xếp chồng như áo giáp trung cổ kèm hai hàng gai dài chĩa lên chống lại Anomalocaris."
      }
    ]
  },
  {
    "period": "Ordovician",
    "start_mya": 485,
    "end_mya": 443,
    "era": "Paleozoic (Đại Cổ Sinh)",
    "notable_environment": "Mực nước biển dâng cao nhất lịch sử, sự bùng nổ của động vật chân đầu vỏ thẳng khổng lồ, san hô cổ và cá không hàm.",
    "creatures": [
      {
        "id": 9,
        "name_vn": "Ốc sừng thẳng Orthoceras",
        "name_en": "Orthoceras",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/orthoceras-thumb.png",
        "modelUrl": "/models/blender_creatures/creature_9.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Săn mồi chân khớp & cá cổ",
        "size": {
          "length_m": 0.6,
          "height_m": 0.12
        },
        "fossil_location": "Dãy Atlas (Morocco) & Vùng Baltic",
        "continent": "Baltica & Gondwana",
        "habitat": "Đại dương mở",
        "period_mya": "470-458",
        "description": "Động vật chân đầu có lớp vỏ hình nón thẳng tắp chia nhiều khoang khí, bơi lùi cực nhanh bằng cơ chế phản lực nước.",
        "description_long": "Ốc sừng thẳng Orthoceras (Orthoceras) thuộc giai đoạn/không gian Ordovician (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 470-458 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn mồi chân khớp & cá cổ.\n• Môi trường đặc trưng: Đại dương mở (Baltica & Gondwana).\n• Địa điểm phát hiện / Quan sát: Dãy Atlas (Morocco) & Vùng Baltic.\n\nĐiểm nhấn khoa học: Động vật chân đầu có lớp vỏ hình nón thẳng tắp chia nhiều khoang khí, bơi lùi cực nhanh bằng cơ chế phản lực nước."
      },
      {
        "id": 208,
        "name_vn": "Mực vỏ khổng lồ Cameroceras",
        "name_en": "Cameroceras",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230c4a6e%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a8a%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2360a5fa%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2360a5fa%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%8E%BA%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ECameroceras%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_208.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Săn mồi đỉnh đại dương (Bọ cạp biển, Trilobite)",
        "size": {
          "length_m": 6,
          "height_m": 0.8
        },
        "fossil_location": "Bắc Mỹ & Châu Âu",
        "continent": "Laurentia",
        "habitat": "Tầng biển sâu & vừa",
        "period_mya": "470-443",
        "description": "Một trong những sinh vật lớn nhất Đại Cổ Sinh với chiếc vỏ nón dài tới 6 mét và mỏ sừng nghiền nát vỏ giáp con mồi.",
        "description_long": "Mực vỏ khổng lồ Cameroceras (Cameroceras) thuộc giai đoạn/không gian Ordovician (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 470-443 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn mồi đỉnh đại dương (Bọ cạp biển, Trilobite).\n• Môi trường đặc trưng: Tầng biển sâu & vừa (Laurentia).\n• Địa điểm phát hiện / Quan sát: Bắc Mỹ & Châu Âu.\n\nĐiểm nhấn khoa học: Một trong những sinh vật lớn nhất Đại Cổ Sinh với chiếc vỏ nón dài tới 6 mét và mỏ sừng nghiền nát vỏ giáp con mồi.",
        "isVip": true,
        "price": 900
      },
      {
        "id": 209,
        "name_vn": "Cá giáp không hàm Astraspis",
        "name_en": "Astraspis desiderata",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230c4a6e%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a8a%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2360a5fa%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2360a5fa%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%A1%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EAstraspis%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_209.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Hút bùn hữu cơ & sinh vật nhỏ",
        "size": {
          "length_m": 0.2,
          "height_m": 0.06
        },
        "fossil_location": "Colorado & Wyoming, Mỹ",
        "continent": "Laurentia",
        "habitat": "Cửa sông & biển nông",
        "period_mya": "460-445",
        "description": "Một trong những loài cá cổ xưa nhất chưa có hàm răng, phần đầu được bọc bởi tấm khiên xương dày hình sao nhỏ.",
        "description_long": "Cá giáp không hàm Astraspis (Astraspis desiderata) thuộc giai đoạn/không gian Ordovician (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 460-445 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Hút bùn hữu cơ & sinh vật nhỏ.\n• Môi trường đặc trưng: Cửa sông & biển nông (Laurentia).\n• Địa điểm phát hiện / Quan sát: Colorado & Wyoming, Mỹ.\n\nĐiểm nhấn khoa học: Một trong những loài cá cổ xưa nhất chưa có hàm răng, phần đầu được bọc bởi tấm khiên xương dày hình sao nhỏ."
      },
      {
        "id": 210,
        "name_vn": "Bọ cạp biển săn mồi Megalograptus",
        "name_en": "Megalograptus ohioensis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230c4a6e%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a8a%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2360a5fa%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2360a5fa%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%82%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EMegalograptus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_210.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Săn cá giáp & bọ ba thùy",
        "size": {
          "length_m": 1.2,
          "height_m": 0.2
        },
        "fossil_location": "Ohio & Indiana, Mỹ",
        "continent": "Laurentia",
        "habitat": "Rạn san hô biển nông",
        "period_mya": "455-443",
        "description": "Đôi chân trước mọc đầy gai nhọn dài như bẫy kẹp gấu chuyên dùng để quét bùn bắt mồi.",
        "description_long": "Bọ cạp biển săn mồi Megalograptus (Megalograptus ohioensis) thuộc giai đoạn/không gian Ordovician (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 455-443 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn cá giáp & bọ ba thùy.\n• Môi trường đặc trưng: Rạn san hô biển nông (Laurentia).\n• Địa điểm phát hiện / Quan sát: Ohio & Indiana, Mỹ.\n\nĐiểm nhấn khoa học: Đôi chân trước mọc đầy gai nhọn dài như bẫy kẹp gấu chuyên dùng để quét bùn bắt mồi."
      },
      {
        "id": 211,
        "name_vn": "Huệ biển cổ đại Crinoid",
        "name_en": "Ordovician Crinoid",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230c4a6e%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a8a%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2360a5fa%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2360a5fa%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%8C%BA%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EOrdovician%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_211.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Ăn lọc sinh vật phù du",
        "size": {
          "length_m": 1.5,
          "height_m": 1.5
        },
        "fossil_location": "Bắc Mỹ, Châu Âu",
        "continent": "Toàn cầu",
        "habitat": "Đáy biển trong có dòng chảy",
        "period_mya": "480-443",
        "description": "Trông giống bông hoa mọc trên cuống dài nhưng thực chất là động vật da gai họ hàng với sao biển và cầu gai.",
        "description_long": "Huệ biển cổ đại Crinoid (Ordovician Crinoid) thuộc giai đoạn/không gian Ordovician (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 480-443 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn lọc sinh vật phù du.\n• Môi trường đặc trưng: Đáy biển trong có dòng chảy (Toàn cầu).\n• Địa điểm phát hiện / Quan sát: Bắc Mỹ, Châu Âu.\n\nĐiểm nhấn khoa học: Trông giống bông hoa mọc trên cuống dài nhưng thực chất là động vật da gai họ hàng với sao biển và cầu gai."
      },
      {
        "id": 212,
        "name_vn": "Cá lươn răng nón Conodont",
        "name_en": "Promissum pulchrum",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230c4a6e%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a8a%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2360a5fa%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2360a5fa%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%8D%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPromissum%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_212.glb",
        "scale": 2,
        "region": "Africa",
        "diet": "Săn động vật phù du & ấu trùng",
        "size": {
          "length_m": 0.4,
          "height_m": 0.03
        },
        "fossil_location": "Nam Phi",
        "continent": "Gondwana",
        "habitat": "Biển lạnh phía Nam",
        "period_mya": "444",
        "description": "Động vật có dây sống hình lươn với bộ răng photphat phức tạp và đôi mắt lồi to ở đầu.",
        "description_long": "Cá lươn răng nón Conodont (Promissum pulchrum) thuộc giai đoạn/không gian Ordovician (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 444 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn động vật phù du & ấu trùng.\n• Môi trường đặc trưng: Biển lạnh phía Nam (Gondwana).\n• Địa điểm phát hiện / Quan sát: Nam Phi.\n\nĐiểm nhấn khoa học: Động vật có dây sống hình lươn với bộ răng photphat phức tạp và đôi mắt lồi to ở đầu."
      }
    ]
  },
  {
    "period": "Silurian",
    "start_mya": 443,
    "end_mya": 419,
    "era": "Paleozoic (Đại Cổ Sinh)",
    "notable_environment": "Khí hậu ấm lại sau băng hà, thực vật có mạch đầu tiên (Cooksonia) phủ xanh bờ đất và cá có hàm bắt đầu tiến hóa.",
    "creatures": [
      {
        "id": 10,
        "name_vn": "Bọ cạp biển Eurypterus",
        "name_en": "Eurypterus remipes",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/eurypterus-thumb.png",
        "modelUrl": "/models/blender_creatures/creature_10.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Săn mồi cơ hội dưới đáy nông",
        "size": {
          "length_m": 0.25,
          "height_m": 0.05
        },
        "fossil_location": "New York (Mỹ) & Đông Âu",
        "continent": "Laurentia & Baltica",
        "habitat": "Biển nông & đầm phá nước lợ",
        "period_mya": "432-418",
        "description": "Hóa thạch biểu tượng của bang New York với cặp chân thứ 6 biến đổi thành mái chèo bơi lội điêu luyện.",
        "description_long": "Bọ cạp biển Eurypterus (Eurypterus remipes) thuộc giai đoạn/không gian Silurian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 432-418 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn mồi cơ hội dưới đáy nông.\n• Môi trường đặc trưng: Biển nông & đầm phá nước lợ (Laurentia & Baltica).\n• Địa điểm phát hiện / Quan sát: New York (Mỹ) & Đông Âu.\n\nĐiểm nhấn khoa học: Hóa thạch biểu tượng của bang New York với cặp chân thứ 6 biến đổi thành mái chèo bơi lội điêu luyện."
      },
      {
        "id": 213,
        "name_vn": "Thực vật có mạch đầu tiên Cooksonia",
        "name_en": "Cooksonia pertoni",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23064e3b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23115e59%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2334d399%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2334d399%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%8C%B1%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ECooksonia%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_213.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Quang hợp trên cạn",
        "size": {
          "length_m": 0.06,
          "height_m": 0.06
        },
        "fossil_location": "Xứ Wales (Anh), Cộng hòa Séc",
        "continent": "Euramerica",
        "habitat": "Bãi bùn ẩm ven sông hồ",
        "period_mya": "430-415",
        "description": "Loài thực vật tiên phong rời đại dương lên đất liền: chưa có lá hay rễ thật, chỉ gồm thân mảnh phân đôi mang túi bào tử.",
        "description_long": "Thực vật có mạch đầu tiên Cooksonia (Cooksonia pertoni) thuộc giai đoạn/không gian Silurian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 430-415 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Quang hợp trên cạn.\n• Môi trường đặc trưng: Bãi bùn ẩm ven sông hồ (Euramerica).\n• Địa điểm phát hiện / Quan sát: Xứ Wales (Anh), Cộng hòa Séc.\n\nĐiểm nhấn khoa học: Loài thực vật tiên phong rời đại dương lên đất liền: chưa có lá hay rễ thật, chỉ gồm thân mảnh phân đôi mang túi bào tử."
      },
      {
        "id": 214,
        "name_vn": "Đại bọ cạp biển Pterygotus",
        "name_en": "Pterygotus anglicus",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23064e3b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23115e59%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2334d399%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2334d399%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%80%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPterygotus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_214.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Săn cá giáp & động vật chân đầu",
        "size": {
          "length_m": 1.75,
          "height_m": 0.3
        },
        "fossil_location": "Scotland & Bắc Mỹ",
        "continent": "Euramerica",
        "habitat": "Biển nông và cửa sông",
        "period_mya": "428-390",
        "description": "Một trong những chân khớp lớn nhất lịch sử với đôi càng kẹp khổng lồ có răng sắc và thị giác lập thể nhạy bén.",
        "description_long": "Đại bọ cạp biển Pterygotus (Pterygotus anglicus) thuộc giai đoạn/không gian Silurian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 428-390 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn cá giáp & động vật chân đầu.\n• Môi trường đặc trưng: Biển nông và cửa sông (Euramerica).\n• Địa điểm phát hiện / Quan sát: Scotland & Bắc Mỹ.\n\nĐiểm nhấn khoa học: Một trong những chân khớp lớn nhất lịch sử với đôi càng kẹp khổng lồ có răng sắc và thị giác lập thể nhạy bén."
      },
      {
        "id": 215,
        "name_vn": "Cá khiên đầu dẹt Birkenia",
        "name_en": "Birkenia elegans",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23064e3b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23115e59%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2334d399%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2334d399%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%9F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EBirkenia%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_215.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Ăn sinh vật nhỏ tầng mặt",
        "size": {
          "length_m": 0.1,
          "height_m": 0.03
        },
        "fossil_location": "Scotland & Bắc Âu",
        "continent": "Baltica",
        "habitat": "Hồ nước ngọt & đầm phá",
        "period_mya": "430-420",
        "description": "Cá không hàm nhanh nhẹn có hàng vảy gai chạy dọc sống lưng và vây đuôi phát triển giúp bơi chủ động.",
        "description_long": "Cá khiên đầu dẹt Birkenia (Birkenia elegans) thuộc giai đoạn/không gian Silurian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 430-420 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn sinh vật nhỏ tầng mặt.\n• Môi trường đặc trưng: Hồ nước ngọt & đầm phá (Baltica).\n• Địa điểm phát hiện / Quan sát: Scotland & Bắc Âu.\n\nĐiểm nhấn khoa học: Cá không hàm nhanh nhẹn có hàng vảy gai chạy dọc sống lưng và vây đuôi phát triển giúp bơi chủ động."
      },
      {
        "id": 216,
        "name_vn": "Cuốn chiếu tiên phong Pneumodesmus",
        "name_en": "Pneumodesmus newmani",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23064e3b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23115e59%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2334d399%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2334d399%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%9B%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPneumodesmus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_216.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Ăn mùn thực vật mục nát",
        "size": {
          "length_m": 0.01,
          "height_m": 0.003
        },
        "fossil_location": "Stonehaven, Scotland",
        "continent": "Euramerica",
        "habitat": "Thảm thực vật ven bờ ẩm ướt",
        "period_mya": "428",
        "description": "Động vật đầu tiên trên thế giới có lỗ thở (spiracles) trên vỏ, chứng minh khả năng hít thở trực tiếp oxy không khí trên cạn.",
        "description_long": "Cuốn chiếu tiên phong Pneumodesmus (Pneumodesmus newmani) thuộc giai đoạn/không gian Silurian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 428 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn mùn thực vật mục nát.\n• Môi trường đặc trưng: Thảm thực vật ven bờ ẩm ướt (Euramerica).\n• Địa điểm phát hiện / Quan sát: Stonehaven, Scotland.\n\nĐiểm nhấn khoa học: Động vật đầu tiên trên thế giới có lỗ thở (spiracles) trên vỏ, chứng minh khả năng hít thở trực tiếp oxy không khí trên cạn."
      },
      {
        "id": 217,
        "name_vn": "Cá gai có hàm sơ khai Climatius",
        "name_en": "Climatius reticulatus",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23064e3b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23115e59%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2334d399%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2334d399%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%88%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EClimatius%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_217.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Săn giáp xác nhỏ & côn trùng nước",
        "size": {
          "length_m": 0.08,
          "height_m": 0.025
        },
        "fossil_location": "Anh Quốc & Canada",
        "continent": "Euramerica",
        "habitat": "Sông hồ & biển ven bờ",
        "period_mya": "425-410",
        "description": "Thuộc nhóm Cá gai (Acanthodii) mang tới 15 chiếc ngạnh xương cứng nhọn đỡ trước các vây để chống bị nuốt chửng.",
        "description_long": "Cá gai có hàm sơ khai Climatius (Climatius reticulatus) thuộc giai đoạn/không gian Silurian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 425-410 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn giáp xác nhỏ & côn trùng nước.\n• Môi trường đặc trưng: Sông hồ & biển ven bờ (Euramerica).\n• Địa điểm phát hiện / Quan sát: Anh Quốc & Canada.\n\nĐiểm nhấn khoa học: Thuộc nhóm Cá gai (Acanthodii) mang tới 15 chiếc ngạnh xương cứng nhọn đỡ trước các vây để chống bị nuốt chửng."
      }
    ]
  },
  {
    "period": "Devonian",
    "start_mya": 419,
    "end_mya": 359,
    "era": "Paleozoic (Đại Cổ Sinh)",
    "notable_environment": "Kỷ nguyên của các loài Cá — đại dương thống trị bởi cá bọc thép khổng lồ, trong khi cá vây thùy bắt đầu mọc chi bò lên đất liền.",
    "creatures": [
      {
        "id": 218,
        "name_vn": "Cá bọc thép khổng lồ Dunkleosteus",
        "name_en": "Dunkleosteus terrelli",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a2f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%234ade80%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%234ade80%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%9F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EDunkleosteus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_218.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Siêu săn mồi đỉnh đại dương",
        "size": {
          "length_m": 8.8,
          "height_m": 2
        },
        "fossil_location": "Ohio (Mỹ), Ba Lan, Morocco",
        "continent": "Euramerica & Gondwana",
        "habitat": "Vùng biển khơi toàn cầu",
        "period_mya": "382-358",
        "description": "Quái vật biển bọc giáp xương nặng 4 tấn, không có răng thật mà dùng hai lưỡi xương hàm tự mài sắc với lực cắn khủng khiếp.",
        "description_long": "Cá bọc thép khổng lồ Dunkleosteus (Dunkleosteus terrelli) thuộc giai đoạn/không gian Devonian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 382-358 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Siêu săn mồi đỉnh đại dương.\n• Môi trường đặc trưng: Vùng biển khơi toàn cầu (Euramerica & Gondwana).\n• Địa điểm phát hiện / Quan sát: Ohio (Mỹ), Ba Lan, Morocco.\n\nĐiểm nhấn khoa học: Quái vật biển bọc giáp xương nặng 4 tấn, không có răng thật mà dùng hai lưỡi xương hàm tự mài sắc với lực cắn khủng khiếp.",
        "isVip": true,
        "price": 1200
      },
      {
        "id": 219,
        "name_vn": "Sinh vật chuyển tiếp lên cạn Tiktaalik",
        "name_en": "Tiktaalik roseae",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a2f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%234ade80%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%234ade80%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%8E%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ETiktaalik%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_219.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Săn cá nhỏ & chân khớp vùng nước nông",
        "size": {
          "length_m": 1.5,
          "height_m": 0.25
        },
        "fossil_location": "Đảo Ellesmere, Bắc Cực Canada",
        "continent": "Laurentia",
        "habitat": "Đầm lầy và suối nước nông",
        "period_mya": "375",
        "description": "Mắt xích tiến hóa huyền thoại nối liền Cá và Động vật bốn chân: có mang cá nhưng sở hữu cổ xoay được, phổi và xương cổ tay chống đỡ cơ thể.",
        "description_long": "Sinh vật chuyển tiếp lên cạn Tiktaalik (Tiktaalik roseae) thuộc giai đoạn/không gian Devonian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 375 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn cá nhỏ & chân khớp vùng nước nông.\n• Môi trường đặc trưng: Đầm lầy và suối nước nông (Laurentia).\n• Địa điểm phát hiện / Quan sát: Đảo Ellesmere, Bắc Cực Canada.\n\nĐiểm nhấn khoa học: Mắt xích tiến hóa huyền thoại nối liền Cá và Động vật bốn chân: có mang cá nhưng sở hữu cổ xoay được, phổi và xương cổ tay chống đỡ cơ thể."
      },
      {
        "id": 220,
        "name_vn": "Lưỡng cư 8 ngón Ichthyostega",
        "name_en": "Ichthyostega stensioei",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a2f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%234ade80%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%234ade80%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%B8%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EIchthyostega%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_220.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Ăn cá và động vật không xương sống",
        "size": {
          "length_m": 1.5,
          "height_m": 0.35
        },
        "fossil_location": "Đông Greenland",
        "continent": "Euramerica",
        "habitat": "Đầm lầy ngập nước ven sông",
        "period_mya": "365-360",
        "description": "Một trong những động vật bốn chân (Tetrapod) đầu tiên có khung xương sườn khỏe để nâng đỡ nội tạng khi trườn lên bờ.",
        "description_long": "Lưỡng cư 8 ngón Ichthyostega (Ichthyostega stensioei) thuộc giai đoạn/không gian Devonian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 365-360 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn cá và động vật không xương sống.\n• Môi trường đặc trưng: Đầm lầy ngập nước ven sông (Euramerica).\n• Địa điểm phát hiện / Quan sát: Đông Greenland.\n\nĐiểm nhấn khoa học: Một trong những động vật bốn chân (Tetrapod) đầu tiên có khung xương sườn khỏe để nâng đỡ nội tạng khi trườn lên bờ."
      },
      {
        "id": 221,
        "name_vn": "Cá mập đe lưng Stethacanthus",
        "name_en": "Stethacanthus altonensis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a2f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%234ade80%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%234ade80%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%88%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EStethacanthus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_221.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Ăn cá nhỏ, mực cổ và giáp xác",
        "size": {
          "length_m": 0.7,
          "height_m": 0.25
        },
        "fossil_location": "Bắc Mỹ, Scotland, Nga",
        "continent": "Euramerica",
        "habitat": "Vùng biển nông ấm áp",
        "period_mya": "370-320",
        "description": "Cá mập cổ đại kỳ lạ với chiếc vây lưng phẳng ngang hình cái đe thợ rèn phủ đầy vảy nhám như bàn chải trên lưng con đực.",
        "description_long": "Cá mập đe lưng Stethacanthus (Stethacanthus altonensis) thuộc giai đoạn/không gian Devonian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 370-320 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn cá nhỏ, mực cổ và giáp xác.\n• Môi trường đặc trưng: Vùng biển nông ấm áp (Euramerica).\n• Địa điểm phát hiện / Quan sát: Bắc Mỹ, Scotland, Nga.\n\nĐiểm nhấn khoa học: Cá mập cổ đại kỳ lạ với chiếc vây lưng phẳng ngang hình cái đe thợ rèn phủ đầy vảy nhám như bàn chải trên lưng con đực."
      },
      {
        "id": 222,
        "name_vn": "Cá vây thùy cổ đại Coelacanth",
        "name_en": "Devonian Coelacanth",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a2f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%234ade80%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%234ade80%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%A0%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EDevonian%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_222.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Săn mồi phục kích tầng sâu",
        "size": {
          "length_m": 1.2,
          "height_m": 0.35
        },
        "fossil_location": "Châu Âu, Úc, Bắc Mỹ",
        "continent": "Toàn cầu",
        "habitat": "Rạn đá ngầm biển sâu",
        "period_mya": "409-Hiện tại",
        "description": "Hóa thạch sống nổi tiếng tưởng đã tuyệt chủng từ thời khủng long nhưng được phát hiện vẫn còn bơi sống tại Nam Phi năm 1938.",
        "description_long": "Cá vây thùy cổ đại Coelacanth (Devonian Coelacanth) thuộc giai đoạn/không gian Devonian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 409-Hiện tại triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn mồi phục kích tầng sâu.\n• Môi trường đặc trưng: Rạn đá ngầm biển sâu (Toàn cầu).\n• Địa điểm phát hiện / Quan sát: Châu Âu, Úc, Bắc Mỹ.\n\nĐiểm nhấn khoa học: Hóa thạch sống nổi tiếng tưởng đã tuyệt chủng từ thời khủng long nhưng được phát hiện vẫn còn bơi sống tại Nam Phi năm 1938."
      },
      {
        "id": 223,
        "name_vn": "Bọ cạp biển lớn nhất Jaekelopterus",
        "name_en": "Jaekelopterus rhenaniae",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a2f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%234ade80%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%234ade80%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%9E%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EJaekelopterus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_223.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Săn cá giáp và động vật chân khớp",
        "size": {
          "length_m": 2.5,
          "height_m": 0.4
        },
        "fossil_location": "Đức (Rhineland)",
        "continent": "Euramerica",
        "habitat": "Sông hồ nước ngọt và cửa biển",
        "period_mya": "390",
        "description": "Động vật chân khớp lớn nhất từng tồn tại trên Trái Đất với chiều dài 2,5 mét — lớn hơn cả một người trưởng thành.",
        "description_long": "Bọ cạp biển lớn nhất Jaekelopterus (Jaekelopterus rhenaniae) thuộc giai đoạn/không gian Devonian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 390 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn cá giáp và động vật chân khớp.\n• Môi trường đặc trưng: Sông hồ nước ngọt và cửa biển (Euramerica).\n• Địa điểm phát hiện / Quan sát: Đức (Rhineland).\n\nĐiểm nhấn khoa học: Động vật chân khớp lớn nhất từng tồn tại trên Trái Đất với chiều dài 2,5 mét — lớn hơn cả một người trưởng thành."
      }
    ]
  },
  {
    "period": "Carboniferous",
    "start_mya": 359,
    "end_mya": 299,
    "era": "Paleozoic (Đại Cổ Sinh)",
    "notable_environment": "Nồng độ Oxy khí quyển đạt đỉnh 35% nhờ những cánh rừng thạch tùng và dương xỉ khổng lồ, tạo điều kiện cho côn trùng và chân khớp hóa khổng lồ.",
    "creatures": [
      {
        "id": 11,
        "name_vn": "Chuồn chuồn khổng lồ Meganeura",
        "name_en": "Meganeura monyi",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/meganeura-thumb.png",
        "modelUrl": "/models/blender_creatures/creature_11.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Săn côn trùng và lưỡng cư nhỏ trên không",
        "size": {
          "length_m": 0.7,
          "height_m": 0.12
        },
        "fossil_location": "Commentry (Pháp) & Anh Quốc",
        "continent": "Euramerica",
        "habitat": "Rừng đầm lầy nhiệt đới",
        "period_mya": "305-299",
        "description": "Côn trùng bay lớn nhất lịch sử với sải cánh 70cm nhờ nồng độ oxy 35% khuếch tán trực tiếp qua hệ thống ống khí.",
        "description_long": "Chuồn chuồn khổng lồ Meganeura (Meganeura monyi) thuộc giai đoạn/không gian Carboniferous (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 305-299 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn côn trùng và lưỡng cư nhỏ trên không.\n• Môi trường đặc trưng: Rừng đầm lầy nhiệt đới (Euramerica).\n• Địa điểm phát hiện / Quan sát: Commentry (Pháp) & Anh Quốc.\n\nĐiểm nhấn khoa học: Côn trùng bay lớn nhất lịch sử với sải cánh 70cm nhờ nồng độ oxy 35% khuếch tán trực tiếp qua hệ thống ống khí."
      },
      {
        "id": 224,
        "name_vn": "Rết giáp khổng lồ Arthropleura",
        "name_en": "Arthropleura armata",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e1b4b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23a3e635%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23a3e635%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%9B%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EArthropleura%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_224.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Thực vật mục nát, dương xỉ và bào tử",
        "size": {
          "length_m": 2.6,
          "height_m": 0.5
        },
        "fossil_location": "Scotland, Đức & Bắc Mỹ",
        "continent": "Euramerica",
        "habitat": "Nền rừng than đá ẩm thấp",
        "period_mya": "345-295",
        "description": "Động vật không xương sống trên cạn lớn nhất mọi thời đại — dài tới 2,6 mét, rộng nửa mét và nặng khoảng 50 kg.",
        "description_long": "Rết giáp khổng lồ Arthropleura (Arthropleura armata) thuộc giai đoạn/không gian Carboniferous (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 345-295 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Thực vật mục nát, dương xỉ và bào tử.\n• Môi trường đặc trưng: Nền rừng than đá ẩm thấp (Euramerica).\n• Địa điểm phát hiện / Quan sát: Scotland, Đức & Bắc Mỹ.\n\nĐiểm nhấn khoa học: Động vật không xương sống trên cạn lớn nhất mọi thời đại — dài tới 2,6 mét, rộng nửa mét và nặng khoảng 50 kg.",
        "isVip": true,
        "price": 1100
      },
      {
        "id": 225,
        "name_vn": "Bò sát cổ xưa nhất Hylonomus",
        "name_en": "Hylonomus lyelli",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e1b4b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23a3e635%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23a3e635%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%8E%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EHylonomus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_225.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Ăn côn trùng nhỏ và cuốn chiếu",
        "size": {
          "length_m": 0.2,
          "height_m": 0.05
        },
        "fossil_location": "Joggins, Nova Scotia (Canada)",
        "continent": "Euramerica",
        "habitat": "Hốc cây thạch tùng hóa đá",
        "period_mya": "312",
        "description": "Loài bò sát thực thụ sớm nhất đẻ trứng có màng ối cứng (Amniote), giải phóng hoàn toàn việc sinh sản khỏi môi trường nước.",
        "description_long": "Bò sát cổ xưa nhất Hylonomus (Hylonomus lyelli) thuộc giai đoạn/không gian Carboniferous (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 312 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn côn trùng nhỏ và cuốn chiếu.\n• Môi trường đặc trưng: Hốc cây thạch tùng hóa đá (Euramerica).\n• Địa điểm phát hiện / Quan sát: Joggins, Nova Scotia (Canada).\n\nĐiểm nhấn khoa học: Loài bò sát thực thụ sớm nhất đẻ trứng có màng ối cứng (Amniote), giải phóng hoàn toàn việc sinh sản khỏi môi trường nước."
      },
      {
        "id": 226,
        "name_vn": "Bọ cạp cạn khổng lồ Pulmonoscorpius",
        "name_en": "Pulmonoscorpius kirktonensis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e1b4b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23a3e635%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23a3e635%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%82%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPulmonoscorpius%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_226.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Săn chân khớp và bò sát nhỏ",
        "size": {
          "length_m": 0.7,
          "height_m": 0.15
        },
        "fossil_location": "Đông Kirkton, Scotland",
        "continent": "Euramerica",
        "habitat": "Rừng nhiệt đới ven hồ",
        "period_mya": "336-326",
        "description": "Bọ cạp sống trên cạn dài tới 70cm với chiếc đuôi mang nọc độc lớn và đôi mắt bên phát triển chứng tỏ săn mồi ban ngày.",
        "description_long": "Bọ cạp cạn khổng lồ Pulmonoscorpius (Pulmonoscorpius kirktonensis) thuộc giai đoạn/không gian Carboniferous (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 336-326 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn chân khớp và bò sát nhỏ.\n• Môi trường đặc trưng: Rừng nhiệt đới ven hồ (Euramerica).\n• Địa điểm phát hiện / Quan sát: Đông Kirkton, Scotland.\n\nĐiểm nhấn khoa học: Bọ cạp sống trên cạn dài tới 70cm với chiếc đuôi mang nọc độc lớn và đôi mắt bên phát triển chứng tỏ săn mồi ban ngày."
      },
      {
        "id": 227,
        "name_vn": "Lưỡng cư đầu búa Crassigyrinus",
        "name_en": "Crassigyrinus scoticus",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e1b4b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23a3e635%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23a3e635%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%8A%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ECrassigyrinus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_227.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Săn cá và lưỡng cư khác dưới đầm lầy",
        "size": {
          "length_m": 2,
          "height_m": 0.4
        },
        "fossil_location": "Scotland",
        "continent": "Euramerica",
        "habitat": "Đầm lầy than đá nước đục",
        "period_mya": "345-328",
        "description": "Cơ thể thuôn dài như cá chình với hai chi trước tiêu giảm siêu nhỏ nhưng hộp sọ to khỏe mở rộng góc hàm tới 60 độ.",
        "description_long": "Lưỡng cư đầu búa Crassigyrinus (Crassigyrinus scoticus) thuộc giai đoạn/không gian Carboniferous (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 345-328 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn cá và lưỡng cư khác dưới đầm lầy.\n• Môi trường đặc trưng: Đầm lầy than đá nước đục (Euramerica).\n• Địa điểm phát hiện / Quan sát: Scotland.\n\nĐiểm nhấn khoa học: Cơ thể thuôn dài như cá chình với hai chi trước tiêu giảm siêu nhỏ nhưng hộp sọ to khỏe mở rộng góc hàm tới 60 độ."
      },
      {
        "id": 228,
        "name_vn": "Cây vảy khổng lồ Lepidodendron",
        "name_en": "Lepidodendron",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e1b4b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23a3e635%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23a3e635%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%8C%B2%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ELepidodendron%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_228.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Quang hợp tạo mỏ than đá toàn cầu",
        "size": {
          "length_m": 40,
          "height_m": 40
        },
        "fossil_location": "Châu Âu, Bắc Mỹ, Trung Quốc",
        "continent": "Pangaea sơ khai",
        "habitat": "Đầm lầy ngập nước",
        "period_mya": "359-299",
        "description": "Cây thạch tùng cao 40m có vỏ họa tiết vảy kim cương; khi đổ xuống đầm lầy thiếu vi sinh phân hủy đã hóa thành than đá ngày nay.",
        "description_long": "Cây vảy khổng lồ Lepidodendron (Lepidodendron) thuộc giai đoạn/không gian Carboniferous (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 359-299 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Quang hợp tạo mỏ than đá toàn cầu.\n• Môi trường đặc trưng: Đầm lầy ngập nước (Pangaea sơ khai).\n• Địa điểm phát hiện / Quan sát: Châu Âu, Bắc Mỹ, Trung Quốc.\n\nĐiểm nhấn khoa học: Cây thạch tùng cao 40m có vỏ họa tiết vảy kim cương; khi đổ xuống đầm lầy thiếu vi sinh phân hủy đã hóa thành than đá ngày nay."
      }
    ]
  },
  {
    "period": "Permian",
    "start_mya": 299,
    "end_mya": 252,
    "era": "Paleozoic (Đại Cổ Sinh)",
    "notable_environment": "Các lục địa hợp nhất thành siêu lục địa Pangaea khô hạn khắc nghiệt; nhóm Cung thú (Synapsida) thống trị trước thảm họa Đại tuyệt chủng Permi–Trias xóa sổ 96% sinh vật biển.",
    "creatures": [
      {
        "id": 229,
        "name_vn": "Kỳ đà buồm lưng Dimetrodon",
        "name_en": "Dimetrodon grandis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23450a0a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%237c2d12%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fb923c%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fb923c%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%8E%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EDimetrodon%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_229.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Ăn thịt đỉnh bảng (Lưỡng cư & bò sát)",
        "size": {
          "length_m": 4.6,
          "height_m": 1.7
        },
        "fossil_location": "Texas & Oklahoma (Mỹ), Đức",
        "continent": "Pangaea Bắc",
        "habitat": "Đồng bằng bán khô hạn ven sông",
        "period_mya": "295-272",
        "description": "Không phải khủng long! Dimetrodon là loài Cung thú (Synapsida) họ hàng gần với động vật có vú, dùng cánh buồm lưng điều hòa thân nhiệt.",
        "description_long": "Kỳ đà buồm lưng Dimetrodon (Dimetrodon grandis) thuộc giai đoạn/không gian Permian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 295-272 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn thịt đỉnh bảng (Lưỡng cư & bò sát).\n• Môi trường đặc trưng: Đồng bằng bán khô hạn ven sông (Pangaea Bắc).\n• Địa điểm phát hiện / Quan sát: Texas & Oklahoma (Mỹ), Đức.\n\nĐiểm nhấn khoa học: Không phải khủng long! Dimetrodon là loài Cung thú (Synapsida) họ hàng gần với động vật có vú, dùng cánh buồm lưng điều hòa thân nhiệt.",
        "isVip": true,
        "price": 1300
      },
      {
        "id": 230,
        "name_vn": "Sát thủ răng kiếm cổ Gorgonopsid",
        "name_en": "Inostrancevia alexandri",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23450a0a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%237c2d12%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fb923c%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fb923c%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%BA%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EInostrancevia%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_230.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Săn thú ăn cỏ bọc giáp cỡ lớn",
        "size": {
          "length_m": 3.5,
          "height_m": 1.1
        },
        "fossil_location": "Sông Bắc Dvina (Nga) & Nam Phi",
        "continent": "Pangaea",
        "habitat": "Thảo nguyên khô hạn và bán sa mạc",
        "period_mya": "260-252",
        "description": "Kẻ săn mồi đầu tiên trên Trái Đất tiến hóa cặp răng nanh kiếm dài 15cm kết hợp dáng chạy chân thẳng linh hoạt.",
        "description_long": "Sát thủ răng kiếm cổ Gorgonopsid (Inostrancevia alexandri) thuộc giai đoạn/không gian Permian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 260-252 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn thú ăn cỏ bọc giáp cỡ lớn.\n• Môi trường đặc trưng: Thảo nguyên khô hạn và bán sa mạc (Pangaea).\n• Địa điểm phát hiện / Quan sát: Sông Bắc Dvina (Nga) & Nam Phi.\n\nĐiểm nhấn khoa học: Kẻ săn mồi đầu tiên trên Trái Đất tiến hóa cặp răng nanh kiếm dài 15cm kết hợp dáng chạy chân thẳng linh hoạt."
      },
      {
        "id": 231,
        "name_vn": "Cá mập hàm cưa xoắn Helicoprion",
        "name_en": "Helicoprion bessonowi",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23450a0a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%237c2d12%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fb923c%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fb923c%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%AA%9A%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EHelicoprion%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_231.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Săn mực cúc đá và cá thân mềm",
        "size": {
          "length_m": 7.5,
          "height_m": 1.8
        },
        "fossil_location": "Idaho (Mỹ), dãy Ural (Nga), Úc",
        "continent": "Đại dương Panthalassa",
        "habitat": "Đại dương sâu toàn cầu",
        "period_mya": "290-270",
        "description": "Sở hữu cấu trúc hàm dưới độc nhất vô nhị gồm hơn 100 chiếc răng cuộn tròn thành lưỡi cưa đĩa xoắn ốc (tooth whorl).",
        "description_long": "Cá mập hàm cưa xoắn Helicoprion (Helicoprion bessonowi) thuộc giai đoạn/không gian Permian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 290-270 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn mực cúc đá và cá thân mềm.\n• Môi trường đặc trưng: Đại dương sâu toàn cầu (Đại dương Panthalassa).\n• Địa điểm phát hiện / Quan sát: Idaho (Mỹ), dãy Ural (Nga), Úc.\n\nĐiểm nhấn khoa học: Sở hữu cấu trúc hàm dưới độc nhất vô nhị gồm hơn 100 chiếc răng cuộn tròn thành lưỡi cưa đĩa xoắn ốc (tooth whorl)."
      },
      {
        "id": 232,
        "name_vn": "Cung thú buồm ăn cỏ Edaphosaurus",
        "name_en": "Edaphosaurus pogonias",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23450a0a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%237c2d12%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fb923c%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fb923c%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%8C%BF%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EEdaphosaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_232.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Thực vật xơ cứng trên cạn",
        "size": {
          "length_m": 3.5,
          "height_m": 1.5
        },
        "fossil_location": "Bắc Mỹ & Trung Âu",
        "continent": "Pangaea",
        "habitat": "Đầm lầy và ven sông",
        "period_mya": "300-280",
        "description": "Một trong những động vật có xương sống lớn ăn chay đầu tiên trên cạn, gai buồm lưng có các mấu ngang khác hẳn Dimetrodon.",
        "description_long": "Cung thú buồm ăn cỏ Edaphosaurus (Edaphosaurus pogonias) thuộc giai đoạn/không gian Permian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 300-280 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Thực vật xơ cứng trên cạn.\n• Môi trường đặc trưng: Đầm lầy và ven sông (Pangaea).\n• Địa điểm phát hiện / Quan sát: Bắc Mỹ & Trung Âu.\n\nĐiểm nhấn khoa học: Một trong những động vật có xương sống lớn ăn chay đầu tiên trên cạn, gai buồm lưng có các mấu ngang khác hẳn Dimetrodon."
      },
      {
        "id": 233,
        "name_vn": "Lưỡng cư đầu boomerang Diplocaulus",
        "name_en": "Diplocaulus magnicornis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23450a0a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%237c2d12%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fb923c%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fb923c%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%AA%83%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EDiplocaulus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_233.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Săn cá nhỏ và côn trùng thủy sinh",
        "size": {
          "length_m": 1,
          "height_m": 0.15
        },
        "fossil_location": "Texas, Mỹ",
        "continent": "Pangaea",
        "habitat": "Sông suối nước chảy",
        "period_mya": "299-270",
        "description": "Chiếc đầu dẹt bành rộng sang hai bên như chiếc Boomerang hoạt động giống cánh tàu ngầm giúp nâng cơ thể lướt trong dòng nước.",
        "description_long": "Lưỡng cư đầu boomerang Diplocaulus (Diplocaulus magnicornis) thuộc giai đoạn/không gian Permian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 299-270 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn cá nhỏ và côn trùng thủy sinh.\n• Môi trường đặc trưng: Sông suối nước chảy (Pangaea).\n• Địa điểm phát hiện / Quan sát: Texas, Mỹ.\n\nĐiểm nhấn khoa học: Chiếc đầu dẹt bành rộng sang hai bên như chiếc Boomerang hoạt động giống cánh tàu ngầm giúp nâng cơ thể lướt trong dòng nước."
      },
      {
        "id": 234,
        "name_vn": "Bò sát giáp nặng Scutosaurus",
        "name_en": "Scutosaurus karpinskii",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23450a0a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%237c2d12%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fb923c%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fb923c%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%9B%A1%EF%B8%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EScutosaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_234.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Thực vật bụi thấp vùng khô hạn",
        "size": {
          "length_m": 3,
          "height_m": 1.4
        },
        "fossil_location": "Miền Bắc nước Nga",
        "continent": "Pangaea",
        "habitat": "Bán sa mạc khắc nghiệt",
        "period_mya": "265-252",
        "description": "Toàn thân phủ các tấm vảy xương dày cứng (osteoderms) và xương sọ đầy gai góc để chống lại hàm răng của Inostrancevia.",
        "description_long": "Bò sát giáp nặng Scutosaurus (Scutosaurus karpinskii) thuộc giai đoạn/không gian Permian (Paleozoic (Đại Cổ Sinh)), có niên đại khoảng 265-252 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Thực vật bụi thấp vùng khô hạn.\n• Môi trường đặc trưng: Bán sa mạc khắc nghiệt (Pangaea).\n• Địa điểm phát hiện / Quan sát: Miền Bắc nước Nga.\n\nĐiểm nhấn khoa học: Toàn thân phủ các tấm vảy xương dày cứng (osteoderms) và xương sọ đầy gai góc để chống lại hàm răng của Inostrancevia."
      }
    ]
  },
  {
    "period": "Triassic",
    "start_mya": 252,
    "end_mya": 201,
    "era": "Mesozoic (Đại Trung Sinh)",
    "notable_environment": "Sự sống hồi sinh từ đống tro tàn Đại tuyệt chủng; xuất hiện cùng lúc những loài Khủng long đầu tiên, Dực long bay lượn và Động vật có vú sơ khai.",
    "creatures": [
      {
        "id": 235,
        "name_vn": "Khủng long săn mồi sớm Coelophysis",
        "name_en": "Coelophysis bauri",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23451a03%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2378350f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fbbf24%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fbbf24%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%96%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ECoelophysis%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_235.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Ăn thịt (Bò sát nhỏ, cá, côn trùng)",
        "size": {
          "length_m": 3,
          "height_m": 1
        },
        "fossil_location": "Ghost Ranch, New Mexico (Mỹ)",
        "continent": "Pangaea Tây Bắc",
        "habitat": "Thảo nguyên theo mùa lũ quét",
        "period_mya": "215-201",
        "description": "Một trong những loài khủng long chân thú (Theropod) đầu tiên với bộ xương rỗng siêu nhẹ như chim giúp chạy cực nhanh.",
        "description_long": "Khủng long săn mồi sớm Coelophysis (Coelophysis bauri) thuộc giai đoạn/không gian Triassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 215-201 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn thịt (Bò sát nhỏ, cá, côn trùng).\n• Môi trường đặc trưng: Thảo nguyên theo mùa lũ quét (Pangaea Tây Bắc).\n• Địa điểm phát hiện / Quan sát: Ghost Ranch, New Mexico (Mỹ).\n\nĐiểm nhấn khoa học: Một trong những loài khủng long chân thú (Theropod) đầu tiên với bộ xương rỗng siêu nhẹ như chim giúp chạy cực nhanh."
      },
      {
        "id": 236,
        "name_vn": "Khủng long ăn cỏ hai chân Plateosaurus",
        "name_en": "Plateosaurus engelhardti",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23451a03%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2378350f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fbbf24%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fbbf24%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%95%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPlateosaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_236.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Lá thông, tuế và dương xỉ cao",
        "size": {
          "length_m": 8,
          "height_m": 3
        },
        "fossil_location": "Đức, Thụy Sĩ, Pháp, Greenland",
        "continent": "Pangaea Âu Châu",
        "habitat": "Đồng bằng châu thổ bán khô hạn",
        "period_mya": "214-204",
        "description": "Tổ tiên sớm của dòng khủng long cổ dài khổng lồ, vẫn đi bằng hai chân sau khỏe và dùng vuốt cái lớn vít cành cây.",
        "description_long": "Khủng long ăn cỏ hai chân Plateosaurus (Plateosaurus engelhardti) thuộc giai đoạn/không gian Triassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 214-204 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Lá thông, tuế và dương xỉ cao.\n• Môi trường đặc trưng: Đồng bằng châu thổ bán khô hạn (Pangaea Âu Châu).\n• Địa điểm phát hiện / Quan sát: Đức, Thụy Sĩ, Pháp, Greenland.\n\nĐiểm nhấn khoa học: Tổ tiên sớm của dòng khủng long cổ dài khổng lồ, vẫn đi bằng hai chân sau khỏe và dùng vuốt cái lớn vít cành cây."
      },
      {
        "id": 237,
        "name_vn": "Quái vật cá sấu chạy bộ Postosuchus",
        "name_en": "Postosuchus kirkpatricki",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23451a03%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2378350f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fbbf24%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fbbf24%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%8A%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPostosuchus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_237.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Săn khủng long nhỏ và thú răng chó",
        "size": {
          "length_m": 5,
          "height_m": 1.8
        },
        "fossil_location": "Texas, Arizona (Mỹ)",
        "continent": "Pangaea",
        "habitat": "Rừng thưa nhiệt đới",
        "period_mya": "228-202",
        "description": "Trước khi khủng long thống trị, họ hàng cá sấu chạy bằng 2 chân này mới là chúa tể mặt đất suốt kỷ Trias.",
        "description_long": "Quái vật cá sấu chạy bộ Postosuchus (Postosuchus kirkpatricki) thuộc giai đoạn/không gian Triassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 228-202 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn khủng long nhỏ và thú răng chó.\n• Môi trường đặc trưng: Rừng thưa nhiệt đới (Pangaea).\n• Địa điểm phát hiện / Quan sát: Texas, Arizona (Mỹ).\n\nĐiểm nhấn khoa học: Trước khi khủng long thống trị, họ hàng cá sấu chạy bằng 2 chân này mới là chúa tể mặt đất suốt kỷ Trias."
      },
      {
        "id": 238,
        "name_vn": "Ngư long khổng lồ Shonisaurus",
        "name_en": "Shonisaurus sikanniensis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23451a03%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2378350f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fbbf24%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fbbf24%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%AC%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EShonisaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_238.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Săn mực cổ và cá biển sâu",
        "size": {
          "length_m": 21,
          "height_m": 3.5
        },
        "fossil_location": "Nevada (Mỹ) & British Columbia (Canada)",
        "continent": "Đại dương Panthalassa",
        "habitat": "Biển khơi sâu thẳm",
        "period_mya": "237-210",
        "description": "Bò sát biển lớn nhất từng được ghi nhận (dài tới 21 mét, ngang cá voi vây hiện đại) với hình dáng tiến hóa hội tụ giống cá heo.",
        "description_long": "Ngư long khổng lồ Shonisaurus (Shonisaurus sikanniensis) thuộc giai đoạn/không gian Triassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 237-210 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn mực cổ và cá biển sâu.\n• Môi trường đặc trưng: Biển khơi sâu thẳm (Đại dương Panthalassa).\n• Địa điểm phát hiện / Quan sát: Nevada (Mỹ) & British Columbia (Canada).\n\nĐiểm nhấn khoa học: Bò sát biển lớn nhất từng được ghi nhận (dài tới 21 mét, ngang cá voi vây hiện đại) với hình dáng tiến hóa hội tụ giống cá heo.",
        "isVip": true,
        "price": 1400
      },
      {
        "id": 239,
        "name_vn": "Cung thú sống sót kỳ diệu Lystrosaurus",
        "name_en": "Lystrosaurus murrayi",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23451a03%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2378350f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fbbf24%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fbbf24%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%9B%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ELystrosaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_239.glb",
        "scale": 2,
        "region": "Africa",
        "diet": "Đào rễ củ và thân cây cứng",
        "size": {
          "length_m": 1.2,
          "height_m": 0.5
        },
        "fossil_location": "Nam Cực, Nam Phi, Ấn Độ, Trung Quốc",
        "continent": "Toàn Pangaea",
        "habitat": "Hang đào dưới lòng đất khô nóng",
        "period_mya": "255-248",
        "description": "Sau đại tuyệt chủng Permi, loài ăn cỏ có ngà và mỏ sừng này chiếm tới 90% tổng số động vật có xương sống trên cạn!",
        "description_long": "Cung thú sống sót kỳ diệu Lystrosaurus (Lystrosaurus murrayi) thuộc giai đoạn/không gian Triassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 255-248 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Đào rễ củ và thân cây cứng.\n• Môi trường đặc trưng: Hang đào dưới lòng đất khô nóng (Toàn Pangaea).\n• Địa điểm phát hiện / Quan sát: Nam Cực, Nam Phi, Ấn Độ, Trung Quốc.\n\nĐiểm nhấn khoa học: Sau đại tuyệt chủng Permi, loài ăn cỏ có ngà và mỏ sừng này chiếm tới 90% tổng số động vật có xương sống trên cạn!"
      },
      {
        "id": 240,
        "name_vn": "Dực long đuôi dài Eudimorphodon",
        "name_en": "Eudimorphodon ranzii",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23451a03%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2378350f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23fbbf24%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23fbbf24%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%87%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EEudimorphodon%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_240.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Bắt cá mặt biển nhờ hàm 110 chiếc răng",
        "size": {
          "length_m": 1,
          "height_m": 0.25
        },
        "fossil_location": "Bergamo, Ý",
        "continent": "Bờ biển Tethys",
        "habitat": "Vách đá ven biển và đầm phá",
        "period_mya": "215-205",
        "description": "Một trong những loài động vật có xương sống biết bay vỗ cánh đầu tiên trên Trái Đất với chóp đuôi hình thoi làm bánh lái.",
        "description_long": "Dực long đuôi dài Eudimorphodon (Eudimorphodon ranzii) thuộc giai đoạn/không gian Triassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 215-205 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Bắt cá mặt biển nhờ hàm 110 chiếc răng.\n• Môi trường đặc trưng: Vách đá ven biển và đầm phá (Bờ biển Tethys).\n• Địa điểm phát hiện / Quan sát: Bergamo, Ý.\n\nĐiểm nhấn khoa học: Một trong những loài động vật có xương sống biết bay vỗ cánh đầu tiên trên Trái Đất với chóp đuôi hình thoi làm bánh lái."
      }
    ]
  },
  {
    "period": "Jurassic",
    "start_mya": 201,
    "end_mya": 145,
    "era": "Mesozoic (Đại Trung Sinh)",
    "notable_environment": "Pangaea tách đôi thành Laurasia và Gondwana; khí hậu ấm ẩm tạo nên thời kỳ hoàng kim của các loài Khủng long khổng lồ và sự ra đời của loài Chim đầu tiên.",
    "creatures": [
      {
        "id": 102,
        "name_vn": "Khủng long cổ dài Brachiosaurus",
        "name_en": "Brachiosaurus altithorax",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/brachiosaurus_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_102.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Thực vật tán cây cao (Thông, Bạch quả)",
        "size": {
          "length_m": 25,
          "height_m": 13.5
        },
        "fossil_location": "Hệ tầng Morrison (Colorado, Mỹ)",
        "continent": "Bắc Mỹ (Laurasia)",
        "habitat": "Đồng bằng ngập lũ và rừng thưa",
        "period_mya": "154-150",
        "description": "Khác hầu hết khủng long cổ dài, hai chân trước của Brachiosaurus dài hơn chân sau như hươu cao cổ, cần trái tim nặng 400kg bơm máu lên não.",
        "description_long": "Khủng long cổ dài Brachiosaurus (Brachiosaurus altithorax) thuộc giai đoạn/không gian Jurassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 154-150 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Thực vật tán cây cao (Thông, Bạch quả).\n• Môi trường đặc trưng: Đồng bằng ngập lũ và rừng thưa (Bắc Mỹ (Laurasia)).\n• Địa điểm phát hiện / Quan sát: Hệ tầng Morrison (Colorado, Mỹ).\n\nĐiểm nhấn khoa học: Khác hầu hết khủng long cổ dài, hai chân trước của Brachiosaurus dài hơn chân sau như hươu cao cổ, cần trái tim nặng 400kg bơm máu lên não.",
        "isVip": true,
        "price": 2000
      },
      {
        "id": 241,
        "name_vn": "Sư tử kỷ Jura Allosaurus",
        "name_en": "Allosaurus fragilis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23052e16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23166534%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322c55e%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322c55e%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%96%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EAllosaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_241.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Săn khủng long ăn cỏ lớn theo bầy hoặc phục kích",
        "size": {
          "length_m": 9.7,
          "height_m": 3.2
        },
        "fossil_location": "Mỹ (Utah, Wyoming) & Bồ Đào Nha",
        "continent": "Laurasia",
        "habitat": "Thảo nguyên dương xỉ và rừng tùng",
        "period_mya": "155-145",
        "description": "Kẻ săn mồi thống trị kỷ Jura dùng hộp sọ chịu lực đập bổ xuống con mồi như một lưỡi rìu răng cưa sắc lẹm.",
        "description_long": "Sư tử kỷ Jura Allosaurus (Allosaurus fragilis) thuộc giai đoạn/không gian Jurassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 155-145 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn khủng long ăn cỏ lớn theo bầy hoặc phục kích.\n• Môi trường đặc trưng: Thảo nguyên dương xỉ và rừng tùng (Laurasia).\n• Địa điểm phát hiện / Quan sát: Mỹ (Utah, Wyoming) & Bồ Đào Nha.\n\nĐiểm nhấn khoa học: Kẻ săn mồi thống trị kỷ Jura dùng hộp sọ chịu lực đập bổ xuống con mồi như một lưỡi rìu răng cưa sắc lẹm."
      },
      {
        "id": 242,
        "name_vn": "Khủng long kiếm bản lưng Stegosaurus",
        "name_en": "Stegosaurus stenops",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23052e16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23166534%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322c55e%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322c55e%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%9B%A1%EF%B8%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EStegosaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_242.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Dương xỉ, rêu và cây tuế tầng thấp",
        "size": {
          "length_m": 9,
          "height_m": 4
        },
        "fossil_location": "Tây Bắc Mỹ & Bồ Đào Nha",
        "continent": "Laurasia",
        "habitat": "Rừng thưa ven sông",
        "period_mya": "155-150",
        "description": "Nổi tiếng với 17 tấm sừng hình thoi xếp dọc lưng để điều nhiệt/phô trương và chùm 4 gai nhọn ở chóp đuôi (Thagomizer) làm vũ khí.",
        "description_long": "Khủng long kiếm bản lưng Stegosaurus (Stegosaurus stenops) thuộc giai đoạn/không gian Jurassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 155-150 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Dương xỉ, rêu và cây tuế tầng thấp.\n• Môi trường đặc trưng: Rừng thưa ven sông (Laurasia).\n• Địa điểm phát hiện / Quan sát: Tây Bắc Mỹ & Bồ Đào Nha.\n\nĐiểm nhấn khoa học: Nổi tiếng với 17 tấm sừng hình thoi xếp dọc lưng để điều nhiệt/phô trương và chùm 4 gai nhọn ở chóp đuôi (Thagomizer) làm vũ khí."
      },
      {
        "id": 243,
        "name_vn": "Chim thủy tổ Archaeopteryx",
        "name_en": "Archaeopteryx lithographica",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23052e16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23166534%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322c55e%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322c55e%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%85%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EArchaeopteryx%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_243.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Bắt côn trùng và thằn lằn nhỏ",
        "size": {
          "length_m": 0.5,
          "height_m": 0.25
        },
        "fossil_location": "Đá vôi Solnhofen, Đức",
        "continent": "Quần đảo Châu Âu cổ",
        "habitat": "Đảo san hô nhiệt đới ven đầm phá",
        "period_mya": "150",
        "description": "Hóa thạch chuyển tiếp kinh điển mang lông vũ bay của Chim nhưng vẫn giữ hàm có răng nhọn, ngón cánh có vuốt và đuôi xương dài của Khủng long.",
        "description_long": "Chim thủy tổ Archaeopteryx (Archaeopteryx lithographica) thuộc giai đoạn/không gian Jurassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 150 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Bắt côn trùng và thằn lằn nhỏ.\n• Môi trường đặc trưng: Đảo san hô nhiệt đới ven đầm phá (Quần đảo Châu Âu cổ).\n• Địa điểm phát hiện / Quan sát: Đá vôi Solnhofen, Đức.\n\nĐiểm nhấn khoa học: Hóa thạch chuyển tiếp kinh điển mang lông vũ bay của Chim nhưng vẫn giữ hàm có răng nhọn, ngón cánh có vuốt và đuôi xương dài của Khủng long."
      },
      {
        "id": 244,
        "name_vn": "Khủng long đuôi roi Diplodocus",
        "name_en": "Diplodocus carnegii",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23052e16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23166534%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322c55e%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322c55e%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%95%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EDiplodocus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_244.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Tuốt lá thông và dương xỉ ven sông",
        "size": {
          "length_m": 27,
          "height_m": 4.6
        },
        "fossil_location": "Tây Hoa Kỳ (Wyoming, Montana)",
        "continent": "Laurasia",
        "habitat": "Bình nguyên ven sông lớn",
        "period_mya": "154-152",
        "description": "Chiếc đuôi dài hơn 14 mét gồm 80 đốt sống thon nhỏ dần có thể quất mạnh phá rào cản âm thanh tạo tiếng nổ đe dọa kẻ thù.",
        "description_long": "Khủng long đuôi roi Diplodocus (Diplodocus carnegii) thuộc giai đoạn/không gian Jurassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 154-152 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Tuốt lá thông và dương xỉ ven sông.\n• Môi trường đặc trưng: Bình nguyên ven sông lớn (Laurasia).\n• Địa điểm phát hiện / Quan sát: Tây Hoa Kỳ (Wyoming, Montana).\n\nĐiểm nhấn khoa học: Chiếc đuôi dài hơn 14 mét gồm 80 đốt sống thon nhỏ dần có thể quất mạnh phá rào cản âm thanh tạo tiếng nổ đe dọa kẻ thù."
      },
      {
        "id": 245,
        "name_vn": "Bò sát cổ rắn biển Liopleurodon",
        "name_en": "Liopleurodon ferox",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23052e16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23166534%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2322c55e%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2322c55e%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%8A%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ELiopleurodon%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_245.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Săn ngư long, mực và cá lớn",
        "size": {
          "length_m": 7,
          "height_m": 1.8
        },
        "fossil_location": "Anh, Pháp, Đức, Nga",
        "continent": "Biển Châu Âu cổ",
        "habitat": "Vùng biển ấm sâu vừa",
        "period_mya": "166-155",
        "description": "Bò sát biển Pliosaur bơi bằng cả 4 chân chèo đồng bộ và có hai lỗ mũi định hướng mùi máu con mồi từ rất xa dưới nước.",
        "description_long": "Bò sát cổ rắn biển Liopleurodon (Liopleurodon ferox) thuộc giai đoạn/không gian Jurassic (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 166-155 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn ngư long, mực và cá lớn.\n• Môi trường đặc trưng: Vùng biển ấm sâu vừa (Biển Châu Âu cổ).\n• Địa điểm phát hiện / Quan sát: Anh, Pháp, Đức, Nga.\n\nĐiểm nhấn khoa học: Bò sát biển Pliosaur bơi bằng cả 4 chân chèo đồng bộ và có hai lỗ mũi định hướng mùi máu con mồi từ rất xa dưới nước."
      }
    ]
  },
  {
    "period": "Cretaceous",
    "start_mya": 145,
    "end_mya": 66,
    "era": "Mesozoic (Đại Trung Sinh)",
    "notable_environment": "Thực vật có hoa (Angiosperms) bùng nổ khoe sắc, khủng long tiến hóa đa dạng cực đại trước khi thiên thạch Chicxulub khép lại Đại Trung Sinh 66 triệu năm trước.",
    "creatures": [
      {
        "id": 8,
        "name_vn": "Khủng long bạo chúa T-Rex",
        "name_en": "Tyrannosaurus rex",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/t-rex-thumb.png",
        "modelUrl": "/models/T-rex/ps1low_poly_t-rex.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Siêu săn mồi ăn thịt trên cạn",
        "size": {
          "length_m": 12.4,
          "height_m": 4
        },
        "fossil_location": "Montana, South Dakota (Mỹ) & Canada",
        "continent": "Laramidia (Bắc Mỹ)",
        "habitat": "Đồng bằng ven sông và rừng cận nhiệt",
        "period_mya": "68-66",
        "description": "Sở hữu lực cắn mạnh nhất giới động vật trên cạn (~6 tấn), thị giác hai mắt sắc hơn đại bàng và khứu giác cực nhạy.",
        "description_long": "Khủng long bạo chúa T-Rex (Tyrannosaurus rex) thuộc giai đoạn/không gian Cretaceous (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 68-66 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Siêu săn mồi ăn thịt trên cạn.\n• Môi trường đặc trưng: Đồng bằng ven sông và rừng cận nhiệt (Laramidia (Bắc Mỹ)).\n• Địa điểm phát hiện / Quan sát: Montana, South Dakota (Mỹ) & Canada.\n\nĐiểm nhấn khoa học: Sở hữu lực cắn mạnh nhất giới động vật trên cạn (~6 tấn), thị giác hai mắt sắc hơn đại bàng và khứu giác cực nhạy."
      },
      {
        "id": 99,
        "name_vn": "Thằn lằn biển khổng lồ Mosasaurus",
        "name_en": "Mosasaurus hoffmannii",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/mosasaurus_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_99.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Cá lớn, rùa biển, cúc đá & bò sát biển",
        "size": {
          "length_m": 17,
          "height_m": 3
        },
        "fossil_location": "Hà Lan (Maastricht) & Bắc Mỹ",
        "continent": "Đại Tây Dương cổ & Đường biển Nội Tây",
        "habitat": "Đại dương ấm tầng mặt",
        "period_mya": "70-66",
        "description": "Chúa tể đại dương cuối kỷ Phấn Trắng có họ hàng với kỳ đà hiện đại, sở hữu hàng răng phụ thứ hai trên vòm họng khóa chặt con mồi.",
        "description_long": "Thằn lằn biển khổng lồ Mosasaurus (Mosasaurus hoffmannii) thuộc giai đoạn/không gian Cretaceous (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 70-66 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Cá lớn, rùa biển, cúc đá & bò sát biển.\n• Môi trường đặc trưng: Đại dương ấm tầng mặt (Đại Tây Dương cổ & Đường biển Nội Tây).\n• Địa điểm phát hiện / Quan sát: Hà Lan (Maastricht) & Bắc Mỹ.\n\nĐiểm nhấn khoa học: Chúa tể đại dương cuối kỷ Phấn Trắng có họ hàng với kỳ đà hiện đại, sở hữu hàng răng phụ thứ hai trên vòm họng khóa chặt con mồi.",
        "isVip": true,
        "price": 100
      },
      {
        "id": 100,
        "name_vn": "Khủng long gai buồm Spinosaurus",
        "name_en": "Spinosaurus aegyptiacus",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/spinosaurus_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_100.glb",
        "scale": 2,
        "region": "Africa",
        "diet": "Chuyên săn cá đao khổng lồ Onchopristis",
        "size": {
          "length_m": 15.5,
          "height_m": 5.5
        },
        "fossil_location": "Ai Cập & Morocco (Bắc Phi)",
        "continent": "Gondwana (Châu Phi)",
        "habitat": "Hệ thống sông ngòi và rừng ngập mặn",
        "period_mya": "99-93.5",
        "description": "Khủng long ăn thịt dài nhất thế giới, thích nghi đời sống bán thủy sinh với xương đặc nặng, mõm cá sấu cảm biến áp suất và đuôi dẹt như mái chèo.",
        "description_long": "Khủng long gai buồm Spinosaurus (Spinosaurus aegyptiacus) thuộc giai đoạn/không gian Cretaceous (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 99-93.5 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Chuyên săn cá đao khổng lồ Onchopristis.\n• Môi trường đặc trưng: Hệ thống sông ngòi và rừng ngập mặn (Gondwana (Châu Phi)).\n• Địa điểm phát hiện / Quan sát: Ai Cập & Morocco (Bắc Phi).\n\nĐiểm nhấn khoa học: Khủng long ăn thịt dài nhất thế giới, thích nghi đời sống bán thủy sinh với xương đặc nặng, mõm cá sấu cảm biến áp suất và đuôi dẹt như mái chèo.",
        "isVip": true,
        "price": 1500
      },
      {
        "id": 246,
        "name_vn": "Khủng long ba sừng Triceratops",
        "name_en": "Triceratops horridus",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230f766e%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2310b981%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2310b981%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ETriceratops%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_246.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Thực vật bụi thấp, cọ và dương xỉ",
        "size": {
          "length_m": 9,
          "height_m": 3
        },
        "fossil_location": "Bắc Mỹ (Montana, Wyoming, Colorado)",
        "continent": "Bắc Mỹ",
        "habitat": "Đồng bằng ven sông cùng thời T-Rex",
        "period_mya": "68-66",
        "description": "Đối thủ truyền kiếp của T-Rex với hai sừng trán dài hơn 1 mét, diềm xương cổ khổng lồ làm lá chắn và bộ mỏ vẹt kèm 800 chiếc răng nghiền.",
        "description_long": "Khủng long ba sừng Triceratops (Triceratops horridus) thuộc giai đoạn/không gian Cretaceous (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 68-66 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Thực vật bụi thấp, cọ và dương xỉ.\n• Môi trường đặc trưng: Đồng bằng ven sông cùng thời T-Rex (Bắc Mỹ).\n• Địa điểm phát hiện / Quan sát: Bắc Mỹ (Montana, Wyoming, Colorado).\n\nĐiểm nhấn khoa học: Đối thủ truyền kiếp của T-Rex với hai sừng trán dài hơn 1 mét, diềm xương cổ khổng lồ làm lá chắn và bộ mỏ vẹt kèm 800 chiếc răng nghiền."
      },
      {
        "id": 247,
        "name_vn": "Khủng long lông vũ tốc độ Velociraptor",
        "name_en": "Velociraptor mongoliensis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230f766e%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2310b981%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2310b981%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%85%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EVelociraptor%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_247.glb",
        "scale": 2,
        "region": "Asia",
        "diet": "Săn khủng long nhỏ và động vật có vú",
        "size": {
          "length_m": 2,
          "height_m": 0.5
        },
        "fossil_location": "Sa mạc Gobi, Mông Cổ & Trung Quốc",
        "continent": "Châu Á",
        "habitat": "Đồi cát sa mạc khô cằn",
        "period_mya": "75-71",
        "description": "Thực tế chỉ to bằng một con gà tây lớn phủ đầy lông vũ, nổi bật với chiếc móng vuốt cong hình lưỡi liềm dài 6,5cm ở ngón chân thứ hai.",
        "description_long": "Khủng long lông vũ tốc độ Velociraptor (Velociraptor mongoliensis) thuộc giai đoạn/không gian Cretaceous (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 75-71 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn khủng long nhỏ và động vật có vú.\n• Môi trường đặc trưng: Đồi cát sa mạc khô cằn (Châu Á).\n• Địa điểm phát hiện / Quan sát: Sa mạc Gobi, Mông Cổ & Trung Quốc.\n\nĐiểm nhấn khoa học: Thực tế chỉ to bằng một con gà tây lớn phủ đầy lông vũ, nổi bật với chiếc móng vuốt cong hình lưỡi liềm dài 6,5cm ở ngón chân thứ hai."
      },
      {
        "id": 248,
        "name_vn": "Chúa tể bầu trời Quetzalcoatlus",
        "name_en": "Quetzalcoatlus northropi",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230f766e%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2310b981%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2310b981%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%9B%A9%EF%B8%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EQuetzalcoatlus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_248.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Săn khủng long con và động vật nhỏ trên cạn",
        "size": {
          "length_m": 11,
          "height_m": 5.2
        },
        "fossil_location": "Texas, Hoa Kỳ",
        "continent": "Bắc Mỹ",
        "habitat": "Đồng bằng nội địa khô ráo",
        "period_mya": "68-66",
        "description": "Sinh vật biết bay lớn nhất lịch sử Trái Đất: khi đứng trên đất cao ngang hươu cao cổ (5,2m) và sải cánh rộng 11m ngang một chiếc máy bay tiêm kích nhỏ!",
        "description_long": "Chúa tể bầu trời Quetzalcoatlus (Quetzalcoatlus northropi) thuộc giai đoạn/không gian Cretaceous (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 68-66 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn khủng long con và động vật nhỏ trên cạn.\n• Môi trường đặc trưng: Đồng bằng nội địa khô ráo (Bắc Mỹ).\n• Địa điểm phát hiện / Quan sát: Texas, Hoa Kỳ.\n\nĐiểm nhấn khoa học: Sinh vật biết bay lớn nhất lịch sử Trái Đất: khi đứng trên đất cao ngang hươu cao cổ (5,2m) và sải cánh rộng 11m ngang một chiếc máy bay tiêm kích nhỏ!",
        "isVip": true,
        "price": 1800
      },
      {
        "id": 249,
        "name_vn": "Xe tăng sống Ankylosaurus",
        "name_en": "Ankylosaurus magniventris",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2314532d%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230f766e%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2310b981%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2310b981%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%A2%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EAnkylosaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_249.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Thực vật thân mềm sát mặt đất",
        "size": {
          "length_m": 8,
          "height_m": 1.7
        },
        "fossil_location": "Tây Bắc Mỹ",
        "continent": "Bắc Mỹ",
        "habitat": "Rừng ven biển ấm ẩm",
        "period_mya": "68-66",
        "description": "Toàn thân kể cả mí mắt đều bọc giáp xương cứng, đuôi mang chùy xương nặng 30kg vung đập đủ sức làm gãy cổ chân của T-Rex.",
        "description_long": "Xe tăng sống Ankylosaurus (Ankylosaurus magniventris) thuộc giai đoạn/không gian Cretaceous (Mesozoic (Đại Trung Sinh)), có niên đại khoảng 68-66 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Thực vật thân mềm sát mặt đất.\n• Môi trường đặc trưng: Rừng ven biển ấm ẩm (Bắc Mỹ).\n• Địa điểm phát hiện / Quan sát: Tây Bắc Mỹ.\n\nĐiểm nhấn khoa học: Toàn thân kể cả mí mắt đều bọc giáp xương cứng, đuôi mang chùy xương nặng 30kg vung đập đủ sức làm gãy cổ chân của T-Rex."
      }
    ]
  },
  {
    "period": "Paleogene",
    "start_mya": 66,
    "end_mya": 23,
    "era": "Cenozoic (Đại Tân Sinh)",
    "notable_environment": "Sau khi khủng long phi-chim tuyệt chủng, Động vật có vú, Chim khổng lồ và Bò sát máu lạnh tiến hóa bùng nổ lấp đầy mọi ngách sinh thái.",
    "creatures": [
      {
        "id": 250,
        "name_vn": "Siêu trăn khổng lồ Titanoboa",
        "name_en": "Titanoboa cerrejonensis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23365314%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%233f6212%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2384cc16%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2384cc16%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%8D%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ETitanoboa%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_250.glb",
        "scale": 2,
        "region": "SouthAmerica",
        "diet": "Nuốt chửng cá sấu cổ và rùa mai lớn",
        "size": {
          "length_m": 13,
          "height_m": 1
        },
        "fossil_location": "Mỏ than Cerrejón, Colombia",
        "continent": "Nam Mỹ",
        "habitat": "Rừng mưa nhiệt đới đầm lầy nóng ẩm",
        "period_mya": "60-58",
        "description": "Loài rắn lớn nhất mọi thời đại dài 13 mét, nặng hơn 1,1 tấn — minh chứng cho khí hậu xích đạo cực nóng sau thời khủng long.",
        "description_long": "Siêu trăn khổng lồ Titanoboa (Titanoboa cerrejonensis) thuộc giai đoạn/không gian Paleogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 60-58 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Nuốt chửng cá sấu cổ và rùa mai lớn.\n• Môi trường đặc trưng: Rừng mưa nhiệt đới đầm lầy nóng ẩm (Nam Mỹ).\n• Địa điểm phát hiện / Quan sát: Mỏ than Cerrejón, Colombia.\n\nĐiểm nhấn khoa học: Loài rắn lớn nhất mọi thời đại dài 13 mét, nặng hơn 1,1 tấn — minh chứng cho khí hậu xích đạo cực nóng sau thời khủng long.",
        "isVip": true,
        "price": 1600
      },
      {
        "id": 251,
        "name_vn": "Cá voi cổ đại sát thủ Basilosaurus",
        "name_en": "Basilosaurus cetoides",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23365314%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%233f6212%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2384cc16%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2384cc16%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%8B%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EBasilosaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_251.glb",
        "scale": 2,
        "region": "Africa",
        "diet": "Săn cá mập và các loài cá voi nhỏ khác",
        "size": {
          "length_m": 18,
          "height_m": 2
        },
        "fossil_location": "Thung lũng Cá voi (Ai Cập) & Mỹ",
        "continent": "Biển Tethys & Đại Tây Dương",
        "habitat": "Vùng biển nông ấm áp",
        "period_mya": "41-34",
        "description": "Dù tên có đuôi \"-saurus\" vì ban đầu bị tưởng nhầm là bò sát, đây thực chất là cá voi cổ đại vẫn còn giữ đôi chân sau nhỏ xíu tiêu giảm!",
        "description_long": "Cá voi cổ đại sát thủ Basilosaurus (Basilosaurus cetoides) thuộc giai đoạn/không gian Paleogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 41-34 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn cá mập và các loài cá voi nhỏ khác.\n• Môi trường đặc trưng: Vùng biển nông ấm áp (Biển Tethys & Đại Tây Dương).\n• Địa điểm phát hiện / Quan sát: Thung lũng Cá voi (Ai Cập) & Mỹ.\n\nĐiểm nhấn khoa học: Dù tên có đuôi \"-saurus\" vì ban đầu bị tưởng nhầm là bò sát, đây thực chất là cá voi cổ đại vẫn còn giữ đôi chân sau nhỏ xíu tiêu giảm!"
      },
      {
        "id": 252,
        "name_vn": "Thú khổng lồ không sừng Paraceratherium",
        "name_en": "Paraceratherium transouralicum",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23365314%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%233f6212%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2384cc16%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2384cc16%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EParaceratherium%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_252.glb",
        "scale": 2,
        "region": "Asia",
        "diet": "Lá ngọn cây cao trên thảo nguyên",
        "size": {
          "length_m": 7.5,
          "height_m": 4.8
        },
        "fossil_location": "Mông Cổ, Trung Quốc, Pakistan, Kazakhstan",
        "continent": "Châu Á",
        "habitat": "Rừng thưa và thảo nguyên khô",
        "period_mya": "34-23",
        "description": "Động vật có vú sống trên cạn lớn nhất lịch sử Trái Đất (nặng tới 17–20 tấn, gấp 3–4 lần voi châu Phi hiện đại), họ hàng cổ của tê giác.",
        "description_long": "Thú khổng lồ không sừng Paraceratherium (Paraceratherium transouralicum) thuộc giai đoạn/không gian Paleogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 34-23 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Lá ngọn cây cao trên thảo nguyên.\n• Môi trường đặc trưng: Rừng thưa và thảo nguyên khô (Châu Á).\n• Địa điểm phát hiện / Quan sát: Mông Cổ, Trung Quốc, Pakistan, Kazakhstan.\n\nĐiểm nhấn khoa học: Động vật có vú sống trên cạn lớn nhất lịch sử Trái Đất (nặng tới 17–20 tấn, gấp 3–4 lần voi châu Phi hiện đại), họ hàng cổ của tê giác."
      },
      {
        "id": 253,
        "name_vn": "Chim khủng bố khổng lồ Gastornis",
        "name_en": "Gastornis gigantea",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23365314%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%233f6212%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2384cc16%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2384cc16%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%A4%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EGastornis%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_253.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Quả hạt vỏ cứng (từng bị nghi ăn thịt ngựa cổ)",
        "size": {
          "length_m": 2,
          "height_m": 2
        },
        "fossil_location": "Châu Âu, Bắc Mỹ, Trung Quốc",
        "continent": "Laurasia",
        "habitat": "Rừng rậm cận nhiệt đới",
        "period_mya": "56-45",
        "description": "Loài chim không bay cao 2 mét với chiếc mỏ khổng lồ khỏe đến mức bổ vỡ dễ dàng các loại hạt cứng nhất.",
        "description_long": "Chim khủng bố khổng lồ Gastornis (Gastornis gigantea) thuộc giai đoạn/không gian Paleogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 56-45 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Quả hạt vỏ cứng (từng bị nghi ăn thịt ngựa cổ).\n• Môi trường đặc trưng: Rừng rậm cận nhiệt đới (Laurasia).\n• Địa điểm phát hiện / Quan sát: Châu Âu, Bắc Mỹ, Trung Quốc.\n\nĐiểm nhấn khoa học: Loài chim không bay cao 2 mét với chiếc mỏ khổng lồ khỏe đến mức bổ vỡ dễ dàng các loại hạt cứng nhất."
      },
      {
        "id": 254,
        "name_vn": "Thú móng guốc ăn thịt Andrewsarchus",
        "name_en": "Andrewsarchus mongoliensis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23365314%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%233f6212%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2384cc16%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2384cc16%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%97%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EAndrewsarchus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_254.glb",
        "scale": 2,
        "region": "Asia",
        "diet": "Ăn thịt & ăn xác cỡ lớn ven biển",
        "size": {
          "length_m": 4,
          "height_m": 1.6
        },
        "fossil_location": "Nội Mông, Trung Quốc",
        "continent": "Châu Á",
        "habitat": "Đồng bằng và bờ biển",
        "period_mya": "45-36",
        "description": "Sở hữu hộp sọ dài tới 83cm (lớn nhất trong mọi loài thú ăn thịt trên cạn), bất ngờ lại có quan hệ họ hàng gần với hà mã và cá voi!",
        "description_long": "Thú móng guốc ăn thịt Andrewsarchus (Andrewsarchus mongoliensis) thuộc giai đoạn/không gian Paleogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 45-36 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn thịt & ăn xác cỡ lớn ven biển.\n• Môi trường đặc trưng: Đồng bằng và bờ biển (Châu Á).\n• Địa điểm phát hiện / Quan sát: Nội Mông, Trung Quốc.\n\nĐiểm nhấn khoa học: Sở hữu hộp sọ dài tới 83cm (lớn nhất trong mọi loài thú ăn thịt trên cạn), bất ngờ lại có quan hệ họ hàng gần với hà mã và cá voi!"
      },
      {
        "id": 255,
        "name_vn": "Ngựa thủy tổ tí hon Eohippus",
        "name_en": "Hyracotherium (Eohippus)",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23365314%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%233f6212%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2384cc16%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2384cc16%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%8E%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EHyracotherium%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_255.glb",
        "scale": 2,
        "region": "NorthAmerica",
        "diet": "Lá non, trái cây rụng và chồi mềm",
        "size": {
          "length_m": 0.6,
          "height_m": 0.3
        },
        "fossil_location": "Bắc Mỹ & Tây Âu",
        "continent": "Bắc Mỹ & Châu Âu",
        "habitat": "Tầng đáy rừng rậm rạp",
        "period_mya": "56-47",
        "description": "Tổ tiên đầu tiên của loài ngựa chỉ nhỏ bằng một chú chó Fox Terrier với 4 ngón ở chân trước và 3 ngón ở chân sau.",
        "description_long": "Ngựa thủy tổ tí hon Eohippus (Hyracotherium (Eohippus)) thuộc giai đoạn/không gian Paleogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 56-47 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Lá non, trái cây rụng và chồi mềm.\n• Môi trường đặc trưng: Tầng đáy rừng rậm rạp (Bắc Mỹ & Châu Âu).\n• Địa điểm phát hiện / Quan sát: Bắc Mỹ & Tây Âu.\n\nĐiểm nhấn khoa học: Tổ tiên đầu tiên của loài ngựa chỉ nhỏ bằng một chú chó Fox Terrier với 4 ngón ở chân trước và 3 ngón ở chân sau."
      }
    ]
  },
  {
    "period": "Neogene",
    "start_mya": 23,
    "end_mya": 2.58,
    "era": "Cenozoic (Đại Tân Sinh)",
    "notable_environment": "Các dãy núi Himalaya và Andes trồi cao, đồng cỏ Savanna trải rộng khắp các lục địa, đại dương chứng kiến cuộc chiến giữa Siêu cá mập và Cá nhà táng săn mồi.",
    "creatures": [
      {
        "id": 101,
        "name_vn": "Siêu cá mập Megalodon",
        "name_en": "Otodus megalodon",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/megalodon_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_101.glb",
        "scale": 2,
        "region": "Ocean",
        "diet": "Săn cá voi tấm sừng, hải cẩu & rùa biển lớn",
        "size": {
          "length_m": 18,
          "height_m": 4.5
        },
        "fossil_location": "Toàn cầu (Trừ vùng cực băng giá)",
        "continent": "Đại dương toàn cầu",
        "habitat": "Đại dương nhiệt đới & ôn đới",
        "period_mya": "23-3.6",
        "description": "Loài cá mập lớn nhất từng tồn tại nặng 50–60 tấn, răng dài 18cm bằng bàn tay người và lực cắn 18 tấn nghiền vỡ lồng ngực cá voi.",
        "description_long": "Siêu cá mập Megalodon (Otodus megalodon) thuộc giai đoạn/không gian Neogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 23-3.6 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn cá voi tấm sừng, hải cẩu & rùa biển lớn.\n• Môi trường đặc trưng: Đại dương nhiệt đới & ôn đới (Đại dương toàn cầu).\n• Địa điểm phát hiện / Quan sát: Toàn cầu (Trừ vùng cực băng giá).\n\nĐiểm nhấn khoa học: Loài cá mập lớn nhất từng tồn tại nặng 50–60 tấn, răng dài 18cm bằng bàn tay người và lực cắn 18 tấn nghiền vỡ lồng ngực cá voi.",
        "isVip": true,
        "price": 3000
      },
      {
        "id": 256,
        "name_vn": "Cá nhà táng sát thủ Livyatan",
        "name_en": "Livyatan melvillei",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e293b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230f4c81%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2338bdf8%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%B3%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ELivyatan%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_256.glb",
        "scale": 2,
        "region": "SouthAmerica",
        "diet": "Săn cá voi vừa và cạnh tranh trực tiếp với Megalodon",
        "size": {
          "length_m": 16.5,
          "height_m": 3.8
        },
        "fossil_location": "Sa mạc Pisco, Peru",
        "continent": "Thái Bình Dương cổ",
        "habitat": "Đại dương giàu cá voi tầng mặt",
        "period_mya": "9.9-8.9",
        "description": "Đối thủ ngang cơ duy nhất của Megalodon: sở hữu những chiếc răng cắn con mồi lớn nhất giới động vật (dài tới 36cm!).",
        "description_long": "Cá nhà táng sát thủ Livyatan (Livyatan melvillei) thuộc giai đoạn/không gian Neogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 9.9-8.9 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn cá voi vừa và cạnh tranh trực tiếp với Megalodon.\n• Môi trường đặc trưng: Đại dương giàu cá voi tầng mặt (Thái Bình Dương cổ).\n• Địa điểm phát hiện / Quan sát: Sa mạc Pisco, Peru.\n\nĐiểm nhấn khoa học: Đối thủ ngang cơ duy nhất của Megalodon: sở hữu những chiếc răng cắn con mồi lớn nhất giới động vật (dài tới 36cm!).",
        "isVip": true,
        "price": 2200
      },
      {
        "id": 257,
        "name_vn": "Chim săn mồi Nam Mỹ Phorusrhacos",
        "name_en": "Phorusrhacos longissimus",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e293b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230f4c81%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2338bdf8%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%85%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPhorusrhacos%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_257.glb",
        "scale": 2,
        "region": "SouthAmerica",
        "diet": "Thú ăn cỏ cỡ vừa trên thảo nguyên",
        "size": {
          "length_m": 2.5,
          "height_m": 2.5
        },
        "fossil_location": "Patagonia, Argentina",
        "continent": "Nam Mỹ cô lập",
        "habitat": "Đồng cỏ Pampas cổ đại",
        "period_mya": "20-13",
        "description": "Chim chạy tốc độ tới 50 km/h với chiếc mỏ móc nhọn như rìu chim ưng chuyên mổ gãy sống lưng con mồi.",
        "description_long": "Chim săn mồi Nam Mỹ Phorusrhacos (Phorusrhacos longissimus) thuộc giai đoạn/không gian Neogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 20-13 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Thú ăn cỏ cỡ vừa trên thảo nguyên.\n• Môi trường đặc trưng: Đồng cỏ Pampas cổ đại (Nam Mỹ cô lập).\n• Địa điểm phát hiện / Quan sát: Patagonia, Argentina.\n\nĐiểm nhấn khoa học: Chim chạy tốc độ tới 50 km/h với chiếc mỏ móc nhọn như rìu chim ưng chuyên mổ gãy sống lưng con mồi."
      },
      {
        "id": 258,
        "name_vn": "Cá sấu Caiman khổng lồ Purussaurus",
        "name_en": "Purussaurus brasiliensis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e293b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230f4c81%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2338bdf8%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%8A%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EPurussaurus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_258.glb",
        "scale": 2,
        "region": "SouthAmerica",
        "diet": "Thú khổng lồ, rùa mai lớn, cá heo sông",
        "size": {
          "length_m": 11.5,
          "height_m": 1.8
        },
        "fossil_location": "Lưu vực Amazon (Brazil, Peru, Colombia)",
        "continent": "Nam Mỹ",
        "habitat": "Đầm lầy Pebas tiền-Amazon",
        "period_mya": "13-5.3",
        "description": "Một trong những loài cá sấu lớn nhất lịch sử dài gần 12m, hộp sọ cực rộng tạo lực ngoạm gần 7 tấn.",
        "description_long": "Cá sấu Caiman khổng lồ Purussaurus (Purussaurus brasiliensis) thuộc giai đoạn/không gian Neogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 13-5.3 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Thú khổng lồ, rùa mai lớn, cá heo sông.\n• Môi trường đặc trưng: Đầm lầy Pebas tiền-Amazon (Nam Mỹ).\n• Địa điểm phát hiện / Quan sát: Lưu vực Amazon (Brazil, Peru, Colombia).\n\nĐiểm nhấn khoa học: Một trong những loài cá sấu lớn nhất lịch sử dài gần 12m, hộp sọ cực rộng tạo lực ngoạm gần 7 tấn."
      },
      {
        "id": 259,
        "name_vn": "Voi răng cuốc Deinotherium",
        "name_en": "Deinotherium giganteum",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e293b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230f4c81%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2338bdf8%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%98%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EDeinotherium%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_259.glb",
        "scale": 2,
        "region": "Africa",
        "diet": "Cành lá cây gỗ trong rừng thưa",
        "size": {
          "length_m": 5,
          "height_m": 4.2
        },
        "fossil_location": "Châu Âu, Châu Á & Đông Phi",
        "continent": "Cựu Lục Địa",
        "habitat": "Hành lang rừng dọc sông hồ",
        "period_mya": "20-1.8",
        "description": "Họ hàng voi khổng lồ kỳ lạ có cặp ngà không mọc từ hàm trên mà mọc cắm cong quặp xuống dưới từ cằm dưới để cạo vỏ và kéo cành cây.",
        "description_long": "Voi răng cuốc Deinotherium (Deinotherium giganteum) thuộc giai đoạn/không gian Neogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 20-1.8 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Cành lá cây gỗ trong rừng thưa.\n• Môi trường đặc trưng: Hành lang rừng dọc sông hồ (Cựu Lục Địa).\n• Địa điểm phát hiện / Quan sát: Châu Âu, Châu Á & Đông Phi.\n\nĐiểm nhấn khoa học: Họ hàng voi khổng lồ kỳ lạ có cặp ngà không mọc từ hàm trên mà mọc cắm cong quặp xuống dưới từ cằm dưới để cạo vỏ và kéo cành cây."
      },
      {
        "id": 260,
        "name_vn": "Vượn người phương Nam Australopithecus",
        "name_en": "Australopithecus afarensis (Lucy)",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e293b%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230f4c81%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%2338bdf8%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%90%92%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EAustralopithecus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_260.glb",
        "scale": 2,
        "region": "Africa",
        "diet": "Ăn tạp (Trái cây, củ hạt, chồi lá, côn trùng)",
        "size": {
          "length_m": 1.2,
          "height_m": 1.2
        },
        "fossil_location": "Hadar (Ethiopia) & Tanzania",
        "continent": "Đông Phi",
        "habitat": "Thảo nguyên xen rừng thưa Savanna",
        "period_mya": "3.9-2.9",
        "description": "Tổ tiên nổi tiếng qua bộ xương hóa thạch \"Lucy\", đã đi thẳng hoàn toàn bằng hai chân trên mặt đất trước cả khi não bộ phát triển lớn.",
        "description_long": "Vượn người phương Nam Australopithecus (Australopithecus afarensis (Lucy)) thuộc giai đoạn/không gian Neogene (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 3.9-2.9 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn tạp (Trái cây, củ hạt, chồi lá, côn trùng).\n• Môi trường đặc trưng: Thảo nguyên xen rừng thưa Savanna (Đông Phi).\n• Địa điểm phát hiện / Quan sát: Hadar (Ethiopia) & Tanzania.\n\nĐiểm nhấn khoa học: Tổ tiên nổi tiếng qua bộ xương hóa thạch \"Lucy\", đã đi thẳng hoàn toàn bằng hai chân trên mặt đất trước cả khi não bộ phát triển lớn."
      }
    ]
  },
  {
    "period": "Quaternary",
    "start_mya": 2.58,
    "end_mya": 0,
    "era": "Cenozoic (Đại Tân Sinh)",
    "notable_environment": "Chu kỳ Băng hà vĩ đại với dàn thú lớn lông dày (Megafauna) và sự trỗi dậy của Trí tuệ loài người hiện đại làm thay đổi hoàn toàn sinh quyển.",
    "creatures": [
      {
        "id": 103,
        "name_vn": "Hổ răng kiếm Smilodon",
        "name_en": "Smilodon fatalis",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/smilodon_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_103.glb",
        "scale": 2,
        "region": "SouthAmerica",
        "diet": "Săn bò rừng cổ, ngựa, lạc đà và lười đất",
        "size": {
          "length_m": 2.2,
          "height_m": 1.1
        },
        "fossil_location": "Hố nhựa đường La Brea (California) & Nam Mỹ",
        "continent": "Châu Mỹ",
        "habitat": "Thảo nguyên lạnh và rừng thông thưa",
        "period_mya": "2.5-0.01",
        "description": "Sát thủ Kỷ Băng Hà sở hữu đôi chân trước cơ bắp vật ngã con mồi trước khi dùng cặp nanh dài 28cm cắt đứt động mạch cổ.",
        "description_long": "Hổ răng kiếm Smilodon (Smilodon fatalis) thuộc giai đoạn/không gian Quaternary (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 2.5-0.01 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Săn bò rừng cổ, ngựa, lạc đà và lười đất.\n• Môi trường đặc trưng: Thảo nguyên lạnh và rừng thông thưa (Châu Mỹ).\n• Địa điểm phát hiện / Quan sát: Hố nhựa đường La Brea (California) & Nam Mỹ.\n\nĐiểm nhấn khoa học: Sát thủ Kỷ Băng Hà sở hữu đôi chân trước cơ bắp vật ngã con mồi trước khi dùng cặp nanh dài 28cm cắt đứt động mạch cổ.",
        "isVip": true,
        "price": 2500
      },
      {
        "id": 999,
        "name_vn": "Người tinh khôn hiện đại",
        "name_en": "Homo sapiens",
        "type": "Mô hình 3D Blender",
        "image_url": "/images/human_avatar.png",
        "modelUrl": "/models/blender_creatures/creature_999.glb",
        "scale": 2,
        "region": "Africa",
        "diet": "Ăn tạp & Nấu chín bằng lửa/công nghệ",
        "size": {
          "length_m": 1.7,
          "height_m": 1.7
        },
        "fossil_location": "Khởi phát Châu Phi, lan tỏa toàn cầu & Mặt Trăng",
        "continent": "Toàn cầu",
        "habitat": "Mọi sinh cảnh & Trạm không gian",
        "period_mya": "0.3-Hiện tại",
        "description": "Loài duy nhất làm chủ ngôn ngữ trừu tượng, khoa học, công nghệ số và đang vươn tầm khám phá các hành tinh khác ngoài Trái Đất.",
        "description_long": "Người tinh khôn hiện đại (Homo sapiens) thuộc giai đoạn/không gian Quaternary (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 0.3-Hiện tại triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Ăn tạp & Nấu chín bằng lửa/công nghệ.\n• Môi trường đặc trưng: Mọi sinh cảnh & Trạm không gian (Toàn cầu).\n• Địa điểm phát hiện / Quan sát: Khởi phát Châu Phi, lan tỏa toàn cầu & Mặt Trăng.\n\nĐiểm nhấn khoa học: Loài duy nhất làm chủ ngôn ngữ trừu tượng, khoa học, công nghệ số và đang vươn tầm khám phá các hành tinh khác ngoài Trái Đất.",
        "isHuman": true
      },
      {
        "id": 261,
        "name_vn": "Voi Ma mút lông xoăn",
        "name_en": "Mammuthus primigenius",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230f172a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a5f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%237dd3fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%237dd3fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%A3%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EMammuthus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_261.glb",
        "scale": 2,
        "region": "Asia",
        "diet": "Cỏ thảo nguyên lạnh, rêu và cành bạch dương",
        "size": {
          "length_m": 5.5,
          "height_m": 3.4
        },
        "fossil_location": "Siberia (Nga), Alaska & Bắc Âu",
        "continent": "Bắc Bán Cầu",
        "habitat": "Thảo nguyên băng giá Mammoth Steppe",
        "period_mya": "0.4-0.004",
        "description": "Thích nghi hoàn hảo cái lạnh -50°C nhờ lớp lông dài 1m, lớp mỡ dày 10cm, tai nhỏ chống mất nhiệt và protein máu chống đông tự nhiên.",
        "description_long": "Voi Ma mút lông xoăn (Mammuthus primigenius) thuộc giai đoạn/không gian Quaternary (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 0.4-0.004 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Cỏ thảo nguyên lạnh, rêu và cành bạch dương.\n• Môi trường đặc trưng: Thảo nguyên băng giá Mammoth Steppe (Bắc Bán Cầu).\n• Địa điểm phát hiện / Quan sát: Siberia (Nga), Alaska & Bắc Âu.\n\nĐiểm nhấn khoa học: Thích nghi hoàn hảo cái lạnh -50°C nhờ lớp lông dài 1m, lớp mỡ dày 10cm, tai nhỏ chống mất nhiệt và protein máu chống đông tự nhiên.",
        "isVip": true,
        "price": 1900
      },
      {
        "id": 262,
        "name_vn": "Lười đất khổng lồ Megatherium",
        "name_en": "Megatherium americanum",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230f172a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a5f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%237dd3fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%237dd3fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%A5%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EMegatherium%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_262.glb",
        "scale": 2,
        "region": "SouthAmerica",
        "diet": "Lá cây, cành non và quả trên cao",
        "size": {
          "length_m": 6,
          "height_m": 4
        },
        "fossil_location": "Argentina, Uruguay, Bolivia",
        "continent": "Nam Mỹ",
        "habitat": "Thảo nguyên ôn đới và rừng thưa",
        "period_mya": "0.4-0.01",
        "description": "Trái ngược lười leo cây nhỏ bé ngày nay, Megatherium nặng tới 4 tấn (ngang voi châu Á), đứng bằng hai chân sau với bộ móng vuốt dài 40cm.",
        "description_long": "Lười đất khổng lồ Megatherium (Megatherium americanum) thuộc giai đoạn/không gian Quaternary (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 0.4-0.01 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Lá cây, cành non và quả trên cao.\n• Môi trường đặc trưng: Thảo nguyên ôn đới và rừng thưa (Nam Mỹ).\n• Địa điểm phát hiện / Quan sát: Argentina, Uruguay, Bolivia.\n\nĐiểm nhấn khoa học: Trái ngược lười leo cây nhỏ bé ngày nay, Megatherium nặng tới 4 tấn (ngang voi châu Á), đứng bằng hai chân sau với bộ móng vuốt dài 40cm."
      },
      {
        "id": 263,
        "name_vn": "Tê giác lông mượt Coelodonta",
        "name_en": "Coelodonta antiquitatis",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230f172a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a5f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%237dd3fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%237dd3fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ECoelodonta%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_263.glb",
        "scale": 2,
        "region": "Europe",
        "diet": "Cỏ cứng dưới lớp tuyết mùa đông",
        "size": {
          "length_m": 3.8,
          "height_m": 2
        },
        "fossil_location": "Siberia & Châu Âu (vẽ trên vách hang Chauvet)",
        "continent": "Á – Âu",
        "habitat": "Đồng cỏ băng giá khô lạnh",
        "period_mya": "0.46-0.014",
        "description": "Chiếc sừng trước dài hơn 1 mét dẹt sang hai bên như lưỡi xẻng chuyên dùng gạt tuyết để gặm cỏ mùa đông.",
        "description_long": "Tê giác lông mượt Coelodonta (Coelodonta antiquitatis) thuộc giai đoạn/không gian Quaternary (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 0.46-0.014 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Cỏ cứng dưới lớp tuyết mùa đông.\n• Môi trường đặc trưng: Đồng cỏ băng giá khô lạnh (Á – Âu).\n• Địa điểm phát hiện / Quan sát: Siberia & Châu Âu (vẽ trên vách hang Chauvet).\n\nĐiểm nhấn khoa học: Chiếc sừng trước dài hơn 1 mét dẹt sang hai bên như lưỡi xẻng chuyên dùng gạt tuyết để gặm cỏ mùa đông."
      },
      {
        "id": 264,
        "name_vn": "Chim Dodo đảo Mauritius",
        "name_en": "Raphus cucullatus",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230f172a%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%231e3a5f%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%237dd3fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%237dd3fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A6%A4%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ERaphus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/blender_creatures/creature_264.glb",
        "scale": 2,
        "region": "Africa",
        "diet": "Trái cây rụng, hạt cứng và củ rễ",
        "size": {
          "length_m": 1,
          "height_m": 0.9
        },
        "fossil_location": "Đảo Mauritius (Ấn Độ Dương)",
        "continent": "Châu Phi hải đảo",
        "habitat": "Rừng nhiệt đới hải đảo biệt lập",
        "period_mya": "0.01-1681 SCN",
        "description": "Biểu tượng cảnh tỉnh về tuyệt chủng do con người: vì sống trên đảo không có thú săn mồi nên Dodo tiêu giảm cánh và không biết sợ thủy thủ cập bến.",
        "description_long": "Chim Dodo đảo Mauritius (Raphus cucullatus) thuộc giai đoạn/không gian Quaternary (Cenozoic (Đại Tân Sinh)), có niên đại khoảng 0.01-1681 SCN triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Trái cây rụng, hạt cứng và củ rễ.\n• Môi trường đặc trưng: Rừng nhiệt đới hải đảo biệt lập (Châu Phi hải đảo).\n• Địa điểm phát hiện / Quan sát: Đảo Mauritius (Ấn Độ Dương).\n\nĐiểm nhấn khoa học: Biểu tượng cảnh tỉnh về tuyệt chủng do con người: vì sống trên đảo không có thú săn mồi nên Dodo tiêu giảm cánh và không biết sợ thủy thủ cập bến."
      }
    ]
  },
  {
    "period": "Cosmos",
    "start_mya": 13800,
    "end_mya": 0,
    "era": "Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)",
    "notable_environment": "Mở rộng ra ngoài bầu khí quyển Trái Đất: Khám phá Ngôi sao, Hành tinh đất đá, Hành tinh khí khổng lồ, Mặt trăng, Thiên thạch hủy diệt và Hố đen siêu khối lượng.",
    "creatures": [
      {
        "id": 301,
        "name_vn": "Mặt Trời (Ngôi sao lùn vàng G2V)",
        "name_en": "The Sun (Sol)",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%E2%98%80%EF%B8%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EThe%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/sun.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Phản ứng nhiệt hạch tổng hợp Hydro thành Heli",
        "size": {
          "length_m": 1392700000,
          "height_m": 1392700000
        },
        "fossil_location": "Trung tâm Hệ Mặt Trời (Nhánh Orion, Ngân Hà)",
        "continent": "Hệ Mặt Trời",
        "habitat": "Chân không vũ trụ (Nhiệt độ lõi 15 triệu °C)",
        "period_mya": "4600",
        "description": "Chiếm tới 99,86% tổng khối lượng toàn Hệ Mặt Trời; mỗi giây đốt cháy 600 triệu tấn Hydro để phát ra nguồn sáng nuôi dưỡng sự sống trên Trái Đất.",
        "description_long": "Mặt Trời (Ngôi sao lùn vàng G2V) (The Sun (Sol)) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 4600 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Phản ứng nhiệt hạch tổng hợp Hydro thành Heli.\n• Môi trường đặc trưng: Chân không vũ trụ (Nhiệt độ lõi 15 triệu °C) (Hệ Mặt Trời).\n• Địa điểm phát hiện / Quan sát: Trung tâm Hệ Mặt Trời (Nhánh Orion, Ngân Hà).\n\nĐiểm nhấn khoa học: Chiếm tới 99,86% tổng khối lượng toàn Hệ Mặt Trời; mỗi giây đốt cháy 600 triệu tấn Hydro để phát ra nguồn sáng nuôi dưỡng sự sống trên Trái Đất."
      },
      {
        "id": 302,
        "name_vn": "Mặt Trăng (Vệ tinh tự nhiên của Trái Đất)",
        "name_en": "The Moon (Luna)",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%8C%95%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EThe%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/moon.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Tương tác thủy triều hấp dẫn với Trái Đất",
        "size": {
          "length_m": 3474800,
          "height_m": 3474800
        },
        "fossil_location": "Quỹ đạo cách Trái Đất 384.400 km",
        "continent": "Hệ Địa – Nguyệt",
        "habitat": "Không khí quyển, bề mặt phủ bụi Regolith",
        "period_mya": "4510",
        "description": "Hình thành từ vụ va chạm khổng lồ giữa Trái Đất sơ khai và hành tinh Theia cỡ Sao Hỏa; lực hấp dẫn của Mặt Trăng giữ ổn định độ nghiêng trục Trái Đất.",
        "description_long": "Mặt Trăng (Vệ tinh tự nhiên của Trái Đất) (The Moon (Luna)) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 4510 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Tương tác thủy triều hấp dẫn với Trái Đất.\n• Môi trường đặc trưng: Không khí quyển, bề mặt phủ bụi Regolith (Hệ Địa – Nguyệt).\n• Địa điểm phát hiện / Quan sát: Quỹ đạo cách Trái Đất 384.400 km.\n\nĐiểm nhấn khoa học: Hình thành từ vụ va chạm khổng lồ giữa Trái Đất sơ khai và hành tinh Theia cỡ Sao Hỏa; lực hấp dẫn của Mặt Trăng giữ ổn định độ nghiêng trục Trái Đất."
      },
      {
        "id": 303,
        "name_vn": "Hành tinh Đỏ Sao Hỏa",
        "name_en": "Mars",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%94%B4%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EMars%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/mars.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Bức xạ Mặt Trời & Địa nhiệt cổ đại",
        "size": {
          "length_m": 6779000,
          "height_m": 6779000
        },
        "fossil_location": "Hành tinh thứ 4 tính từ Mặt Trời",
        "continent": "Hệ Mặt Trời Trong",
        "habitat": "Khí quyển CO₂ mỏng (95%), đất giàu Sắt Oxit",
        "period_mya": "4600",
        "description": "Sở hữu ngọn núi lửa lớn nhất Hệ Mặt Trời — Olympus Mons cao 21,9 km (gấp gần 2,5 lần đỉnh Everest) và từng có sông hồ nước lỏng cổ đại.",
        "description_long": "Hành tinh Đỏ Sao Hỏa (Mars) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 4600 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Bức xạ Mặt Trời & Địa nhiệt cổ đại.\n• Môi trường đặc trưng: Khí quyển CO₂ mỏng (95%), đất giàu Sắt Oxit (Hệ Mặt Trời Trong).\n• Địa điểm phát hiện / Quan sát: Hành tinh thứ 4 tính từ Mặt Trời.\n\nĐiểm nhấn khoa học: Sở hữu ngọn núi lửa lớn nhất Hệ Mặt Trời — Olympus Mons cao 21,9 km (gấp gần 2,5 lần đỉnh Everest) và từng có sông hồ nước lỏng cổ đại."
      },
      {
        "id": 304,
        "name_vn": "Vua hành tinh khí Sao Mộc",
        "name_en": "Jupiter",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%9F%A0%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EJupiter%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/jupiter.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Bức xạ nhiệt nội tại & Khí Hydro/Heli",
        "size": {
          "length_m": 139820000,
          "height_m": 139820000
        },
        "fossil_location": "Hành tinh thứ 5 trong Hệ Mặt Trời",
        "continent": "Hệ Mặt Trời Ngoài",
        "habitat": "Tầng mây khí Amoniac và Hydro kim loại lỏng",
        "period_mya": "4600",
        "description": "Hành tinh lớn nhất Hệ Mặt Trời với cơn bão \"Vết Đỏ Lớn\" to hơn cả Trái Đất cuộn xoáy hàng trăm năm và đóng vai trò lá chắn hút thiên thạch bảo vệ Trái Đất.",
        "description_long": "Vua hành tinh khí Sao Mộc (Jupiter) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 4600 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Bức xạ nhiệt nội tại & Khí Hydro/Heli.\n• Môi trường đặc trưng: Tầng mây khí Amoniac và Hydro kim loại lỏng (Hệ Mặt Trời Ngoài).\n• Địa điểm phát hiện / Quan sát: Hành tinh thứ 5 trong Hệ Mặt Trời.\n\nĐiểm nhấn khoa học: Hành tinh lớn nhất Hệ Mặt Trời với cơn bão \"Vết Đỏ Lớn\" to hơn cả Trái Đất cuộn xoáy hàng trăm năm và đóng vai trò lá chắn hút thiên thạch bảo vệ Trái Đất.",
        "isVip": true,
        "price": 1500
      },
      {
        "id": 305,
        "name_vn": "Chúa tể vành đai Sao Thổ",
        "name_en": "Saturn",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%AA%90%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ESaturn%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/saturn.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Khí khổng lồ Hydro & Heli khối lượng riêng thấp",
        "size": {
          "length_m": 116460000,
          "height_m": 116460000
        },
        "fossil_location": "Hành tinh thứ 6 tính từ Mặt Trời",
        "continent": "Hệ Mặt Trời Ngoài",
        "habitat": "Hệ thống vành đai băng đá rộng 282.000 km",
        "period_mya": "4600",
        "description": "Có khối lượng riêng trung bình nhỏ hơn cả nước (0,687 g/cm³) và sở hữu cơn bão hình lục giác hoàn hảo ở cực Bắc cùng vệ tinh Titan có hồ metan lỏng.",
        "description_long": "Chúa tể vành đai Sao Thổ (Saturn) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 4600 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Khí khổng lồ Hydro & Heli khối lượng riêng thấp.\n• Môi trường đặc trưng: Hệ thống vành đai băng đá rộng 282.000 km (Hệ Mặt Trời Ngoài).\n• Địa điểm phát hiện / Quan sát: Hành tinh thứ 6 tính từ Mặt Trời.\n\nĐiểm nhấn khoa học: Có khối lượng riêng trung bình nhỏ hơn cả nước (0,687 g/cm³) và sở hữu cơn bão hình lục giác hoàn hảo ở cực Bắc cùng vệ tinh Titan có hồ metan lỏng.",
        "isVip": true,
        "price": 1800
      },
      {
        "id": 306,
        "name_vn": "Thiên thạch hủy diệt Chicxulub",
        "name_en": "Chicxulub Impactor",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%E2%98%84%EF%B8%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EChicxulub%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/asteroid_chicxulub.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Động năng va chạm 100 triệu Megaton TNT",
        "size": {
          "length_m": 12000,
          "height_m": 12000
        },
        "fossil_location": "Bán đảo Yucatán, Mexico (Hố va chạm rộng 180 km)",
        "continent": "Vành đai Tiểu hành tinh -> Trái Đất",
        "habitat": "Quỹ đạo cắt ngang Trái Đất cuối kỷ Phấn Trắng",
        "period_mya": "66",
        "description": "Tiểu hành tinh giàu Iridi đường kính ~12km lao xuống Trái Đất với vận tốc 20 km/s cách đây 66 triệu năm, kích hoạt mùa đông hạt nhân xóa sổ 75% sinh giới.",
        "description_long": "Thiên thạch hủy diệt Chicxulub (Chicxulub Impactor) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 66 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Động năng va chạm 100 triệu Megaton TNT.\n• Môi trường đặc trưng: Quỹ đạo cắt ngang Trái Đất cuối kỷ Phấn Trắng (Vành đai Tiểu hành tinh -> Trái Đất).\n• Địa điểm phát hiện / Quan sát: Bán đảo Yucatán, Mexico (Hố va chạm rộng 180 km).\n\nĐiểm nhấn khoa học: Tiểu hành tinh giàu Iridi đường kính ~12km lao xuống Trái Đất với vận tốc 20 km/s cách đây 66 triệu năm, kích hoạt mùa đông hạt nhân xóa sổ 75% sinh giới."
      },
      {
        "id": 307,
        "name_vn": "Hố đen siêu khối lượng Sagittarius A*",
        "name_en": "Sagittarius A* (Supermassive Black Hole)",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%95%B3%EF%B8%8F%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3ESagittarius%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/black_hole.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Bồi tụ khí, bụi sao và bẻ cong ánh sáng",
        "size": {
          "length_m": 24000000000,
          "height_m": 24000000000
        },
        "fossil_location": "Tâm Dải Ngân Hà (Cách Trái Đất 26.670 năm ánh sáng)",
        "continent": "Trung tâm Ngân Hà",
        "habitat": "Chân trời sự kiện & Đĩa bồi tụ Plasma siêu nhiệt",
        "period_mya": "13000",
        "description": "Nặng gấp 4,3 triệu lần Mặt Trời, tạo trường hấp dẫn cực đại làm cong không-thời gian đến mức ngay cả tia sáng vượt qua Chân trời sự kiện cũng không thể thoát ra!",
        "description_long": "Hố đen siêu khối lượng Sagittarius A* (Sagittarius A* (Supermassive Black Hole)) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 13000 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Bồi tụ khí, bụi sao và bẻ cong ánh sáng.\n• Môi trường đặc trưng: Chân trời sự kiện & Đĩa bồi tụ Plasma siêu nhiệt (Trung tâm Ngân Hà).\n• Địa điểm phát hiện / Quan sát: Tâm Dải Ngân Hà (Cách Trái Đất 26.670 năm ánh sáng).\n\nĐiểm nhấn khoa học: Nặng gấp 4,3 triệu lần Mặt Trời, tạo trường hấp dẫn cực đại làm cong không-thời gian đến mức ngay cả tia sáng vượt qua Chân trời sự kiện cũng không thể thoát ra!",
        "isVip": true,
        "price": 3500
      },
      {
        "id": 308,
        "name_vn": "Sao chổi chu kỳ Halley",
        "name_en": "1P/Halley Comet",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%8C%A0%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3E1P%2FHalley%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/comet_halley.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Thăng hoa băng nước, CO và bụi silicat dưới nắng",
        "size": {
          "length_m": 15000,
          "height_m": 8000
        },
        "fossil_location": "Quỹ đạo elip dẹt từ Đám mây Oort / Kuiper",
        "continent": "Hệ Mặt Trời",
        "habitat": "Không gian băng giá liên hành tinh",
        "period_mya": "4600",
        "description": "Sao chổi ngắn hạn nổi tiếng nhất quay lại gần Trái Đất mỗi 75–76 năm một lần, tạo ra chiếc đuôi ion phát sáng dài hàng chục triệu km ngược hướng gió Mặt Trời.",
        "description_long": "Sao chổi chu kỳ Halley (1P/Halley Comet) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 4600 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Thăng hoa băng nước, CO và bụi silicat dưới nắng.\n• Môi trường đặc trưng: Không gian băng giá liên hành tinh (Hệ Mặt Trời).\n• Địa điểm phát hiện / Quan sát: Quỹ đạo elip dẹt từ Đám mây Oort / Kuiper.\n\nĐiểm nhấn khoa học: Sao chổi ngắn hạn nổi tiếng nhất quay lại gần Trái Đất mỗi 75–76 năm một lần, tạo ra chiếc đuôi ion phát sáng dài hàng chục triệu km ngược hướng gió Mặt Trời."
      },
      {
        "id": 309,
        "name_vn": "Hành tinh nhà kính Sao Kim",
        "name_en": "Venus",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%9F%A1%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EVenus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/venus.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Hiệu ứng nhà kính cực đoan (96,5% CO₂)",
        "size": {
          "length_m": 12104000,
          "height_m": 12104000
        },
        "fossil_location": "Hành tinh thứ 2 tính từ Mặt Trời",
        "continent": "Hệ Mặt Trời Trong",
        "habitat": "Mây mưa Axit Sunfuric, nhiệt độ 465°C",
        "period_mya": "4500",
        "description": "Hành tinh nóng nhất Hệ Mặt Trời (nóng chảy được cả chì), tự quay ngược chiều từ Đông sang Tây nên ở Sao Kim Mặt Trời mọc đằng Tây!",
        "description_long": "Hành tinh nhà kính Sao Kim (Venus) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 4500 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Hiệu ứng nhà kính cực đoan (96,5% CO₂).\n• Môi trường đặc trưng: Mây mưa Axit Sunfuric, nhiệt độ 465°C (Hệ Mặt Trời Trong).\n• Địa điểm phát hiện / Quan sát: Hành tinh thứ 2 tính từ Mặt Trời.\n\nĐiểm nhấn khoa học: Hành tinh nóng nhất Hệ Mặt Trời (nóng chảy được cả chì), tự quay ngược chiều từ Đông sang Tây nên ở Sao Kim Mặt Trời mọc đằng Tây!"
      },
      {
        "id": 310,
        "name_vn": "Người khổng lồ băng nghiêng trục Sao Thiên Vương",
        "name_en": "Uranus",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%94%B5%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EUranus%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/uranus.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Băng nước, Amoniac và Metan áp suất cao",
        "size": {
          "length_m": 50724000,
          "height_m": 50724000
        },
        "fossil_location": "Hành tinh thứ 7 tính từ Mặt Trời",
        "continent": "Hệ Mặt Trời Ngoài",
        "habitat": "Khí quyển lạnh nhất Hệ Mặt Trời (-224°C)",
        "period_mya": "4500",
        "description": "Trục tự quay nghiêng tới 97,8 độ khiến hành tinh này gần như nằm ngang \"lăn\" trên quỹ đạo, mỗi cực đón 42 năm ngày liên tục và 42 năm đêm tối!",
        "description_long": "Người khổng lồ băng nghiêng trục Sao Thiên Vương (Uranus) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 4500 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Băng nước, Amoniac và Metan áp suất cao.\n• Môi trường đặc trưng: Khí quyển lạnh nhất Hệ Mặt Trời (-224°C) (Hệ Mặt Trời Ngoài).\n• Địa điểm phát hiện / Quan sát: Hành tinh thứ 7 tính từ Mặt Trời.\n\nĐiểm nhấn khoa học: Trục tự quay nghiêng tới 97,8 độ khiến hành tinh này gần như nằm ngang \"lăn\" trên quỹ đạo, mỗi cực đón 42 năm ngày liên tục và 42 năm đêm tối!"
      },
      {
        "id": 311,
        "name_vn": "Mặt trăng đại dương ngầm Europa",
        "name_en": "Europa (Moon of Jupiter)",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%A7%8A%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EEuropa%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/europa.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Gia nhiệt thủy triều từ lực kéo của Sao Mộc",
        "size": {
          "length_m": 3121600,
          "height_m": 3121600
        },
        "fossil_location": "Quỹ đạo quanh Sao Mộc",
        "continent": "Hệ Vệ tinh Галилео",
        "habitat": "Vỏ băng dày 20km che phủ đại dương nước mặn sâu 100km",
        "period_mya": "4500",
        "description": "Ứng viên hàng đầu cho sự sống ngoài Trái Đất trong Hệ Mặt Trời vì ẩn dưới lớp vỏ băng nứt nẻ là đại dương nước lỏng chứa lượng nước gấp đôi Trái Đất!",
        "description_long": "Mặt trăng đại dương ngầm Europa (Europa (Moon of Jupiter)) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 4500 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Gia nhiệt thủy triều từ lực kéo của Sao Mộc.\n• Môi trường đặc trưng: Vỏ băng dày 20km che phủ đại dương nước mặn sâu 100km (Hệ Vệ tinh Галилео).\n• Địa điểm phát hiện / Quan sát: Quỹ đạo quanh Sao Mộc.\n\nĐiểm nhấn khoa học: Ứng viên hàng đầu cho sự sống ngoài Trái Đất trong Hệ Mặt Trời vì ẩn dưới lớp vỏ băng nứt nẻ là đại dương nước lỏng chứa lượng nước gấp đôi Trái Đất!"
      },
      {
        "id": 312,
        "name_vn": "Sao Neutron xung từ Pulsar",
        "name_en": "Millisecond Pulsar",
        "type": "Mô hình 3D Blender",
        "image_url": "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22256%22%20height%3D%22256%22%20viewBox%3D%220%200%20256%20256%22%3E%0A%20%20%20%20%3Cdefs%3E%0A%20%20%20%20%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23090d16%22%2F%3E%0A%20%20%20%20%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23311042%22%2F%3E%0A%20%20%20%20%20%20%3C%2FlinearGradient%3E%0A%20%20%20%20%3C%2Fdefs%3E%0A%20%20%20%20%3Crect%20width%3D%22256%22%20height%3D%22256%22%20rx%3D%2224%22%20fill%3D%22url(%23g)%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2266%22%20fill%3D%22none%22%20stroke%3D%22%23c084fc%22%20stroke-width%3D%223%22%20stroke-opacity%3D%220.45%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%22128%22%20cy%3D%22108%22%20r%3D%2250%22%20fill%3D%22%23c084fc%22%20fill-opacity%3D%220.14%22%2F%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22126%22%20font-size%3D%2268%22%20text-anchor%3D%22middle%22%3E%F0%9F%92%AB%3C%2Ftext%3E%0A%20%20%20%20%3Ctext%20x%3D%22128%22%20y%3D%22212%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-weight%3D%22bold%22%20font-size%3D%2218%22%20fill%3D%22%23ffffff%22%20text-anchor%3D%22middle%22%3EMillisecond%3C%2Ftext%3E%0A%20%20%3C%2Fsvg%3E",
        "modelUrl": "/models/planets/pulsar.glb",
        "scale": 2,
        "region": "Cosmos",
        "diet": "Từ trường cực mạnh & năng lượng quay suy sụp sao",
        "size": {
          "length_m": 20000,
          "height_m": 20000
        },
        "fossil_location": "Tàn dư vụ nổ Siêu tân tinh (Supernova)",
        "continent": "Không gian sâu Ngân Hà",
        "habitat": "Vật chất suy biến đặc khít & Chùm tia bức xạ cực",
        "period_mya": "10000",
        "description": "Lõi sao siêu đặc chỉ rộng 20km nhưng nặng hơn Mặt Trời: chỉ một thìa cà phê vật chất Sao Neutron đã nặng tới hơn 1 tỷ tấn và tự quay hàng trăm vòng mỗi giây!",
        "description_long": "Sao Neutron xung từ Pulsar (Millisecond Pulsar) thuộc giai đoạn/không gian Cosmos (Vũ Trụ Đa Thiên Thể (Solar System & Deep Space)), có niên đại khoảng 10000 triệu năm trước.\n\n• Nguồn năng lượng / Chế độ dinh dưỡng: Từ trường cực mạnh & năng lượng quay suy sụp sao.\n• Môi trường đặc trưng: Vật chất suy biến đặc khít & Chùm tia bức xạ cực (Không gian sâu Ngân Hà).\n• Địa điểm phát hiện / Quan sát: Tàn dư vụ nổ Siêu tân tinh (Supernova).\n\nĐiểm nhấn khoa học: Lõi sao siêu đặc chỉ rộng 20km nhưng nặng hơn Mặt Trời: chỉ một thìa cà phê vật chất Sao Neutron đã nặng tới hơn 1 tỷ tấn và tự quay hàng trăm vòng mỗi giây!"
      }
    ]
  }
];
