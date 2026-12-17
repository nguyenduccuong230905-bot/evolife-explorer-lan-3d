# Thiết kế âm thanh – EvoLife Explorer

Tài liệu cho Antigravity đọc khi làm P3a/P3b (và cho bạn duyệt). Danh sách âm, prompt tiếng Anh,
thời lượng, số bản và model nằm trong `backend/data/audio_manifest.json` – đó là **nguồn chuẩn**.
Các bảng dưới đây chỉ ghi "khi nào phát, phát ở đâu, nghe như thế nào" bằng tiếng Việt.

---

## 0. Nguyên tắc

1. **Chỉ hiệu ứng âm thanh.** Không giọng đọc, không tiếng khán giả reo/ồ, không nhạc nền.
2. **Âm thanh báo đổi trạng thái, không để trang trí.** Mỗi lần chuyển cảnh/chuyển pha có đúng 1 tiếng.
   Không phát khi rê chuột. Không phát lại khi React render lại (chỉ phát khi giá trị thật sự đổi).
3. **Máy chiếu nghe đầy đủ, điện thoại chỉ nghe phản hồi của chính mình** (gõ PIN, chốt đáp án,
   đúng/sai, chuỗi, kết thúc) – 30 điện thoại cùng kêu trong lớp là thảm họa. Đấu trường 3D vốn
   chỉ hiện trên máy chiếu (`role === 'host'`), nên âm giao tranh cũng chỉ ở máy chiếu.
4. **Một đòn đánh = 3–5 lớp âm ngắn ghép đúng thời điểm chuyển động** (lấy đà → vút → va chạm →
   lớp nặng → tiếng kêu), không phải 1 file dài. Thời điểm lấy từ timeline trong `docs/combat-feel.md`.
5. **Đúng kỷ địa chất:** không chim hót trước kỷ Jura, không côn trùng bay trước kỷ Than Đá
   (prompt âm nền đã ghi rõ "no birds", "no insects").
6. **Sinh trước bằng script, web chỉ phát file tĩnh** – demo không cần mạng, không lộ khóa API.

## 1. Thư mục, tên file, dự phòng

- File mới: `frontend/public/sounds/eleven/<nhóm>/<tên>_<n>.mp3`
  (ví dụ `atk/bite_impact_3.mp3`, `cre/8_call_1.mp3`, `amb/jurassic_2.mp3`).
- id âm có dạng `<nhóm>.<tên>`; tiếng sinh vật là `cre.<creatureId>.<call|atk|hurt>`.
- Sau khi sinh, script ghi `frontend/public/sounds/eleven/index.json`:
  `{ groups, creatures, battleRoster, sounds: { "<id>": [các file có thật] } }` – engine chỉ đọc file này.
- Âm cũ (`sounds/sfx_elevenlabs`, `sounds/battle`, `sounds/T-rex`, …) **giữ nguyên làm dự phòng**.
- Hiện trạng đã kiểm tra: 76 file cũ trong `sfx_elevenlabs` đều dài 5 giây (dài quá cho game) và vài
  sinh vật đang mượn nhầm tiếng: Spinosaurus (100) phát tiếng của Diplodocus (244), Brachiosaurus (102)
  phát tiếng của Postosuchus (237, loài giống cá sấu), Mosasaurus mượn Shonisaurus. Bộ mới sửa hết.

## 2. Nhóm âm và âm lượng

| Nhóm | Nội dung | Âm lượng nhóm | Tối đa cùng lúc | Lệch cao độ ngẫu nhiên |
|---|---|---|---|---|
| `ui` | Bấm nút, mở/đóng cửa sổ | 0.35 | 2 | không |
| `trans` | Chuyển cảnh, chuyển pha | 0.5 | 2 | không |
| `lan` | Sự kiện trò chơi LAN | 0.55 | 3 | không |
| `march` | Quân cờ đi trên bàn cờ | 0.5 | 3 | ±4% |
| `boss` | Boss xuất hiện, gục, tuyệt kỹ | 0.8 | 2 | ±3% |
| `atk` | Các lớp âm của một đòn đánh | 0.8 | 5 | ±4% |
| `def` | Thủ, chặn, hồi máu, phản đòn | 0.7 | 3 | ±3% |
| `dice` | Xúc xắc | 0.6 | 2 | ±3% |
| `step` | Bước chân theo kiểu di chuyển | 0.4 | 3 | ±6% |
| `cre` | Tiếng riêng của từng sinh vật | 0.75 | 2 | ±2% |
| `amb` | Âm nền lặp theo kỷ | 0.22 | 2 | không |

- Âm lượng tổng (master) 1.0; nút tắt tiếng hiện có đặt master = 0.
- Âm nền (`amb`) tự giảm xuống 0.10 khi đang giao tranh (mục 8).
- "Lệch cao độ ngẫu nhiên": mỗi lần phát đổi `playbackRate` ngẫu nhiên trong khoảng đó để nghe không
  lặp; nhóm giao diện và chuyển cảnh **không** lệch (giữ đúng tông).

## 3. Chuyển cảnh – phần khám phá (máy tính 1 người)

| id | Khi nào | Gắn ở đâu | Nghe như | Dài | Bản |
|---|---|---|---|---|---|
| `trans.login_success` | Đăng nhập thành công (chỉ sau khi bấm nút, không phát khi tự đăng nhập lúc tải trang) | LoginRegisterScreen → onAuthSuccess (App.jsx) | Luồng gió ấm dâng lên rồi chạm nhẹ | 1.4 s | 2 |
| `trans.logout` | Đăng xuất | App.jsx handleLogout | Gió hạ xuống, nhỏ dần | 0.9 s | 2 |
| `trans.globe_to_ground` | Từ quả địa cầu lặn xuống sa bàn | App.jsx setViewMode('ground') (onDeepZoom, handleCreatureSearch) | Lao xuống từ trời, chạm đất nhẹ | 1.8 s | 2 |
| `trans.ground_to_globe` | Từ sa bàn về quả địa cầu | onBackToGlobe (App.jsx) | Kéo vút lên trời, lặng dần | 1.4 s | 2 |
| `trans.period_change` | Đổi kỷ địa chất; trong LAN: boss mới thuộc kỷ khác (phát nhỏ hơn 6 dB) | Header.jsx select → onPeriodChange (chỉ khi người dùng đổi) | Xoáy thời gian trầm, đá nghiến, kết bằng tiếng đất | 1.6 s | 2 |
| `trans.planet_switch` | Chọn thiên thể khác trên radar | App.jsx handleSelectPlanetFromMiniMap | Ù trầm vũ trụ dâng lên rồi tắt | 1.6 s | 2 |
| `trans.creature_focus` | Chọn sinh vật → camera bay tới (sau đó 0,3 s phát tiếng sinh vật) | GroundEnvironment.jsx setSelectedCreature / CreatureSidebar onSelectCreature | Vút ngắn, mềm | 0.7 s | 2 |
| `trans.page_swap` | Mở/đóng trang ERD | setViewMode('erd') / ERDPage onBack | Lật trang giấy nhẹ | 0.6 s | 2 |
| `ui.modal_open` | Mở Quiz / Cửa hàng / Túi đồ / Admin / LAN | App.jsx setIs…Open(true) | Ngăn kéo gỗ mở | 0.5 s | 2 |
| `ui.modal_close` | Đóng các cửa sổ trên | các onClose trong App.jsx | Ngăn kéo gỗ đóng | 0.5 s | 2 |
| `ui.click` | Bấm nút thường (thay click() cũ) | giữ nguyên chỗ gọi click() | Tách gỗ nhỏ | 0.5 s | 3 |
| `ui.toggle` | Bật/tắt tiếng, bật/tắt bot, chọn chế độ | các nút bật/tắt | Gạt công tắc nhẹ | 0.5 s | 2 |
| `ui.error` | Lỗi nhập liệu, PIN sai, ERROR_MSG | LoginRegisterScreen, LanKahootModal (ERROR_MSG) | Gõ gỗ đục 2 tiếng | 0.5 s | 2 |
| `ui.purchase` | Mua / mở khóa sinh vật VIP thành công | StoreModal.jsx handleBuy | Đá vỡ lộ hóa thạch + chuông ấm | 1 s | 2 |
| `ui.not_enough` | Không đủ điểm để mua | StoreModal.jsx handleBuy (nhánh thiếu điểm) | Cộc gỗ rỗng, hơi trùng xuống | 0.6 s | 2 |

Quy tắc:
- Chọn sinh vật: `trans.creature_focus`, 300 ms sau phát `cre.<id>.call`.
- Đổi kỷ: `trans.period_change` rồi chuyển âm nền sang kỷ mới (mục 8). Chọn lại đúng kỷ đang xem thì không phát.
- Quiz một người (`QuizModal.jsx`): câu mới `trans.to_question`, đúng `lan.correct`, sai `lan.wrong`.
- Hai âm chuyển cảnh trùng nhau: âm sau thắng, âm trước tắt dần 120 ms.

## 4. Chuyển cảnh – trò chơi LAN

| # | id | Khi nào | Phát trên | Message / stage | Nghe như | Dài |
|---|---|---|---|---|---|---|
| 1 | `lan.room_created` | Tạo phòng xong | Máy chiếu | ROOM_CREATED | Phiến đá trượt vào chỗ | 1 s |
| 2 | `ui.pin_key` | Gõ từng số PIN (thay pinKey()) | Điện thoại | pinKey() | Gõ viên đá nhỏ | 0.5 s |
| 3 | `lan.pin_ok` | PIN đúng, vào phòng | Điện thoại | PIN_VERIFIED / JOINED_SUCCESS | 2 nốt gỗ đi lên | 0.6 s |
| 4 | `lan.player_join` | Có người vào sảnh (thay lobbyJoin()) | Máy chiếu | ROOM_LOBBY_STATE: số người tăng | Sỏi rơi xuống nước | 0.5 s |
| 5 | `lan.player_leave` | Có người rời sảnh | Máy chiếu | ROOM_LOBBY_STATE: số người giảm | Tiếng búng ngược, nhỏ | 0.5 s |
| 6 | `lan.team_switch` | Đổi phe (thay teamSwitch(); pan trái = A, phải = B) | Cả hai | TEAM_SWITCHED | Quân cờ gỗ trượt | 0.5 s |
| 7 | `trans.game_start` | Bấm Bắt đầu | Máy chiếu | CREATURE_VOTE_STARTED (lần đầu) | 1 tiếng trống trầm + gió vút tới | 1.6 s |
| 8 | `lan.vote_open` | Mở bình chọn chiến thần / bình chọn chiêu | Máy chiếu | stage → creature_vote / action_vote | Chuông xương lắc nhẹ | 0.9 s |
| 9 | `lan.vote_cast` | Bấm chọn chiến thần / chiêu (thay voteSkill()) | Điện thoại | voteSkill() | Tách xương khô | 0.5 s |
| 10 | `trans.creature_reveal` | Công bố chiến thần 2 phe; sau 0,6 s phát cre.<id>.call | Máy chiếu | CREATURE_VOTE_FINISHED → creature_result | Trống trầm + đất rền dâng lên | 1.8 s |
| 11 | `trans.to_question` | Câu hỏi mới (cả Quiz đơn) | Cả hai | NEW_QUESTION / PLAYER_NEW_QUESTION; QuizModal câu mới | Lật thẻ giấy | 0.6 s |
| 12 | `lan.tick` | Mỗi giây khi còn > 5 s (thay countdownTick()) | Máy chiếu | countdownTick(false) | Tích gỗ | 0.5 s |
| 13 | `lan.tick_urgent` | 5 giây cuối (countdownTick(true)) | Máy chiếu | countdownTick(true) | Tích gỗ + nhịp tim trầm | 0.5 s |
| 14 | `lan.time_up` | Hết giờ trả lời | Cả hai | khi phaseEndsAt về 0 | Gõ mõ + cồng trầm ngắn | 1 s |
| 15 | `lan.answer_lock` | Chốt đáp án (thay answerLock()) | Điện thoại | ANSWER_LOCKED | Nhấn nút đá chắc tay | 0.5 s |
| 16 | `lan.all_answered` | Cả phòng trả lời xong trước giờ | Máy chiếu | ANSWER_COUNT_UPDATED: đủ người | 2 nốt chuông gỗ ấm | 0.7 s |
| 17 | `trans.answer_reveal` | Công bố đáp án | Máy chiếu | QUESTION_REVEALED | 3 tiếng trống nhỏ → 1 tiếng mở | 1.2 s |
| 18 | `lan.correct` | Trả lời đúng (thay quizCorrect()) | Điện thoại + Quiz đơn | PLAYER_QUESTION_RESULT đúng; QuizModal handleAnswer | Marimba 2 nốt vui | 0.8 s |
| 19 | `lan.wrong` | Trả lời sai (thay quizWrong()) | Điện thoại + Quiz đơn | PLAYER_QUESTION_RESULT sai; QuizModal handleAnswer | Cộc gỗ trầm đi xuống | 0.7 s |
| 20 | `lan.streak` | Được thưởng chuỗi đúng | Điện thoại | PLAYER_QUESTION_RESULT có streak bonus | 3 nốt gỗ đi lên | 0.9 s |
| 21 | `trans.to_action_vote` | Vào pha bầu chiêu | Máy chiếu | BATTLE_ACTION_STARTED → action_vote | Gió dâng + trống trầm căng | 1.2 s |
| 22 | `trans.battle_start` | Bắt đầu chuỗi giao tranh (trước hành động đầu) | Máy chiếu | BATTLE_RESOLVED | Trống trận nặng + rền | 1.4 s |
| 23 | `trans.round_end` | Hết giao tranh, quay lại câu hỏi | Máy chiếu | cuối timeline giao tranh | Gió lắng xuống | 1 s |
| 24 | `lan.paused` | Tạm dừng | Cả hai | GAME_PAUSED | Băng chậm dần rồi dừng | 0.8 s |
| 25 | `lan.resumed` | Chơi tiếp | Cả hai | GAME_RESUMED | Băng quay nhanh dần | 0.8 s |
| 26 | `trans.match_victory` | Kết thúc trận, có đội thắng (thay victory()) | Máy chiếu | GAME_FINISHED | Trống chiến thắng + tù và ấm | 2.5 s |
| 27 | `trans.match_defeat` | Thua / bỏ cuộc (thay defeat()) | Máy chiếu | GAME_FINISHED (thua) / forfeit | Tù và trầm buồn + trống chậm | 2.5 s |
| 28 | `lan.player_done` | Người chơi xem kết quả cuối | Điện thoại | PLAYER_GAME_FINISHED | 3 nốt chuông gỗ ấm | 1 s |
| 29 | `lan.forfeit` | Một phe bỏ cuộc (thay forfeitAlert()) | Cả hai | forfeitAlert() | 2 tiếng gõ báo động + đi xuống | 1 s |
| 30 | `lan.tally` | Bảng điểm cuối trận chạy số | Máy chiếu | màn finished | Hạt gỗ lách cách đếm | 1.2 s |
| 31 | `lan.room_closed` | Phòng đóng / rời phòng | Cả hai | ROOM_CLOSED / LEFT_ROOM_OK | Cửa đá đóng | 1.2 s |

Chuỗi điển hình:

```
MÁY CHIẾU  room_created → player_join… → game_start → vote_open → creature_reveal → cre.A.call, cre.B.call
           [mỗi câu] to_question → tick… → tick_urgent (5 s cuối) → (time_up) → answer_reveal
           → to_action_vote → battle_start → [giao tranh – mục 5] → round_end
           [boss gục] boss.defeated → march_start → hop_land × n → tile_arrive → boss.appear → cre.boss.call
           … → match_victory / match_defeat → tally

ĐIỆN THOẠI pin_key… → pin_ok → team_switch → vote_cast
           [mỗi câu] to_question → answer_lock → correct / wrong (+ streak) → … → player_done
```

- Đồng hồ đếm (`tick`) chỉ kêu ở máy chiếu.
- Tạm dừng: `lan.paused`, âm nền giảm 50 %, timeline giao tranh dừng; chơi tiếp: `lan.resumed`.

## 5. Âm thanh khi sinh vật ra đòn

### 5.1 Ghép lớp theo `skill.animType`

| animType | Lấy đà (windup) | Ra đòn (strike) | Va chạm (contact) | Lớp nặng | Tiếng sinh vật |
|---|---|---|---|---|---|
| bite | `atk.bite_windup` | `atk.whoosh_lunge` | `atk.bite_impact` | theo cỡ **mục tiêu** | `cre.<người đánh>.atk` lúc strike; `cre.<mục tiêu>.hurt` sau hit-stop + 90 ms |
| heavy_bite | `atk.heavy_windup` | `atk.whoosh_lunge` | `atk.heavy_bite_impact` | cỡ mục tiêu, tăng 1 bậc | như trên |
| claw | `atk.claw_windup` | `atk.whoosh_swipe` × 2 | `atk.claw_impact` × 2 (nhát 1 nhỏ hơn 4 dB) | chỉ ở nhát 2 | như trên |
| ram | `atk.ram_windup` | `atk.whoosh_heavy` | `atk.ram_impact` | cỡ mục tiêu | như trên |
| stomp | `atk.stomp_windup` | – | `atk.stomp_impact` | theo cỡ **người đánh** | như trên |
| tail | `atk.tail_windup` | `atk.whoosh_tail` | `atk.tail_impact` | cỡ mục tiêu | như trên |
| guard | `def.guard_up` lúc thu người | – | khi bị đánh: `def.block` | – | – |
| fortress | `def.fortress_up` | – | khi bị đánh: `def.block` | – | – |
| gamble_dice | `dice.shake` → `dice.roll` → `dice.land` → `dice.good` / `dice.bad` / `dice.jackpot` | rồi đánh như bite (bậc 1), heavy_bite (bậc 2), Special rút gọn (bậc 3) | | | |
| jpb_*_special | `atk.special_charge` + `cre.<id>.call` ở 200 ms | theo đòn gốc (combat-feel mục 4) | `atk.sp_<loại>` thay impact thường | `weight_large` hoặc `weight_colossal` | `hurt` của mục tiêu |

`atk.sp_<loại>`: theropod, spino, horn, raptor, tail, stomp, marine – khớp với `jpb_<loại>_special`.
Boss dùng đúng bảng này theo animType suy từ archetype (combat-feel mục 5); tuyệt kỹ boss thêm
`boss.special_charge` lúc gồng và `boss.special_impact` lúc trúng 2 phe.

### 5.2 Kết quả đòn → âm

| Kết quả (đọc từ battleResult) | Âm |
|---|---|
| Trượt: sát thương 0 và không bị chặn | `atk.miss` thay impact; không lớp nặng, không `hurt` |
| Bị chặn một phần (`blocked > 0`, còn sát thương) | impact nhỏ đi 50 % + `def.block` |
| Chặn hết (sát thương 0, `blocked > 0`) | chỉ `def.block` |
| Chí mạng / xuyên giáp (`pierceAllArmor`, xúc xắc bậc 3) | thêm `atk.crit` |
| Hồi máu (`healed > 0`) | `def.heal` |
| Phản đòn (`counterTaken > 0`) | `def.counter` + `cre.<người đánh>.hurt` |
| Choáng (`knockedDownRecovered`) | `def.stun` |
| Boss gục (`bossDefeated`) | `cre.<boss>.hurt` (rate 0.85) → 250 ms → `boss.defeated` |

### 5.3 Thời điểm phát (khớp các pha trong combat-feel mục 2)

| Pha | Âm |
|---|---|
| approach – mỗi lần đáp chân | `step.<loco của người đánh>` nhỏ hơn 6 dB |
| bắt đầu windup | lớp windup |
| bắt đầu strike | whoosh + `cre.<người đánh>.atk` |
| contact = frame đầu tiên của hit-stop | impact + lớp nặng (+ block / crit) |
| hết hit-stop + 90 ms | `cre.<mục tiêu>.hurt` |
| return – mỗi lần đáp chân | `step.<loco>` nhỏ hơn 9 dB |

Âm phát qua hàm `onPhase(phase, info)` mà P2b đặt sẵn trong `LanBattleArena3D.jsx`;
không dùng `setTimeout` riêng cho âm (sẽ lệch khi có hit-stop).

### 5.4 Cỡ sinh vật → cao độ và lớp nặng

| Cỡ (`creatures[id].sizeClass`) | Ví dụ | Lớp nặng | playbackRate của lớp chung |
|---|---|---|---|
| tiny (< 0,5 m) | Trilobite, Eurypterus | không | 1.30 |
| small | Velociraptor, Orthoceras, Meganeura | `atk.weight_small` | 1.12 |
| medium | Dimetrodon, Smilodon, Coelophysis | `atk.weight_medium` | 1.00 |
| large | T-rex, Triceratops, Stegosaurus, voi ma mút | `atk.weight_large` | 0.90 |
| colossal | Brachiosaurus, Mosasaurus | `atk.weight_colossal` | 0.82 |

"Lớp chung" = windup, whoosh, impact, lớp nặng. **Không** đổi cao độ tiếng sinh vật (`cre.*`) –
prompt của từng con đã có kích thước. Cỡ được tính từ `size.length_m` và `size.height_m` trong catalog.

### 5.5 Trái – phải (pan)

Phe A pan −0.35, Phe B +0.35, Boss 0 (khớp bố cục P2: A bên trái, B bên phải).
Boss đánh 2 phe: contact Phe A (pan −0.35) rồi Phe B (pan +0.35) cách nhau 150 ms.

### 5.6 Danh sách lớp âm đòn đánh

| id | Dùng ở | Nghe như | Dài | Bản |
|---|---|---|---|---|
| `atk.bite_windup` | windup của bite | Hàm há ra + hít vào | 0.6 s | 2 |
| `atk.heavy_windup` | windup của heavy_bite | Rền trong ngực + hàm kẽo kẹt | 1 s | 2 |
| `atk.claw_windup` | windup của claw | Vuốt cào đá | 0.5 s | 2 |
| `atk.ram_windup` | windup của ram | Cào đất + khịt mũi | 0.8 s | 2 |
| `atk.stomp_windup` | windup của stomp | Chồm lên, kẽo kẹt | 0.8 s | 2 |
| `atk.tail_windup` | windup của tail | Đuôi cuộn lấy đà | 0.5 s | 2 |
| `atk.whoosh_lunge` | strike: bite / heavy_bite | Vút lao người | 0.5 s | 3 |
| `atk.whoosh_swipe` | strike: claw (mỗi nhát) | Vút quét nhanh | 0.5 s | 3 |
| `atk.whoosh_heavy` | strike: ram / stomp | Thân nặng lao tới | 0.8 s | 2 |
| `atk.whoosh_tail` | strike: tail | Đuôi quất gió | 0.6 s | 3 |
| `atk.bite_impact` | contact: bite | Hàm đớp, răng nghiến | 0.6 s | 4 |
| `atk.heavy_bite_impact` | contact: heavy_bite | Cắn vỡ giáp xương | 0.8 s | 4 |
| `atk.claw_impact` | contact: claw (mỗi nhát) | Vuốt cào da | 0.5 s | 4 |
| `atk.ram_impact` | contact: ram | Sừng húc, xương va | 0.7 s | 4 |
| `atk.stomp_impact` | contact: stomp | Dậm đất, đá rung | 1 s | 3 |
| `atk.tail_impact` | contact: tail | Đuôi gai đập trúng | 0.6 s | 4 |
| `atk.weight_small` | lớp nặng: mục tiêu cỡ small | Thịch nhẹ | 0.5 s | 2 |
| `atk.weight_medium` | lớp nặng: medium | Thịch chắc | 0.6 s | 2 |
| `atk.weight_large` | lớp nặng: large | Uỳnh trầm | 0.8 s | 2 |
| `atk.weight_colossal` | lớp nặng: colossal | Ầm rung đất | 1.2 s | 2 |
| `atk.crit` | Chí mạng / xuyên giáp | Giáp xương nứt vỡ | 0.7 s | 2 |
| `atk.miss` | Đánh hụt (sát thương 0, không bị chặn) | Vút hụt | 0.5 s | 2 |
| `atk.special_charge` | charge của mọi Special | Gồng sức: thở nặng, đất rung | 1.2 s | 2 |
| `atk.sp_theropod` | jpb_theropod_special | Cú cắn bạo chúa | 1.5 s | 2 |
| `atk.sp_spino` | jpb_spino_special | Cuồng nộ đầm lầy: nước, đớp, cào | 1.5 s | 2 |
| `atk.sp_horn` | jpb_horn_special | Phi nước đại → húc sừng | 1.5 s | 2 |
| `atk.sp_raptor` | jpb_raptor_special | Phóng lên + nhiều nhát vuốt | 1.5 s | 2 |
| `atk.sp_tail` | jpb_tail_special | Xoáy đuôi gai 2 vòng | 1.5 s | 2 |
| `atk.sp_stomp` | jpb_stomp_special | Địa chấn: ầm đất + đá rơi | 2 s | 2 |
| `atk.sp_marine` | jpb_marine_special | Lao từ nước + té nước + đớp | 1.6 s | 2 |

### 5.7 Phòng thủ, hồi máu, xúc xắc

| id | Khi nào | Nghe như | Dài | Bản |
|---|---|---|---|---|
| `def.guard_up` | guard (thay shield()) | Màn chắn hình thành 'vụp' | 0.8 s | 2 |
| `def.fortress_up` | fortress / boss FORTIFY_GUARD | Tường đá trồi lên | 1 s | 2 |
| `def.block` | Đòn bị chặn (blocked > 0); impact giảm 50% | Đòn dội ra khỏi màn chắn | 0.6 s | 3 |
| `def.counter` | counterTaken > 0 (thay counter()) | Phản đòn chát | 0.6 s | 2 |
| `def.heal` | healed > 0 (thay heal()) | Hơi thở ấm + lá xào xạc | 1 s | 2 |
| `def.stun` | knockedDownRecovered | Choáng: thịch + ù tai nhẹ | 1 s | 2 |
| `dice.shake` | Hiện thẻ xúc xắc | Lắc xúc xắc xương trong cốc gỗ | 0.8 s | 2 |
| `dice.roll` | Đang lăn (thay diceRoll()) | Xúc xắc lăn trên bàn gỗ | 1 s | 2 |
| `dice.land` | Chốt kết quả | Xúc xắc dừng | 0.5 s | 2 |
| `dice.good` | tierCode 2 | Chuông gỗ sáng | 0.8 s | 2 |
| `dice.bad` | tierCode 1 / selfBacklash | Cộc gỗ đục đi xuống | 0.7 s | 2 |
| `dice.jackpot` | tierCode 3 / pierceAllArmor | Trống lớn + lục lạc | 1.2 s | 2 |

## 6. Hành quân và boss

| id | Khi nào | Nghe như | Dài | Bản |
|---|---|---|---|---|
| `trans.march_start` | Bắt đầu đi sang ô mới | Lách cách bàn cờ + gió vút | 1 s | 2 |
| `march.hop_land` | Mỗi lần đáp xuống (thay marchStep()); kèm step.<kiểu> nhỏ hơn 6 dB | Quân cờ gỗ đáp 'cộc' | 0.5 s | 4 |
| `march.tile_arrive` | Tới ô mới | Quân cờ đặt hẳn xuống ô | 0.7 s | 2 |
| `boss.appear` | Boss mới bắt đầu tiến vào; tới nơi phát cre.<id>.call | Bước chân nặng từ xa + rền dâng | 2.5 s | 2 |
| `boss.final_appear` | Boss cuối (ô 20) xuất hiện | Gầm vọng xa + bước rung đất | 3 s | 2 |
| `boss.defeated` | Boss gục (thay victory() đang dùng sai chỗ) | Thân to đổ xuống, sỏi văng | 1.8 s | 2 |
| `boss.special_charge` | Boss gồng tuyệt kỹ | Rền trầm dâng, đất rung | 1.5 s | 2 |
| `boss.special_impact` | Tuyệt kỹ boss trúng cả 2 phe (pan trái rồi phải) | 2 cú va nặng liên tiếp | 1.4 s | 2 |

Trình tự khi boss gục: `boss.defeated` → `trans.march_start` → mỗi bước: `march.hop_land` + `step.<loco>`
của từng con (nhỏ hơn 6 dB, lệch nhịp đúng như hình) → `march.tile_arrive` → `boss.appear` trong lúc boss
đi từ xa tới → boss dừng: `cre.<boss>.call` → nếu kỷ của boss mới khác kỷ cũ: `trans.period_change`
(nhỏ hơn 6 dB) và chuyển âm nền. Ô 20 dùng `boss.final_appear` thay `boss.appear`.

## 7. Bước chân theo kiểu di chuyển

| id | Cho con nào | Nghe như | Dài | Bản |
|---|---|---|---|---|
| `step.biped_heavy` | T-rex, Spinosaurus, Allosaurus | Bước 2 chân nặng | 0.5 s | 4 |
| `step.biped_light` | Velociraptor, Coelophysis, chim | Bước 2 chân nhẹ có vuốt | 0.5 s | 4 |
| `step.quad_heavy` | Triceratops, Stegosaurus, Ankylosaurus, voi ma mút | Bước 4 chân nặng | 0.5 s | 4 |
| `step.quad_light` | Smilodon, thú nhỏ | Bước đệm thịt | 0.5 s | 4 |
| `step.colossal` | Brachiosaurus, Diplodocus | Bước khổng lồ rung đất | 0.9 s | 3 |
| `step.sprawl` | Dimetrodon, lưỡng cư, cá sấu | Bò sát lê vuốt trên bùn | 0.5 s | 4 |
| `step.slither` | Titanoboa | Thân rắn trườn trên sỏi | 0.8 s | 3 |
| `step.swim` | Mosasaurus, Dunkleosteus, Orthoceras | Thân lớn rẽ nước | 0.8 s | 3 |
| `step.flap` | Quetzalcoatlus, thằn lằn bay | Đập cánh da | 0.6 s | 3 |
| `step.buzz` | Meganeura | Cánh côn trùng rít | 0.6 s | 3 |
| `step.skitter` | Trilobite, bọ cạp biển | Nhiều chân giáp lách cách | 0.6 s | 4 |
| `step.squish` | Vi sinh, sinh vật thân mềm | Khối mềm nhảy 'bẹp' | 0.5 s | 3 |

`creatures[id].loco` trong index.json cho biết con nào dùng loại nào (ví dụ T-rex `biped_heavy`,
Titanoboa `slither`, Meganeura `buzz`).

## 8. Âm nền theo kỷ

| id | Kỷ | Nghe như |
|---|---|---|
| `amb.precambrian` | Precambrian | Bờ biển nguyên thủy, bọt khí, núi lửa xa |
| `amb.cambrian` | Cambrian | Dưới biển nông: dòng chảy, lách tách |
| `amb.ordovician` | Ordovician | Rạn san hô cổ, ù trầm |
| `amb.silurian` | Silurian | Bãi triều lộng gió |
| `amb.devonian` | Devonian | Châu thổ: nước chảy, cá quẫy |
| `amb.carboniferous` | Carboniferous | Đầm lầy than đá: côn trùng khổng lồ |
| `amb.permian` | Permian | Lòng chảo khô nóng |
| `amb.triassic` | Triassic | Rừng tùng khô |
| `amb.jurassic` | Jurassic | Rừng dương xỉ, khủng long rền xa |
| `amb.cretaceous` | Cretaceous | Đồng bằng ngập, hoa đầu tiên |
| `amb.paleogene` | Paleogene | Rừng mưa nhiệt đới |
| `amb.neogene` | Neogene | Thảo nguyên cỏ cao |
| `amb.quaternary` | Quaternary | Thảo nguyên băng hà, gió rít |
| `amb.cosmos` | Cosmos | Vũ trụ: ù trầm rất nhỏ |

- Sa bàn (`GroundEnvironment.jsx`): `playAmbience(currentPeriod)` khi vào; đổi kỷ thì crossfade 1,2 s;
  rời sa bàn thì tắt dần 0,8 s. Quả địa cầu: không âm nền.
- Đấu trường LAN (máy chiếu): âm nền theo **kỷ của boss hiện tại** (trường `period` trong catalog của
  `creatureId` boss). Mỗi lần tiến sang ô mới là một lần "du hành thời gian": boss mới thuộc kỷ khác thì
  crossfade âm nền khi boss xuất hiện.
- Giao tranh: giảm âm nền xuống 0.10 trong 150 ms lúc bắt đầu, trả về 0.22 trong 600 ms khi xong.
- Điện thoại người chơi: không có âm nền.
- Âm nền sinh bằng model v2 với `loop: true`. Nếu phải sinh bằng v3 (không loop), engine phát 2 bản
  luân phiên với crossfade 1 s ở chỗ nối.

## 9. Tiếng của từng sinh vật

| Họ âm | Gồm id | call | atk / hurt |
|---|---|---|---|
| Vi sinh | 1, 2, 3, 5, 6 | có | không (không ra trận) |
| Thực vật / sinh vật bám đáy | 4, 202, 211, 213, 228 | có | không (không ra trận) |
| Chân khớp bò | 7, 10, 205, 210, 216, 224, 226 | có | có |
| Khủng long chân thú lớn | 8, 100, 241 | có | có |
| Chân đầu (vỏ nón) | 9, 208 | có | có |
| Côn trùng bay | 11 | có | có |
| Bò sát biển | 99, 238, 245 | có | có |
| Cá, cá mập | 101, 206, 209, 212, 215, 217, 218, 221, 222, 231 | có | có |
| Khủng long cổ dài | 102, 244 | có | có |
| Mèo răng kiếm | 103 | có | có |
| Thân mềm Ediacara–Cambri | 201, 207 | có | không (không ra trận) |
| Chân khớp bơi | 203, 204, 214, 223 | có | có |
| Lưỡng cư | 219, 220, 227, 233 | có | có |
| Bò sát, thú dạng bò sát | 225, 229, 232, 234 | có | có |
| Thú có vú | 230, 239, 252, 254, 255, 262, 263 | có | có |
| Khủng long săn mồi nhỏ, nhanh | 235, 247 | có | có |
| Khủng long ăn cỏ (sừng, giáp, phiến) | 236, 242, 246, 249 | có | có |
| Cá sấu và họ hàng | 237, 258 | có | có |
| Thằn lằn bay | 240, 248 | có | có |
| Chim | 243, 253, 257, 264 | có | có |
| Rắn | 250 | có | có |
| Cá voi | 251, 256 | có | có |
| Họ voi | 259, 261 | có | có |
| Người và tổ tiên | 260, 999 | có | không (không ra trận) |
| Thiên thể | 301, 302, 303, 304, 305, 306, 307, 308, 309, 310, 311, 312 | có | không (không ra trận) |

- `call` (tiếng đặc trưng): chọn sinh vật ở sa bàn, công bố chiến thần, boss tới nơi, đội thắng trận.
- `atk`: lúc ra đòn (strike). `hurt`: sau hit-stop 90 ms.
- 20 sinh vật xuất hiện trong đấu trường (8 chiến thần và 20 boss, có con trùng nhau; tính theo model đã sửa ở P1):
  7 Trilobite, 8 Tyrannosaurus rex, 9 Orthoceras, 10 Eurypterus remipes, 11 Meganeura monyi, 99 Mosasaurus hoffmannii, 100 Spinosaurus aegyptiacus, 102 Brachiosaurus altithorax, 103 Smilodon fatalis, 218 Dunkleosteus terrelli, 229 Dimetrodon grandis, 235 Coelophysis bauri, 241 Allosaurus fragilis, 242 Stegosaurus stenops, 246 Triceratops horridus, 247 Velociraptor mongoliensis, 248 Quetzalcoatlus northropi, 249 Ankylosaurus magniventris, 250 Titanoboa cerrejonensis, 261 Mammuthus primigenius.
- Sinh vật không ra trận (vi sinh, thực vật, thân mềm, người, thiên thể) chỉ có `call`.
- Thiếu file mới thì dùng `getCreatureSoundUrls()` cũ.

## 10. Engine – quy tắc trộn

- Một `AudioContext`; mỗi lần phát: `BufferSource → Gain → StereoPanner → Gain nhóm → master`.
- Mở khóa âm thanh ở lần `pointerdown` đầu tiên (`ctx.resume()`); trước đó không phát gì.
- Tải trước: khi máy chiếu mở đấu trường thì tải nhóm `atk`, `def`, `dice`, `boss`, `march`, `step` +
  `cre` của 2 chiến thần và boss hiện tại; khi biết boss kế tiếp thì tải `cre` của nó. Âm nền tải khi cần.
- Biến thể: chọn ngẫu nhiên, không lặp lại bản vừa phát.
- Cooldown: cùng một id gọi lại trong 80 ms thì bỏ qua (chống gọi đôi do StrictMode/re-render).
  Ngoại lệ: các lần phát có `delayMs` khác nhau (2 nhát claw).
- Giới hạn: tối đa 10 tiếng cùng lúc; mỗi nhóm theo bảng mục 2; vượt thì tắt dần (60 ms) tiếng cũ nhất của nhóm đó.
- Ducking: khi một âm `trans.*` phát, nhóm `ui` giảm 50 % trong 300 ms; âm nền theo mục 8.
- Tắt tiếng: giữ `setMuted` / `toggleMuted`, lưu `localStorage.evolife_muted`.
- Thiếu file: im lặng + `console.warn` một lần mỗi id (chỉ DEV) → dùng âm cũ nếu có.

Ánh xạ hàm cũ (giữ tên để không phải sửa component ngay):

| Hàm cũ | Gọi id mới |
|---|---|
| `click()` | `ui.click` |
| `pinKey()` | `ui.pin_key` |
| `lobbyJoin()` | `lan.player_join` |
| `teamSwitch(team)` | `lan.team_switch` (pan A −0.35, B +0.35) |
| `countdownTick(urgent)` | `lan.tick` / `lan.tick_urgent` |
| `answerLock()` | `lan.answer_lock` |
| `quizCorrect()` / `quizWrong()` | `lan.correct` / `lan.wrong` |
| `voteSkill()` | `lan.vote_cast` |
| `diceRoll()` | `dice.roll` |
| `marchStep()` | `march.hop_land` |
| `attack(cid)` | `cre.<cid>.atk` + `atk.whoosh_lunge` (chỉ dùng khi chưa có onPhase) |
| `special(cid)` | `atk.special_charge` + `cre.<cid>.call` |
| `shield()` / `counter()` / `heal()` | `def.guard_up` / `def.counter` / `def.heal` |
| `forfeitAlert()` | `lan.forfeit` |
| `victory()` không tham số | `trans.match_victory` |
| `victory(cid)` | `cre.<cid>.call` (nút hành động ở sa bàn dùng cách gọi này) |
| `defeat()` | `trans.match_defeat` |
| `playCreatureRoar(cid, vol)` | `cre.<cid>.call` → không có thì file cũ |
| `playSlashImpact(vol)` | `atk.claw_impact` |

Trong đấu trường, cuối trận gọi `victory()` (không tham số) rồi `cre.<đội thắng>.call` sau 0,4 s;
chỗ boss gục đang gọi `victory()` phải đổi sang `boss.defeated`.

## 11. Hậu kỳ (nếu máy có ffmpeg)

- Âm ngắn (`post: "oneshot"`): cắt im lặng đầu (`silenceremove`, ngưỡng −50 dB) để tiếng va chạm rơi
  đúng frame; fade-out 30 ms; **không fade-in**. Dài dưới 1,5 s: chuẩn hóa đỉnh −1 dBFS; từ 1,5 s trở lên:
  `loudnorm I=-18:TP=-1.5`.
- Âm nền (`post: "loop"`): `loudnorm I=-24:TP=-2`; không cắt, không fade (giữ chỗ nối liền).
- Âm lượng tương đối giữa các nhóm do "Âm lượng nhóm" (mục 2) quyết định, không chỉnh trong file.

## 12. Ước tính credit

| Tier | Mục | File mp3 | Tổng giây | Credit ước tính (40/s) |
|---|---|---|---|---|
| core | 190 | 422 | 996.7 | 39.868 |
| refresh | 65 | 130 | 319.0 | 12.760 |
| extra | 94 | 188 | 141.0 | 5.640 |

Riêng tier `core` theo nhóm:

| Nhóm | Nội dung | File | Giây |
|---|---|---|---|
| trans | Chuyển cảnh, chuyển pha | 36 | 49.6 |
| ui | Bấm nút, mở/đóng cửa sổ | 19 | 10.7 |
| lan | Sự kiện trò chơi LAN | 46 | 34.2 |
| march | Quân cờ đi trên bàn cờ | 6 | 3.4 |
| boss | Boss xuất hiện, gục, tuyệt kỹ | 10 | 20.4 |
| atk | Các lớp âm của một đòn đánh | 74 | 63.8 |
| def | Thủ, chặn, hồi máu, phản đòn | 13 | 10.6 |
| dice | Xúc xắc | 12 | 10.0 |
| step | Bước chân theo kiểu di chuyển | 42 | 25.0 |
| amb | Âm nền lặp theo kỷ | 28 | 560.0 |
| cre | Tiếng riêng của từng sinh vật | 136 | 209.0 |

- Giá tính theo 40 credit cho mỗi giây âm khi có đặt thời lượng (trang Sound Effects của ElevenLabs);
  `--dry-run` của script in con số đúng theo manifest trước khi tiêu.
- Muốn tiêu credit có ích: tăng số bản (`variants`) cho các âm nghe nhiều lần trong 1 trận (impact,
  step, tick, hop_land) – càng nhiều bản càng đỡ nhàm; hoặc sinh dư rồi chọn bản hay nhất trong Sound Lab.
  Đừng sinh thêm thứ game không dùng.
- Model: mặc định `eleven_text_to_sound_v3`; âm nền dùng `eleven_text_to_sound_v2` vì cần `loop`.
  v2 sẽ bị ElevenLabs gỡ vào 2027-03-01 – sinh âm nền sớm; file đã tải về thì dùng mãi.
