# Cảm giác đòn đánh và bớt màu mè – Đấu trường LAN

Đặc tả cho prompt P2b. Đọc cùng `docs/sound-design.md` (mục 5: âm thanh từng pha).
Phạm vi: `frontend/src/components/LanBattleArena3D.jsx` và file mới trong `frontend/src/dev/`.
Không đổi message WebSocket, không đổi cách tính sát thương. Server chỉ được chỉnh hằng số thời gian
theo mục 1.4.

---

## 0. Hiện trạng (đã kiểm tra trong code)

- Server gửi `skill.animType` của mỗi phe (`bite`, `claw`, `heavy_bite`, `ram`, `stomp`, `tail`, `guard`,
  `fortress`, `gamble_dice`, `jpb_*_special`) nhưng client **không dùng**. Mọi đòn thường đều là: lao tới
  3.3 đơn vị + cúi đầu + há hàm → con nào, chiêu nào cũng đánh giống nhau.
- Chuỗi hành động là các `setTimeout` cộng dồn `delayMs` (dòng ~630–990) → không thể dừng hình khi va
  chạm (hit-stop), âm thanh khó khớp.
- `s.bones.jaw.rotation.x += 0.35` chạy **mỗi frame** (dòng ~489, 498, 502, 515): chỉ ra đúng khi clip có
  track cho hàm. `findPoseBones` lấy xương đầu tiên có chữ "jaw" → với T-rex PS1 là `Jaw.Upper_07`
  (hàm **trên**), nên T-rex "há" bằng cách bẻ sọ.
- Loader luôn chọn clip có chữ "walk" (dòng ~369) → con nào đứng yên cũng giậm chân tại chỗ.
- Những chỗ màu mè:
  - Hạt: 14–36 khối bát diện mỗi cú, màu vàng / đỏ / xanh neon, `MeshBasicMaterial` nên tự phát sáng.
  - Sóng xung kích vàng hoặc tím, opacity 0.95, phóng to 4.2–5.5 lần.
  - Rung camera 0.2–0.44.
  - Special tắt gần hết đèn cả cảnh (blackout), bật spot 6.8.
  - Khiên là lưới icosahedron neon xoay tròn.
  - Vòng đế nhấp nháy ±5 %, opacity 0.85.
  - Ăn mừng: mỗi frame có 14 % cơ hội rắc thêm hạt vàng (dòng ~516).
  - Popup: tối đa 8 cái cùng lúc, vị trí ngẫu nhiên, chữ IN HOA, có emoji và dòng phụ ("🛡️ KHIÊN HÓA
    THẠCH A.I!", "IQ 87% ĐỌC BÀI PHÒNG THỦ", "💀 PHE A KẾT LIỄU!").
  - Boss gục: 36 hạt vàng + sóng vàng + âm `victory()`; model bị bóp dẹt (scale 0.6, 0.45, 0.6).
- Ngân sách thời gian: server cho mỗi hiệp `durationSec` = 7 s, +1.2 s nếu có Special / xúc xắc / tuyệt kỹ
  boss, +2.2 s nếu boss gục (gửi kèm trong `BATTLE_RESOLVED`).

## 1. Kiến trúc mới

### 1.1 Hàng đợi hành động

Từ `battleResult` dựng danh sách hành động theo thứ tự:
`[boss bật khiên nếu FORTIFY_GUARD] → Phe A → Phe B → [boss đánh thường | tuyệt kỹ boss] → [boss gục → hành quân → boss mới]`.

Mỗi hành động: `{ actor, targets, kind, animType, result: { damage, blocked, crit, miss, healed, counterTaken, stun, dice } }`.
Mỗi hành động sinh ra một timeline gồm các pha `{ name, ms, onEnter }`; `onEnter` chạy đúng 1 lần.
Timeline chạy **trong vòng lặp `animate()`** (requestAnimationFrame), không dùng `setTimeout`.

### 1.2 Hit-stop

`ctx.hitStopUntil = now + ms`. Trong `animate()`:
`const simDt = now < ctx.hitStopUntil ? 0 : dt * ctx.timeScale;`
Dùng `simDt` cho: `mixer.update`, `modeTime`, hạt, timeline. Dùng `dt` thật cho: camera, rung camera,
popup HTML. Kết quả: mọi thứ đứng hình 60–130 ms đúng lúc va chạm, camera vẫn rung.

### 1.3 Tốc độ (cho Arena Lab)

`ctx.timeScale` = 1 bình thường, 0.25 khi xem chậm trong Arena Lab.

### 1.4 Ngân sách thời gian

- Tổng thời lượng dự kiến phải ≤ `battleResult.durationSec − 0.5 s`. In tổng ra console trong DEV.
- Vượt thì nén các pha approach / return / recover với hệ số k (không nhỏ hơn 0.6). **Không** nén
  windup, strike, contact, hit-stop.
- Vẫn vượt thì rút ngắn hành quân. Vẫn vượt nữa mới được tăng hằng số trên server
  (`BATTLE_ANIM_SECONDS` hoặc phần +2.2 s khi boss gục) **tối đa 1.5 s**, và phải báo tôi.

### 1.5 Điểm ra đòn

`dir = normalize(target.basePos − attacker.basePos)`;
`strikePoint = target.basePos − dir × (rTarget + rAttacker + 0.25)`,
với `r = max(size.x, size.z) / 2` của model sau khi đã scale ở P1. Tính lại khi đổi model.

### 1.6 Xương

- `findPoseBones`: ưu tiên xương hàm dưới – tên có "lower", hoặc đúng "jaw"; bỏ tên có "upper".
  T-rex PS1 phải lấy `Jaw.Lower_08`.
- Độ lệch xương (há hàm, ngẩng đầu) áp **sau** `mixer.update` bằng một quaternion phụ, tính lại từ đầu
  mỗi frame (`bone.quaternion.multiply(qOffset)`). Không cộng dồn qua các frame.

### 1.7 Clip

Đứng yên: clip "idle"; approach / return / hành quân: clip "walk" (`timeScale` 1.6 khi approach);
chuyển bằng `crossFadeTo` 0.2 s. Model không có idle: dừng clip, chỉ giữ "thở" bằng tay
(hopY ±0.02, pitch ±0.01).

### 1.8 Bảng màu (dùng chung toàn đấu trường)

```js
const ARENA_COLORS = {
  A: '#ef4444',        // Phe A – đỏ
  B: '#3b82f6',        // Phe B – xanh dương
  BOSS: '#f59e0b',     // Boss – hổ phách
  NEUTRAL: '#e7e5e4',  // chữ / vệt chém
  DUST: '#a8a29e',     // bụi
  DUST_DARK: '#78716c',
  HEAL: '#4ade80',
};
```

Bỏ mọi màu khác đang dùng trong đấu trường: tím `#a855f7` `#c084fc`, vàng `#facc15` `#fde047`,
hồng `#fb7185`, xanh neon `#38bdf8`, đỏ `#ff3b30`…

## 2. Khung thời gian của một đòn cận chiến thường

| Pha | ms | Người đánh | Mục tiêu | Âm (sound-design 5.3) |
|---|---|---|---|---|
| approach | 380 | 2 bước nhảy tới `strikePoint` (hopY 0.18, pitch ±0.06), clip walk | đứng, quay mặt về người đánh | step × 2 |
| windup | 260 | lùi 0.25, nén người `scale (1.03, 0.95, 0.97)`, tư thế theo animType | – | windup |
| strike | 120 | lao tới 0.6, giãn người `scale (0.97, 1.02, 1.08)` | – | whoosh + `cre.atk` |
| contact + hit-stop | 70 | đứng hình | đứng hình, chớp trắng 90 ms (emissive 0.35) | impact + lớp nặng |
| recoil | 220 | giữ tư thế | bật lùi 0.25 + nghiêng 8°, rồi về | `cre.hurt` (+90 ms) |
| return | 420 | 2 bước nhảy về chỗ, quay lại hướng boss, clip walk → idle | về chỗ | step × 2 |

Tổng ≈ 1.47 s. Đường cong: approach `easeInOutQuad`, strike `easeOutCubic`, recoil `easeOutQuad`,
return `easeInOutSine`. Nén / giãn người không quá 8 % và trả về 1 trong 120 ms.

```
người đánh |--approach 380--|--windup 260--|strike 120|■stop 70■|--recoil 220--|----return 420----|
mục tiêu   |      đứng      |   nhìn về     |          |■ chớp  ■| bật lùi, nghiêng|    về chỗ        |
âm         | step     step  | windup        |whoosh+atk| IMPACT  | hurt           | step      step   |
```

## 3. Từng animType

| animType | Chiêu ví dụ | Windup | Strike / contact | Mục tiêu | Hiệu ứng | Rung |
|---|---|---|---|---|---|---|
| bite | Cắn Xé, Táp Hàm Xoáy Nước | 260 ms: ngẩng đầu (pitchX −0.18), há hàm 0.45 rad | 120 ms: chúi đầu (pitchX +0.22); hàm đóng trong 40 ms đầu của contact | lùi 0.25, nghiêng 8° | 6 hạt bụi | 0.05 |
| heavy_bite | Nghiền Giáp Xương, Đớp Hàm Cá Sấu | 420 ms: hạ thấp (hopY −0.06), há 0.6 rad, lắc đầu nhẹ | 140 ms; hit-stop 110 ms | lùi 0.35, nghiêng 12° | 8 hạt bụi + 4 mảnh xám | 0.08 |
| claw | Vuốt Thủy Quái, Vuốt Liềm Xé Gió | 200 ms: nghiêng người (rollZ −0.12, spinY −0.2) | nhát 1 (spinY +0.25, hit-stop 40 ms) rồi 140 ms sau nhát 2 (spinY −0.25, hit-stop 70 ms) | lắc 2 lần | mỗi nhát 1 vệt chém mảnh (mục 7.5) | 0.04 rồi 0.06 |
| ram | Húc Ba Sừng, Quật Ngà Xoắn | 320 ms: lùi 0.4, cúi đầu (pitchX +0.2), 2 cụm bụi nhỏ sau chân | 160 ms: lao 1.0 | bị đẩy 0.45 | bụi ở chân | 0.08 |
| stomp | Bước Chân Nghìn Cân | approach chỉ 40 % quãng đường; 360 ms: chồm lên (pitchX −0.35, hopY 0.35) | 100 ms: dập xuống | nảy hopY 0.12 | vòng bụi trên mặt đất bán kính 0.6 → 2.2 trong 450 ms, opacity 0.35 | 0.10 |
| tail | Quật Đuôi Nặng, Quẫy Đuôi Sóng Thần | `strikePoint` lệch sang hông mục tiêu; 250 ms: quay lưng (spinY −0.6) | 150 ms: quét spinY +1.2, contact ở giữa cú quét; return xoay về 0 trong 300 ms | lùi ngang 0.3 | 6 hạt bụi | 0.06 |
| guard | Gầm Uy Hiếp, Vây Buồm Chắn Sóng, Nhảy Né Linh Hoạt… | không approach; 200 ms thu người (scale y 0.94, pitchX +0.1) | – | – | bong bóng màu đội hiện dần 200 ms, giữ tới hết hiệp; bị đánh thì phồng 1 → 1.06 → 1 trong 180 ms | 0 |
| fortress | Tường Sừng Bất Bại, Phục Kích Trong Bụi… | như guard | – | – | bong bóng đậm hơn (opacity 0.24) + 1 vòng bụi thấp quanh chân lúc dựng | 0 |
| gamble_dice | Xúc xắc | thẻ xúc xắc 900 ms (mục 8) | bậc 1 đánh như bite, bậc 2 như heavy_bite, bậc 3 như Special rút gọn (charge 400 ms) + chí mạng | theo đòn | theo đòn | theo đòn |

Tư thế điều khiển qua `pitchX`, `spinY`, `rollZ`, `hopY`, `lungeOffset` của slot (đang có) cộng độ lệch
xương ở mục 1.6. Không đặt xoay cố định lên `animPivot` (bị ghi đè mỗi frame).

## 4. Bảy chiêu Special (dùng lại cho tuyệt kỹ boss)

Phần gồng chung (650 ms): làm tối cảnh còn 55 % (mục 7.6); camera nhích vào 8 % về phía người đánh;
người run nhẹ (rollZ ±0.03, 18 Hz); ngẩng đầu; ở 200 ms phát `cre.<id>.call`; hiện nhãn chiêu (mục 8).

| Special | Chiêu (con) | Phần đánh | Hit-stop | Rung |
|---|---|---|---|---|
| jpb_theropod_special | Cú Cắn Bạo Chúa (T-rex) | heavy_bite, trước khi cắn nhảy lên 0.3 rồi cắn xuống | 130 ms | 0.12 |
| jpb_spino_special | Cuồng Nộ Đầm Lầy (Spinosaurus) | claw, claw, bite – 3 contact cách nhau 120 ms; 6 giọt nước màu xám xanh nhạt | 60 / 60 / 110 ms | 0.06 / 0.06 / 0.10 |
| jpb_horn_special | Thiết Giáp Xung Kích (Triceratops), Bão Tuyết Ngà Khổng Lồ (voi ma mút) | ram chạy từ vị trí gốc, 2 bước tăng tốc; mục tiêu bị đẩy 0.6; vệt bụi | 120 ms | 0.12 |
| jpb_raptor_special | Đột Kích Bầy Đàn (Velociraptor) | phóng vòng cung (hopY đỉnh 1.2, 350 ms), đáp xuống mục tiêu + claw 2 nhát | 70 / 110 ms | 0.06 / 0.10 |
| jpb_tail_special | Xoáy Đuôi Thagomizer (Stegosaurus) | xoay trọn 360° trong 450 ms; contact ở 180° và 360° | 70 / 110 ms | 0.06 / 0.10 |
| jpb_stomp_special | Địa Chấn Huỷ Diệt (Brachiosaurus) | chồm thật cao (pitchX −0.5, hopY 0.5, 500 ms), dập; vòng bụi bán kính 3; mọi con trên sân nảy 0.08 | 130 ms | 0.14 |
| jpb_marine_special | Vực Thẳm Tử Thần (Mosasaurus) | chìm xuống −0.6 trong 200 ms, trồi lên theo vòng cung 1.0 và cắn; 10 giọt nước | 120 ms | 0.12 |

Mỗi Special dài khoảng 2.3–2.6 s kể cả approach và return.

## 5. Boss

- animType của đòn thường suy từ `archetype`:
  theropod → bite (cỡ large trở lên: heavy_bite); spinosaurus → claw; ceratopsian, mammoth → ram;
  raptor → claw; stegosaur → tail; sauropod → stomp; marine → bite; sprawler → bite.
- **NORMAL_STRIKE** đánh cả 2 phe: boss tiến tới điểm trước khoảng giữa Phe A và Phe B; contact Phe A rồi
  Phe B cách nhau 150 ms (bite: 2 cú đớp; tail và stomp: 1 cú quét, 2 contact).
- **FORTIFY_GUARD**: tư thế fortress, bong bóng màu hổ phách. Chữ "IQ … đọc bài" chuyển sang lớp phủ
  "Bộ não A.I" (P2), không hiện popup.
- **BOSS_SPECIAL**: gồng 800 ms; chỉ trong lúc gồng mới cắt cận cảnh boss, rồi về camera sau lưng
  trước khi va chạm; phần đánh theo archetype như bảng mục 4 (theropod → jpb_theropod, spinosaurus →
  jpb_spino, ceratopsian / mammoth → jpb_horn, raptor → jpb_raptor, stegosaur → jpb_tail, sauropod →
  jpb_stomp, marine → jpb_marine, sprawler → jpb_spino); contact Phe A rồi Phe B.
- **Boss gục**: không bắn hạt. Boss đổ nghiêng (rollZ → 1.25 rad trong 600 ms, `easeInQuad`), lún 0.25,
  10 hạt bụi lúc chạm đất, rồi mờ dần hoặc thu nhỏ trong 500 ms. Popup nhỏ "Hạ gục" trên đầu boss.
  Bỏ `victory()` ở chỗ này (âm mới: `boss.defeated`).
- **Boss mới**: đi từ xa tới (đã làm ở P2), tới nơi chuyển idle. Bỏ sóng xung kích tím.

## 6. Kết quả đòn → hình và số

| Kết quả | Điều kiện | Hình | Số hiện trên đầu mục tiêu |
|---|---|---|---|
| Trúng | sát thương > 0, không bị chặn | chớp trắng 90 ms, bật lùi | `-120` trắng |
| Bị chặn một phần | `blocked > 0`, còn sát thương | bong bóng phồng, bật lùi 50 % | `-60` trắng, kèm `(chặn 40)` nhỏ màu xám, cùng 1 dòng |
| Chặn hết | sát thương 0, `blocked > 0` | bong bóng phồng, không bật lùi | `Chặn` xám |
| Hụt | sát thương 0, không bị chặn | không chớp | `Hụt` xám |
| Chí mạng / xuyên giáp | `pierceAllArmor`, xúc xắc bậc 3 | chớp + rung thêm 0.03 | `-240` hổ phách, đậm, 26 px |
| Hồi máu | `healed > 0` | 4 hạt xanh lá nhỏ bay lên chậm | `+45` xanh lá |
| Phản đòn | `counterTaken > 0` | người đánh bật lùi nhẹ | `-30` trên đầu người đánh |
| Choáng | `knockedDownRecovered` | nghiêng 15° rồi lắc 2 lần | `Choáng` |

Popup số:
- Neo trên đầu con vật: chiếu đỉnh bounding box lên màn hình (cập nhật mỗi frame, hoặc dùng vị trí lúc tạo).
- Chữ 20 px semibold (chí mạng 26 px bold), `font-variant-numeric: tabular-nums`,
  bóng `0 1px 2px rgba(0,0,0,.6)`.
- Bay lên 28 px và mờ dần trong 800 ms (ease-out). Nhiều số trên cùng một con: số sau đẩy số trước lên 22 px;
  tối đa 3 số mỗi con.
- Không emoji, không chữ in hoa, không dòng phụ. Thay hẳn `addPopup` cũ.

## 7. Bớt màu mè – danh sách sửa

1. Xóa dòng rắc hạt vàng ngẫu nhiên khi ăn mừng (`Math.random() < 0.14`, dòng ~516).
2. Vòng đế: xóa nhấp nháy (`ringMesh.scale…`, dòng ~538); opacity 0.85 → 0.3; màu theo `ARENA_COLORS`.
3. `spawnParticles`: màu mặc định `DUST`; kích thước ngẫu nhiên 0.06–0.11 (đang 0.16); tốc độ × 0.6;
   sống 0.5 s (đang 0.85); opacity bắt đầu 0.8. Giới hạn số hạt mỗi cú: thường 6–8, nặng 12, Special 16,
   boss gục 10. Dùng chung 1 geometry và 1 material cho mỗi màu (đang tạo material mới cho từng hạt).
4. `spawnShockwave`: chỉ còn dùng làm vòng bụi cho stomp, Special stomp, boss gục; màu `DUST`;
   opacity tối đa 0.35; vòng mảnh; phóng to tối đa 2.5 (Special stomp 3).
5. `spawnSlashArcs`: chỉ dùng cho claw, raptor, spino; 1 vệt mỗi contact; dày 0.04 (đang 0.14),
   dài 1.4 (đang 2.3); màu `NEUTRAL`, opacity 0.5; sống 140 ms.
6. Blackout → làm tối: thay cờ `blackout` bằng `dimTarget` 0..1; đèn hemi và sun nhân `(1 − 0.45 × dim)`;
   bầu trời chỉ ngả 40 % về `#0b1220`; `specialSpotLight` tối đa 2.0, chiếu viền từ sau lưng người đánh;
   mỗi lần tối không quá 0.8 s.
7. Rung camera: thường 0.05, nặng 0.08–0.10, Special / tuyệt kỹ boss 0.12, Special stomp 0.14, boss gục 0.08;
   tắt nhanh hơn (hệ số `Math.pow(0.0005, dt)`); người dùng bật `prefers-reduced-motion` thì không rung.
8. Khiên: thay icosahedron lưới neon xoay bằng hình cầu mịn `SphereGeometry(r, 32, 16)` +
   `MeshStandardMaterial({ color: màu đội, transparent: true, opacity: 0.16, roughness: 0.3, depthWrite: false })`;
   không xoay; hiện / ẩn dần 200 ms; boss dùng màu hổ phách.
9. Popup: theo mục 6.
10. Nhãn Special và nhãn hành quân: theo mục 8.
11. Boss gục: theo mục 5.
12. Đội thua cuối trận: gục đầu (pitchX 0.3, hopY −0.1); bỏ bóp dẹt model.
13. Đội thắng cuối trận: nhảy 2 lần (0.35 rồi 0.2), gầm 1 lần, rồi đứng yên; không nhảy mãi.
14. Không dùng blending cộng (additive) cho hiệu ứng; không thêm bloom.

## 8. Chữ trong đấu trường

- Nhãn Special: viên thuốc nhỏ ở giữa mép trên – `Phe A · Cú Cắn Bạo Chúa` (tối đa 32 ký tự), nền đen
  60 %, viền 1 px màu đội, hiện 900 ms. Bỏ dòng phụ "MAXED SPECIAL!" và "A.I KHAI THÁC ĐIỂM YẾU (IQ …)".
- Tuyệt kỹ boss: `Boss · Cú Cắn Tuyệt Chủng Omega`, viền hổ phách.
- Hành quân: `Tiến tới ô 7 · Stegosaurus`, tối đa 1.2 s. Thông tin "Phe A hạ gục" để ở bảng kết quả.
- Thẻ xúc xắc: gọn, ở phía đội đang cược; 3 mặt xúc xắc vẽ bằng CSS (ô vuông trắng, chấm đen) thay
  ký tự ⚀–⚅ (mỗi máy hiển thị một kiểu); kết quả 1 dòng: `Tổng 14 · Mạnh`.
- IQ và lý do của AI: lớp phủ "Bộ não A.I", không hiện trên sân.
- Không emoji trong đấu trường.

## 9. Camera trong giao tranh (dựa trên camera sau lưng của P2)

- Khi một phe ra đòn: camera dời 15 % về phía bên phe đó, nhìn vào điểm giữa `strikePoint` và mục tiêu;
  hệ số lerp vị trí 3.5, hướng nhìn 4.5; trở về mặc định ở pha return.
- Special của người chơi: chỉ nhích vào 8 % trong lúc gồng; **không** cắt sang cận cảnh (bỏ
  `closeupA` / `closeupB` cho đòn của người chơi).
- Tuyệt kỹ boss: cận cảnh boss chỉ trong 0.8 s gồng, rồi về camera sau lưng trước khi va chạm.
- Rung cộng vào **sau** khi lerp camera (như hiện tại), không rung khi camera đang lướt nhanh.

## 10. Arena Lab (chỉ khi DEV)

- File `frontend/src/dev/ArenaLab.jsx`, mở bằng `http://localhost:5173/?arenaLab=1`, chỉ khi
  `import.meta.env.DEV` (import động trong nhánh DEV; bản build không chứa file này).
- Lấy danh sách từ `/api/lan/creatures` và `/api/lan/expedition-board`; cho chọn Phe A, Phe B, Boss.
- Một nút cho mỗi trường hợp: 6 đòn thường, guard, fortress, xúc xắc bậc 1/2/3, 7 Special,
  boss đánh thường, boss bật khiên, tuyệt kỹ boss, hụt, bị chặn một phần, chặn hết, chí mạng,
  phản đòn, hồi máu, choáng, boss gục + đi sang ô mới.
- Mỗi nút tạo một `battleResult` giả **đúng cấu trúc** `BATTLE_RESOLVED` (xem `buildBattlePayload` trong
  `backend/lan/kahootLanServer.js`) rồi truyền vào `<LanBattleArena3D battleResult={…} />`.
- Công tắc: tốc độ 1× / 0.25×; hiện tên pha đang chạy ở góc; bật / tắt âm.

## 11. Nghiệm thu

- [ ] Trong Arena Lab, 6 đòn thường nhìn khác nhau rõ (gửi video 0.25×).
- [ ] Mỗi cú trúng có hit-stop 60–130 ms; âm va chạm rơi đúng frame đứng hình.
- [ ] Không còn tím, vàng neon, xanh neon; mỗi cú không quá 16 hạt.
- [ ] Mỗi cú trúng chỉ 1 số trên đầu mục tiêu; không emoji; không chữ in hoa.
- [ ] Rung thấy được nhưng chữ vẫn đọc được.
- [ ] T-rex há đúng hàm dưới; không xương nào xoay cộng dồn.
- [ ] Đứng yên chạy idle, di chuyển chạy walk.
- [ ] Mọi trường hợp: tổng thời gian ≤ `durationSec − 0.5 s` (in ra console DEV).
- [ ] 1 trận LAN thật với 2 bot: không lỗi console, không giật.
