# ENGLISHFARM

```
index.html, style.css, game.js, vocab.js, assets.js   game
house_assets.js        ảnh nhà (base64), tự sinh từ img/main_house/*.png
img/main_house/        house.png (nhà ngoài), room.png (trong nhà), smoke.png (khói)
tiled/                 file Tiled (.tmx) + toàn bộ tileset PNG
psd/                   file PSD nguồn (psd/main_house = file lớn của nhà chính)
tools/pack_house.py    sửa PNG xong chạy:  python tools/pack_house.py
```
Cây (3 loại, có hoạt ảnh) + bụi/đá/gốc cây/nấm: nature_assets.js (python tools/pack_nature.py).
Chạy thử: `python -m http.server 8000` rồi mở http://localhost:8000

Từ 18/10/2026: đồ họa cỏ ngoài trời dùng bộ tileset nhà (tiled/ground_grass_details.png) qua ground_assets.js; nhân vật trong nhà phóng 1.5x (HOME_HERO trong game.js). Đường đất (đất nâu + dải đá cuội + viền cỏ) cũng do tools/pack_ground.py tự vẽ (47 ô, không cần PNG). Sửa PNG cỏ hoặc màu đường xong chạy: python tools/pack_ground.py

Từ 19/10/2026: 17 cây trồng mới (img/plants/Plants.png) thay toàn bộ cây cũ; tiệm hạt giống đổi thành **Plant Workshop** (vẽ từ img/workshop/Exterior_house.png). Thêm/sửa cây: sửa CROPS trong game.js + FRAMES trong tools/pack_plants.py, rồi chạy: python tools/pack_plants.py (ghi lại assets.js). Save cũ: hạt/nông sản cây cũ bị dọn, ô đất đang trồng cây cũ trở về đất đã xới; nếu hết sạch hạt sẽ được tặng 6 cà rốt + 6 củ cải.
Plant Workshop vào được (cảnh Workshop, phòng vẽ sẵn trong tools/pack_plants.py → ASSETS.bld.shoproom; Lily đứng sau quầy). Cây nhặt ở Rừng Sương và icon túi đồ là dạng quả/củ (Supplies.png). Cỏ Đồi Cao dùng cùng bộ cỏ với nền thị trấn.

Từ 19/10/2026 (đợt 2): vật nuôi mới (8 loài Craftpix: gà con, gà trống, gà tây, cừu, cừu non, bê, bò đực, heo con) có hoạt ảnh đi/đứng 4 hướng, nằm trong animals_assets.js (python tools/pack_animals.py, nguồn img/animals/*.png). Đã xóa toàn bộ động vật cũ (gà, bò, cừu, vịt, mèo, chó, thỏ vẽ bằng code/sprite) và cây cỏ cũ trong assets.js (tiles, bushG/bushF, cây tree/pine/blossom/banyan, n_*) — cây và bụi hiện lấy từ nature_assets.js. Bạn đồng hành Biscuit giờ là cừu non. Đất trồng vẽ lại bằng code (soilCanvas trong game.js): ô liền khít, khung gỗ quanh ruộng, 3 trạng thái chưa xới / đã xới / đã tưới. Stamina hao nhiều hơn: xới 4, gieo 5, tưới 4, thu hoạch 4, câu cá 5, nhặt đồ rừng 2, học từ 3 (B1) / 4 (B2) mỗi câu, chơi với vật nuôi 1 mỗi lần (chỉnh ở đầu game.js: COST, COST_PET, LESSON, COST_FISH).

Từ 20/10/2026: tích hợp 3 pack Craftpix (nguồn PNG trong img/craftpix/). Đường thị trấn là đá cuội (Road5) — tools/pack_ground.py sinh thêm bộ road2 vào ground_assets.js. Cầu gỗ thị trấn, cầu tàu Hồ Trăng, mặt tiền Đình làng (Guild Hall, đã bỏ biển hiệu) và NPC dân làng (Citizen đổi màu váy/quần, Elder Moss là Mage) nằm trong town_assets.js: sửa PNG xong chạy `python tools/pack_town.py`. Chưa có cảnh nội thất Đình làng (hiện vẫn là hộp thoại).
Giấy phép: Craftpix chỉ cho dùng, không phân phối lại tài nguyên — đừng để thư mục img/craftpix/ trong repo công khai.

---
## Từ 20/10/2026 — Nâng cấp theo Design Bible v1.0 (Grow & Speak)
Giữ Phaser 3.80.1, JS thuần (không ES Modules), các Scene cũ, asset cũ và khóa save `englishFarmSave2`.
```
data/      characters · story_data (Prologue + 8 chương, manh mối) · quest_data (36 quest) · dialogue_data · vocabulary_data (A2 theo chủ đề)
systems/   language (Hạt→Mầm→Quả, lịch ôn) · quest · dialogue · story · review (bài A2/B1/B2/chủ đề/ôn tập, menu Emma)
           assessment (chấm câu tự viết) · activity (hoa, chợ, order bếp, thư cũ, manh mối) · save (v3 + migration + sao lưu)
ui/        character_creator · dialogue_ui · vocabulary_book (Sổ Vườn Từ + Nhật ký + Quest log + Hồ sơ)
```
- **Custom Character**: tên, đại từ, màu tóc/áo/mũ, kính, khăn — recolor sprite gốc + lớp vẽ chồng (không cần sprite mới). Kiểu tóc mới cần thêm hình.
- **Prologue → 8 chương**: `S.story.ch` = số chương đã xong; chương lấy từ `EF.CHAPTERS`. Nộp quest ở đúng NPC (Emma, Lily, Mia, Chú Hai, Cụ Moss, Chef Bo, Pete, Đình làng).
- **Quest**: thêm quest mới = thêm 1 mục vào `data/quest_data.js` và id vào `quests` của chương. Loại mục tiêu: harvest, plant, catch, forage, interact, vocabulary_stage, dialogue_success, describe, trade, deliver, discover_clue, visit.
- **Hội thoại**: `turns` (tuyến tính, 3 lựa chọn: đúng ngữ cảnh / chiến lược hỏi lại / lạc đề) hoặc `nodes` (sơ đồ nhánh như Sam). Có nút "✍️ Tự viết" (chấm theo từ khóa + cấu trúc + hỏi lại).
- **Ngôn ngữ**: `S.language.profile/words/skillScores`, tách khỏi `S.lvl`. Mốc 500 từ chỉ là cột mốc mùa đầu. Không có cơ chế "từ héo".
- **Save**: migration lên v3, sao lưu `englishFarmSave2.backup.v2` trước khi chuyển; từ cũ → Hạt (không tự thành thạo); chương cũ k → (k-1) chương mới.
- Phím J = Nhật ký. Cổng chương 1 theo Bible: 20 từ Mầm + 10 từ Quả (chỉnh ở `quest_data.js`, quest `word_garden`).
- Kiểm thử logic: `node` có thể nạp các file data/systems với DOM giả (xem cách làm trong lịch sử phát triển); chưa chạy trên trình duyệt thật.

### Sửa lỗi hiển thị (20/10/2026)
- NPC 32px chỉ cao ~25px trong khung nên bé hơn nhân vật chính: phóng `NPC_SC = 1.5` lần (Lily trong Workshop nhân thêm `HOME_HERO`), căn lại bóng, vùng va chạm và độ sâu theo chân.
- Nhãn tên NPC giờ bám sát đỉnh đầu thật (trước đây lơ lửng cao vì khung có viền trong suốt).
- Nhãn “Captain Hai” không còn bị biển “Hồ Trăng” đè (dời Chú Hai sang x=830); nhãn “Miller Pete” không còn bị biển “Cối xay gió” che (biển dời xuống y=410); biển “Cầu Sunny” dời lên khỏi lan can cầu.


---
## Từ 22/10/2026 — Pixel UI (sprite + font VT323)
- **Font**: VT323 chạy offline từ `fonts/VT323-Regular.ttf` (@font-face trong style.css; giấy phép OFL, giữ `fonts/OFL.txt`). Đã bỏ Google Fonts / Baloo 2; chữ trên canvas Phaser (ĐÌNH LÀNG) cũng dùng VT323 — game chờ font tải xong mới khởi động.
- **Sprite UI vẽ bằng code**: `python tools/pack_ui.py` ghi `ui_assets.js` (13 icon 64x64 gộp vào `ASSETS.spr`: ui_book, ui_journal, ui_sound, ui_mute, ui_gear, ui_trophy, ui_pick, ui_seed, ui_close, ui_check, ui_star, ui_arrow_l, ui_arrow_r) và `ui_skin.css` (khung 9-slice: panel, panel_dark, tab, slot, nút btn/ok/no/gold/wood + bản nhấn `_p`, ván gỗ HUD, 3 ô đổ thanh chỉ số). Đổi màu/hình: sửa tools/pack_ui.py rồi chạy lại.
- **Thứ tự nạp** trong index.html: `assets.js` -> `ui_assets.js` -> ... -> `game.js`; CSS: `style.css` -> `ui_skin.css`.
- Nút trong hộp thoại tự đổi màu theo nhãn: Xác nhận/Tiếp/Xong/Gửi/Bắt đầu/Nhận/Mua → xanh; Hủy/Thoát/Không/Bỏ → đỏ; Quay lại/Đóng → gỗ. Ép màu bằng `cls:'ok'|'no'|'back'|'on'` trong mảng nút của `modal()`.


---
## Từ 24/10/2026 — Tràm Chim vẽ lại kiểu top-down 3/4 (pxl)
- **Bản đồ thiết kế sẵn** (không còn nhiễu ngẫu nhiên): hồ sen ở giữa, ván gỗ ra chòi quan sát trên đảo, rừng tràm ngập nước + tràm chết đứng ở phía bắc/đông, bến thuyền ở vịnh tây-nam, bãi bồi và đồng cỏ năn cho sếu. `node tools/gen_tramchim_map.js` sinh `tools/tramchim_layout.json` (game dùng) + `tools/tramchim_layout.px.js` (pxl dùng) — một nguồn dữ liệu duy nhất cho nền, bóng cây và vị trí vật thể.
- **Nền** (`tools/tc_ground.px.js`): scene 800x640 → ảnh `tc_ground` 1600x1280. Bờ cong tự nhiên, bờ phía bắc có vách đất nhìn thấy, mép cỏ rủ ở bờ nam, bóng đổ xuống dưới-phải, ván gỗ đóng khe/đinh, lối đất, bùn nứt, hoa dại. Chỗ mặt nước **trong suốt**: game đặt 2 lớp nước cuộn chậm (`tc_water_a/b`) bên dưới.
- **Vật thể** (`tc_nature.px.js`, `tc_things.px.js`): tràm 3 cỡ (thân trắng bong vỏ, tán rủ), tràm chết, lau sậy, bồn bồn, cỏ năn, bụi hoa, sen cao, hoa súng, lục bình; sếu đầu đỏ + cò trắng 3 hướng x 2 dáng bước, sếu bay; chòi cao cẳng mái lá, xuồng ba lá, đèn lồng, biển, lưới phơi, đụn rơm…
- **Không khí** (`TramChim.mkAtmosphere` trong game.js): lấp lánh + gợn sóng, sương (đậm sáng sớm/chiều), tia nắng xuyên rừng, cánh hoa bay, chuồn chuồn, đom đóm + quầng đèn lồng khi tối, bóng đàn sếu bay lướt trên nền.
- Dựng lại: `node tools/gen_tramchim_map.js && node <pxl>/bin/pxl.js build tools/tramchim.px.js --out img/tramchim_build --no-preview && python3 tools/pack_tramchim_pxl.py`
- Lưu ý: chưa chạy thử trên trình duyệt thật (chỉ kiểm tra cú pháp + ghép ảnh xem trước); nếu đi lệch chỗ va chạm, chỉnh `TC_SOLID` ở đầu lớp `TramChim` trong game.js.

---
## Chú Tư — hướng dẫn viên Tràm Chim (25/10/2026)
- Nhân vật từ bảng sprite người dùng gửi (`img/guide/sheet.png`: 4 hướng x [đứng + 3 dáng bước]). `python3 tools/slice_guide.py` cắt thành `img/guide/frames/*.png` (50x68, tỉ lệ 1:1 với nhân vật chính) + `portrait.png` (chân dung hộp thoại); `pack_tramchim_pxl.py` đóng gói vào nhóm `chars`.
- Trong game (`TramChim`): đi dạo quanh quầy hướng dẫn ở cổng, quay mặt về phía người chơi khi lại gần, có bong bóng 💬 (ẩn sau khi đã nói chuyện trong ngày). Bấm E để nghe 3 câu chuyện (Lịch sử Tràm Chim · Sếu đầu đỏ · Đồng Tháp Mười thu nhỏ), mỗi trang có thêm một câu tiếng Anh; xong lần đầu +8 EXP/câu chuyện. Có "Đố vui" 5 câu (+3 EXP/câu đúng, nhận một lần mỗi ngày). Nội dung ở `TC_TOUR`, `TC_QUIZ`, `TC_BOARDS` trong game.js.
- 3 bảng thông tin dọc đường (E: đọc, +4 EXP lần đầu). Quầy hướng dẫn + bảng vẽ bằng pxl (`kiosk`, `infoboard` trong tc_things.px.js).
- Đồ hoạ thêm: bóng phản chiếu cây/chòi/cọc trên mặt nước, gợn sóng khi lội, dây thừng lan can dọc ván gỗ, bãi bùn khô nứt mịn hơn, vườn hoa dại ở cổng.
- Số liệu lịch sử (1985, 1986, 1991, 29/12/1998 QĐ 253/1998/QĐ-TTg, Ramsar 22/5/2012, số sếu 1.052 → 9 → 0) lấy từ báo/ban quản lý VQG; nếu có số mới hơn, sửa trong `TC_TOUR`.


---
## Từ 05/12/2026 — Nhân vật mới · HUD mới · Nhạc nền
- **Nhân vật chính mới** (cậu bé tóc nâu + balo): nguồn `img/hero/` (`An_clean_v3.aseprite` = nhìn trước 6 khung, `left-right-an.gif` = ngang 9 khung, `back.gif` = nhìn sau 7 khung). `python3 tools/pack_hero.py` ghép thành `img/hero/sheet.png` (9 cột x 3 hàng, khung 48x64) và ghi `hero_assets.js` (ghi đè `ASSETS.hero`, thêm `ASSET_META.heroCols/heroAnim`). Hoạt ảnh đi bộ dùng đủ số khung từng hướng; khung "đứng thẳng" (`stand`) khai báo trong `heroAnim` để nhân vật dừng đúng nhịp chân. Hàng ngang đã lật sang nhìn TRÁI (game tự lật khi đi phải). Vùng va chạm/gốc sprite chỉnh trong `Base.boot` (setOrigin .5,.81 · body 16x12 offset 16,48).
- **Tạo nhân vật**: sprite mới không có mũ nên bỏ mục Mũ/Phụ kiện; vẫn đổi được màu tóc và áo (nhận diện cụm tóc theo màu nâu sẫm + kích thước cụm, nên mắt giữ nguyên). Muốn thêm mũ/kính phải vẽ lớp riêng cho 22 khung.
- **HUD mới** (lớp phủ trên khung game, không còn thanh gỗ): ảnh nguồn `img/hud/full_source.png` → `python3 tools/pack_hud.py` cắt ra `img/hud/*.png` (chữ cứng DAY/MONEY/LEVEL, tên thanh, "LV 10" đã xóa để game vẽ số thật bằng VT323). Bố cục + kích thước ở `ui/hud.css` (biến `--u` = hệ số phóng: 2 / 1.5 / 1 theo cỡ màn hình). Chân dung trong khung tròn vẽ từ sprite đã tùy chỉnh (`drawPortrait` trong game.js).
- **Nút**: INVENTORY (phím B) · MAP · DIARY (phím J) · QUIT = menu tạm dừng (cũng mở bằng Esc): tiếp tục, nhiệm vụ, sổ từ, bật/tắt âm thanh, bật/tắt nhạc nền, toàn màn hình, lưu & thoát. Hạt giống chuyển xuống thanh nhanh giữa đáy khung game. Các nút cũ (Nhiệm vụ, Sổ từ, âm thanh, toàn màn hình) vẫn nằm trong DOM (ẩn) để game.js và menu dùng lại.
- **Nhạc nền**: `audio/dong_song_anh_sang.mp3` ("Dòng Sông Ánh Sáng"), lặp vô hạn, âm lượng `BGM.vol` (.45) trong game.js; bắt đầu sau lần chạm/bấm phím đầu tiên (luật trình duyệt), tạm dừng khi chuyển tab; bật/tắt riêng bằng `efMusic` trong localStorage. Nhạc tổng hợp cũ (`musicStep`, kể cả sáo trúc Tràm Chim) không còn chạy; tiếng môi trường và hiệu ứng vẫn giữ.
- Sửa: `activeScene()` không còn báo lỗi trước khi game khởi tạo; `index.html` bỏ link tới `ui/stardew_hud.css` (file không tồn tại).


---
## Từ 05/12/2026 — Bộ pixel-art miền Tây (mekong_assets.js)
Nguồn PNG: `img/mekong/` → chạy `python tools/pack_mekong.py` để ghi lại `mekong_assets.js` (nạp trong index.html, sau town_assets.js).
- **Tiệm hạt giống** (Thị trấn): `seedshop.png` (nhà xanh ngọc, mái ngói gỗ) thay Plant Workshop cũ; dời sang x=172 để cửa thẳng lối đi. Vào trong vẫn là cảnh Workshop. Đèn cửa sổ ban đêm: SPEC `seedshop` trong systems/anim_system.js.
- **Nhà sàn ngư dân + ghe** (Hồ Trăng): `fisherhouse.png` thay chòi câu cũ, `boat_sheet.png` (lấy chiếc ghe lớn nhất) đậu trước thang nhà. Ghe nhấp nhô nhẹ (~1.5px) + nghiêng rất nhẹ, bóng nước co giãn, gợn sóng quanh thân, lấp lánh mặt nước, dây neo nối cột nhà → mũi ghe (code trong Lake.create / Lake.update).
- **Bụi chuối** (`banana.png`, 3 cỡ): `Base.bananas(n, seed, ok, cells, box)` tự rải ở chỗ trống, không đè đường / công trình / cây / NPC / lối ra. Đã rải ở Nông trại (8), Thị trấn (10), Hồ Trăng (8). Muốn thêm/bớt: đổi số `n` ở các lời gọi `this.bananas(...)`.
- **Đình làng**: `dinh_original.png` được chỉnh màu trong pack_mekong.py (viền đen → nâu đậm #2e201a như nhà Tiny Village, gỗ sáng ấm hơn, ngói cam đất nung dịu hơn) và phóng 1.5x. Hàng đèn lồng sau cốt truyện dời xuống mép mái hiên mới. Cảnh trong Đình không đổi.

---
## Từ 22/12/2026 — Tràm Chim vào chương 5 + giọng nói
- Chương 5 thêm 2 quest: `road_to_tramchim` (tới Tràm Chim, nghe chuyện sếu, quan sát 2 con sếu) và `voice_for_cranes` (hội thoại `tc_cranes`, 6 lượt với Chú Tư). Cụ Mộc chỉ đường ở mục “The Missing Page”.
- Trước khi kể xong chỉ có 3 con sếu (`TC_STAY`). Kể xong: `TramChim.cranesReturn()` cho đàn sếu bay về, bật cờ `tc.cranes`, trao manh mối `crane_page`. Đây là cảnh hư cấu; số liệu thật nằm trong `TC_TOUR`.
- Giọng nói: `ui/speech_ui.js` (🔊 Nghe, 🎤 Nói). File thu sẵn ở `audio/voice/`, sinh bằng `node tools/gen_voice.js` (cần ffmpeg và biến môi trường GEMINI_API_KEY; không đưa khóa vào repo). Câu chưa có file thì dùng giọng trình duyệt.
- Bản đồ thế giới (nút MAP): `ui/world_map.js` + `ui/world_map.css`. Vùng khai báo ở `REG`, đường nối ở `ROAD`, vật trang trí ở `SPR`.

## Từ 23/12/2026 — Làng sống động: chào hỏi, tình bạn, trò nghe, album, lễ hội đèn
- **Dân làng chào bạn** bằng bong bóng tiếng Anh (có dịch) theo giờ và thời tiết, kèm biểu cảm nhỏ. Câu chào: `EF.GREET` trong `data/life_data.js`.
- **Tim tình bạn, quà, chuyện riêng**: mỗi người tối đa 5 tim, mỗi ngày tặng 1 món. Phải chọn đúng câu tiếng Anh khi tặng. Đủ 1 tim và 3 tim thì mở chuyện riêng. Code: `systems/village_life.js`.
- **Trò nghe**: Chú Hai đọc tên cá (Hồ Trăng), Chef Bo gọi nguyên liệu (thị trấn). Nghe trước, bấm 👁 mới hiện chữ. Code: `systems/listening_games.js`.
- **Album ảnh Tràm Chim**: nút 📷 (phím P) ở Tràm Chim, 8 chủ đề, viết hoặc nói một câu tiếng Anh tả ảnh, chấm 1–3 sao bằng từ khóa (không chấm ngữ pháp). Ảnh lưu trong save trên máy. Code: `systems/photo_album.js`.
- **Việc hôm nay và huy hiệu**: nút 📅 (phím T), 3 việc mỗi ngày trong game, 18 huy hiệu, chuỗi ngày chơi thật. Code: `systems/daily_badges.js`.
- **Lễ hội đèn lồng** sau trang cuối của cốt truyện: viết điều ước lên đèn, mỗi chiếc đèn còn lại là một từ đã học, chạm để nghe. Code: `systems/lantern_festival.js`. Chạy thử nhanh trong console: `EF.Festival.play()`.
- **Âm thanh vùng**: thêm tiếng chợ, chuông gió, ve, mái chèo; bước chân trên nước, bùn và gỗ.
- Dữ liệu mới nằm trong `S.life`; bản lưu cũ tự thêm mục này khi mở.
