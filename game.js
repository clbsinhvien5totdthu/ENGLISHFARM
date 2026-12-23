(() => {
const EF = window.EF;
// ====== CẤU HÌNH ======
const B2_LEVEL = 2;                 // cấp độ người chơi cần đạt để mở bài học B2
const SPEED = 150;                 // tốc độ đi bộ
const COST = { till:4, sow:5, water:4, harvest:4 }; // stamina hao khi làm nông (100 stamina ≈ 7 ô đủ xới + gieo + tưới)
const COST_PET = 1;                // chơi với vật nuôi: mỗi lần bấm đều tốn stamina (kể cả khi đã chơi hôm nay)
const LESSON = {
  A2: { st:2, exp:3, retry:1, perfect:8, coin:1 },                    // stamina hao MỖI CÂU hỏi · exp đúng lần đầu / đúng sau khi thử lại · thưởng 5/5 · coin mỗi câu đúng lần đầu
  B1: { st:3, exp:4, retry:1, perfect:10, coin:2 },
  B2: { st:4, exp:7, retry:2, perfect:18, coin:4 }
};
const N_Q = 5;                      // số câu mỗi tiết học
const expNeed = l => 40 + l * 20;   // EXP cần để lên cấp kế tiếp
const maxSt = () => 100 + (S.lvl - 1) * 10; // stamina tối đa tăng theo cấp

// ====== DỮ LIỆU CÂY TRỒNG: thêm cây mới chỉ cần thêm 1 dòng ======
// cost: giá mở khóa hạt · days: số ngày (đã tưới) để lớn · price: tiền khi thu hoạch
// Thêm cây mới: thêm 1 dòng ở đây + 1 mục FRAMES trong tools/pack_plants.py rồi chạy lại tool
const CROPS = [
  // cây mở sẵn
  { id:'carrot',      en:'CARROT',       vi:'cà rốt',         cost:0, days:2, price:12 },
  { id:'potato',      en:'POTATO',       vi:'khoai tây',      cost:0, days:2, price:14 },
  // rau củ (3 ngày)
  { id:'cabbage',     en:'CABBAGE',      vi:'bắp cải',        cost:30, days:3, price:24 },
  { id:'cauliflower', en:'CAULIFLOWER',  vi:'súp lơ',         cost:50, days:3, price:28 },
  { id:'tomato',      en:'TOMATO',       vi:'cà chua',        cost:70, days:3, price:32 },
  { id:'chili',       en:'CHILI',        vi:'ớt',             cost:90, days:3, price:38 },
  // lương thực · củ quả (4 ngày)
  { id:'corn',        en:'CORN',         vi:'bắp ngô',        cost:120, days:4, price:44 },
  { id:'soybean',     en:'SOYBEAN',      vi:'đậu nành',       cost:150, days:4, price:50 },
  { id:'wheat',       en:'WHEAT',        vi:'lúa mì',         cost:180, days:4, price:58 },
  { id:'strawberry',  en:'STRAWBERRY',   vi:'dâu tây',        cost:210, days:4, price:66 },
  { id:'sweetpotato', en:'SWEET POTATO', vi:'khoai lang',     cost:240, days:4, price:74 },
  { id:'rice',        en:'RICE',         vi:'lúa gạo',        cost:270, days:4, price:82 },
  { id:'mushroom',    en:'MUSHROOM',     vi:'nấm',            cost:300, days:4, price:90 },
  // cây công nghiệp · cây ăn quả · hoa (5 ngày)
  { id:'cotton',      en:'COTTON',       vi:'bông',           cost:330, days:5, price:98 },
  { id:'tea',         en:'TEA',          vi:'trà',            cost:360, days:5, price:106 },
  { id:'sugarcane',   en:'SUGARCANE',    vi:'mía',            cost:390, days:5, price:114 },
  { id:'melon',       en:'MELON',        vi:'dưa vàng',       cost:420, days:5, price:124 },
  { id:'pineapple',   en:'PINEAPPLE',    vi:'quả dứa',        cost:450, days:5, price:134 },
  { id:'grape',       en:'GRAPE',        vi:'nho',            cost:480, days:5, price:144 },
  { id:'peach',       en:'PEACH',        vi:'quả đào',        cost:510, days:5, price:154 },
  { id:'lemon',       en:'LEMON',        vi:'chanh vàng',     cost:540, days:5, price:164 },
  { id:'blueberry',   en:'BLUEBERRY',    vi:'việt quất',      cost:570, days:5, price:176 },
  { id:'mangosteen',  en:'MANGOSTEEN',   vi:'măng cụt',       cost:600, days:5, price:188 },
  { id:'banana',      en:'BANANA',       vi:'chuối',          cost:630, days:5, price:200 },
  { id:'coconut',     en:'COCONUT',      vi:'dừa',            cost:660, days:5, price:214 },
  { id:'coffee',      en:'COFFEE',       vi:'cà phê',         cost:690, days:5, price:230 },
  { id:'rose',        en:'ROSE',         vi:'hoa hồng',       cost:720, days:5, price:250 },
  { id:'jasmine',     en:'JASMINE',      vi:'hoa nhài',       cost:750, days:5, price:270 }
];
// Giá hạt giống & cấp độ mở khóa: cây đắt cần Lv cao hơn → học bài với cô Emma để lên cấp
const SEED_PRICE = c => Math.max(4, Math.round(c.price * .35));
const REQ_LVL = c => 1 + Math.floor(c.cost / 100);
// Hình ảnh: assets.js (icon quả = ICON) · bảng sprite 3 giai đoạn lớn (cây con → đang lớn → chín) theo thứ tự ASSET_META.crops
const CROP_SC = [2.21, 2.3, 1.94, 2.0, 2.07, 1.94, 1.75, 1.94, 2.0, 1.94, 2.0, 1.82, 2.07, 2.0, 2.0, 1.82, 2.07, 1.72, 2.07, 2.0, 1.82, 2.07, 1.84, 2.12, 1.88, 2.0, 1.84, 1.88]; // phóng mỗi cây cho vừa ô đất 64px (tính từ khung chín, tối đa 2.4x) — xem tools/pack_plants.py
const CSC = id => CROP_SC[window.ASSET_META.crops.indexOf(id)] || 1.6;
const FRAME = id => window.ASSET_META.crops.indexOf(id) * 3;
const ICON = id => window.ASSETS.icons[id];
const sico = (id, px = 28) => `<img class="ico" src="${(window.ASSETS.seedIcons && window.ASSETS.seedIcons[id]) || ICON(id)}" alt="" width="${px}" height="${px}">`; // túi hạt giống
const ico = (id, px = 28) => `<img class="ico" src="${ICON(id)}" alt="" width="${px}" height="${px}">`;

// ====== TỪ VỰNG B1 / B2 (cô Emma): nằm trong file vocab.js ======
const VOCAB = window.VOCAB;

// ====== CÂU GIAO TIẾP CỦA DÂN THỊ TRẤN (mỗi ngày nghe 1 câu mới) ======
const VILLAGERS = ['Mrs. Green', 'Old Tom', 'Anna', 'Mr. Lee', 'Grandma Rose', 'Ben'];
const PHRASES = [
  { en:"It's up to you.",                  vi:'Tùy bạn quyết định.',                 tip:'Dùng khi để người khác tự chọn.' },
  { en:"I'm looking forward to seeing you.",vi:'Tôi rất mong được gặp bạn.',          tip:'looking forward to + V-ing (không dùng "to see").' },
  { en:'Could you give me a hand?',        vi:'Bạn giúp tôi một tay được không?',    tip:'give someone a hand = giúp đỡ ai.' },
  { en:"I'm afraid I can't make it.",      vi:'Tôi e là tôi không đến được.',        tip:'make it = có mặt / kịp giờ. Cách từ chối lịch sự.' },
  { en:'Better late than never.',          vi:'Muộn còn hơn không.',                 tip:'Thành ngữ quen thuộc.' },
  { en:"Let's keep in touch.",             vi:'Mình giữ liên lạc nhé.',              tip:'keep in touch = duy trì liên lạc.' },
  { en:'It slipped my mind.',              vi:'Tôi quên mất tiêu.',                  tip:'slip one\'s mind = vô tình quên.' },
  { en:"I'll sort it out.",                vi:'Tôi sẽ giải quyết việc đó.',          tip:'sort out = xử lý, giải quyết (phrasal verb).' },
  { en:'That makes sense.',                vi:'Nghe hợp lý đấy.',                    tip:'make sense = có lý, dễ hiểu.' },
  { en:"I couldn't agree more.",           vi:'Tôi hoàn toàn đồng ý.',               tip:'Dạng phủ định nhưng mang nghĩa rất khẳng định.' },
  { en:"To be honest, I'm not sure.",      vi:'Thành thật mà nói, tôi không chắc.',  tip:'To be honest = nói thật. Mở đầu ý kiến cá nhân.' },
  { en:"It's worth a try.",                vi:'Đáng để thử.',                        tip:'be worth + N/V-ing = đáng để làm.' },
  { en:'I had no idea.',                   vi:'Tôi hoàn toàn không biết.',           tip:'Dùng khi bất ngờ trước thông tin mới.' },
  { en:"Don't get me wrong.",              vi:'Đừng hiểu lầm ý tôi nhé.',            tip:'Nói trước khi đưa ra ý kiến dễ gây hiểu nhầm.' }
];

// ====== ĐỒ ĂN Ở TIỆM: hồi stamina ======
const FOOD = [
  { e:'🍞', en:'Bread', vi:'bánh mì',  cost:6,  st:20 },
  { e:'🥗', en:'Salad', vi:'sa-lát',   cost:12, st:40 },
  { e:'🍲', en:'Soup',  vi:'món súp',  cost:22, st:75 }
];

// ====== ĐỒ TRANG TRÍ NHÀ (tiệm Decor Shop) ======
// kind: 'wall' = treo tường · 'floor' = đặt sàn. Thêm món mới chỉ cần thêm 1 dòng.
const DECOR = [
  { id:'painting', e:'🖼️', en:'Painting', vi:'bức tranh',    cost:40,  kind:'wall' },
  { id:'clock',    e:'🕰️', en:'Clock',    vi:'đồng hồ',      cost:55,  kind:'wall' },
  { id:'lantern',  e:'🏮', en:'Lantern',  vi:'đèn lồng',     cost:45,  kind:'wall' },
  { id:'calendar', e:'📅', en:'Calendar', vi:'tờ lịch',      cost:25,  kind:'wall' },
  { id:'guitar',   e:'🎸', en:'Guitar',   vi:'đàn ghi-ta',   cost:70,  kind:'wall' },
  { id:'cactus',   e:'🌵', en:'Cactus',   vi:'xương rồng',   cost:30,  kind:'floor' },
  { id:'sunflower',e:'🌻', en:'Sunflower',vi:'hoa hướng dương', cost:35, kind:'floor' },
  { id:'chair',    e:'🪑', en:'Chair',    vi:'cái ghế',      cost:35,  kind:'floor' },
  { id:'teddy',    e:'🧸', en:'Teddy bear',vi:'gấu bông',    cost:25,  kind:'floor' },
  { id:'books',    e:'📚', en:'Bookshelf',vi:'giá sách',     cost:50,  kind:'floor' },
  { id:'tv',       e:'📺', en:'Television',vi:'ti vi',       cost:90,  kind:'floor' },
  { id:'fish',     e:'🐠', en:'Fish tank',vi:'bể cá',        cost:80,  kind:'floor' },
  { id:'sofa',     e:'🛋️', en:'Sofa',     vi:'ghế sô-pha',   cost:120, kind:'floor' },
  { id:'piano',    e:'🎹', en:'Piano',    vi:'đàn piano',    cost:150, kind:'floor' }
];
const SLOTS = [ // vị trí đặt đồ trong nhà (px của phòng đã phóng x3, xem HOME_GRID)
  { x:336, y:120, kind:'wall' }, { x:424, y:120, kind:'wall' }, { x:165, y:215, kind:'wall' }, { x:738, y:360, kind:'wall' },
  { x:312, y:264, kind:'floor' }, { x:408, y:264, kind:'floor' }, { x:120, y:312, kind:'floor' },
  { x:600, y:456, kind:'floor' }, { x:696, y:456, kind:'floor' }, { x:264, y:504, kind:'floor' }
];
// Lưới đi được của room.png (17x13 ô, mỗi ô 16px x3 = 48px). '.' = sàn trống, '#' = tường/đồ. Hàng 12 là cửa ra.
const NPC_SC = 1.5;                // NPC 32px phóng lên cho cân với nhân vật chính
const HA = window.ASSET_META.heroAnim;   // hoạt ảnh đi bộ 3 hướng của nhân vật chính (hero_assets.js)
const HOME_HERO = 1.5; // hệ số phóng nhân vật khi ở trong nhà
const HOME_T = 48, HOME_GRID = [
  '#################', '#################', '#################', '#################',
  '#######..########', '####......#######', '..........#######', '####...#...######',
  '####.#####.######', '####.#####......#', '####...#........#', '####............#',
  '#############..##'
];
const placedCount = id => Object.values(S.placed).filter(x => x === id).length;

// ====== LƯU TRỮ ======
const KEY = 'englishFarmSave2'; // giữ nguyên key để không mất dữ liệu cũ; trường mới tự thêm giá trị mặc định
const fresh = () => ({ coins:20, day:1, sel:'carrot', inv:{ seeds:{ carrot:6, potato:6 }, crops:{}, fish:{} }, learned:{},
  exp:0, lvl:1, stamina:100, words:{}, phraseDay:0, dinhDay:0, mossDay:0, story:{ ch:0, intro:false, nt:-1, cnt:{ harvest:0, fish:0, forage:0 } }, rod:false, fishDex:{}, foraged:[], forageDay:0, own:{}, placed:{},
  plots: Array.from({ length:15 }, () => ({ s:0, c:null, g:0, w:false })) });
let S, old = null;
try { old = JSON.parse(localStorage.getItem(KEY)); S = Object.assign(fresh(), old || {}); } catch (e) { S = fresh(); }
S.stamina = Math.min(S.stamina, maxSt());
// dữ liệu lưu cũ có thể còn cây không còn tồn tại (bí ngô, cà tím…) → dọn để không lỗi
{ const known = id => CROPS.some(c => c.id === id);
  // đổi bộ cây: hạt/nông sản/ô đất của cây cũ chuyển sang cây gần giống (thay vì mất)
  const MAP = { radish:'potato', bean:'soybean', cucumber:'cabbage', sunflower:'corn', pumpkin:'melon', plum:'blueberry', pomegranate:'peach' };
  if (S.inv && S.inv.seeds) [S.inv.seeds, S.inv.crops || {}, (S.bin && S.bin.crops) || {}].forEach(o => Object.keys(o).forEach(id => { if (MAP[id]) { o[MAP[id]] = (o[MAP[id]] || 0) + (o[id] || 0); delete o[id]; } }));
  if (MAP[S.sel]) S.sel = MAP[S.sel];
  S.plots.forEach(p => { if (p.c && MAP[p.c]) p.c = MAP[p.c]; });
  if (!S.inv || !S.inv.seeds) S.inv = { seeds:{ carrot:6, potato:6 }, crops:{} };
  if (!S.inv.crops) S.inv.crops = {};
  // save cũ (chưa có túi đồ): tặng 3 hạt cho mỗi cây đã mở khóa
  if (old && !old.inv && old.unlocked) old.unlocked.filter(known).forEach(id => { S.inv.seeds[id] = Math.max(S.inv.seeds[id] || 0, 3); });
  [S.inv.seeds, S.inv.crops].forEach(o => Object.keys(o).forEach(id => { if (!known(id) || !(o[id] > 0)) delete o[id]; }));
  if (!Object.keys(S.inv.seeds).length) S.inv.seeds = { carrot:6, potato:6 };
  if (!known(S.sel)) S.sel = 'carrot';
  S.plots.forEach(p => { if (p.c && !known(p.c)) { p.s = 1; p.c = null; p.g = 0; p.w = false; } }); }
// dữ liệu lưu cũ: bổ sung các trường mới (cốt truyện, câu cá…)
S.story = Object.assign({ ch:0, intro:false, nt:-1 }, S.story || {}); S.story.cnt = Object.assign({ harvest:0, fish:0, forage:0 }, S.story.cnt || {});
if (!S.inv.fish) S.inv.fish = {}; if (!S.fishDex) S.fishDex = {}; if (!Array.isArray(S.foraged)) S.foraged = [];
EF.Save.migrate(S, old, { set:(k, v) => localStorage.setItem(k, v) }); // Design Bible v3: character/story/language/relationships + sao lưu trước khi chuyển đổi
const seedCount = id => S.inv.seeds[id] || 0;
const addSeed = (id, n = 1) => { S.inv.seeds[id] = seedCount(id) + n; };
const owned = () => CROPS.filter(c => seedCount(c.id) > 0).map(c => c.id);
const fixSel = () => { if (seedCount(S.sel) <= 0) { const o = owned(); if (o.length) S.sel = o[0]; } };
const save = () => { try { if (S.__noSave) return; localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

// ====== TIỆN ÍCH ======
const $ = s => document.querySelector('#farm-app ' + s);
const SPR = (window.ASSETS && window.ASSETS.spr) || {};   // sprite pixel-art từ assets.js
const AN = window.ANIMAL_SPR || {};                      // animals_assets.js (tools/pack_animals.py): 8 loài vật nuôi có hoạt ảnh
const spImg = (k, px = 22) => SPR[k] ? `<img class="ico" src="${SPR[k]}" width="${px}" height="${px}" alt="">` : '';
const crop = id => CROPS.find(c => c.id === id);
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
let open = false, clk = 360; // clk = phút trong ngày (360 = 06:00)
const hhmm = m => { m = Math.floor(m); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
// Bảng màu theo giờ: [giờ, màu phủ, độ đậm]. Giữa các mốc nội suy mượt → hoàng hôn rồi tối dần.
const GRADE = [
  [0,    0x070d30, .74], [5,    0x070d30, .74], [6,    0x1c2a6b, .56], [6.8,  0xff9a6a, .22], [8,    0xffd9a0, 0],
  [16.5, 0xffa040, 0],   [17.5, 0xff8a3c, .16], [18.3, 0xf0604a, .27], [19,   0xc0407a, .36],
  [19.7, 0x6a3a8c, .50], [20.5, 0x1c2570, .62], [21.5, 0x0c1550, .70], [22.5, 0x070d30, .74], [24.5, 0x070d30, .74]
];
function grade(h) {
  let i = 1; while (i < GRADE.length - 1 && h > GRADE[i][0]) i++;
  const a = GRADE[i - 1], b = GRADE[i], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
  const ch = sh => Math.round(((a[1] >> sh) & 255) * (1 - t) + ((b[1] >> sh) & 255) * t);
  return { color: (ch(16) << 16) | (ch(8) << 8) | ch(0), alpha: a[2] + (b[2] - a[2]) * t };
}
const dark = h => grade(h).alpha;
EF_ANIM.darkness = () => grade(clk / 60).alpha; EF_ANIM.hour = () => clk / 60; EF_ANIM.raining = () => wxNow() === 'rain';

// ====== THỜI GIAN · THỜI TIẾT · VẬT NUÔI (mới) ======
const TIME_SPEED = .0045;           // tốc độ đồng hồ (phút game / ms). Muốn ngày dài hơn → giảm số này
const RESCUE = .35;                 // xác suất cụ Moss cứu khi bị móc túi lúc nửa đêm
let warn = 0, robbed = false;       // cảnh báo giờ ngủ · đã xảy ra vụ móc túi trong ngày chưa
const CINE = { on:false };          // đang chiếu cut scene / màn tổng kết (chặn phím Esc, chặn di chuyển)

// thời tiết của 1 ngày: { k:'sun'|'cloud'|'rain', a:giờ bắt đầu mưa, b:giờ tạnh }
const rollWx = () => {
  const r = Math.random();
  if (r < .15) { const a = 7 + Math.floor(Math.random() * 5); return { k:'rain', a, b:Math.min(23, a + 4 + Math.floor(Math.random() * 6)) }; }
  return r < .33 ? { k:'cloud' } : { k:'sun' };
};
if (!S.wx) S.wx = { k:'sun' };
if (!S.nextWx) S.nextWx = rollWx();
const wxNow = () => { const w = S.wx || { k:'sun' }; if (w.k !== 'rain') return w.k; const h = clk / 60; return h >= w.a && h < w.b ? 'rain' : 'cloud'; };
const WX_NAME = { sun:'☀️ Trời nắng', cloud:'☁️ Trời nhiều mây', rain:'🌧️ Trời mưa' };
const todKey = () => { const h = clk / 60; return h < 6 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'noon' : h < 20 ? 'evening' : 'night'; };
const TOD_NAME = { morning:'🌅 Buổi sáng', noon:'☀️ Buổi trưa', evening:'🌇 Chiều tối', night:'🌙 Ban đêm' };

// dữ liệu lưu cũ: bổ sung các trường mới (thùng hàng, sản phẩm vật nuôi…)
if (!S.inv.goods) S.inv.goods = {};
if (!S.bin) S.bin = {}; ['crops', 'fish', 'goods'].forEach(k => { if (!S.bin[k]) S.bin[k] = {}; });
if (!S.petDone) S.petDone = {};
S.petDay = S.petDay || 0; S.mailDay = S.mailDay || 0; S.daisyDay = S.daisyDay || 0; S.peteDay = S.peteDay || 0; S.scopeDay = S.scopeDay || 0; S.rainDay = S.rainDay || 0;

// sản phẩm từ vật nuôi (bỏ vào thùng để bán)
const GOODS = {
  egg:  { e:'🥚', en:'Egg',  vi:'trứng', price:10 },
  milk: { e:'🥛', en:'Milk', vi:'sữa',   price:25 },
  wool: { e:'🧶', en:'Wool', vi:'len',   price:30 }
};
// con vật: sp = tốc độ đi · prod = sản phẩm mỗi ngày · snd = tiếng kêu · line = câu tiếng Anh học kèm
const ANIMALS = {
  chick:   { en:'Chick',   vi:'con gà con',   e:'🐤', sc:2,   sp:26, sh:.6,  snd:'peep',  line:['The chick is small and yellow.', 'Con gà con nhỏ và màu vàng.'] },
  rooster: { en:'Rooster', vi:'con gà trống', e:'🐓', sc:1.5, sp:24, sh:.9,  snd:'rooster',  line:['The rooster wakes us up at dawn.', 'Con gà trống đánh thức chúng ta lúc bình minh.'] },
  turkey:  { en:'Turkey',  vi:'con gà tây',   e:'🦃', sc:1.5, sp:18, sh:1.2, prod:'egg',  snd:'gobble', line:['The turkey lays a big egg every morning.', 'Con gà tây đẻ một quả trứng to mỗi sáng.'] },
  sheep:   { en:'Sheep',   vi:'con cừu',      e:'🐑', sc:1.5, sp:16, sh:1.5, prod:'wool', snd:'baa',    line:['The sheep has soft warm wool.', 'Con cừu có bộ lông mềm và ấm.'] },
  lamb:    { en:'Lamb',    vi:'con cừu non',  e:'🐏', sc:1.5, sp:22, sh:1.4, snd:'baa',    line:['The lamb follows its mother.', 'Con cừu non đi theo mẹ.'] },
  calf:    { en:'Calf',    vi:'con bê',       e:'🐄', sc:1.5, sp:15, sh:1.8, prod:'milk', snd:'moo',    line:['The calf drinks fresh milk.', 'Con bê uống sữa tươi.'] },
  bull:    { en:'Bull',    vi:'con bò đực',   e:'🐂', sc:1.5, sp:12, sh:2.3, snd:'moo',    line:['The bull is big and strong.', 'Con bò đực to và khỏe.'] },
  piglet:  { en:'Piglet',  vi:'con heo con',  e:'🐖', sc:1.5, sp:20, sh:1.05, snd:'oink',  line:['The piglet loves to play in the mud.', 'Con heo con thích nghịch bùn.'] }
};

const dirOf = (vx, vy) => Math.abs(vx) >= Math.abs(vy) ? (vx < 0 ? 2 : 3) : (vy < 0 ? 1 : 0);   // hướng sprite vật nuôi: 0 trước · 1 sau · 2 trái · 3 phải

// ====== PIXEL ART VẼ BẰNG CODE ======
// rows: mỗi hàng viết dạng "ký tự + số lần", ví dụ ".6R2.4" = 6 ô trống, 2 ô đỏ, 4 ô trống
const pxCanvas = (rows, pal, s = 2) => {
  const parsed = rows.map(r => { const a = []; r.replace(/(.)(\d+)/g, (m, c, n) => { for (let i = 0; i < +n; i++) a.push(c); }); return a; });
  const w = Math.max(...parsed.map(r => r.length)), c = document.createElement('canvas'); c.width = w * s; c.height = parsed.length * s;
  const g = c.getContext('2d');
  parsed.forEach((r, y) => r.forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * s, y * s, s, s); } }));
  return c;
};
const ANI_PX = {   // chỉ còn con bướm trang trí ở thị trấn
  bfly: { pal:{ p:'#ff8fc8', K:'#222' }, rows:[ 'p2.2p2', 'p1.1K2.1p1', 'p2.2p2' ] }
};

// biểu tượng 16x16 cho ô thời tiết / buổi trong ngày (vẽ từng pixel)
function skyIcon(kind, bare) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  const R = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const D = (col, cx, cy, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) R(col, x, y); };
  const bands = cols => cols.forEach((col, i) => R(col, 0, Math.round(i * 16 / cols.length), 16, Math.ceil(16 / cols.length) + 1));
  const rays = (cx, cy, col) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; R(col, Math.round(cx + Math.cos(a) * 6.2 - .5), Math.round(cy + Math.sin(a) * 6.2 - .5)); } };
  const cloud = (cols, y0) => { D(cols[0], 5, y0 + 3, 3); D(cols[0], 9, y0 + 1.5, 3.8); D(cols[0], 12, y0 + 4, 2.8); R(cols[0], 3, y0 + 3, 11, 3); R(cols[1], 3, y0 + 5, 11, 1); };
  if (kind === 'sun') { if (!bare) bands(['#4fb3f0', '#6cc4f7']); rays(8, 8, '#ffe27a'); D('#ffd23f', 8, 8, 4.2); D('#fff2a8', 7, 7, 2); }
  else if (kind === 'cloud') { bands(['#8fb4d8', '#a9c6e2']); D('#ffe9a0', 12, 4, 2); cloud(['#ffffff', '#d6e2ee'], 5); }
  else if (kind === 'rain') { bands(['#5d6f86', '#74879e']); cloud(['#cfd8e3', '#aebccc'], 1); ['4,10', '7,11', '10,10', '13,11', '5,13', '9,13'].forEach(p => { const q = p.split(','); R('#7fd0ff', +q[0], +q[1], 1, 2); }); }
  else if (kind === 'morning') { bands(['#ffd9a0', '#ffc08a']); D('#ffe27a', 11, 11, 3.5); R('#5fae5a', 0, 12, 16, 4); D('#5fae5a', 4, 12, 4); D('#4a9a4a', 12, 14, 4); }
  else if (kind === 'noon') { bands(['#3fa9f5', '#7cc9fa']); rays(8, 5, '#fff3a0'); D('#ffe14a', 8, 5, 3.4); R('#5fae5a', 0, 13, 16, 3); R('#4a9a4a', 0, 13, 16, 1); }
  else if (kind === 'evening') { bands(['#5a4a9a', '#c8648a', '#f2a05a']); D('#ffcf6a', 8, 12, 3.6); R('#2d3b5a', 0, 12, 16, 4); D('#2d3b5a', 3, 12, 3); D('#2d3b5a', 13, 12, 3); }
  else if (kind === 'night') { bands(['#0b1445', '#14205f']); const t = document.createElement('canvas'); t.width = t.height = 16; const tg = t.getContext('2d'); tg.fillStyle = '#fff3b0';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { if ((x + .5 - 10) ** 2 + (y + .5 - 6) ** 2 <= 13 && !((x + .5 - 12) ** 2 + (y + .5 - 5) ** 2 <= 9)) tg.fillRect(x, y, 1, 1); }
    g.drawImage(t, 0, 0); [[3, 3], [6, 10], [13, 12], [2, 12], [14, 2], [8, 14]].forEach(p => R('#ffffff', p[0], p[1])); }
  else if (kind === 'moon') { D('#fff3b0', 8, 8, 6.5); g.globalCompositeOperation = 'destination-out'; D('#000', 11.5, 6, 5.2); g.globalCompositeOperation = 'source-over'; }
  return c;
}
const iconURL = (k, bare) => skyIcon(k, bare).toDataURL();
let _sk = '';
function skyIcons() {
  const w = wxNow(), t = todKey(), k = w + t; if (k === _sk) return; _sk = k;
  const put = (id, kind, tip) => { const b = $(id); if (!b) return; const cv = b.querySelector('canvas'), SP = { sun:'sun', rain:'rain', cloud:'wind', morning:'sunrise', noon:'noon', evening:'sunset', night:'moon', moon:'moon' }[kind], im = SP && IMG['s_ui_' + SP];
    if (im) { // sprite pixel-art trên nền theo buổi
      const BG = { sun:['#4fb3f0','#6cc4f7'], cloud:['#8fb4d8','#a9c6e2'], rain:['#5d6f86','#74879e'], morning:['#ffd9a0','#ffc08a'], noon:['#3fa9f5','#7cc9fa'], evening:['#5a4a9a','#c8648a','#f2a05a'], night:['#0b1445','#14205f'], moon:['#0b1445','#14205f'] }[kind] || ['#4fb3f0'];
      cv.width = cv.height = 32; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      BG.forEach((c, n) => { g.fillStyle = c; g.fillRect(0, Math.round(n * 32 / BG.length), 32, 32); });
      const px = kind === 'evening' ? 32 : 28, o = (32 - px) / 2; g.drawImage(im, o, o, px, px);
    } else { const g = cv.getContext('2d'); g.clearRect(0, 0, 16, 16); g.drawImage(skyIcon(kind), 0, 0); }
    b.title = tip; };
  put('#wxBox', w, 'Thời tiết: ' + WX_NAME[w]); put('#todBox', t, TOD_NAME[t]);
}


// ====== ÂM THANH (tổng hợp bằng WebAudio, không cần file mp3) ======
const AU = { c:null, m:null, nb:null, rv:null, on:(() => { try { return localStorage.getItem('efSound') !== '0'; } catch (e) { return true; } })() };
function au() {
  if (!AU.on) return null;
  try {
    if (!AU.c) {
      const C = window.AudioContext || window.webkitAudioContext; AU.c = new C();
      const sr = AU.c.sampleRate, cp = AU.c.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 4;
      AU.m = AU.c.createGain(); AU.m.gain.value = .9; AU.m.connect(cp); cp.connect(AU.c.destination);
      const b = AU.c.createBuffer(1, sr * 3, sr), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AU.nb = b;
      // vang (reverb) tổng hợp: nhiễu tắt dần → âm chuông / phép màu nghe "có không gian"
      const L = Math.floor(sr * 1.8), ib = AU.c.createBuffer(2, L, sr);
      for (let c = 0; c < 2; c++) { const x = ib.getChannelData(c); for (let i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6); }
      AU.rv = AU.c.createConvolver(); AU.rv.buffer = ib; const wg = AU.c.createGain(); wg.gain.value = .42; AU.rv.connect(wg); wg.connect(AU.m);
    }
    if (AU.c.state === 'suspended') AU.c.resume();
    return AU.c;
  } catch (e) { return null; }
}
const send = (a, g, wet) => { if (wet && AU.rv) { const w = a.createGain(); w.gain.value = wet; g.connect(w); w.connect(AU.rv); } };
// nốt nhạc: tần số, độ dài, kiểu sóng, âm lượng, trễ, tần số cuối (trượt), wet = lượng vang
function tone(f, d = .1, type = 'square', vol = .05, delay = 0, to = 0, wet = 0) {
  const a = au(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(AU.m); send(a, g, wet); o.start(t); o.stop(t + d + .03);
}
// tiếng ồn lọc (đất, nước, bước chân…): d <= 2.5
function noise(d = .1, f = 800, kind = 'lowpass', vol = .08, delay = 0, to = 0, wet = 0) {
  const a = au(); if (!a) return;
  const t = a.currentTime + delay, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = AU.nb; fl.type = kind; fl.Q.value = kind === 'bandpass' ? 1.2 : .7;
  fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(fl); fl.connect(g); g.connect(AU.m); send(a, g, wet); s.start(t, Math.random() * .5); s.stop(t + d + .03);
}
// giọng con vật: sóng răng cưa → lọc thấp, có rung (vibrato) và nhấn nhẹ lúc đầu
function vox(f, d = .3, to = 0, vol = .04, delay = 0, lp = 900, vib = 0, type = 'sawtooth') {
  const a = au(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), fl = a.createBiquadFilter(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  fl.type = 'lowpass'; fl.frequency.value = lp; fl.Q.value = 3;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.04, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(fl); fl.connect(g); g.connect(AU.m);
  if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib; lg.gain.value = f * .03; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + .03); }
  o.start(t); o.stop(t + d + .03);
}
const sfx = (f, d = .1, type = 'square') => tone(f, d, type, .04);
const rnd1 = () => Math.random();
const spark = (d0 = 0, n = 4) => { const F = [1568, 1976, 2349, 2637, 3136]; for (let i = 0; i < n; i++) tone(F[i % 5], .25, 'sine', .018, d0 + i * .05, 0, .6); };
const bell = (f, d0 = 0, v = .05) => { tone(f, 2, 'sine', v, d0, 0, .6); tone(f * 2.76, 1.1, 'sine', v * .4, d0, 0, .6); tone(f * 5.4, .5, 'sine', v * .2, d0, 0, .6); };
const SND = {
  // --- bước chân theo mặt đất ---
  step:  () => { noise(.08, 380 + rnd1() * 260, 'lowpass', .07); noise(.05, 2400, 'highpass', .012, .01); },
  stepGrass: () => { noise(.11, 2600 + rnd1() * 1200, 'bandpass', .05, 0, 1400); noise(.06, 300 + rnd1() * 100, 'lowpass', .04); },
  stepStone: () => { noise(.04, 1800 + rnd1() * 600, 'bandpass', .06); tone(190 + rnd1() * 50, .04, 'triangle', .025, 0, 120); },
  wood:  () => { tone(130 + rnd1() * 30, .08, 'triangle', .05, 0, 80); noise(.05, 900, 'lowpass', .05); },
  // --- làm nông ---
  till:  () => { noise(.18, 380, 'lowpass', .18); tone(110, .15, 'sine', .09, 0, 55); noise(.08, 900, 'lowpass', .08, .12); },
  sow:   () => { for (let i = 0; i < 5; i++) noise(.04, 3200 + rnd1() * 900, 'highpass', .05, i * .05); tone(320, .1, 'sine', .03, .08, 200); },
  water: () => { noise(.45, 2000, 'bandpass', .1, 0, 600); [.1, .2, .3].forEach(d => tone(500 + rnd1() * 300, .09, 'sine', .035, d, 950, .2)); },
  harvest: () => { noise(.06, 1500, 'bandpass', .08); tone(520, .1, 'triangle', .07, 0, 900, .2); tone(880, .12, 'triangle', .06, .09, 0, .25); tone(1320, .18, 'triangle', .05, .18, 0, .3); spark(.22, 4); },
  sparkle: () => spark(0, 5),
  // --- câu cá ---
  cast:  () => { noise(.28, 500, 'bandpass', .09, 0, 2600); tone(300, .12, 'sine', .07, .32, 120); noise(.12, 800, 'lowpass', .07, .32, 300, .2); },
  bite:  () => { tone(1250, .05, 'sine', .06); tone(1250, .05, 'sine', .06, .08); tone(1760, .2, 'triangle', .05, .16, 0, .35); noise(.08, 1200, 'bandpass', .05, .02); },
  reelTick: () => { noise(.025, 3200, 'highpass', .05); tone(880 + rnd1() * 120, .02, 'square', .012); },
  splash: () => { noise(.4, 1800, 'bandpass', .13, 0, 450, .15); [.05, .12, .2, .27].forEach(d => tone(500 + rnd1() * 500, .07, 'sine', .03, d, 1300, .2)); },
  // --- tiền / mua bán ---
  coin:  () => { tone(1320, .08, 'square', .03, 0, 0, .15); tone(1760, .22, 'square', .03, .07, 0, .3); },
  coins: () => { for (let i = 0; i < 6; i++) { tone(1320 + (i % 3) * 220, .07, 'square', .026, i * .07, 0, .25); tone(1760 + (i % 2) * 330, .15, 'square', .02, i * .07 + .03, 0, .3); } },
  buy:   () => { tone(988, .06, 'square', .03); tone(1319, .2, 'square', .03, .06, 0, .3); noise(.05, 4000, 'highpass', .04, .1); },
  // --- giao diện ---
  error: () => { tone(170, .22, 'sawtooth', .05, 0, 90); tone(150, .2, 'sawtooth', .04, .12, 80); },
  ok:    () => { tone(660, .1, 'square', .04); tone(880, .16, 'square', .04, .09, 0, .2); },
  wrong: () => { tone(160, .24, 'sawtooth', .05, 0, 100); tone(130, .24, 'sawtooth', .04, .16, 80); },
  click: () => { tone(720, .04, 'square', .02); noise(.02, 3000, 'highpass', .02); },
  select:() => tone(900, .06, 'triangle', .05, 0, 1200, .15),
  page:  () => { noise(.14, 1200, 'bandpass', .07, 0, 3500); noise(.08, 2500, 'highpass', .03, .1); },
  bag:   () => { noise(.14, 1300, 'bandpass', .08, 0, 500); noise(.1, 1600, 'bandpass', .06, .12, 600); tone(2400, .05, 'sine', .02, .05); },
  door:  () => { noise(.25, 500, 'lowpass', .12, 0, 200); vox(180, .3, 130, .03, 0, 600, 0); tone(110, .1, 'sine', .08, .22, 70); },
  shopbell: () => { tone(2093, .25, 'sine', .04, 0, 0, .3); tone(2637, .3, 'sine', .035, .12, 0, .3); },
  eat:   () => { for (let i = 0; i < 3; i++) noise(.05, 2200, 'bandpass', .1, i * .1); tone(500, .1, 'sine', .04, .35, 800, .2); },
  place: () => { tone(320, .09, 'triangle', .07, 0, 200); noise(.06, 900, 'lowpass', .06); },
  chat:  () => { tone(600, .06, 'triangle', .04); tone(760, .08, 'triangle', .04, .08); },
  // --- nhạc hiệu ---
  levelup: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .06, i * .11, 0, .35)); tone(1319, .9, 'sine', .04, .5, 0, .55); spark(.5, 5); },
  quest: () => { [523, 659, 784].forEach((f, i) => tone(f, .16, 'triangle', .055, i * .1, 0, .3)); [784, 988, 1175].forEach(f => tone(f, .7, 'triangle', .04, .38, 0, .5)); spark(.45, 4); },
  sleep: () => [523, 440, 392, 330].forEach((f, i) => tone(f, .55, 'sine', .05, i * .35, 0, .5)),
  wake:  () => { [392, 523, 659].forEach((f, i) => tone(f, .25, 'triangle', .05, i * .13, 0, .35)); SND.bird(); setTimeout(() => SND.rooster(), 500); },
  // --- thiên nhiên ---
  bird:  () => { const b = 2400 + rnd1() * 1100; tone(b, .07, 'sine', .022, 0, b * 1.3); tone(b * 1.2, .08, 'sine', .022, .1, b); tone(b * 1.35, .06, 'sine', .018, .2, b * 1.1); },
  bird2: () => { tone(2000, .12, 'sine', .025, 0, 2800, .2); tone(2800, .1, 'sine', .025, .14, 2000, .2); tone(2300, .09, 'sine', .02, .28, 3000, .2); tone(3100, .12, 'sine', .018, .4, 2400, .2); },
  cricket: () => { for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) tone(4200 + rnd1() * 200, .035, 'sine', .012, k * .38 + i * .07); },
  owl:   () => { tone(420, .3, 'sine', .045, 0, 350, .45); tone(380, .5, 'sine', .045, .5, 290, .5); },
  frog:  () => { for (let i = 0; i < 2; i++) { vox(140, .09, 260, .05, i * .22, 700); vox(260, .12, 170, .04, i * .22 + .1, 700); } },
  bee:   () => vox(190, .9, 240, .012, 0, 700, 30),
  woodpecker: () => { for (let i = 0; i < 7; i++) { noise(.03, 1200, 'bandpass', .09, i * .075); tone(900, .02, 'square', .015, i * .075); } },
  rooster: () => { vox(520, .16, 700, .05, 0, 2400, 7); vox(680, .12, 760, .05, .2, 2400, 7); vox(620, .1, 700, .045, .36, 2400, 7); vox(900, .55, 560, .055, .5, 2600, 8); },
  drip:  () => tone(1500 + rnd1() * 500, .06, 'sine', .02, 0, 800, .4),
  crackle: () => { const n = 3 + Math.floor(rnd1() * 3); for (let i = 0; i < n; i++) noise(.025, 1500 + rnd1() * 2000, 'bandpass', .035 + rnd1() * .03, i * (.05 + rnd1() * .12)); },
  bells: () => { bell(659); bell(523, .9); bell(784, 1.8); },
  bellsDusk: () => { bell(440, 0, .045); bell(392, 1.1, .045); bell(330, 2.2, .045); },
  thunder: () => { noise(.08, 3000, 'highpass', .12); noise(.5, 300, 'lowpass', .3, .04, 120); noise(.5, 200, 'lowpass', .24, .35, 90); noise(.6, 150, 'lowpass', .16, .75, 70); tone(60, .9, 'sine', .14, 0, 30); },
  // --- vật nuôi ---
  cluck: () => { [0, .09, .18].forEach((d, i) => vox([780, 640, 700][i], .06, [600, 520, 560][i], .045, d, 2200, 0, 'square')); },
  peep:  () => { tone(2400, .05, 'sine', .04, 0, 3000); tone(2600, .05, 'sine', .035, .09, 3200); tone(2500, .04, 'sine', .03, .17, 3000); },
  moo:   () => { vox(130, .95, 100, .07, 0, 500, 5); vox(260, .95, 200, .03, 0, 900, 5); },
  baa:   () => { vox(400, .5, 330, .05, 0, 1400, 22); vox(420, .25, 350, .035, .3, 1300, 22); },
  woof:  () => { [0, .2].forEach(d => { vox(300, .09, 170, .08, d, 900); noise(.05, 1500, 'bandpass', .05, d); }); },
  quack: () => { vox(540, .1, 380, .05, 0, 1500, 0, 'square'); vox(520, .1, 360, .05, .14, 1500, 0, 'square'); },
  meow:  () => { vox(520, .12, 760, .04, 0, 2200, 0, 'triangle'); vox(760, .38, 480, .04, .1, 1800, 6, 'triangle'); },
  oink:  () => { vox(220, .1, 150, .06, 0, 700); vox(210, .1, 150, .05, .15, 700); noise(.08, 1200, 'bandpass', .04, .27); },
  gobble: () => { for (let i = 0; i < 4; i++) vox(430 - i * 15, .07, 300, .035, i * .09, 1100, 25); }
};
if (EF.Life) EF.Life.sounds({ SND, tone, noise, vox });   // tiếng riêng từng vùng (systems/village_life.js)
const snd = n => { try { if (SND[n]) SND[n](); } catch (e) {} };
// âm thanh khu Tràm Chim (systems/tramchim_audio.js): tiếng nước, chim, sếu, nhạc sáo trúc + đàn tranh
if (window.TC_AUDIO) { TC_AUDIO.init({ AU, au }); TC_AUDIO.register(SND); }
const moodNow = () => { const h = clk / 60; return h >= 19.7 || h < 6 ? 'night' : h >= 17 ? 'dusk' : 'day'; };

// ====== ÂM THANH NỀN: gió, lá, nước chảy + tiếng sự kiện theo giờ / cảnh / thời tiết ======
const AMB = { wind:null, leaf:null, water:null, t:0, hr:-1, roosterDay:-1 };
function ambInit() {
  if (AMB.wind || !AU.c || !AU.nb) return;
  const a = AU.c, mk = (type, f, q) => { const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = AU.nb; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(AU.m); s.start(0, Math.random() * 2); return g; };
  AMB.wind = mk('lowpass', 420, .8); AMB.leaf = mk('bandpass', 3200, .6); AMB.water = mk('bandpass', 700, .9);
}
function ambience(key, time) {
  if (!AU.c || !AU.nb || time - AMB.t < 250) return; AMB.t = time; ambInit(); if (!AMB.wind) return;
  const on = AU.on ? 1 : 0, out = !INDOOR(key), h = clk / 60, rain = wxNow() === 'rain', night = h >= 19.5 || h < 6;
  const gust = .5 + .5 * Math.sin(time / 2300) * Math.sin(time / 5100 + 1);
  const set = (g, v) => g.gain.setTargetAtTime(v * on, AU.c.currentTime, .7);
  set(AMB.wind, out ? (rain ? .004 : .01 + gust * .014 + (key === 'Forest' ? .006 : 0) + (night ? .004 : 0)) : .002);
  const tcb = key === 'TramChim' ? (window.TC_AUDIO && TC_AUDIO.busy ? 1.7 : 1) : 1;   // đang chiếu cutscene: nước và gió rõ hơn
  set(AMB.leaf, out && !rain ? ((key === 'Forest' || key === 'Farm') ? .003 + gust * .012 : key === 'TramChim' ? (.004 + gust * .01) * tcb : .003) : 0);   // TramChim: gió xào xạc qua lau sậy, lá tràm
  set(AMB.water, !out ? 0 : key === 'Lake' ? .03 : key === 'TramChim' ? .017 * tcb : key === 'Town' ? .012 : key === 'Farm' ? .004 : 0);
  // chuông làng: 12:00 và 18:00 (bắt đầu hoàng hôn)
  const hr = Math.floor(h);
  if (hr !== AMB.hr) { if (AMB.hr >= 0 && out && (key === 'Town' || key === 'Farm')) { if (hr === 12) { snd('bells'); EF_ANIM.chime(activeScene()); } else if (hr === 18) { snd('bellsDusk'); EF_ANIM.chime(activeScene()); } } AMB.hr = hr; }
}
function ambientEvent(sc) {
  if (open || !AU.on || !AU.c) return;
  const key = sc.scene.key, h = clk / 60, r = Math.random(), rain = wxNow() === 'rain';
  if (INDOOR(key)) { if (key === 'Home' && r < .5) snd('crackle'); return; }
  if (key === 'TramChim' && window.TC_AUDIO && TC_AUDIO.ready) { if (!TC_AUDIO.busy) TC_AUDIO.event(moodNow(), rain, snd); return; }
  if (rain) { if (key === 'Lake' && r < .3) snd('frog'); else if (r < .5) snd('drip'); return; }
  if (EF.Life && EF.Life.ambient(sc, h, rain)) return;
  const night = h >= 19.7 || h < 6, dusk = h >= 17 && h < 19.7, wet = key === 'Lake' || key === 'Farm' || key === 'TramChim';
  if (night) { snd(r < .5 ? 'cricket' : r < .7 ? 'owl' : wet ? 'frog' : 'cricket'); return; }
  if (dusk) { snd(r < .45 ? 'cricket' : r < .65 ? 'bird' : r < .8 && wet ? 'frog' : r < .85 ? 'owl' : 'bird2'); return; }
  if (h < 8 && key === 'Farm' && AMB.roosterDay !== S.day) { AMB.roosterDay = S.day; snd('rooster'); return; }
  if (key === 'Forest') return snd(r < .35 ? 'bird' : r < .6 ? 'bird2' : r < .8 ? 'woodpecker' : 'bee');
  if (key === 'TramChim') return snd(r < .4 ? 'bird' : r < .7 ? 'bird2' : r < .85 ? 'frog' : 'splash');
  if (key === 'Lake') return snd(r < .35 ? 'bird' : r < .55 ? 'bird2' : r < .75 ? 'splash' : 'bee');
  if (key === 'Farm' && sc.animals && sc.animals.length && r < .4) { const a = sc.animals[Math.floor(Math.random() * sc.animals.length)], d = ANIMALS[a.kind]; if (d && d.snd) return snd(d.snd); }
  snd(r < .5 ? 'bird' : r < .75 ? 'bird2' : 'bee');
}

// nhạc nền nhẹ đổi theo buổi: ban ngày ấm vui (pentatonic trưởng) → hoàng hôn chậm sâu → ban đêm hộp nhạc dịu (thứ)
let musicT, mi = 4, mn = 0;
const PENT = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880], MINOR = [220, 262, 294, 330, 392, 440, 523, 587];
const CHORDS = { day:[[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]], dusk:[[220, 262, 330], [175, 220, 262], [165, 196, 247], [196, 247, 294]], night:[[220, 262, 330], [196, 247, 294], [175, 220, 262], [165, 196, 247]] };
function musicStep() {
  const h = clk / 60, mood = h >= 20.3 || h < 6 ? 'night' : h >= 17 ? 'dusk' : 'day';
  const sc0 = activeScene(), inTC = !!(sc0 && sc0.scene.key === 'TramChim' && window.TC_AUDIO && TC_AUDIO.ready);
  musicT = setTimeout(musicStep, inTC ? 3300 : mood === 'night' ? 1900 : mood === 'dusk' ? 1600 : 1250);
  if (!AU.on || document.hidden || !AU.c) return;
  if (inTC) { clearTimeout(musicT); musicT = setTimeout(musicStep, TC_AUDIO.musicStep(mood)); return; }   // sáo trúc + đàn tranh du dương
  const sc = mood === 'night' ? MINOR : PENT, r = Math.random();
  mi = Math.max(0, Math.min(sc.length - 1, mi + [-2, -1, -1, 0, 1, 1, 2][Math.floor(r * 7)]));
  const n = sc[mi];
  if (mn % 6 === 0) CHORDS[mood][(mn / 6 | 0) % 4].forEach((f, i) => tone(f, 4.6, 'sine', .011, i * .08, 0, .5));
  mn++;
  if (Math.random() < .2) return;
  if (mood === 'night') { tone(n * 2, 1.4, 'sine', .018, 0, 0, .7); tone(n * 4, .5, 'sine', .005, 0, 0, .7); }
  else if (mood === 'dusk') { tone(n, 1.9, 'sine', .02, 0, 0, .5); tone(n * 2, .8, 'sine', .007, 0, 0, .5); }
  else { tone(n, .9, 'triangle', .022, 0, 0, .3); if (r < .5) tone(n, .7, 'triangle', .008, .28, 0, .3); }
}
// ====== NHẠC NỀN: "Dòng Sông Ánh Sáng" (audio/dong_song_anh_sang.mp3), lặp vô hạn; thay nhạc tổng hợp cũ (musicStep) ======
const BGM = { a:null, vol:.45, on:(() => { try { return localStorage.getItem('efMusic') !== '0'; } catch (e) { return true; } })() };
function bgmSync() {
  const want = AU.on && BGM.on && !document.hidden;
  if (!BGM.a) { if (!want) return; const a = new Audio('audio/dong_song_anh_sang.mp3'); a.loop = true; a.preload = 'auto'; a.volume = BGM.vol; BGM.a = a; }
  if (want) { const p = BGM.a.play(); if (p && p.catch) p.catch(() => {}); } else BGM.a.pause();
}
document.addEventListener('visibilitychange', bgmSync);
function startMusic() { bgmSync(); }

function modal(title, html, btns, keep, who) {
  const card = $('.card'), top = keep ? card.scrollTop : 0;
  open = true;
  card.classList.remove('shop', 'wmap', 'wide');
  card.classList.toggle('talk', !!(EF.Pixel && EF.Pixel.fill($('#mPortrait'), title, who)));   // có chân dung NPC → khung trò chuyện kiểu Stardew
  $('#mTitle').textContent = title;
  $('#mText').innerHTML = html;
  const box = $('#mBtns'); box.innerHTML = '';
  btns.forEach(b => {
    const el = document.createElement('button');
    el.type = 'button'; if (b.html) el.innerHTML = b.html; else el.textContent = b.label; el.disabled = !!b.off;
    if (b.on) el.classList.add('on');
    const lb = String(b.label || '').replace(/<[^>]*>/g, '').trim(), kind = b.cls || (/^(Xác nhận|Tiếp|Xong|Gửi|Bắt đầu|Nhận|Mua|Đồng ý|Học|OK)/i.test(lb) ? 'ok' : /^(Hủy|Thoát|Không|Bỏ)/i.test(lb) ? 'no' : /^(Quay lại|↩|Đóng|Trở)/i.test(lb) ? 'back' : '');
    if (kind) el.classList.add(kind);
    el.onclick = () => { snd('click'); if (b.fn) b.fn(el); };
    box.appendChild(el);
  });
  $('#modal').hidden = false; document.getElementById('farm-app').classList.add('inmodal');
  card.scrollTop = top;
  if (!keep) { const first = box.querySelector('button:not(:disabled)'); if (first) first.focus({ preventScroll:true }); }
}
function closeModal() { open = false; $('#modal').hidden = true; document.getElementById('farm-app').classList.remove('inmodal'); }
function toast(t) {
  const e = $('#toast'); e.textContent = t; e.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1800);
}

// ====== STAMINA & EXP ======
function can(n) {
  if (S.stamina >= n) return true;
  toast('Hết sức rồi ⚡ — ăn gì đó ở thị trấn hoặc về nhà đi ngủ nhé!'); snd('error');
  return false;
}
const use = n => { S.stamina = Math.max(0, S.stamina - n); hud(); };
// Cộng EXP; trả về số cấp vừa lên
function gainExp(n) {
  S.exp += n; let up = 0;
  while (S.exp >= expNeed(S.lvl)) { S.exp -= expNeed(S.lvl); S.lvl++; up++; }
  if (up) {
    S.stamina = maxSt(); // lên cấp được hồi đầy stamina
    toast('🎉 Lên cấp! Bạn đạt Lv ' + S.lvl + ' · stamina tối đa ' + maxSt());
    snd('levelup');
  }
  hud(); save();
  return up;
}

// Sang ngày mới: cây lớn, hồi đầy stamina
function newDay() {
  S.plots.forEach(p => { if (p.s === 2 && p.w) p.g++; p.w = false; });
  S.day++; clk = 360; warn = 0; robbed = false; S.stamina = maxSt();
  S.wx = S.nextWx || rollWx(); S.nextWx = rollWx(); S.rainDay = 0; // thời tiết hôm nay + dự báo ngày mai
}

function dayText() {
  const d = $('#day'); d.innerHTML = '<b>' + (clk >= 1080 ? '☾ ' : '') + 'Ngày ' + S.day + '</b><i>' + hhmm(clk) + '</i>';
  d.classList.toggle('late', clk >= 1320); skyIcons();
}
function hud() {
  dayText(); storyCheck(); if (EF.Daily) EF.Daily.paint();
  $('#coins').textContent = S.coins;
  $('#lvl').textContent = 'Lv ' + S.lvl;
  $('#lvBadge').innerHTML = '<i>LV</i>' + S.lvl;
  const mx = maxSt(), need = expNeed(S.lvl);
  $('#stFill').style.width = Math.max(0, S.stamina / mx * 100) + '%';
  $('#stFill').classList.toggle('low', S.stamina / mx < .25);
  $('#stTxt').textContent = S.stamina + '/' + mx;
  $('#xpFill').style.width = Math.min(100, S.exp / need * 100) + '%';
  $('#xpTxt').textContent = S.exp + '/' + need;
  fixSel();
  const box = $('#seeds'); box.innerHTML = '';
  const o = owned();
  if (!o.length) box.innerHTML = '<small class="noseed">🌱 Hết hạt giống — mua ở Plant Workshop hoặc học bài với cô Emma</small>';
  o.forEach((id, i) => {
    const b = document.createElement('button');
    const c = crop(id);
    b.type = 'button'; b.innerHTML = sico(id, 26) + '<span class="cnt">' + seedCount(id) + '</span>' + (i < 9 ? '<sup>' + (i + 1) + '</sup>' : '');
    b.className = id === S.sel ? 'on' : '';
    b.title = c.en + ' — ' + c.vi + ' (còn ' + seedCount(id) + ' hạt)';
    b.setAttribute('aria-label', 'Hạt giống ' + c.en + ', còn ' + seedCount(id));
    b.onclick = () => { S.sel = id; snd('select'); hud(); save(); };
    box.appendChild(b);
  });
  const on = box.querySelector('.on'); if (on) box.scrollLeft = on.offsetLeft - box.offsetWidth / 2 + on.offsetWidth / 2;
}

// Câu hỏi về cây trồng (từ vựng cơ bản); wrong → thử lại không bị phạt, nhưng mất thưởng "đúng ngay lần đầu"
function quiz(title, prompt, answer, done) {
  const wrong = shuffle(CROPS.filter(c => c.en !== answer)).slice(0, 2).map(c => c.en);
  let tried = false;
  modal(title, prompt, shuffle([answer, ...wrong]).map(w => ({
    label: w,
    fn: el => {
      if (w === answer) { sfx(660); setTimeout(() => sfx(880, .16), 90); closeModal(); done(!tried); }
      else { tried = true; sfx(150, .22, 'sawtooth'); el.disabled = true; $('#mText').innerHTML = prompt + '<br><em>Chưa đúng, thử lại nhé!</em>'; }
    }
  })));
}

// ====== SỔ TỪ ======
function wordBook() { EF.UI.vocabBook(); }
function oldWordBook() {
  const rows = CROPS.map(c => {
    const n = S.learned[c.id] || 0;
    return n ? `<li>${ico(c.id, 22)} <b>${c.en}</b> — ${c.vi} <small>×${n}</small></li>` : '<li class="lock">❔ ???</li>';
  }).join('');
  const all = [].concat(VOCAB.B1.map(w => [w, 'B1']), VOCAB.B2.map(w => [w, 'B2']));
  const got = all.filter(x => S.words[x[0].en]);
  const adv = got.length
    ? '<ul class="book">' + got.map(x => `<li><span class="tag ${x[1] === 'B2' ? 'b2' : ''}">${x[1]}</span> <b>${x[0].en}</b> — ${x[0].vi} <small>×${S.words[x[0].en]}</small></li>`).join('') + '</ul>'
    : '<p><small>Chưa có từ nào. Hãy đến học với cô Emma 🎓</small></p>';
  modal('📖 Sổ từ vựng',
    '<b>🌱 Cây trồng</b><ul class="book">' + rows + '</ul>' +
    (DECOR.some(d => S.own[d.id]) ? '<b>🛋️ Đồ trang trí đã mua</b><ul class="book">' + DECOR.filter(d => S.own[d.id]).map(d => `<li>${d.e} <b>${d.en}</b> — ${d.vi} <small>×${S.own[d.id]}</small></li>`).join('') + '</ul>' : '') +
    `<b>🎓 Từ B1/B2 đã học (${got.length}/${all.length})</b>` + adv +
    '<p>Trả lời đúng nhiều lần để nhớ lâu hơn!</p>',
    [{ label:'Đóng', fn:closeModal }]);
}

// ====== TÚI ĐỒ: hạt giống (bấm để cầm) + nông sản ======
function bag(keep) {
  if (!keep) snd('bag');
  EF.Inventory.open(keep);
}

// Dữ liệu cho túi đồ (ui/inventory_ui.js): dụng cụ · hạt giống · nông sản · cá · sản phẩm vật nuôi
const invItems = () => {
  const out = [], tool = (id, k, en, vi, meta, em) => out.push({ cat:'tool', id, ic: SPR[k] ? spImg(k, 32) : em, en, vi, n:0, price:0, meta });
  tool('hoe', 'it_hoe', 'Hoe', 'Cuốc', `⚡ Xới đất: -${COST.till} thể lực`, '⛏️');
  tool('can', 'it_can', 'Watering Can', 'Bình tưới', `⚡ Tưới cây: -${COST.water} thể lực`, '🚿');
  if (S.rod) tool('rod', 'it_rod', 'Fishing Rod', 'Cần câu tre', `⚡ Thả câu ở hồ/sông: -${COST_FISH} thể lực`, '🎣');
  CROPS.forEach(c => { const n = seedCount(c.id); if (n > 0) out.push({ cat:'seed', id:c.id, ic:sico(c.id, 32), en:c.en + ' Seeds', vi:'hạt ' + c.vi, n, price:SEED_PRICE(c), held:S.sel === c.id,
    meta:`🌱 Gieo xuống ô đất đã xới · chín sau khoảng ${c.days} ngày tưới<br>${ico(c.id, 20)} Mua ở Plant Workshop: ${SEED_PRICE(c)} 🪙/hạt` }); });
  listItems(S.inv).forEach(x => out.push({ cat: x.k === 'crops' ? 'crop' : x.k === 'fish' ? 'fish' : 'goods', id:x.id, ic:x.ic, en:x.en, vi:x.vi, n:x.n, price:x.price,
    meta:`🪙 Bán ${x.price} 🪙/cái · cả ${x.n} cái = ${x.n * x.price} 🪙<br>📦 Bỏ vào thùng bán hàng ở nông trại, qua đêm có tiền.` }));
  return out;
};
const holdSeed = id => { S.sel = id; snd('select'); hud(); save(); };

// ====== CÔ EMMA: BÀI HỌC B1 / B2 ======
function emma() { snd('chat'); EF.Review.menu(); }

// Thưởng 1 hạt giống ngẫu nhiên (ưu tiên cây rẻ) cho mỗi câu đúng ngay lần đầu
function rewardSeed() {
  const a = CROPS.filter(c => REQ_LVL(c) <= S.lvl), c = a[Math.floor(Math.random() ** 2 * a.length)];
  addSeed(c.id); return c.id;
}

// ====== TEXTURE (vẽ bằng code, chỉ tạo 1 lần cho mọi cảnh) ======
// ====== CỐT TRUYỆN · CÂU CÁ · BẢN ĐỒ NHỎ ======
const SCENE_NAME = { Farm:'🌾 Nông trại', Town:'🏘️ Thị trấn Sunny', Forest:'🌲 Rừng Sương', TramChim:'🦢 Tràm Chim', Lake:'🎣 Hồ Trăng', Home:'🏠 Nhà', Workshop:'🌱 Plant Workshop', Guild:'🏛️ Đình làng' };
const MM = { big:false };
// Tràm Chim được mở tự do trong giai đoạn trải nghiệm; không còn yêu cầu cấp độ / nhiệm vụ / vật phẩm.
const tcReady = () => true;
const COST_FISH = 5;

// hội thoại nhiều trang: pages = [{who,en,vi}], fin chạy sau trang cuối
function talk(pages, fin) {
  let i = 0;
  const show = () => {
    const p = pages[i], last = i === pages.length - 1;
    modal(p.who || '📜', `<b>“${p.en}”</b><br>${p.vi}`, [{ label: last ? 'OK 👍' : 'Next ▶', fn: () => { i++; if (i < pages.length) show(); else { closeModal(); if (fin) fin(); } } }]);
  };
  snd('chat'); show();
}
const curCh = () => EF.Story.current();
function storyCheck() {
  if (EF.Quest && EF.Quest.host) EF.Quest.check();
  const ch = curCh();
  if (ch && ch.need() && S.story.nt !== S.story.ch) { S.story.nt = S.story.ch; save(); toast('📜 Xong nhiệm vụ! Hãy gặp: ' + ch.who); snd('quest'); }
  const b = $('#questBtn'); if (b) b.innerHTML = (SPR.ui_scroll ? spImg('ui_scroll', 20) : '📜') + ' Nhiệm vụ' + (ch ? (ch.need() ? ' ❗' : '') : ' ✔');
}
// bấm vào NPC / nơi nhận nhiệm vụ: nếu đủ điều kiện thì trả nhiệm vụ và trả về true (logic nằm trong systems/story_system.js)
function turnIn(key) { return EF.Story.turnIn(key); }
function questLog() { EF.UI.questLog(); }
function worldMap() { snd('click'); EF.UI.worldMap(); }   // ui/world_map.js

// ====== CÂU CÁ ======
const FISH = [  // e = emoji dự phòng; sau khi nạp sprite, e thành thẻ <img>
  { id:'sardine',   en:'Sardine',      vi:'Cá mòi',        price:8,   diff:0, w:30, e:'🐟' },
  { id:'tilapia',   en:'Tilapia',      vi:'Cá rô phi',     price:12,  diff:0, w:24, e:'🐟' },
  { id:'carp',      en:'Carp',         vi:'Cá chép',       price:14,  diff:1, w:26, e:'🐟' },
  { id:'shrimp',    en:'Shrimp',       vi:'Tôm',           price:18,  diff:1, w:12, e:'🦐' },
  { id:'catfish',   en:'Catfish',      vi:'Cá trê',        price:20,  diff:2, w:16, e:'🐟' },
  { id:'crab',      en:'Crab',         vi:'Cua',           price:24,  diff:2, w:8,  e:'🦀' },
  { id:'snakehead', en:'Snakehead',    vi:'Cá lóc',        price:28,  diff:2, w:10, e:'🐟' },
  { id:'eel',       en:'Eel',          vi:'Lươn',          price:36,  diff:3, w:6,  e:'🐍' },
  { id:'koi',       en:'Golden Koi',   vi:'Cá chép vàng',  price:120, diff:4, w:2,  e:'🐠' },
  { id:'boot',      en:'Old Boot',     vi:'Chiếc ủng cũ',  price:1,   diff:0, w:3,  e:'👢' }
];
FISH.forEach(f => { f.em = f.e; if (SPR['it_' + f.id]) f.e = spImg('it_' + f.id); });
['egg', 'milk'].forEach(k => { if (SPR['it_' + k]) GOODS[k].e = spImg('it_' + k); });
if (SPR.inv_wool) GOODS.wool.e = spImg('inv_wool'); // cuộn len tự vẽ (tools/pack_inventory.py)
const fishOf = id => FISH.find(f => f.id === id);
function fishList() {
  const got = FISH.filter(f => (S.inv.fish[f.id] || 0) > 0);
  return '<b>🎣 Cá</b>' + (got.length ? '<ul class="book">' + got.map(f => `<li>${f.e} <b>${f.en}</b> — ${f.vi} <small>×${S.inv.fish[f.id]} · ${f.price}🪙</small></li>`).join('') + '</ul>' : '<p><small>Chưa có cá. Ra Hồ Trăng (phía nam nông trại) để câu.</small></p>');
}
function fishing() {
  if (open) return;
  if (!S.rod) return modal('Hồ Trăng 🎣', '<b>“You need a fishing rod!”</b><br>Bạn cần có cần câu. Hãy nói chuyện với thuyền trưởng Hải gần cầu tàu.', [{ label:'OK', fn:closeModal }]);
  if (!can(COST_FISH)) return;
  use(COST_FISH); snd('cast'); EF_ANIM.act(activeScene(), '🎣');
  const tot = FISH.reduce((t, f) => t + f.w, 0); let r = Math.random() * tot, f = FISH[0];
  for (const x of FISH) { if ((r -= x.w) < 0) { f = x; break; } }
  const tok = fishing.tok = {};
  modal('🎣 Đang chờ cá cắn…', '<div class="big">🎣</div><p>Thả câu xuống nước… chờ phao động nhé.</p>', [{ label:'Thu cần về', fn:closeModal }]);
  setTimeout(() => { if (open && fishing.tok === tok && $('#mTitle').textContent.startsWith('🎣')) reel(f); }, 1200 + Math.random() * 2600);
}
function reel(f) {
  snd('bite');
  modal('🐟 Cá cắn câu! Kéo lên!',
    '<div class="fish-wrap"><div class="fish-field"><div id="fBar"></div><div id="fFish">' + f.e + '</div></div><div class="fish-prog"><i id="fProg"></i></div></div>' +
    '<button id="fHold" type="button">⬆ Giữ để nâng vùng xanh</button><p><small>Giữ <b>Space</b> hoặc nút để nâng vùng xanh, thả ra để hạ. Giữ cá nằm trong vùng xanh để kéo cá lên!</small></p>',
    [{ label:'Bỏ cuộc', fn: () => { end = true; closeModal(); toast('Cá thoát mất rồi 😅'); } }]);
  if (document.activeElement) document.activeElement.blur();
  const H = 200, bh = Math.max(38, 74 - f.diff * 10), bar = $('#fBar'), fish = $('#fFish'), prog = $('#fProg'), hold = $('#fHold');
  bar.style.height = bh + 'px';
  let by = H - bh, bv = 0, fy = 80, ft = 0, tgt = 80, pr = 30, tk = 0, held = false, end = false, last = performance.now();
  const dn = () => { held = true; }, up = () => { held = false; };
  hold.addEventListener('pointerdown', dn); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  const kd = e => { if (e.code === 'Space') { e.preventDefault(); held = true; } }, ku = e => { if (e.code === 'Space') held = false; };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  const stop = () => { end = true; window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  const loop = now => {
    if (end || !open) return stop();
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    bv += (held ? -950 : 750) * dt; bv = Math.max(-380, Math.min(380, bv)); by += bv * dt;
    if (by < 0) { by = 0; bv = 0; } if (by > H - bh) { by = H - bh; bv = -bv * .25; }
    ft -= dt; if (ft <= 0) { tgt = Math.random() * (H - 24); ft = .6 + Math.random() * 1.1; }
    const sp = 70 + f.diff * 45, d = tgt - fy; fy += Math.sign(d) * Math.min(Math.abs(d), sp * dt);
    const hit = fy + 12 >= by && fy + 12 <= by + bh;
    pr += (hit ? 26 : -20) * dt; pr = Math.min(100, pr);
    tk -= dt; if (hit && tk <= 0) { tk = .2; snd('reelTick'); }
    bar.style.top = by + 'px'; fish.style.top = fy + 'px'; prog.style.height = Math.max(0, pr) + '%';
    if (pr >= 100) { stop(); return caught(f); }
    if (pr <= 0) { stop(); closeModal(); toast('Cá thoát mất rồi 😅'); snd('error'); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function caught(f) {
  S.inv.fish[f.id] = (S.inv.fish[f.id] || 0) + 1;
  if (f.id !== 'boot') { S.story.cnt.fish++; EF.Quest.emit('catch', { id:f.id }); }
  const first = !S.fishDex[f.id]; S.fishDex[f.id] = (S.fishDex[f.id] || 0) + 1;
  save(); snd('splash'); setTimeout(() => snd('harvest'), 180);
  modal(`${f.em} You caught a ${f.en}!`, `<div class="big">${f.e}</div><b>${f.en}</b> = ${f.vi}<br>💰 ${f.price} 🪙 ${first ? '<br>📖 Loài mới! +8 EXP' : '<br>🎓 +2 EXP'}`,
    [{ label:'Câu tiếp 🎣', fn: () => { closeModal(); fishing(); } }, { label:'Đóng', fn:closeModal }]);
  gainExp(first ? 8 : 2);
}
// thuyền trưởng Hải: tặng cần câu, mua cá, kể chuyện
function captain() {
  snd('chat');
  if (!S.rod) {
    return talk([{ who:'Captain Hai ⚓', en:'Welcome to Moon Lake! Every fisherman needs a rod. Take this one!', vi:'Chào mừng đến Hồ Trăng! Dân chài nào cũng cần một chiếc cần câu. Tặng bạn nhé!' },
      { who:'Captain Hai ⚓', en:'Stand near the water and press E to fish. Hold Space to catch the fish.', vi:'Đứng gần mặt nước và bấm E để câu. Giữ Space để kéo cá.' }], () => { S.rod = true; EF.Quest.emit('interact', { tag:'rod', id:'rod' }); save(); toast('🎣 Nhận được cần câu tre!'); snd('coin'); });
  }
  const got = FISH.filter(f => (S.inv.fish[f.id] || 0) > 0), total = got.reduce((t, f) => t + f.price * S.inv.fish[f.id], 0);
  const sell = list => { let g = 0; list.forEach(f => { g += f.price * S.inv.fish[f.id]; delete S.inv.fish[f.id]; }); S.coins += g; snd('coins'); hud(); save(); toast(`Đã bán cá +${g} 🪙`); captain(); };
  const btns = got.map(f => ({ html: `${f.e} Bán ${f.en} <small>(${f.vi})</small> ×${S.inv.fish[f.id]} — ${f.price * S.inv.fish[f.id]} 🪙`, fn: () => sell([f]) }));
  if (got.length > 1) btns.push({ label:`💰 Bán tất cả — ${total} 🪙`, fn: () => sell(got) });
  btns.push({ label:'Đóng', fn:closeModal });
  const dex = Object.keys(S.fishDex).length;
  modal('Captain Hai ⚓', `<b>“Fresh fish? I will buy them!”</b><br>(Cá tươi à? Tôi mua hết!)<br><small>📖 Đã câu được ${dex}/${FISH.length} loài · ⚡${COST_FISH} stamina mỗi lần thả câu</small>` + (got.length ? '' : '<br><small>Bạn chưa có cá để bán.</small>'), btns);
}

// ====== VẬT NUÔI: chơi với con vật → học từ + nhận sản phẩm mỗi ngày ======
function petAnimal(a) {
  const d = ANIMALS[a.kind];
  if (!can(COST_PET)) return;
  use(COST_PET);
  EF_ANIM.act(activeScene(), '✋');
  if (S.petDay !== S.day) { S.petDay = S.day; S.petDone = {}; }
  const first = !S.petDone[a.id]; S.petDone[a.id] = 1;
  snd(d.snd || 'chat');
  let extra = '';
  if (first && d.prod) { S.inv.goods[d.prod] = (S.inv.goods[d.prod] || 0) + 1; extra = ` · +1 ${GOODS[d.prod].e} ${GOODS[d.prod].en} (${GOODS[d.prod].vi})`; }
  save();
  const pic = AN[a.kind] ? `<img class="ico" style="image-rendering:pixelated" src="${AN[a.kind].icon}" alt="">` : d.e;
  modal(d.e + ' ' + d.en, `<div class="big">${pic}</div><b>${d.en.toLowerCase()}</b> = ${d.vi}<div class="sent">${d.line[0]}</div>${d.line[1]}<br>` +
    (first ? `🎓 +2 EXP${extra} · ⚡-${COST_PET}` : `<small>Hôm nay bạn đã chơi với bạn này rồi 💕 Mai quay lại nhé! (⚡-${COST_PET})</small>`), [{ label:'OK 👍', fn:closeModal }]);
  if (first) gainExp(2); else hud();
}

// ====== THÙNG BÁN HÀNG (nông trại): bỏ hàng vào, qua đêm mới có tiền ======
const listItems = src => {
  const out = [];
  CROPS.forEach(c => { const n = src.crops[c.id] || 0; if (n > 0) out.push({ k:'crops', id:c.id, ic:ico(c.id, 22), en:c.en, vi:c.vi, price:c.price, n }); });
  FISH.forEach(f => { const n = src.fish[f.id] || 0; if (n > 0) out.push({ k:'fish', id:f.id, ic:f.e, en:f.en, vi:f.vi, price:f.price, n }); });
  Object.keys(GOODS).forEach(id => { const n = src.goods[id] || 0; if (n > 0) { const g = GOODS[id]; out.push({ k:'goods', id, ic:g.e, en:g.en, vi:g.vi, price:g.price, n }); } });
  return out;
};
const itemsValue = a => a.reduce((t, x) => t + x.n * x.price, 0);
const binCount = () => listItems(S.bin).reduce((t, x) => t + x.n, 0);
const binValue = () => itemsValue(listItems(S.bin));
const goodsList = () => { const g = listItems({ crops:{}, fish:{}, goods:S.inv.goods }); return g.length ? '<b>🥚 Sản phẩm vật nuôi</b><ul class="book">' + g.map(x => `<li>${x.ic} <b>${x.en}</b> — ${x.vi} <small>×${x.n} · ${x.price}🪙</small></li>`).join('') + '</ul>' : ''; };
const binLine = () => binCount() ? `<p><small>📦 Trong thùng bán hàng: ${binCount()} món (~${binValue()} 🪙) — tiền vào ví sáng mai.</small></p>` : '';

function binUI(keep) {
  snd('bag');
  const inv = listItems(S.inv), inb = listItems(S.bin);
  const move = (arr, from, to) => { arr.forEach(x => { to[x.k][x.id] = (to[x.k][x.id] || 0) + x.n; delete from[x.k][x.id]; }); snd('place'); save(); binUI(true); };
  const rows = inb.length ? '<ul class="book">' + inb.map(x => `<li>${x.ic} <b>${x.en}</b> <small>×${x.n} · ${x.n * x.price}🪙</small></li>`).join('') + '</ul>' : '<p><small>Thùng đang trống.</small></p>';
  const btns = inv.map(x => ({ html:`${x.ic} Bỏ ${x.en} <small>(${x.vi})</small> ×${x.n} — ${x.n * x.price} 🪙`, fn:() => move([x], S.inv, S.bin) }));
  if (inv.length > 1) btns.push({ label:`📦 Bỏ tất cả — ${itemsValue(inv)} 🪙`, fn:() => move(inv, S.inv, S.bin) });
  if (inb.length) btns.push({ label:'↩ Lấy lại tất cả', fn:() => move(inb, S.bin, S.inv) });
  btns.push({ label:'Đóng', fn:closeModal });
  modal('📦 Thùng bán hàng', '<b>“Put your goods in the box.”</b><br>(Hãy bỏ hàng vào thùng.)<br><small>🌙 Qua đêm, Lily sẽ đến lấy hàng — tiền được cộng vào ví lúc bạn thức dậy. Nhớ ngủ trước 24:00!</small>' +
    `<br><b>Trong thùng</b> — ước tính ${itemsValue(inb)} 🪙` + rows + (inv.length ? '' : '<small>Túi bạn chưa có gì để bán. Thu hoạch, câu cá hoặc chơi với vật nuôi nhé!</small>'), btns, keep);
}

// ====== CUT SCENE & MÀN TỔNG KẾT (lớp DOM phủ lên game) ======
const texEl = (key, sc) => {
  const s = activeScene(), c = document.createElement('canvas'); let src = null;
  try { src = s.textures.get(key).getSourceImage(); } catch (e) {}
  const w = src ? src.width : 32, h = src ? src.height : 32; c.width = w; c.height = h; if (src) c.getContext('2d').drawImage(src, 0, 0);
  c.style.width = w * sc + 'px'; c.style.height = h * sc + 'px'; return c;
};
const heroEl = sc => { const M = window.ASSET_META, w = M.hero[0], h = M.hero[1], c = document.createElement('canvas'); c.width = w; c.height = h;
  if (IMG.hero) c.getContext('2d').drawImage(IMG.hero, 0, 0, w, h, 0, 0, w, h); c.style.width = w * sc + 'px'; c.style.height = h * sc + 'px'; return c; };
function countTo(node, from, to, ms) {
  const t0 = performance.now();
  const f = now => { const k = Math.min(1, (now - t0) / ms); node.textContent = Math.round(from + (to - from) * k); if (k < 1 && node.isConnected) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function timeline(steps) { // steps: [[ms, fn], …] — skip() chạy nốt mọi bước còn lại ngay lập tức
  const ids = [], ran = steps.map(() => false), run = i => { if (!ran[i]) { ran[i] = true; steps[i][1](); } };
  steps.forEach((s, i) => ids.push(setTimeout(() => run(i), s[0])));
  return { skip() { ids.forEach(clearTimeout); steps.forEach((s, i) => run(i)); } };
}
function stars(box) { let h = ''; for (let i = 0; i < 40; i++) h += `<i style="left:${Math.random() * 100}%;top:${Math.random() * 62}%;opacity:${.4 + Math.random() * .6}"></i>`; box.innerHTML = h; }
function coinBurst(el) {
  for (let i = 0; i < 6; i++) { const s = document.createElement('span'); s.className = 'cn-coin'; s.textContent = '🪙'; s.style.left = (38 + Math.random() * 24) + '%'; s.style.top = (46 + Math.random() * 10) + '%'; s.style.animationDelay = (i * 60) + 'ms'; el.appendChild(s); setTimeout(() => s.remove(), 1300); }
}

// Nửa đêm mà chưa ngủ: bị móc túi (hoặc được cụ Moss cứu)
function robbery() {
  open = true; CINE.on = true;
  const sc = activeScene(), saved = Math.random() < RESCUE, had = S.coins;
  const loss = saved || had <= 0 ? 0 : Math.min(had, Math.max(5, Math.round(had * (.3 + Math.random() * .3))));
  const el = $('#cine'); el.hidden = false; el.className = 'cn robbery';
  el.innerHTML = '<div class="cs-sky"></div><img class="cs-moon" alt="" src="' + iconURL('moon', true) + '"><div class="cs-stars"></div><div class="cs-ground"></div><div class="cs-stage"></div><div class="cs-cap"></div>' +
    '<div class="cs-bar top"></div><div class="cs-bar bot"></div><div class="cs-btns"><button type="button" id="csSkip">⏭ Bỏ qua</button><button type="button" id="csGo" hidden>Tiếp tục ➜</button></div>';
  stars(el.querySelector('.cs-stars'));
  setTimeout(() => el.classList.add('in'), 30);
  const stage = el.querySelector('.cs-stage'), cap = el.querySelector('.cs-cap');
  const say = (vi, en) => { cap.innerHTML = vi + (en ? '<small>' + en + '</small>' : ''); };
  const actor = (node, left) => { const d = document.createElement('div'); d.className = 'sp'; d.style.left = left; d.appendChild(node); stage.appendChild(d); return d; };
  const mv = (a, left, ms) => { a.style.transition = 'left ' + ms + 'ms linear'; void a.offsetWidth; a.style.left = left; };
  const put = (a, txt, cls, l, b) => { const s = document.createElement('span'); s.className = cls; s.textContent = txt; s.style.left = l + 'px'; s.style.bottom = b + 'px'; a.appendChild(s); return s; };
  const bub = (a, txt, ms) => { const b = put(a, txt, 'bub', 30, 0); b.style.bottom = '100%'; setTimeout(() => b.remove(), ms || 1400); };
  const hero = actor(heroEl(2.4), '46%'); hero.firstChild.style.animation = 'nod 2.4s ease-in-out infinite';
  const zz = put(hero, '💤', 'bub zz', 70, 0); zz.style.bottom = '100%';
  const hb = put(hero, '💰', 'bag', 84, 26);
  const th = actor(texEl('thief', 3), '-20%'), tb = put(th, '💰', 'bag', 70, 40); tb.style.display = 'none';
  const mo = actor(texEl('moss', 3), '112%'), lan = put(mo, '🏮', 'bag lan', -24, 36); lan.style.display = 'none';
  const go = el.querySelector('#csGo'), skip = el.querySelector('#csSkip');
  let applied = false;
  const apply = () => { if (applied) return; applied = true; if (loss) { S.coins -= loss; snd('error'); } hud(); save(); };
  const fin = () => { apply(); go.hidden = false; skip.hidden = true; go.focus(); };
  const st = [], at = (ms, fn) => st.push([ms, fn]);
  at(0, () => { say('🕛 Đã quá nửa đêm… bạn mệt quá nên ngồi xuống ven đường và ngủ thiếp đi.', 'It is midnight. You fall asleep by the road.'); snd('sleep'); });
  at(2800, () => { say('👤 Một bóng đen lén lút tiến lại gần…', 'Someone is sneaking closer…'); mv(th, '32%', 2600); snd('cricket'); });
  [3300, 3900, 4500, 5100].forEach(t => at(t, () => snd('step')));
  at(5700, () => { say('🤏 Hắn thò tay vào túi bạn…', 'He is reaching for your money bag!'); bub(th, '…', 1400); });
  if (had <= 0) {
    at(7000, () => { say('🤨 Hắn lục túi bạn… nhưng chẳng có đồng nào!', 'Your pockets are empty!'); bub(th, '💢', 1400); snd('wrong'); });
    at(8600, () => { mv(th, '-25%', 1400); snd('step'); });
    at(10200, () => { say('😅 May mà ví bạn trống không — kẻ gian bỏ đi tay trắng.', 'Always sleep before midnight!'); fin(); });
  } else if (saved) {
    at(7000, () => { hb.style.display = 'none'; tb.style.display = 'block'; say('😱 Hắn giật lấy túi tiền của bạn!', 'He grabs your money bag!'); snd('error'); });
    at(8200, () => { say('🧙 Cụ Moss: “Hey! Stop, thief!”', 'Này! Đứng lại, đồ trộm!'); lan.style.display = 'block'; mv(mo, '64%', 1800); snd('chat'); });
    at(9600, () => { bub(th, '❗', 1300); tb.style.display = 'none'; hb.style.display = 'block'; mv(th, '-25%', 1100); snd('wrong'); });
    at(10700, () => { snd('step'); });
    at(11200, () => { say('🧙 Cụ Moss: “Always go to bed before midnight, young one.”', 'Hãy đi ngủ trước nửa đêm nhé, cháu.'); mv(mo, '58%', 900); snd('chat'); });
    at(13400, () => { say('✨ Nhờ cụ Moss, bạn không mất đồng nào! Cụ còn tặng bạn một món quà nhỏ.', 'Elder Moss saved your money!'); snd('levelup'); fin(); });
  } else {
    at(7000, () => { hb.style.display = 'none'; tb.style.display = 'block'; say('😱 Hắn giật lấy túi tiền của bạn!', 'Stop! My money!'); snd('error'); });
    at(8000, () => { bub(hero, '❗', 1400); mv(th, '115%', 1500); snd('step'); });
    at(10200, () => { say(`🌅 Bạn tỉnh dậy trong nhà… túi tiền nhẹ bẫng. Mất ${loss} 🪙!`, 'Always sleep before midnight!'); fin(); });
  }
  const tl = timeline(st);
  skip.onclick = () => tl.skip();
  go.onclick = () => sleepSummary(sc, { forced:true, loss, saved });
  skip.focus();
}

// Sang ngày mới: thu tiền từ thùng hàng (có hoạt ảnh đếm tiền), báo thời tiết, rồi về nhà thức dậy
function sleepSummary(sc, o) {
  o = o || {};
  const items = listItems(S.bin), total = itemsValue(items), endDay = S.day;
  const gift = o.saved ? rewardSeed() : null;
  const before = S.coins;
  S.coins += total; S.bin = { crops:{}, fish:{}, goods:{} };
  newDay();
  if (o.forced) S.stamina = Math.round(maxSt() * .7);
  save();
  const after = S.coins;
  const el = $('#cine'); el.hidden = false; el.className = 'cn morning'; open = true; CINE.on = true;
  el.innerHTML = '<div class="cn-sky dawn"></div><div class="cn-sky night"></div><div class="cn-stars"></div><img class="cn-sun" alt="" src="' + iconURL('sun', true) + '"><div class="cn-hill h1"></div><div class="cn-hill h2"></div>' +
    '<div class="cn-card" role="dialog"><h2 id="cnT">🌙 Ngày ' + endDay + ' kết thúc…</h2><div id="cnSub" class="cn-sub">Bạn ngủ say… 💤</div><ul id="cnRows" class="cn-rows"></ul>' +
    '<div id="cnTot" class="cn-tot" hidden>💰 Doanh thu đêm qua: <b>+<span id="cnSum">0</span> 🪙</b></div>' +
    '<div id="cnWal" class="cn-wal" hidden>Ví: <span id="cnFrom">' + before + '</span> ➜ <b><span id="cnTo">' + before + '</span> 🪙</b></div><div id="cnExtra" class="cn-extra"></div>' +
    '<div class="cn-btns"><button type="button" id="cnSkip">⏭ Bỏ qua</button><button type="button" id="cnGo" hidden>☀️ Bắt đầu ngày mới</button></div></div>';
  stars(el.querySelector('.cn-stars'));
  const rowsEl = $('#cnRows'), go = $('#cnGo'), skip = $('#cnSkip');
  const st = [], at = (ms, fn) => st.push([ms, fn]);
  let run = 0, t = 3300;
  at(0, () => snd('sleep'));
  at(1500, () => { el.classList.add('dawned'); $('#cnT').textContent = '☀️ Chào buổi sáng! Ngày ' + S.day; $('#cnSub').textContent = 'Lily đã đến lấy hàng trong thùng của bạn…'; snd('wake'); });
  if (!items.length) {
    at(t, () => { $('#cnSub').innerHTML = 'Thùng hàng đêm qua trống trơn. Hãy bỏ nông sản vào <b>📦 thùng</b> ở nông trại để bán nhé!'; });
    t += 700;
  } else {
    at(t - 150, () => { $('#cnTot').hidden = false; });
    items.forEach((x, i) => at(t + i * 520, () => {
      const li = document.createElement('li');
      li.innerHTML = x.ic + ' <span>' + x.en + ' ×' + x.n + ' <small>(' + x.price + '🪙/cái)</small></span><b>+' + x.n * x.price + '</b>';
      rowsEl.appendChild(li); rowsEl.scrollTop = 9999;
      const from = run; run += x.n * x.price; countTo($('#cnSum'), from, run, 380); snd('coin'); coinBurst(el);
    }));
    t += items.length * 520 + 300;
  }
  at(t, () => { $('#cnWal').hidden = false; countTo($('#cnTo'), before, after, 900); if (total) { snd('levelup'); coinBurst(el); } });
  t += 1200;
  at(t, () => {
    const w = S.wx, ex = [];
    ex.push(`<li>${WX_NAME[w.k]}${w.k === 'rain' ? ` — mưa khoảng ${w.a}h đến ${w.b}h, cây được tưới tự nhiên 💧` : ''}</li>`);
    if (o.forced && o.saved) ex.push(`<li>🧙 Cụ Moss cứu bạn, không mất đồng nào! Quà: ${sico(gift, 20)} hạt ${crop(gift).en}</li>`);
    else if (o.forced && o.loss) ex.push(`<li>😱 Bạn bị móc túi mất <b>${o.loss} 🪙</b>. Nhớ ngủ trước 24:00 nhé!</li>`);
    else if (o.forced) ex.push('<li>😅 May mà ví trống rỗng, kẻ gian chẳng lấy được gì.</li>');
    if (o.forced) ex.push('<li>⚡ Ngủ ngoài đường không ngon giấc: stamina chỉ còn 70%</li>');
    if (o.cozy) ex.push(`<li>🛋️ Nhà ấm cúng: +${o.cozy} EXP</li>`);
    $('#cnExtra').innerHTML = '<ul class="sum">' + ex.join('') + '</ul>';
    $('#cnSum').textContent = total; $('#cnTo').textContent = after;
    go.hidden = false; skip.hidden = true; go.focus();
  });
  const tl = timeline(st);
  skip.onclick = () => tl.skip();
  go.onclick = () => {
    el.hidden = true; el.innerHTML = ''; el.className = ''; CINE.on = false; open = false;
    hud(); save(); snd('wake');
    if (sc && sc.scene.key === 'Home') { sc.cameras.main.fadeIn(500); sc.leaving = false; } else if (sc) sc.scene.start('Home', { from:sc.scene.key });
    toast('Good morning! Ngày ' + S.day + ' · ' + WX_NAME[wxNow()]);
    if (o.cozy) gainExp(o.cozy);
  };
  skip.focus();
}

// ====== HIỆU ỨNG MƯA / SẤM CHỚP / ĐOM ĐÓM (canvas phủ lên game) ======
const FX = { drops:[], ff:[], flash:0, nextBolt:0, last:0, node:null };
function rainSound(on) {
  if (!AU.c || !AU.nb) return;
  if (on && AU.on && !FX.node) { try { const a = AU.c, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = AU.nb; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = .5; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(AU.m); s.start(); FX.node = g; } catch (e) {} }
  if (FX.node) FX.node.gain.value = on && AU.on ? .022 : 0;
}
function fxLoop(now) {
  requestAnimationFrame(fxLoop);
  const cv = $('#fx'); if (!cv) return;
  const box = cv.parentElement, w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.clearRect(0, 0, w, h);
  const dt = Math.min(.05, (now - (FX.last || now)) / 1000); FX.last = now;
  const sc = activeScene(), key = sc ? sc.scene.key : 'Boot';
  const out = !INDOOR(key) && key !== 'Boot' && !CINE.on, wx = wxNow(), hr = clk / 60, raining = out && wx === 'rain';
  rainSound(raining);
  if (raining) {
    while (FX.drops.length < (window.EF_TOUCH && EF_TOUCH.on ? 80 : 150)) FX.drops.push({ x:Math.random(), y:Math.random(), s:.8 + Math.random() * .6 });
    g.fillStyle = 'rgba(50,70,100,.10)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(200,225,255,.55)'; g.lineWidth = 1.5; g.beginPath();
    FX.drops.forEach(d => { d.y += dt * 1.3 * d.s; d.x -= dt * .18 * d.s; if (d.y > 1) { d.y = -.05; d.x = Math.random() * 1.2; } if (d.x < 0) d.x += 1.2; const x = d.x * w, y = d.y * h; g.moveTo(x, y); g.lineTo(x - 5, y + 14 * d.s); });
    g.stroke();
    if (now > FX.nextBolt) { if (FX.nextBolt) { FX.flash = 1; setTimeout(() => snd('thunder'), 350); } FX.nextBolt = now + 9000 + Math.random() * 9000; }
  } else { FX.nextBolt = 0; if (out && wx === 'cloud') { g.fillStyle = 'rgba(70,90,120,.05)'; g.fillRect(0, 0, w, h); } }
  if (FX.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + (FX.flash * .4) + ')'; g.fillRect(0, 0, w, h); FX.flash = Math.max(0, FX.flash - dt * 2.5); }
  if (out && !raining && (hr >= 19.5 || hr < 5.5)) {
    while (FX.ff.length < (window.EF_TOUCH && EF_TOUCH.on ? 12 : 22)) FX.ff.push({ x:Math.random(), y:.2 + Math.random() * .7, p:Math.random() * 6.28, s:.4 + Math.random() * .6 });
    FX.ff.forEach(f => {
      f.x += Math.sin(now / 1500 * f.s + f.p) * dt * .05; f.y += Math.cos(now / 1900 * f.s + f.p) * dt * .04; f.x = (f.x + 1) % 1; f.y = Math.min(.95, Math.max(.1, f.y));
      const a = .35 + .55 * Math.abs(Math.sin(now / 500 + f.p));
      g.fillStyle = 'rgba(255,240,150,' + a * .25 + ')'; g.beginPath(); g.arc(f.x * w, f.y * h, 7, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,250,190,' + a + ')'; g.beginPath(); g.arc(f.x * w, f.y * h, 2, 0, 7); g.fill();
    });
  }
}


function makeTextures(sc) {
  const tex = (k, w, h, f) => { if (sc.textures.exists(k)) return; const g = sc.add.graphics(); f(g); g.generateTexture(k, w, h); g.destroy(); };
  const person = (g, hair, shirt, extra) => {
    g.fillStyle(hair); g.fillRect(6,0,20,8); g.fillRect(5,4,3,14); g.fillRect(24,4,3,14);
    g.fillStyle(0xffd9b8); g.fillRect(8,3,16,11); g.fillStyle(hair); g.fillRect(8,3,16,3);
    g.fillStyle(shirt); g.fillRect(6,14,20,18); g.fillStyle(0xffffff); g.fillRect(11,18,10,14);
    g.fillStyle(0x222222); g.fillRect(12,8,2,3); g.fillRect(19,8,2,3); g.fillStyle(0xff9aa8); g.fillRect(9,11,3,2); g.fillRect(21,11,3,2);
    if (extra) extra(g);
  };
  // một ngôi nhà nhỏ, ox = vị trí x bắt đầu (để ghép nhiều nhà vào 1 texture)
  const bld = (g, ox, w, wall, roof, roofLight) => {
    const h = 104, win = x => { g.fillStyle(0x6e3b17); g.fillRect(x,50,20,20); g.fillStyle(0x8fd3ff); g.fillRect(x+2,52,16,16); g.fillStyle(0x6e3b17); g.fillRect(x+9,52,2,16); g.fillRect(x+2,59,16,2); };
    g.fillStyle(0x000000, .18); g.fillEllipse(ox + w / 2, h - 5, w - 6, 10);
    g.fillStyle(wall); g.fillRect(ox + 6, 38, w - 12, h - 44);
    g.fillStyle(roof); g.fillTriangle(ox - 2, 44, ox + w / 2, 2, ox + w + 2, 44);
    g.fillStyle(roofLight); g.fillTriangle(ox + 5, 42, ox + w / 2, 9, ox + w - 5, 42);
    g.fillStyle(0x6b3a22); g.fillRect(ox + w / 2 - 12, h - 44, 24, 38);
    g.fillStyle(0xf2d28b); g.fillRect(ox + w / 2 - 10, h - 42, 20, 36);
    g.fillStyle(0x6b3a22); g.fillRect(ox + w / 2 + 5, h - 26, 3, 3);
    win(ox + 12); win(ox + w - 32);
  };

  tex('grass', 32, 32, g => { g.fillStyle(0x7aad55); g.fillRect(0,0,32,32); g.fillStyle(0x6fa04c); [[4,6],[20,3],[12,18],[26,24],[6,27]].forEach(p => g.fillRect(p[0],p[1],3,3)); g.fillStyle(0x8fc169); [[14,8],[28,12],[2,20],[18,28]].forEach(p => g.fillRect(p[0],p[1],2,2)); });
  tex('momo', 32, 32, g => { g.fillStyle(0x7a3d0a); g.fillRect(3,7,26,24); g.fillTriangle(3,8,3,-1,13,8); g.fillTriangle(29,8,29,-1,19,8);
    g.fillStyle(0xff9a1f); g.fillRect(4,8,24,22); g.fillTriangle(4,8,4,1,12,8); g.fillTriangle(28,8,28,1,20,8);
    g.fillStyle(0xffb3a7); g.fillTriangle(6,8,6,4,10,8); g.fillTriangle(26,8,26,4,22,8);
    g.fillStyle(0xe27d10); g.fillRect(14,9,4,5); g.fillRect(4,18,4,3); g.fillRect(24,18,4,3);
    g.fillStyle(0xffffff); g.fillRect(10,21,12,9); g.fillStyle(0x222222); g.fillRect(9,13,4,5); g.fillRect(19,13,4,5);
    g.fillStyle(0xffffff); g.fillRect(10,13,1,1); g.fillRect(20,13,1,1); g.fillStyle(0xff6f91); g.fillRect(15,18,2,2); });
  tex('lily', 32, 32, g => person(g, 0x5a3a1a, 0xff69b4));
  tex('emma', 32, 32, g => person(g, 0x8a4b1a, 0x3b6fd8, h => { h.lineStyle(1, 0x222222); h.strokeRect(11,7,6,5); h.strokeRect(18,7,6,5); h.fillStyle(0xf2b632); h.fillRect(1,21,7,9); h.fillStyle(0xffffff); h.fillRect(2,22,5,1); }));
  tex('chef', 32, 32, g => person(g, 0xf5f5f5, 0xffffff, h => { h.fillStyle(0xd33a2c); h.fillRect(12,14,8,3); }));
  tex('ben', 32, 32, g => person(g, 0x2b2b2b, 0x3aa1a1));
  tex('rose', 32, 32, g => person(g, 0xdcdcdc, 0x9b59b6));
  tex('house', 96, 96, g => { g.fillStyle(0x000000, .18); g.fillEllipse(48,92,92,10);
    g.fillStyle(0x9c5a2e); g.fillRect(6,36,84,56); g.fillStyle(0x84491f); [44,52,60,68,76,84].forEach(y => g.fillRect(6,y,84,1));
    g.fillStyle(0x6e3b17); g.fillRect(66,6,12,24); g.fillStyle(0x8a1f17); g.fillTriangle(-2,42,48,0,98,42); g.fillStyle(0xb5382a); g.fillTriangle(4,40,48,6,92,40);
    g.fillStyle(0x6b3a22); g.fillRect(36,56,24,36); g.fillStyle(0xf2d28b); g.fillRect(38,58,20,34); g.fillStyle(0x6b3a22); g.fillRect(53,76,3,3);
    g.fillStyle(0x6e3b17); g.fillRect(10,46,20,20); g.fillStyle(0x8fd3ff); g.fillRect(12,48,16,16); g.fillStyle(0x6e3b17); g.fillRect(19,48,2,16); g.fillRect(12,55,16,2);
    g.fillStyle(0x6e3b17); g.fillRect(66,46,20,20); g.fillStyle(0x8fd3ff); g.fillRect(68,48,16,16); g.fillStyle(0x6e3b17); g.fillRect(75,48,2,16); g.fillRect(68,55,16,2); });
  tex('tree', 48, 64, g => { g.fillStyle(0x000000, .2); g.fillEllipse(24,60,36,10);
    g.fillStyle(0x6b4423); g.fillRect(19,38,10,24); g.fillStyle(0x56361a); g.fillRect(25,38,4,24);
    g.fillStyle(0x24692a); g.fillCircle(24,25,23); g.fillStyle(0x2e7d32); g.fillCircle(22,22,20); g.fillStyle(0x3a9440); g.fillCircle(16,18,11); g.fillStyle(0x56b255); g.fillCircle(14,14,5); });
  tex('spark', 6, 6, g => { g.fillStyle(0xffffff); g.fillRect(0,0,6,6); });
  tex('shadow', 28, 10, g => { g.fillStyle(0x000000, .28); g.fillEllipse(14,5,26,8); });
  tex('flower', 8, 8, g => { g.fillStyle(0xffffff); g.fillRect(3,0,2,2); g.fillRect(0,3,2,2); g.fillRect(6,3,2,2); g.fillRect(3,6,2,2); g.fillStyle(0xffe066); g.fillRect(3,3,2,2); });
  tex('path', 32, 32, g => { g.fillStyle(0xd8b87a); g.fillRect(0,0,32,32); g.fillStyle(0xc4a263); [[4,5],[19,9],[9,22],[25,26]].forEach(p => g.fillRect(p[0],p[1],3,2)); });
  tex('pond', 160, 100, g => { g.fillStyle(0x2f6f9f); g.fillEllipse(80,50,158,98); g.fillStyle(0x4aa3d8); g.fillEllipse(80,50,144,84); g.fillStyle(0x8fd3ff); g.fillRect(40,34,22,3); g.fillRect(96,56,30,3); g.fillRect(62,70,16,3); });
  // --- thị trấn ---
  tex('shop', 112, 104, g => bld(g, 0, 112, 0xb98a5a, 0x2f7a3a, 0x4caf50));
  tex('homes', 192, 104, g => { bld(g, 0, 96, 0xe0c9a6, 0x2f5f9e, 0x4a7fc4); bld(g, 96, 96, 0xcfe0b0, 0x8a3f9a, 0xa75cb8); });
  tex('stall', 112, 96, g => {
    g.fillStyle(0x000000, .18); g.fillEllipse(56,91,104,10);
    g.fillStyle(0x6e3b17); g.fillRect(8,30,6,62); g.fillRect(98,30,6,62);
    g.fillStyle(0xf2d28b); g.fillRect(14,34,84,30);
    g.fillStyle(0x9c5a2e); g.fillRect(6,62,100,30); g.fillStyle(0x84491f); g.fillRect(6,62,100,4);
    g.fillStyle(0xd9a05b); g.fillEllipse(28,58,20,12); g.fillStyle(0x7cc062); g.fillCircle(56,57,8); g.fillStyle(0xb5382a); g.fillCircle(52,55,3); g.fillCircle(60,57,3);
    g.fillStyle(0x8a5a2b); g.fillRect(78,52,18,10); g.fillStyle(0xe8b04a); g.fillRect(80,50,14,4);
    for (let i = 0; i < 14; i++) { g.fillStyle(i % 2 ? 0xffffff : 0xd33a2c); g.fillRect(i * 8, 8, 8, 22); g.fillTriangle(i * 8, 30, i * 8 + 8, 30, i * 8 + 4, 37); }
  });
  // --- trong nhà + tiệm trang trí ---
  tex('decor', 112, 104, g => bld(g, 0, 112, 0xe8b4c8, 0x8a3f9a, 0xa75cb8));
  tex('mia', 32, 32, g => person(g, 0x7a3d8a, 0xf2b632, h => { h.fillStyle(0xff6f91); h.fillRect(6,0,20,3); }));
  tex('wood', 32, 32, g => { g.fillStyle(0xb9854f); g.fillRect(0,0,32,32); g.fillStyle(0xa8743f); g.fillRect(0,0,32,2); g.fillRect(0,16,32,2);
    g.fillStyle(0xc4935c); [[4,5],[20,9],[10,22],[24,26]].forEach(p => g.fillRect(p[0],p[1],6,1)); g.fillStyle(0x8f6234); g.fillRect(16,2,1,14); g.fillRect(6,18,1,14); });
  tex('wall', 32, 32, g => { g.fillStyle(0xe8d7b0); g.fillRect(0,0,32,32); g.fillStyle(0xdcc99b); g.fillRect(0,0,2,32); g.fillRect(16,0,2,32); g.fillStyle(0xefe2c3); g.fillRect(8,6,2,2); g.fillRect(24,20,2,2); });
  tex('bed', 96, 72, g => { g.fillStyle(0x000000, .18); g.fillEllipse(48,68,92,8);
    g.fillStyle(0x6e3b17); g.fillRect(2,4,92,62); g.fillStyle(0xffffff); g.fillRect(6,8,84,54);
    g.fillStyle(0xfff3d6); g.fillRect(10,12,24,18); g.fillRect(10,40,24,18);
    g.fillStyle(0x4a7fc4); g.fillRect(38,8,52,54); g.fillStyle(0x6a9fe0); g.fillRect(38,28,52,6); });
  tex('rug', 200, 110, g => { g.fillStyle(0x8a2b2b); g.fillEllipse(100,55,196,106); g.fillStyle(0xb5382a); g.fillEllipse(100,55,176,86); g.fillStyle(0xf2d28b); g.fillEllipse(100,55,120,52); });
  tex('hai', 32, 32, g => person(g, 0x2b2b2b, 0x1f6fa8, h => { h.fillStyle(0xf2f2f2); h.fillRect(5,0,22,5); h.fillStyle(0x1f6fa8); h.fillRect(8,5,16,2); }));
  tex('moss', 32, 32, g => person(g, 0xeeeeee, 0x2e7d32, h => { h.fillStyle(0x5b2c83); h.fillRect(6,0,20,4); h.fillRect(11,-0,10,2); h.fillStyle(0xeeeeee); h.fillRect(10,16,12,8); }));
  tex('water', 64, 64, g => { g.fillStyle(0x2f78a8); g.fillRect(0,0,64,64); g.fillStyle(0x3a8bc0); [[6,10],[38,6],[22,30],[50,40],[10,50]].forEach(p => g.fillRect(p[0],p[1],14,3));
    g.fillStyle(0x7cc4ea); [[12,18],[44,26],[28,44],[4,34],[54,58]].forEach(p => g.fillRect(p[0],p[1],8,2)); });
  tex('fountain', 64, 64, g => { g.fillStyle(0x000000, .2); g.fillEllipse(32,54,58,10);
    g.fillStyle(0x9aa0a6); g.fillCircle(32,38,26); g.fillStyle(0x4aa3d8); g.fillCircle(32,38,20); g.fillStyle(0x8fd3ff); g.fillCircle(32,38,9);
    g.fillStyle(0x9aa0a6); g.fillRect(29,12,6,26); g.fillStyle(0xcfe9ff); g.fillCircle(32,10,5); g.fillRect(24,18,2,6); g.fillRect(38,18,2,6); });

  // --- MỚI: vật nuôi (pixel art), thùng bán hàng, cối xay gió, đồi, vườn, cầu… ---
  Object.keys(ANI_PX).forEach(k => { if (!sc.textures.exists('a_' + k)) sc.textures.addCanvas('a_' + k, pxCanvas(ANI_PX[k].rows, ANI_PX[k].pal, 2)); });
  tex('daisy', 32, 32, g => person(g, 0xf2c14e, 0x66bb6a, h => { h.fillStyle(0xff6f91); h.fillRect(6,0,20,4); h.fillRect(9,-1,5,3); h.fillStyle(0xffffff); h.fillRect(16,1,4,2); }));
  tex('pete', 32, 32, g => person(g, 0x6b4a2b, 0xd9822b, h => { h.fillStyle(0xf3e7c9); h.fillRect(5,0,22,5); h.fillRect(9,-1,14,2); h.fillStyle(0x8a5a2b); h.fillRect(5,4,22,2); }));
  tex('thief', 32, 32, g => person(g, 0x151515, 0x2b2b3a, h => {
    h.fillStyle(0x151515); h.fillRect(5,0,22,8); h.fillRect(5,0,4,17); h.fillRect(23,0,4,17); h.fillRect(9,11,14,5);
    h.fillStyle(0xffffff); h.fillRect(12,8,3,2); h.fillRect(19,8,3,2);
    h.fillStyle(0xdddddd); [18,22,26,30].forEach(y => h.fillRect(7,y,18,2)); }));
  tex('bin', 48, 40, g => { g.fillStyle(0x000000, .2); g.fillEllipse(24,37,44,7);
    g.fillStyle(0x6e3b17); g.fillRect(3,14,42,24); g.fillStyle(0x9c5a2e); g.fillRect(5,16,38,20);
    g.fillStyle(0x84491f); [22,28,34].forEach(y => g.fillRect(5,y,38,2));
    g.fillStyle(0x5a2f12); g.fillRect(1,8,46,8); g.fillStyle(0x7a4420); g.fillRect(3,9,42,5);
    g.fillStyle(0xf2b632); g.fillCircle(24,26,6); g.fillStyle(0xffe08a); g.fillCircle(24,26,3.5); g.fillStyle(0xf2b632); g.fillRect(23,23,2,6); });
  tex('windmill', 112, 144, g => { g.fillStyle(0x000000, .2); g.fillEllipse(56,140,96,10);
    g.fillStyle(0xe8d7b0); g.fillTriangle(26,138,86,138,38,50); g.fillTriangle(86,138,74,50,38,50);
    g.fillStyle(0xd2bf94); g.fillTriangle(70,138,86,138,74,50); g.fillTriangle(70,138,74,50,64,50);
    g.fillStyle(0xc4b07e); [72,92,112].forEach(y => g.fillRect(38 - (y - 50) * .12, y, 38 + (y - 50) * .24, 2));
    g.fillStyle(0x8a2a1f); g.fillTriangle(28,54,56,14,84,54); g.fillStyle(0xb5382a); g.fillTriangle(34,52,56,20,78,52);
    g.fillStyle(0x6b3a22); g.fillRect(47,110,18,28); g.fillStyle(0xf2d28b); g.fillRect(49,112,14,26);
    g.fillStyle(0x6e3b17); g.fillRect(49,74,14,14); g.fillStyle(0x8fd3ff); g.fillRect(51,76,10,10); g.fillStyle(0x6e3b17); g.fillRect(55,76,2,10); });
  tex('blades', 100, 100, g => { g.fillStyle(0xf3e7c9);
    g.fillRect(54,6,22,36); g.fillRect(58,54,36,22); g.fillRect(24,58,22,36); g.fillRect(6,24,36,22);
    g.fillStyle(0xd9c79a); [14,22,30].forEach(o => { g.fillRect(54,6 + o - 6,22,2); g.fillRect(58 + 36 - o - 4,54,2,22); g.fillRect(24,58 + 36 - o - 4,22,2); g.fillRect(6 + o - 6,24,2,22); });
    g.fillStyle(0x6b3a22); g.fillRect(46,2,8,96); g.fillRect(2,46,96,8); g.fillStyle(0x4a2a14); g.fillCircle(50,50,7); });
  tex('gazebo', 120, 112, g => { g.fillStyle(0x000000, .2); g.fillEllipse(60,104,112,12);
    g.fillStyle(0xcaa46a); g.fillRect(8,84,104,18); g.fillStyle(0xb48e56); g.fillRect(8,98,104,4);
    g.fillStyle(0x8a5a2e); g.fillRect(14,44,8,46); g.fillRect(98,44,8,46); g.fillRect(56,44,8,46);
    g.fillStyle(0x6b3a22); g.fillRect(14,44,3,46); g.fillRect(98,44,3,46); g.fillRect(56,44,3,46);
    g.fillStyle(0x8a2a1f); g.fillRect(6,42,108,8); g.fillStyle(0x8a2a1f); g.fillTriangle(0,46,60,4,120,46);
    g.fillStyle(0xb5382a); g.fillTriangle(8,44,60,10,112,44); g.fillStyle(0xd0503e); g.fillTriangle(20,42,60,16,60,42); });
  tex('bench', 44, 26, g => { g.fillStyle(0x000000, .18); g.fillEllipse(22,24,40,5);
    g.fillStyle(0x84491f); g.fillRect(2,0,40,6); g.fillStyle(0x9c5a2e); g.fillRect(2,8,40,8); g.fillStyle(0x5a2f12); g.fillRect(5,16,4,8); g.fillRect(35,16,4,8); });
  tex('lamp', 16, 56, g => { g.fillStyle(0x000000, .2); g.fillEllipse(8,54,14,4);
    g.fillStyle(0x3a3a3a); g.fillRect(7,14,2,40); g.fillRect(4,50,8,4); g.fillRect(2,2,12,3); g.fillRect(2,16,12,3); g.fillRect(2,2,2,16); g.fillRect(12,2,2,16);
    g.fillStyle(0xffd27a); g.fillRect(4,5,8,11); g.fillStyle(0xfff0b0); g.fillRect(6,7,3,5); });
  tex('telescope', 40, 48, g => { g.fillStyle(0x000000, .2); g.fillEllipse(20,46,34,6);
    g.lineStyle(3, 0x4a3320); g.lineBetween(20,28,8,46); g.lineBetween(20,28,32,46); g.lineBetween(20,28,20,46);
    g.fillStyle(0x2f5f9e); g.fillTriangle(6,24,10,16,34,6); g.fillTriangle(6,24,34,6,32,14); g.fillStyle(0xd4a62a); g.fillRect(14,15,4,10); g.fillRect(26,8,3,9);
    g.fillStyle(0x8fd3ff); g.fillCircle(34,9,3); g.fillStyle(0x222222); g.fillCircle(8,22,3); });
  tex('cliff', 32, 56, g => { g.fillStyle(0x8a6a4a); g.fillRect(0,0,32,56);
    g.fillStyle(0x6aa84f); g.fillRect(0,0,32,7); g.fillStyle(0x4d8738); g.fillRect(0,6,32,2);
    g.fillStyle(0x7a5c3e); [[0,12,14,14],[16,20,16,12],[4,34,12,12],[18,40,14,10]].forEach(r => g.fillRect(r[0],r[1],r[2],r[3]));
    g.fillStyle(0x9a7a56); [[2,10,10,3],[18,18,12,3],[6,32,8,3],[20,38,10,3]].forEach(r => g.fillRect(r[0],r[1],r[2],r[3]));
    g.fillStyle(0x5a4630); g.fillRect(0,48,32,8); g.fillRect(15,26,2,8); g.fillRect(8,14,2,6); });
  tex('hedge', 32, 32, g => { g.fillStyle(0x2e7d32); g.fillRect(0,0,32,32); g.fillStyle(0x3fa04a); [[2,3],[12,6],[22,2],[6,14],[18,16],[26,10],[10,24],[24,26]].forEach(p => g.fillRect(p[0],p[1],6,5));
    g.fillStyle(0x1f5f26); [[8,10],[20,8],[2,22],[16,28],[28,20]].forEach(p => g.fillRect(p[0],p[1],5,4)); g.fillStyle(0x56bb5c); g.fillRect(0,0,32,2); });
  tex('sand', 32, 32, g => { g.fillStyle(0xe8d7a0); g.fillRect(0,0,32,32); g.fillStyle(0xd8c68a); [[4,5],[19,9],[9,22],[25,26],[14,14]].forEach(p => g.fillRect(p[0],p[1],3,2)); });
}

// ====== CẢNH CƠ SỞ: di chuyển, thời gian, tương tác dùng chung ======
const INDOOR = k => k === 'Home' || k === 'Workshop' || k === 'Guild';   // cảnh trong nhà: không thời tiết, không minimap, không chim
const activeScene = () => game && game.scene ? game.scene.getScenes(true)[0] : undefined;
class Base extends Phaser.Scene {
  init(data) { this.from = data && data.from; this.leaving = false; this.target = null; }

  boot(W, H, px, py) {
    makeTextures(this);
    this.W = W; this.H = H; this._swayed = false; // (cảnh được dùng lại khi đổi map → cho cây đung đưa lại)
    this.physics.world.setBounds(0, 0, W, H);
    this.add.tileSprite(0, 0, W, H, 'grass').setOrigin(0).setDepth(-1);
    this.solids = this.physics.add.staticGroup();
    this.player = this.physics.add.sprite(px, py, 'hero', 0).setOrigin(.5, .81).setCollideWorldBounds(true);
    this.player.body.setSize(16, 12).setOffset(16, 48); // chỉ va chạm ở bàn chân
    this.face = 'down';
    this.shadow = this.add.image(0, 0, 'shadow').setDepth(.5);
    EF_ANIM.heroAttach(this);   // nhân vật chính hoạt ảnh (nhún, thở, bụi chân…)
    this.night = this.add.rectangle(-4000, -4000, 12000, 12000, 0x0a1445, 0).setOrigin(0).setScrollFactor(0).setDepth(2000);
    const cam = this.cameras.main;
    cam.setBackgroundColor('#1d2b19').startFollow(this.player, false, .12, .12).setBounds(0, 0, W, H);
    // khung game co giãn theo cửa sổ (không còn viền xanh); zoom tự chỉnh theo kích thước
    const fit = () => cam.setZoom(Math.max(1, Math.min(this.scale.height / 432, this.scale.width / 640)));
    fit(); this.scale.on('resize', fit); this.events.once('shutdown', () => this.scale.off('resize', fit));
    // tiếng chim ban ngày / dế ban đêm
    this.time.addEvent({ delay:4200, loop:true, callback: () => ambientEvent(this) });
    this.cameras.main.fadeIn(350);
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard.addKeys({ up:K.W, down:K.S, left:K.A, right:K.D, u2:K.UP, d2:K.DOWN, l2:K.LEFT, r2:K.RIGHT, e:K.E, sp:K.SPACE });
    this.input.on('pointerdown', p => { const TC = window.EF_TOUCH; if (TC && TC.blocks(p.x, p.y, this.scale.width, this.scale.height)) return; if (!open && !this.leaving) this.target = { x:p.worldX, y:p.worldY }; });
    this.hintText = '';
    this.mm = { r:[], n:[], exits:[] }; this.roadCells = null; this._trees = null;
    this.animals = []; this.wet = []; this.dry = [];   // wet: vùng nước (hàm (x,y)=>bool) · dry: cầu / cầu tàu đi được trên nước
    if (!INDOOR(this.scene.key) && AN.lamb) { // chú cừu non Biscuit đi theo bạn
      this.dogSh = this.add.image(px - 28, py + 8, 'shadow').setDepth(.5).setScale(.9);
      this.dog = this.add.sprite(px - 28, py + 8, 'a_lamb').setOrigin(.5, 1).setScale(ANIMALS.lamb.sc).setDepth(py).play('a_lamb_i0'); this.dog.dir = 0;
    } else { this.dog = null; }
  }


  // nhân vật đứng yên có va chạm + bóng + nhãn tên
  npc(key, x, y, name, sc) {
    // NPC 32px (người thật chỉ cao ~25px trong khung) được phóng NPC_SC lần cho cân với nhân vật chính (40x56)
    const s = this.physics.add.sprite(x, y, key).setImmovable(true), hh = s.height, tall = hh > 40;
    sc = tall ? 1 : (sc || NPC_SC); s.setScale(sc);
    const pad = hh === 32 ? 5 : 0, feet = hh === 32 ? 14 : hh / 2, fy = y + (feet - hh / 2) * sc, ty = y + (pad - hh / 2) * sc;   // chân / đỉnh đầu thật
    if (tall) s.body.setSize(22, 16).setOffset((s.width - 22) / 2, hh - 18); else { const w = Math.min(14, s.width); s.body.setSize(w, 10).setOffset((s.width - w) / 2, hh - 14); }
    s.setDepth(fy);
    this.add.image(x, fy + 2, 'shadow').setDepth(.5).setScale(sc);
    if (name) this.add.text(x, ty - 12, name, { fontSize:'14px', color:'#fff', backgroundColor:'#00000088', padding:{ x:4, y:1 } }).setOrigin(.5).setDepth(1500);
    this.physics.add.collider(this.player, s);
    this.mm.n.push(s);
    EF_ANIM.npc(this, s, key, fy);   // NPC thở / chào / hoạt ảnh theo nghề
    return s;
  }

  // vật cản hình chữ nhật (toạ độ góc trên-trái)
  block(x, y, w, h) { const z = this.add.zone(x + w / 2, y + h / 2, w, h); this.physics.add.existing(z, true); this.physics.add.collider(this.player, z); return z; }

  // ---- vật nuôi đi lang thang trong khung rect = [x, y, w, h]; ex = các khung cấm ----
  addAnimal(kind, x, y, rect, ex) {
    const d = ANIMALS[kind], n = this.animals.length;
    const sh = this.add.image(x, y, 'shadow').setDepth(.5).setScale(d.sh || 1);
    const s = this.add.sprite(x, y, 'a_' + kind).setOrigin(.5, 1).setScale(d.sc || 1.5).setDepth(y).play(`a_${kind}_i0`);
    const a = { id:this.scene.key + kind + n, kind, s, sh, x, y, rect, ex:ex || [], vx:0, vy:0, dir:0, t:Math.random() * 1500, sp:d.sp || 20 };
    for (let i = 0; i < 40 && this.animalBlocked(a, a.x, a.y); i++) { a.x = rect[0] + 10 + Math.random() * (rect[2] - 20); a.y = rect[1] + 10 + Math.random() * (rect[3] - 20); }
    this.animals.push(a); return a;
  }
  // nhà Tiny Village (3x, đã có bóng đổ ở chân): vẽ theo đáy, chỉ chặn phần chân, thêm vào minimap
  vb(key, x, bottom, solidH = 34, solidW = .7, col = '#a07a4a') {
    const k = 'v_' + key; if (!this.textures.exists(k)) return null;
    const s = this.add.image(x, bottom + 6, k).setOrigin(.5, 1).setDepth(bottom);
    this.block(x - s.width * solidW / 2, bottom - solidH, s.width * solidW, solidH);
    this.mm.r.push([x - s.width / 2, bottom - s.height, s.width, s.height, col]); EF_ANIM.building(this, key, s); return s;
  }
  isWet(x, y) { return this.wet.some(f => f(x, y)) && !this.dry.some(f => f(x, y)); }
  wetRect(x, y, w, h, m = 10) { this.wet.push((px, py) => px > x - m && px < x + w + m && py > y - m && py < y + h + m + 4); }
  wetEllipse(cx, cy, rx, ry, m = 12) { this.wet.push((px, py) => ((px - cx) / (rx + m)) ** 2 + ((py - 6 - cy) / (ry + m)) ** 2 < 1); }
  dryRect(x, y, w, h) { this.dry.push((px, py) => px > x && px < x + w && py > y && py < y + h); }
  // chống cây chắn đường: tán + thân cây (~104x140px) không được chồng lên ô đường nào
  clearOfRoad(cells, x, y) {
    for (let cx = Math.floor((x - 56) / 64); cx <= Math.floor((x + 56) / 64); cx++) for (let cy = Math.floor((y - 100) / 64); cy <= Math.floor((y + 46) / 64); cy++) if (cells.has(cx + ',' + cy)) return false;
    return true;
  }
  animalBlocked(a, x, y) {
    const r = a.rect;
    if (this.isWet(x, y)) return true;
    if (x < r[0] || x > r[0] + r[2] || y < r[1] || y > r[1] + r[3]) return true;
    if (a.ex.some(e => x > e[0] && x < e[0] + e[2] && y > e[1] && y < e[1] + e[3])) return true;
    return this.solids.getChildren().some(o => Math.abs(o.x - x) < o.width / 2 + 8 && y > o.y - o.height / 2 - 4 && y < o.y + o.height / 2 + 8);
  }
  tickAnimals(time, delta) {
    this.animals.forEach(a => {
      const d = ANIMALS[a.kind];
      a.t -= delta;
      if (a.t <= 0) {
        if (Math.random() < .4) { a.vx = a.vy = 0; a.t = 700 + Math.random() * 2200; }
        else { const ang = Math.random() * 6.283; a.vx = Math.cos(ang) * a.sp; a.vy = Math.sin(ang) * a.sp * .55; a.t = 600 + Math.random() * 1600; }
      }
      if (a.vx || a.vy) {
        const nx = a.x + a.vx * delta / 1000, ny = a.y + a.vy * delta / 1000;
        if (this.animalBlocked(a, nx, ny)) { a.vx = a.vy = 0; a.t = 150 + Math.random() * 400; }
        else { a.x = nx; a.y = ny; a.dir = dirOf(a.vx, a.vy); }
      }
      a.s.anims.play(`a_${a.kind}_${(a.vx || a.vy) ? 'w' : 'i'}${a.dir}`, true);
      a.s.setPosition(a.x, a.y).setDepth(a.y); a.sh.setPosition(a.x, a.y - 1);
    });
  }
  animalAt() {
    let best = null, d = 54;
    this.animals.forEach(a => { const dd = Phaser.Math.Distance.Between(this.player.x, this.player.y, a.x, a.y - 6); if (dd < d) { d = dd; best = a; } });
    return best;
  }
  // chú chó Biscuit đi theo người chơi
  followDog(delta) {
    const d = this.dog; if (!d) return;
    const p = this.player, tx = p.x - 28, ty = p.y + 4, dx = tx - d.x, dy = ty - d.y, dist = Math.hypot(dx, dy);
    const walk = dist > 34;
    if (walk) { const v = Math.min(dist * 3, 160) * delta / 1000, nx = d.x + dx / dist * v, ny = d.y + dy / dist * v;
      if (!this.isWet(nx, ny)) { d.x = nx; d.y = ny; d.dir = dirOf(dx, dy * 1.6); }
      else if (!this.isWet(nx, d.y)) { d.x = nx; d.dir = dirOf(dx, 0); }
      else if (!this.isWet(d.x, ny)) { d.y = ny; d.dir = dirOf(0, dy); } }
    if (dist > 320 && !this.isWet(p.x - 28, p.y + 4)) { d.x = p.x - 28; d.y = p.y + 4; }   // người chơi đã sang bờ bên kia → chú cừu chạy theo
    d.anims.play(`a_lamb_${walk ? 'w' : 'i'}${d.dir}`, true);
    d.setDepth(d.y); this.dogSh.setPosition(d.x, d.y - 1);
  }

  stepKind() {
    const k = this.scene.key, p = this.player;
    if (INDOOR(k)) return 'wood';
    if (k === 'Town' && p.x > 1168 && p.x < 1304) return 'wood';   // cầu gỗ
    if (k === 'TramChim' && this.rows) {   // ván gỗ · nước nông · bùn
      const c = (this.rows[Math.floor((p.y + 8) / 32)] || '')[Math.floor(p.x / 32)];
      return c === '=' ? 'wood' : c === '-' || c === 'o' || c === 'w' ? 'stepWater' : c === 'm' || c === 'r' ? 'stepMud' : 'stepGrass';
    }
    if (k === 'Town') return Math.random() < .6 ? 'stepStone' : 'step';
    if (k === 'Lake' && p.x > 600 && p.y > 262) return 'wood';
    return 'stepGrass';
  }

  go(key, from) {   // from: cửa vào (bản đồ thế giới truyền vùng liền trước)
    if (this.leaving) return;
    this.leaving = true; this.target = null; this.player.setVelocity(0); snd('door'); if (key === 'Workshop' || key === 'Guild') setTimeout(() => snd('shopbell'), 140);
    const cam = this.cameras.main; cam.fadeOut(300);
    cam.once('camerafadeoutcomplete', () => this.scene.start(key, { from:from || this.scene.key }));
  }

  // trả về false khi đang mở hộp thoại / đang chuyển cảnh
  move(time, delta) {
    const k = this.keys;
    if (open || this.leaving) { this.player.setVelocity(0); this.animate(0, 0, false); return false; }   // bị khóa: dừng anim đúng nhịp, không kẹt ở khung đang bước
    const L = k.left.isDown || k.l2.isDown, R = k.right.isDown || k.r2.isDown, U = k.up.isDown || k.u2.isDown, D = k.down.isDown || k.d2.isDown;
    let vx = (R ? 1 : 0) - (L ? 1 : 0), vy = (D ? 1 : 0) - (U ? 1 : 0);
    const TC = window.EF_TOUCH; if (TC && TC.on && (TC.x || TC.y)) { vx = TC.x; vy = TC.y; }   // joystick ảo
    if (vx || vy) this.target = null;
    else if (this.target) {
      const dx = this.target.x - this.player.x, dy = this.target.y - this.player.y;
      if (Math.hypot(dx, dy) > 8) { vx = dx; vy = dy; } else this.target = null;
    }
    // tăng / giảm tốc mượt thay vì đổi vận tốc tức thì
    const len = Math.hypot(vx, vy), b = this.player.body, ease = Math.min(1, delta * .016);
    const tx = len ? vx / len * SPEED : 0, ty = len ? vy / len * SPEED : 0;
    const sm = (cur, to) => Math.abs(to - cur) < 4 ? to : cur + (to - cur) * ease;
    b.setVelocity(sm(b.velocity.x, tx), sm(b.velocity.y, ty));

    clk = Math.min(clk + delta * TIME_SPEED, 1500);
    const wxn = wxNow(), dim = wxn === 'rain' ? .16 : wxn === 'cloud' ? .06 : 0;
    const gr = grade(clk / 60); this.nightBase = Math.min(.82, gr.alpha + dim); this.night.setFillStyle(gr.color, 1).setAlpha(this.nightBase * (this.cinK == null ? 1 : this.cinK));   // cinK: cutscene làm sáng cảnh (xem systems/tramchim_cine.js)
    const tick = Math.floor(clk / 10); if (tick !== this.tick) { this.tick = tick; dayText(); }
    // mưa bắt đầu: cây đã gieo được tưới tự nhiên
    if (wxn === 'rain' && S.rainDay !== S.day) {
      S.rainDay = S.day; S.plots.forEach(p => { if (p.s === 2) p.w = true; });
      if (this.pv) this.pv.forEach((v, i) => this.paint(i));
      toast('🌧️ Trời mưa rồi! Cây trồng được tưới nước miễn phí 💧'); snd('thunder'); save();
    }
    // cảnh báo giờ ngủ: trước 24:00, không thì bị móc túi
    if (clk >= 1320 && warn < 1) { warn = 1; toast('🌙 22:00 — hãy về nhà đi ngủ trước 24:00, kẻo bị kẻ gian móc túi!'); }
    else if (clk >= 1380 && warn < 2) { warn = 2; toast('⚠️ 23:00 rồi! Còn 1 tiếng nữa là nửa đêm!'); snd('error'); }
    else if (clk >= 1410 && warn < 3) { warn = 3; toast('🚨 23:30! Chạy về nhà ngủ ngay!'); snd('error'); }
    if (clk >= 1440 && !robbed) { robbed = true; this.player.setVelocity(0); robbery(); return false; }
    const moving = !!(vx || vy);
    const real = Math.hypot(b.velocity.x, b.velocity.y);   // vận tốc thật của thân (đang tăng/giảm tốc vẫn tính là đang đi)
    const walking = moving || real > 12;                    // dùng chung cho anim + nhún/nghiêng → chân và thân dừng cùng lúc
    this.stepT = walking ? (this.stepT || 0) + delta : 220;
    if (this.stepT > 300) { this.stepT = 0; const sk = this.stepKind(); snd(sk); EF_ANIM.dust(this, this.player.x, this.player.y + 11 * this.player.scaleY, sk, Math.sign(this.player.body.velocity.x)); }
    this.player.setDepth(this.player.y);
    this.animate(vx, vy, moving);
    EF_ANIM.heroUpdate(this, delta, walking, b.velocity.x / SPEED, b.velocity.y / SPEED);   // nghiêng người theo vận tốc thật, không theo phím
    this.shadow.setPosition(this.player.x, this.player.y + 10 * this.player.scaleY);
    return true;
  }

  // hoạt ảnh đi bộ: xuống / lên / ngang (đi trái = lật ảnh đi phải)
  animate(vx, vy, moving) {
    const p = this.player, b = p.body, real = Math.hypot(b.velocity.x, b.velocity.y);
    if (!this.face) this.face = 'down';
    if (moving) {
      // độ trễ khi đổi hướng: đi chéo giữ hướng cũ, chỉ đổi khi một trục trội hơn trục kia ~30% (hết nhấp nháy side ↔ lên/xuống)
      const ax = Math.abs(vx), ay = Math.abs(vy), H = 1.3;
      if (this.face === 'side') { if (ay > ax * H) this.face = vy > 0 ? 'down' : 'up'; }
      else if (ax > ay * H) this.face = 'side';
      else if (ay > 0) this.face = vy > 0 ? 'down' : 'up';
      if (this.face === 'side') p.setFlipX(vx > 0);
    }
    if (this.face !== 'side') p.setFlipX(false);
    const ha = HA[this.face], idle = ha.row * window.ASSET_META.heroCols + ha.idle;
    if (moving || real > 12) {
      p.anims.play('walk-' + this.face, true);
      p.anims.timeScale = Math.max(.55, Math.min(1.15, real / SPEED));   // nhịp chân bám theo vận tốc thật
    } else if (p.anims.isPlaying) {
      // vừa dừng: để chân bước nốt tới khung "đứng thẳng" (khung 1 hoặc 3 của chu kỳ) rồi mới về dáng đứng → không giật khung
      const ci = (p.anims.currentFrame ? p.anims.currentFrame.index : 1) - 1;   // 0-based trong chu kỳ; ha.stand = các khung "đứng thẳng"
      if (ha.stand.indexOf(ci) >= 0) { p.anims.stop(); p.anims.timeScale = 1; p.setFrame(idle); }
    } else p.setFrame(idle);
  }

  // nền: cỏ ngẫu nhiên + đường đất tự ghép góc / ngã ba / ngã tư theo các ô lân cận (ô 64px)
  rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  paintGround(cells, solid, key = 'road') {
    // Nền được "nướng" thành 1 ảnh duy nhất (hết vạch kẻ ô khi zoom). Cỏ vẽ ô 32px (nhỏ bằng nửa trước), đường đất giữ ô 64px.
    const T = 64, rnd = this.rng(5), has = (x, y) => cells.has(x + ',' + y);
    const cw = Math.ceil(this.W / T), ch = Math.ceil(this.H / T);
    this.roadCells = cells;
    const rt = this.add.renderTexture(0, 0, cw * T, ch * T).setOrigin(0).setDepth(-.5);
    const GB = GROUND_BASE; rt.fill(Phaser.Display.Color.GetColor(GB[0], GB[1], GB[2])); // nền cỏ phẳng (màu lấy từ bộ tileset nhà)
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      if (has(cx, cy)) {
        const n = has(cx, cy - 1), e = has(cx + 1, cy), so = has(cx, cy + 1), w = has(cx - 1, cy);
        const sd = solid && solid.has(cx + ',' + cy); // sân lát: coi như mọi góc chéo đều có đường
        const m = (n ? 1 : 0) | (e ? 2 : 0) | (so ? 4 : 0) | (w ? 8 : 0);
        const c = (n && e && (sd || has(cx + 1, cy - 1)) ? 1 : 0) | (e && so && (sd || has(cx + 1, cy + 1)) ? 2 : 0) | (so && w && (sd || has(cx - 1, cy + 1)) ? 4 : 0) | (w && n && (sd || has(cx - 1, cy - 1)) ? 8 : 0);
        rt.drawFrame(key, GR.rf[m * 16 + c], cx * T, cy * T); // ground_assets.js: 47 ô đường (đất + đá cuội) theo hướng nối + góc chéo
      } else if (GROUND_TUFTS.length) { // rải 0-2 cụm cỏ 16px (phóng GROUND_SCALE lần), nằm gọn trong ô để không đè lên đường
        const n = (rnd() < .55 ? 1 : 0) + (rnd() < .2 ? 1 : 0);
        for (let k = 0; k < n; k++) rt.drawFrame('gdet', 'd' + GROUND_TUFTS[Math.floor(rnd() * GROUND_TUFTS.length)], cx * T + GROUND_SCALE * Math.floor(rnd() * ((T - GS) / GROUND_SCALE + 1)), cy * T + GROUND_SCALE * Math.floor(rnd() * ((T - GS) / GROUND_SCALE + 1)));
      }
    }
  }
  // bụi chuối miền Tây: rải ở chỗ trống — không đè đường (cells), công trình (mm.r), cây / NPC / vật thể khác; chỉ gốc chuối là vật cản nhỏ
  bananas(n, seed, ok, cells, box) {
    if (!this.textures.exists('mk_banana')) return;
    const rnd = this.rng(seed), kinds = [['mk_bananaS', 36], ['mk_bananaM', 50], ['mk_banana', 66], ['mk_bananaM', 50], ['mk_bananaS', 36]];
    const objs = this.children.list.filter(o => (o.type === 'Image' || o.type === 'Sprite' || o.type === 'Text') && o.depth > 1 && o.displayWidth < 700), put = [];
    for (let k = 0, tries = 0; k < n && tries < n * 120; tries++) {
      const B = box || [50, 150, this.W - 50, this.H - 30], x = B[0] + rnd() * (B[2] - B[0]), y = B[1] + rnd() * (B[3] - B[1]), kd = kinds[Math.floor(rnd() * kinds.length)], hw = kd[1];
      if (!ok(x, y)) continue;
      const fx = x - hw, fy = y - 44, fw = hw * 2, fh = 50;
      if (put.some(q => Math.abs(q[0] - x) < 150 && Math.abs(q[1] - y) < 90)) continue;
      if (cells) { let bad = false; for (let cx = Math.floor(fx / 64); cx <= Math.floor((fx + fw) / 64) && !bad; cx++) for (let cy = Math.floor(fy / 64); cy <= Math.floor((fy + fh) / 64); cy++) if (cells.has(cx + ',' + cy)) { bad = true; break; } if (bad) continue; }
      if (this.mm.r.some(r => fx < r[0] + r[2] && fx + fw > r[0] && fy < r[1] + r[3] && fy + fh > r[1])) continue;
      if (objs.some(o => { const b = o.getBounds(); return fx < b.right && fx + fw > b.x && fy < b.bottom && fy + fh > b.y; })) continue;
      if (this.mm.exits.some(r => fx < r[0] + r[2] + 40 && fx + fw > r[0] - 40 && fy < r[1] + r[3] + 40 && fy + fh > r[1] - 40)) continue;
      this.add.image(x, y, kd[0]).setOrigin(.5, 1).setDepth(y); this.block(x - 12, y - 12, 24, 12); put.push([x, y]); k++;
    }
  }
  // rải bụi cỏ / bụi hoa trang trí (ok(x,y) = chỗ được phép đặt)
  scatter(n, seed, ok) {
    const rnd = this.rng(seed);
    for (let k = 0, tries = 0; k < n && tries < n * 40; tries++) {
      const x = 30 + rnd() * (this.W - 60), y = 50 + rnd() * (this.H - 70);
      if (!ok(x, y)) continue;
      // không đặt bụi đè lên cây / nhà (hết lỗi bụi hoa chồng lên tán cây)
      if (this.solids.getChildren().some(o => Math.abs(o.x - x) < o.width / 2 + 24 && y > o.y - o.height / 2 - 4 && y - 40 < o.y + o.height / 2)) continue;
      const PR = { Farm:['n_sun', 'n_hay', 'n_pumpkin', 'n_flowers', 'n_rock'], Town:['n_flowers', 'n_sun', 'n_rocks', 'n_rbush'], Forest:['n_mush', 'n_fern', 'n_log', 'n_stump', 'n_rocks', 'n_bamboo'], Lake:['n_cattail', 'n_reed', 'n_rocks', 'n_rock'] }[this.scene.key];
      const pk = PR && rnd() < .45 ? PR[Math.floor(rnd() * PR.length)] : null; // ~45% là đồ trang trí pixel-art, còn lại là bụi cũ
      this.add.image(x, y, pk && this.textures.exists(pk) ? pk : (k % 3 === 2 ? 'bushF' : 'bushG')).setOrigin(.5, 1).setDepth(y); k++;
    }
  }

  interact() {
    let c = this.look();
    if (!c || c.t === 'fish' || c.t === 'river') { const a = this.animalAt(); if (a) c = { t:'animal', a }; }
    this.cur = c;
    const an = c && c.t === 'animal' ? ANIMALS[c.a.kind] : null;
    const t = an ? `E: chơi với ${an.e} ${an.en} (${an.vi}) — học 1 câu mới` : this.label(c);
    if (t !== this.hintText) { this.hintText = t; $('#hint').textContent = t; if (window.EF_TOUCH) window.EF_TOUCH.hint(c ? t : ''); }
    const k = this.keys, J = Phaser.Input.Keyboard.JustDown;
    if (J(k.e) || J(k.sp)) this.act();
  }

  act() { if (!open && !this.leaving && this.cur) { if (this.cur.t === 'animal') petAnimal(this.cur.a); else this.doAct(this.cur); } }

  // bản đồ nhỏ (góc phải trên): đường, công trình, cây, NPC, lối ra và vị trí người chơi
  drawMini(time) {
    const cv = $('#minimap'); if (!cv) return;
    const hide = INDOOR(this.scene.key); if (cv.hidden !== hide) cv.hidden = hide; if (hide) return;
    if (time - (this._mmT || 0) < 90) return; this._mmT = time;
    const big = MM.big, w = big ? 300 : 176, h = big ? 232 : 138;
    if (cv.width !== w) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d'), sc = Math.min((w - 8) / this.W, (h - 26) / this.H), ox = (w - this.W * sc) / 2, oy = 4, X = v => ox + v * sc, Y = v => oy + v * sc;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#5c8f3e'; g.fillRect(X(0), Y(0), this.W * sc, this.H * sc);
    if (this.roadCells) { g.fillStyle = '#967e5d'; this.roadCells.forEach(k => { const p = k.split(','); g.fillRect(X(p[0] * 64), Y(p[1] * 64), 64 * sc + .6, 64 * sc + .6); }); }
    this.mm.r.forEach(r => { g.fillStyle = r[4] || '#b5651d'; g.fillRect(X(r[0]), Y(r[1]), Math.max(2, r[2] * sc), Math.max(2, r[3] * sc)); });
    if (!this._trees) this._trees = this.solids.getChildren().filter(o => o.texture && /^(tree|pine|blossom)$/.test(o.texture.key));
    g.fillStyle = '#2e6b32'; this._trees.forEach(t => g.fillRect(X(t.x) - 1, Y(t.y) - 2, 3, 3));
    if (this.mm.spots) { g.fillStyle = '#ffd54a'; this.mm.spots.forEach((p, i) => { if (!S.foraged.includes(i)) g.fillRect(X(p.x) - 1.5, Y(p.y) - 1.5, 3, 3); }); }
    g.fillStyle = '#7fe3ff'; this.mm.exits.forEach(e => g.fillRect(X(e[0]), Y(e[1]), Math.max(3, e[2] * sc), Math.max(3, e[3] * sc)));
    g.fillStyle = '#ffe36b'; this.mm.n.forEach(n => { g.beginPath(); g.arc(X(n.x), Y(n.y), 2.2, 0, 7); g.fill(); });
    g.fillStyle = Math.floor(time / 350) % 2 ? '#ff3b30' : '#fff'; g.beginPath(); g.arc(X(this.player.x), Y(this.player.y), 3.2, 0, 7); g.fill();
    g.strokeStyle = '#2a1d10'; g.lineWidth = 1; g.strokeRect(X(0), Y(0), this.W * sc, this.H * sc);
    g.fillStyle = '#f3e7c9'; g.font = '11px sans-serif'; g.fillText(SCENE_NAME[this.scene.key] + '  (M)', 6, h - 5);
  }

  swayTrees() {
    this.solids.getChildren().forEach(t => { const k = t.texture && t.texture.key;
      if (t.anims && NAT.trees[k]) { t.anims.timeScale = .8 + Math.random() * .4; t.anims.play({ key:'sway-' + k, startFrame:Math.floor(Math.random() * NAT.trees[k].n) }); } });
  }

  update(time, delta) {
    if (!this._swayed) { this._swayed = true; this.swayTrees(); }
    ambience(this.scene.key, time);
    EF_ANIM.update(this, time, delta);
    if (EF.Life) EF.Life.update(this, time, delta);   // bong bóng chào hỏi, biểu cảm NPC
    if (!this.move(time, delta)) return;
    this.edge();
    this.interact();
    this.tickAnimals(time, delta); this.followDog(delta);
    this.drawMini(time);
  }
}

// ====== CẢNH 0: NẠP SPRITE (từ assets.js) ======
const IMG = {};
const GR = window.GROUND || { cols:21, tufts:[], base:[106, 159, 70] }; // ground_assets.js (tools/pack_ground.py)
const GROUND_BASE = GR.base, GROUND_TUFTS = GR.tufts;
const TW = window.TOWN || { npc:{} };            // town_assets.js (tools/pack_town.py): cầu, cầu tàu, Đình làng, NPC Craftpix
const GROUND_SCALE = 2;                         // phóng cụm cỏ 16px lên 2x (=32px). Tăng lên 3 nếu muốn cụm cỏ to hơn
const GS = 16 * GROUND_SCALE;                   // kích thước 1 cụm cỏ sau khi phóng
const TC = window.TRAMCHIM || { tiles:{}, objs:{}, chars:{} };
if (window.EF && EF.Pixel && TC.chars && TC.chars.guide_portrait) EF.Pixel.custom.guide = TC.chars.guide_portrait;   // Chú Tư: chân dung trong hộp thoại   // tramchim_assets.js (tools/pack_tramchim.py): ô nền + vật thể Vườn quốc gia Tràm Chim
const VIL = window.VILLAGE || {};                 // village_assets.js (tools/pack_village.py): nhà Tiny Top-Down Village (mill, school, observatory, fisher, stable, wizard)
const MK = window.MEKONG || null;               // mekong_assets.js (tools/pack_mekong.py): tiệm hạt giống, nhà sàn ngư dân, ghe, bụi chuối, Đình làng miền Tây
const GLD = window.GUILD || null;                // guild_assets.js (tools/pack_guild.py): phòng trong Đình làng
const NAT = window.NATURE || { trees:{}, decor:{} }; // nature_assets.js (tools/pack_nature.py): cây có hoạt ảnh + bụi/đá/nấm...
class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const T = this.textures, M = window.ASSET_META;
    T.addSpriteSheet('road', IMG.road, { frameWidth:64, frameHeight:64 });                    // đường: xem tools/pack_ground.py
    if (IMG.road2) T.addSpriteSheet('road2', IMG.road2, { frameWidth:64, frameHeight:64 });                // đường đá cuội thị trấn
    ['bridge', 'pier'].forEach(k => { if (IMG['t_' + k]) T.addImage('t_' + k, IMG['t_' + k]); });
    Object.keys(TW.npc).forEach(k => { if (IMG['n_' + k] && !T.exists(k)) T.addImage(k, IMG['n_' + k]); }); // dân làng Craftpix thay người vẽ bằng code
    T.addSpriteSheet('crops', IMG.crops, { frameWidth:M.cropW, frameHeight:M.cropH });   // mỗi cây 3 khung: cây con / đang lớn / chín
    T.addSpriteSheet('hero',  IMG.hero,  { frameWidth:M.hero[0], frameHeight:M.hero[1] });     // hero_assets.js: 9 cột x 3 hàng · hàng 0 đi xuống · hàng 1 đi lên · hàng 2 đi ngang (xem ASSET_META.heroAnim)
    // cụm cỏ 16px từ ground_grass_details.png, phóng 3x không làm mờ (giống tỉ lệ room.png)
    if (IMG.gdet && GROUND_TUFTS.length) { const w = IMG.gdet.width * GROUND_SCALE, h = IMG.gdet.height * GROUND_SCALE, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(IMG.gdet, 0, 0, w, h);
      const ct = T.addCanvas('gdet', cv); GROUND_TUFTS.forEach(i => ct.add('d' + i, 0, (i % GR.cols) * GS, Math.floor(i / GR.cols) * GS, GS, GS)); }
    // cây từ Trees_animation.png: mỗi loại 13 khung gió thổi (tree / blossom / pine giữ nguyên tên nên mọi cảnh tự dùng cây mới)
    Object.keys(NAT.trees).forEach(k => { const t = NAT.trees[k]; if (!IMG['tr_' + k]) return;
      T.addSpriteSheet(k, IMG['tr_' + k], { frameWidth:t.w, frameHeight:t.h });
      this.anims.create({ key:'sway-' + k, frames:this.anims.generateFrameNumbers(k, { start:0, end:t.n - 1 }), frameRate:7, repeat:-1 }); });
    // bụi / đá / gốc cây / nấm... từ exterior.png (bushG, bushF là ảnh dùng chung nên đổi ngay trong IMG)
    Object.keys(NAT.decor).forEach(k => { const im = IMG['nd_' + k]; if (!im) return; if (k === 'bushG' || k === 'bushF') IMG[k] = im; else if (!T.exists(k)) T.addImage(k, im); });
    // vật nuôi (animals_assets.js): sheet 6 cột x 8 hàng · hàng 0-3 đi (trước, sau, trái, phải) 6 khung · hàng 4-7 đứng yên 4 khung
    Object.keys(AN).forEach(k => { if (!IMG['an_' + k]) return; const a = AN[k];
      T.addSpriteSheet('a_' + k, IMG['an_' + k], { frameWidth:a.w, frameHeight:a.h });
      for (let r = 0; r < 4; r++) {
        this.anims.create({ key:`a_${k}_w${r}`, frames:this.anims.generateFrameNumbers('a_' + k, { start:r * 6, end:r * 6 + 5 }), frameRate:9, repeat:-1 });
        this.anims.create({ key:`a_${k}_i${r}`, frames:this.anims.generateFrameNumbers('a_' + k, { start:(r + 4) * 6, end:(r + 4) * 6 + 3 }), frameRate:3, repeat:-1 });
      } });
    Object.keys(window.ASSETS.bld || {}).forEach(k => { if (IMG['b_' + k]) T.addImage('b_' + k, IMG['b_' + k]); }); // công trình pixel-art
    Object.keys(VIL).forEach(k => { if (IMG['v_' + k]) T.addImage('v_' + k, IMG['v_' + k]); });   // nhà Tiny Village
    ['fisher', 'boat', 'banana', 'bananaM', 'bananaS'].forEach(k => { if (IMG['mk_' + k]) T.addImage('mk_' + k, IMG['mk_' + k]); });   // miền Tây: nhà sàn, ghe, bụi chuối
    if (IMG.guildroom) T.addImage('guildroom', IMG.guildroom);
    ['tiles', 'objs', 'chars'].forEach(g => Object.keys(TC[g] || {}).forEach(k => { if (IMG['tc_' + k]) T.addImage('tc_' + k, IMG['tc_' + k]); }));   // Tràm Chim
    // sprite trùng tên texture vẽ-bằng-code → thay thế luôn (makeTextures bỏ qua key đã có)
    Object.keys(SPR).forEach(k => { if (IMG['s_' + k] && !/^(ui|it)_/.test(k) && !T.exists(k)) T.addImage(k, IMG['s_' + k]); });
    T.addImage('room', IMG.room); T.addSpriteSheet('smoke', IMG.smoke, { frameWidth:48, frameHeight:48 }); // trong nhà + khói ống khói (6 khung)
    this.anims.create({ key:'smoke', frames:this.anims.generateFrameNumbers('smoke', { start:0, end:5 }), frameRate:6, repeat:-1 });
    window.ASSET_META.crops.forEach(id => T.addImage('ic_' + id, IMG['ic_' + id])); T.addImage('shopimg', IMG.shop); T.addImage('bushG', IMG.bushG); T.addImage('bushF', IMG.bushF);
    Object.keys(HA).forEach(k => { const a = HA[k], st = a.row * M.heroCols; this.anims.create({
      key:'walk-' + k, frames:this.anims.generateFrameNumbers('hero', { start:st, end:st + a.n - 1 }), frameRate:a.fps, repeat:-1 }); });
    this.scene.start('Farm');
  }
}

// ====== ĐẤT TRỒNG: 3 trạng thái, vẽ từng "pixel" 2x2 cho hợp phong cách pixel-art ======
// state 0 = chưa xới (đất khô nén, sáng, có sỏi) · 1 = đã xới (luống đất tơi) · 2 = đã tưới (luống sẫm, có ánh nước)
function soilCanvas(state, seed) {
  const N = 32, S = 2, c = document.createElement('canvas'); c.width = c.height = N * S; const g = c.getContext('2d');
  let a = seed * 7919 + 104729; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647, ri = n => Math.floor(rnd() * n);
  const P = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x * S, y * S, w * S, h * S); };
  const [base, mid, light, dark] = [['#a98259', '#9a7450', '#b99269', '#7f5d3c'], ['#7b4f2c', '#6b4425', '#8f6339', '#4a2e17'], ['#5a3a21', '#4b301b', '#69452a', '#35200f']][state];
  P(base, 0, 0, N, N);
  for (let i = 0; i < 60; i++) P(rnd() < .55 ? mid : light, ri(N), ri(N));            // hạt đất lốm đốm
  if (state === 0) {
    for (let i = 0; i < 4; i++) { const x = 2 + ri(N - 5), y = 2 + ri(N - 5); P('#cdb38c', x, y, 2, 1); P('#7d5d3d', x, y + 1, 2, 1); }   // sỏi nhỏ
    for (let i = 0; i < 3; i++) { const x = 2 + ri(N - 8), y = 2 + ri(N - 4); P(dark, x, y, 4 + ri(3), 1); }                                    // vết nứt khô
  } else {
    for (let r = 0; r < 4; r++) {                                                      // 4 luống ngang: đỉnh sáng · thân · rãnh tối
      const y = 1 + r * 8;
      P(light, 1, y, N - 2, 1); P(base, 1, y + 1, N - 2, 4); P(mid, 1, y + 5, N - 2, 1); P(dark, 1, y + 6, N - 2, 2);
      for (let i = 0; i < 9; i++) P(rnd() < .5 ? light : mid, 1 + ri(N - 2), y + 1 + ri(4));
    }
    if (state === 2) for (let i = 0; i < 3; i++) { const x = 2 + ri(N - 6), y = 2 + ri(N - 4); P('#8db4cf', x, y, 2, 1); P('#5f8aa8', x, y + 1, 1, 1); }   // ánh nước
  }
  P(dark, 0, N - 1, N, 1); P(dark, N - 1, 0, 1, N);                                    // mép tối nhẹ: ô tách nhau nhưng vẫn liền một thửa ruộng
  return c;
}

// ====== CẢNH 1: NÔNG TRẠI ======
class Farm extends Base {
  constructor() { super('Farm'); }

  create() {
    const W = 1280, H = 960;
    const sp = this.from === 'Town' ? [1200, 600] : this.from === 'Forest' ? [610, 70] : this.from === 'Lake' ? [610, 890] : this.from === 'Home' ? [200, 292] : [420, 340];
    this.boot(W, H, sp[0], sp[1]);
    this.house = this.add.image(200, 236, 'b_home').setOrigin(.5, 1).setDepth(236).setScale(1.5); EF_ANIM.building(this, 'home', this.house); // nhà người chơi (ảnh 131x144, phóng 1.5)
    // khói ống khói nhà chính: do EF_ANIM.building (SPEC.home.smoke) tạo — hạt khói chuyển động, không dùng sprite tĩnh nữa
    { const z = this.add.zone(200, 211, 150, 50); this.physics.add.existing(z, true); this.house.zone = z; }
    // đường đất (ô 64px): nhà → xuống dưới → sang thị trấn (phải) + nhánh rẽ ra ruộng
    const cells = new Set(), road = (x0, y0, x1, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) cells.add(x + ',' + y); };
    road(3, 3, 3, 9); road(3, 9, 19, 9); road(4, 5, 6, 5); road(9, 0, 9, 2); road(9, 12, 9, 14);
    const near = (x, y) => cells.has(Math.floor(x / 64) + ',' + Math.floor(y / 64));
    const clipRoad = (x, y) => this.clearOfRoad(cells, x, y);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 45; i++) {
      const x = 40 + rnd() * (W - 80), y = 40 + rnd() * (H - 80);
      if ((x > 80 && x < 900 && y > 60 && y < 520) || (x > 880 && x < 1140 && y > 680 && y < 840)) continue; // chừa khu nông trại
      if (near(x, y) || !clipRoad(x, y)) continue; // chừa mọi đoạn đường (tán cây ~104x140px)
      if (x > 880 && x < 1180 && y > 120 && y < 380) continue; // chỗ chuồng ngựa
      if (x > 500 && x < 780 && (y < 150 || y > H - 150)) continue; // chừa lối lên Rừng / xuống Hồ
      this.solids.create(x, y, Math.random() < .18 ? 'blossom' : 'tree');
    }
    this.vb('stable', 1030, 350, 36, .75, '#8a5e34');   // chuồng ngựa (Tiny Village) cạnh bãi chăn
    this.binObj = this.solids.create(430, 440, 'bin'); // thùng bán hàng
    this.mailObj = this.solids.create(120, 300, 'mailbox'); // hộp thư (thư tiếng Anh mỗi ngày)
    this.solids.refresh();
    this.solids.children.each(t => t.setDepth(t.y + t.height / 2 - 4)); // sắp lớp theo chân cây / nhà
    this.paintGround(cells);
    this.scatter(34, 21, (x, y) => !near(x, y) && !near(x + 24, y) && !near(x - 24, y) && !near(x, y - 20)
      && !(x > 440 && x < 880 && y > 250 && y < 520) && !(x < 320 && y < 270) && !(x > 900 && y > 690 && y < 830));
    const pond = this.add.image(1010, 760, 'pond').setDepth(.3);
    this.tweens.add({ targets: pond, alpha: .82, yoyo: true, repeat: -1, duration: 1700, ease: 'Sine.InOut' });
    this.wetEllipse(1010, 760, 78, 48);   // ao nước: người không cấm, vật nuôi + Biscuit không xuống được

    // biển chỉ đường + mũi tên nhấp nháy ở cổng thị trấn
    this.add.text(1195, 548, '🏘️ Thị trấn', { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    const arrow = this.add.text(1262, 600, '➜', { fontSize:'26px', color:'#fff', stroke:'#2a1d10', strokeThickness:4 }).setOrigin(.5).setDepth(1500);
    this.tweens.add({ targets: arrow, x: 1250, yoyo: true, repeat: -1, duration: 500 });

    const sgn = (x, y, t) => this.add.text(x, y, t, { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    sgn(640, 38, '🌲 Rừng Sương ↑'); sgn(640, 926, '🎣 Hồ Trăng ↓');
    this.mm.r.push([105, 73, 190, 163], [488, 268, 320, 192, '#8a5e34'], [930, 710, 160, 100, '#4aa3d8']);
    this.mm.exits.push([this.W - 8, 540, 8, 130], [500, 0, 280, 8], [500, this.H - 8, 280, 8]);
    this.emma = this.npc('emma', 340, 250, 'Emma 🎓 English');
    this.physics.add.collider(this.player, this.solids);
    this.physics.add.collider(this.player, this.house.zone);
    this.add.text(430, 408, '📦 Thùng bán hàng', { fontSize:'14px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    this.mm.r.push([406, 420, 48, 40, '#9c5a2e']);
    for (let i = 0; i < 3; i++) this.addAnimal('chick', 130 + i * 60, 440, [90, 380, 300, 130]);   // chuồng gà: gà con + gà trống + gà tây (đẻ trứng)
    this.addAnimal('rooster', 280, 450, [90, 380, 300, 130]);
    for (let i = 0; i < 2; i++) this.addAnimal('turkey', 150 + i * 100, 480, [90, 380, 300, 130]);
    for (let i = 0; i < 2; i++) this.addAnimal('calf', 940 + i * 90, 430, [900, 360, 250, 190]);    // bãi chăn: bê (sữa), cừu (len), cừu non, heo con
    for (let i = 0; i < 2; i++) this.addAnimal('sheep', 1000 + i * 80, 500, [900, 360, 250, 190]);
    this.addAnimal('lamb', 1090, 450, [900, 360, 250, 190]);
    for (let i = 0; i < 2; i++) this.addAnimal('piglet', 930 + i * 100, 520, [900, 360, 250, 190]);
    for (let i = 0; i < 2; i++) this.addAnimal('lamb', 960 + i * 60, 846, [900, 826, 240, 60]);     // bờ phía nam của ao (ao: tâm 1010,760)

    // 15 ô đất (5 x 3): ô 64px liền khít thành một thửa ruộng, quanh có khung gỗ; cây mọc ngay trong luống (đáy cây nằm trong ô)
    { const g = this.add.graphics().setDepth(.9), X = 488, Y = 268, FW = 320, FH = 192, B = 8;
      g.fillStyle(0x000000, .22); g.fillRect(X - B + 3, Y - B + 5, FW + B * 2, FH + B * 2);           // bóng đổ
      g.fillStyle(0x8a5a2b); g.fillRect(X - B, Y - B, FW + B * 2, FH + B * 2);                        // khung gỗ
      g.fillStyle(0xa8743f); g.fillRect(X - B, Y - B, FW + B * 2, 3); g.fillRect(X - B, Y - B, 3, FH + B * 2);   // mép sáng trên/trái
      g.fillStyle(0x5a3a1c); g.fillRect(X - B, Y + FH + B - 3, FW + B * 2, 3); g.fillRect(X + FW + B - 3, Y - B, 3, FH + B * 2); // mép tối dưới/phải
      for (let x = X; x < X + FW; x += 32) { g.fillRect(x, Y - B + 3, 1, B - 3); g.fillRect(x, Y + FH, 1, B - 3); }              // mối nối ván
      for (let y = Y; y < Y + FH; y += 32) { g.fillRect(X - B + 3, y, B - 3, 1); g.fillRect(X + FW, y, B - 3, 1); }
      g.fillStyle(0x4a2e17); [[X - B, Y - B], [X + FW, Y - B], [X - B, Y + FH], [X + FW, Y + FH]].forEach(c => g.fillRect(c[0] - 1, c[1] - 1, B + 2, B + 2)); // cọc góc
      g.fillStyle(0x6b4425); [[X - B, Y - B], [X + FW, Y - B], [X - B, Y + FH], [X + FW, Y + FH]].forEach(c => g.fillRect(c[0], c[1], B, B - 3)); }
    this.pv = S.plots.map((p, i) => {
      const x = 520 + (i % 5) * 64, y = 300 + Math.floor(i / 5) * 64;
      return { x, y, f:-2, st:-1, bg:this.add.image(x, y, this.soilKey(0, i)).setDepth(1), img:this.add.image(x, y + 26, 'crops', 0).setOrigin(.5, 1).setDepth(2 + y / 1000).setVisible(false) };
    });
    this.pv.forEach((_, i) => this.paint(i));
    this.mark = this.add.rectangle(0, 0, 62, 62).setStrokeStyle(3, 0xffffff).setVisible(false).setDepth(3);
    // bụi chuối miền Tây quanh nông trại (tránh ruộng, đường, nhà, chuồng, ao, lối ra)
    this.bananas(8, 61, (x, y) => !(x > 440 && x < 880 && y > 230 && y < 540) && !(x < 340 && y < 300) && !(x > 880 && x < 1200 && y > 330 && y < 560) && !(x > 900 && x < 1130 && y > 690 && y < 880) && !(x < 340 && y > 360 && y < 520), cells);

    hud();
    const showWelcome = () => modal('English Farm 🌱',
      '<b>“Welcome to the farm!”</b><br>Chào mừng bạn! Mở <b>🎒 Túi đồ</b> (phím B) → chọn hạt giống → xới đất → gieo hạt → tưới nước → vào nhà đi ngủ → thu hoạch. Làm nông tốn ⚡ stamina.<br>🎓 Nói chuyện với <b>cô Emma</b> để học từ vựng B1/B2: lấy EXP, lên cấp và nhận 🌱 hạt giống thưởng. Đi sang phải để vào 🏘️ thị trấn: mua hạt giống, ăn đồ hồi stamina; qua cầu, vườn hoa và đồi cao cũng rất đáng ghé. Bán nông sản bằng cách bỏ vào 📦 thùng ở nông trại, nhớ đi ngủ trước 24:00 kẻo bị móc túi!',
      [{ label:'Bắt đầu chơi 🌾', fn:closeModal }]);
    const first = S.day === 1 && !Object.keys(S.learned).length && !Object.keys(S.words).length;
    if (!S.story.intro) EF.Story.prologue(() => { S.story.intro = true; save(); hud(); if (first) showWelcome(); });
    else if (first) showWelcome();
  }

  // ảnh cây: 0 = cây con · 1 = đang lớn · 2 = chín (sẵn sàng thu hoạch)
  stage(p) { const c = crop(p.c); return p.g >= c.days ? 2 : (p.g >= Math.ceil(c.days / 2) ? 1 : 0); }

  soilKey(st, i) { const k = `soil${st}_${i}`; if (!this.textures.exists(k)) this.textures.addCanvas(k, soilCanvas(st, i + 1)); return k; }

  paint(i) {
    const p = S.plots[i], v = this.pv[i];
    const st = p.s === 0 ? 0 : (p.w ? 2 : 1);   // chưa xới / đã xới / đã tưới
    if (v.st !== st) { v.st = st; v.bg.setTexture(this.soilKey(st, i)); }
    const f = p.s === 2 ? FRAME(p.c) + this.stage(p) : -1;
    if (v.f === f) return;
    v.f = f;
    if (f < 0) return v.img.setVisible(false);
    const k = CSC(p.c); v.img.setFrame(f).setVisible(true).setScale(k);
    this.tweens.add({ targets: v.img, scale: { from: .2 * k, to: k }, duration: 280, ease: 'Back.Out' });
  }

  fx(i, color, text) {
    EF_ANIM.act(this, !text ? '⛏️' : text.includes('💧') ? '💧' : text.includes('🌱') ? '🌱' : '✋');
    const v = this.pv[i];
    const em = this.add.particles(v.x, v.y, 'spark', { speed: { min: 40, max: 120 }, lifespan: 550, scale: { start: 1.4, end: 0 }, tint: color, emitting: false }).setDepth(900);
    em.explode(14); this.time.delayedCall(700, () => em.destroy());
    if (text) {
      const t = this.add.text(v.x, v.y - 20, text, { fontSize: '20px', fontStyle: 'bold', color: '#fff', stroke: '#2a1d10', strokeThickness: 4 }).setOrigin(.5).setDepth(901);
      this.tweens.add({ targets: t, y: t.y - 46, alpha: 0, duration: 1100, ease: 'Cubic.Out', onComplete: () => t.destroy() });
    }
  }

  ready(p) { return p.s === 2 && p.g >= crop(p.c).days; }

  edge() {
    const p = this.player;
    if (p.x > this.W - 30 && p.y > 540 && p.y < 670) this.go('Town');
    else if (p.y < 14 && p.x > 500 && p.x < 780) this.go('Forest');
    else if (p.y > this.H - 14 && p.x > 500 && p.x < 780) this.go('Lake');
  }

  // Tìm thứ gần người chơi nhất để tương tác
  look() {
    const px = this.player.x, py = this.player.y;
    let best = null, d = 62;
    this.pv.forEach((v, i) => { const dd = Phaser.Math.Distance.Between(px, py, v.x, v.y); if (dd < d) { d = dd; best = { t:'plot', i }; } });
    if (best) return best;
    if (Phaser.Math.Distance.Between(px, py, this.binObj.x, this.binObj.y) < 70) return { t:'bin' };
    if (Phaser.Math.Distance.Between(px, py, this.mailObj.x, this.mailObj.y) < 64) return { t:'mail' };
    if (Phaser.Math.Distance.Between(px, py, this.emma.x, this.emma.y) < 85) return { t:'emma' };
    if (Phaser.Math.Distance.Between(px, py, this.house.x, this.house.y) < 120) return { t:'house' };
    return null;
  }

  label(c) {
    if (!c) return 'WASD / phím mũi tên: đi · E hoặc Space: hành động · 1-9 hoặc [ ]: chọn hạt · B: túi đồ · đi sang phải: thị trấn';
    if (c.t === 'emma') return 'E: học tiếng Anh với cô Emma 🎓 (B1/B2)';
    if (c.t === 'bin') return 'E: bỏ nông sản vào thùng 📦 (qua đêm tiền sẽ vào ví)';
    if (c.t === 'mail') return 'E: mở hộp thư ✉️ (mỗi ngày 1 lá thư tiếng Anh, +EXP)';
    if (c.t === 'house') return 'E: vào nhà 🏠 (ngủ, trang trí)';
    const p = S.plots[c.i];
    if (p.s === 0) return `E: xới đất (⚡${COST.till})`;
    if (p.s === 1) return seedCount(S.sel) > 0 ? `E: gieo ${crop(S.sel).en} (${crop(S.sel).vi}) — còn ${seedCount(S.sel)} hạt (⚡${COST.sow})` : 'Hết hạt giống! Mua ở Plant Workshop 🌱 hoặc học bài với cô Emma để nhận thêm.';
    if (this.ready(p)) return `E: thu hoạch ${crop(p.c).en} (${crop(p.c).vi}) (⚡${COST.harvest})`;
    const cc = crop(p.c), nm = `${cc.en} (${cc.vi})`;
    return p.w ? `${nm} — đã tưới, hãy đi ngủ để cây lớn (${p.g}/${cc.days} ngày)` : `E: tưới nước 💧 cho ${nm} (⚡${COST.water})`;
  }

  mail() {
    snd('chat');
    if (S.story.ch === 0 && !EF.Quest.hasClue('page_01') && S.story.flags['prologue.done']) return EF.Act.oldLetter();
    if (S.mailDay === S.day) return modal('Hộp thư ✉️', '<b>“No new letters today.”</b><br>(Hôm nay chưa có thư mới.) Mai quay lại nhé!', [{ label:'Đóng', fn:closeModal }]);
    const p = PHRASES[(S.day * 5 + 2) % PHRASES.length]; S.mailDay = S.day; save();
    modal('Hộp thư ✉️', `<b>“Dear farmer, ${p.en}”</b><br>${p.vi}<br><small>💡 ${p.tip}</small><br>🎓 +3 EXP`, [{ label:'Thank you! 💌', fn:closeModal }]);
    gainExp(3);
  }

  doAct(c) {
    if (c.t === 'plot') this.plot(c.i); else if (c.t === 'mail') this.mail(); else if (c.t === 'bin') binUI(); else if (c.t === 'emma') { if (!turnIn('Farm:emma')) EF.Story.npcMenu('emma', emma, 'Teacher Emma'); } else this.go('Home');
  }

  plot(i) {
    const p = S.plots[i];
    const after = () => { this.paint(i); hud(); save(); };
    if (p.s === 0) {
      if (!can(COST.till)) return;
      use(COST.till); p.s = 1; toast('Đã xới đất'); this.fx(i, 0xb98a5a); snd('till'); return after();
    }
    if (p.s === 1) {
      const c = crop(S.sel);
      if (seedCount(c.id) <= 0) { snd('error'); return toast('Hết hạt giống rồi 🌱 — mua ở Plant Workshop hoặc học bài với cô Emma.'); }
      if (!can(COST.sow)) return;
      use(COST.sow); S.inv.seeds[c.id]--;
      p.s = 2; p.c = c.id; p.g = 0; p.w = wxNow() === 'rain';
      S.learned[c.id] = (S.learned[c.id] || 0) + 1; EF.Quest.emit('plant', { id:c.id });
      snd('sow'); this.fx(i, 0x9be564, '🌱');
      toast(`Đã gieo ${c.en} = ${c.vi} · còn ${seedCount(c.id)} hạt`);
      fixSel(); return after();
    }
    if (this.ready(p)) {
      if (!can(COST.harvest)) return;
      const c = crop(p.c); use(COST.harvest);
      S.inv.crops[c.id] = (S.inv.crops[c.id] || 0) + 1; S.story.cnt.harvest++; EF.Quest.emit('harvest', { id:c.id });
      const seed = Math.random() < .4; if (seed) addSeed(c.id);
      p.s = 1; p.c = null; p.g = 0; p.w = false;
      S.learned[c.id] = (S.learned[c.id] || 0) + 1;
      snd('harvest'); this.fx(i, 0xffd54a, '+1 🧺');
      toast(`Thu hoạch ${c.en} (${c.vi})! Đã bỏ vào 🎒${seed ? ' · +1 hạt giống' : ''} · +2 EXP`);
      after(); return gainExp(2);
    }
    if (!p.w) {
      if (!can(COST.water)) return;
      use(COST.water); p.w = true; toast('Đã tưới nước 💧'); this.fx(i, 0x6ec6ff, '💧'); snd('water'); return after();
    }
    toast('Cây cần thời gian — hãy đi ngủ để sang ngày mới.');
  }
}

// ====== CẢNH 2: THỊ TRẤN ======
class Town extends Base {
  constructor() { super('Town'); }

  create() {
    const W = 1760, H = 1120;
    this.boot(W, H, this.from === 'Workshop' ? 220 : this.from === 'Guild' ? 950 : 70, this.from === 'Workshop' ? 356 : this.from === 'Guild' ? 616 : 332);
    // ---- đường (ô 64px): đường chính kéo dài qua cầu · lối lên đồi · lối vào khu vườn ----
    const cells = new Set(), road = (x0, y0, x1, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) cells.add(x + ',' + y); };
    road(0, 5, 26, 5);                                   // đường chính
    road(3, 4, 3, 4); road(7, 4, 7, 4); road(10, 4, 10, 4); road(13, 4, 13, 4); // lối vào tiệm hạt giống / nhà dân / decor
    road(6, 6, 6, 6);                                    // lối xuống quầy ăn
    const plaza = new Set(); road(10, 6, 12, 8);          // sân giếng nước (lát đất đặc)
    for (let x = 10; x <= 12; x++) for (let y = 5; y <= 8; y++) plaza.add(x + ',' + y);
    road(12, 9, 12, 10);                                 // lối lên Đồi Cao
    road(9, 6, 9, 13); road(1, 13, 9, 13); road(4, 11, 4, 15); // lối vào + đường trong khu vườn
    this.paintGround(cells, plaza, IMG.road2 ? 'road2' : 'road'); // thị trấn: đường đá cuội

    const place = (key, x, y) => { const s = this.solids.create(x, y, key); s.setDepth(y + s.height / 2 - 4); return s; };
    // Công trình pixel-art: vẽ theo đáy (origin .5,1), vật cản chỉ ở phần chân → đi vòng ra sau được
    const bldg = (key, x, bottom, solidH = 56, solidW = .8) => {
      const nv = this.textures.exists('v_' + key), s = this.add.image(x, nv ? bottom + 6 : bottom, (nv ? 'v_' : 'b_') + key).setOrigin(.5, 1).setDepth(bottom);   // v_ = nhà Tiny Village (3x, có bóng)
      const z = this.add.zone(x, bottom - solidH / 2, s.width * solidW, solidH); this.physics.add.existing(z, true); this.physics.add.collider(this.player, z);
      this.mm.r.push([x - s.width / 2, bottom - s.height, s.width, s.height]);
      EF_ANIM.building(this, key, s);
      return s;
    };
    this.shopB  = bldg('seedshop', MK ? 172 : 220, 320, 60, .75);   // tiệm hạt giống miền Tây (mekong_assets.js; cửa chính thẳng lối đi x≈224)
    this.homesB = bldg('homes', 575, 284, 50, .82);      // nhà dân (2 căn)
    this.foodB  = bldg('food', 466, 604, 50, .8);        // quầy đồ ăn
    this.decorB = bldg('decor', 880, 284, 50, .8);       // tiệm nội thất / trang trí
    this.wellB  = bldg('well', 700, 505, 40, .55);       // giếng nước
    this.dinhB  = bldg('dinh', 950, 572, 56, .85);       // đình làng
    this.mm.exits.push([0, 0, 8, H]);
    if (S.story.ch >= 5) { // sau cốt truyện: đèn lồng sáng quanh Đình làng
      for (let i = 0; i < 8; i++) {
        const x = MK ? 830 + i * 34 : 896 + i * 18, y = (MK ? 506 : 384) + Math.sin(i * 1.3) * 4;   // dọc mép mái hiên phía trước Đình
        const glow = this.add.circle(x, y, 12, 0xffc94a, .28).setDepth(1600), lamp = this.add.circle(x, y, 5, 0xff5a36).setDepth(1601).setStrokeStyle(1, 0xffe08a);
        this.tweens.add({ targets: [glow, lamp], alpha: { from: .55, to: 1 }, yoyo: true, repeat: -1, duration: 700 + i * 90 });
      }
    }

    // ============ SÔNG + CẦU ============
    const RX = 1184, RW = 104, inRiver = x => x > 1150 && x < 1322;
    this.add.tileSprite(RX - 16, 0, 16, H, 'sand').setOrigin(0).setDepth(.15);
    this.add.tileSprite(RX + RW, 0, 16, H, 'sand').setOrigin(0).setDepth(.15);
    this.water = this.add.tileSprite(RX, 0, RW, H, 'water').setOrigin(0).setDepth(.2);
    this.add.rectangle(RX, 0, RW, H).setOrigin(0).setStrokeStyle(3, 0x1e4f73).setDepth(.25);
    if (IMG.t_bridge) this.add.image(RX + RW / 2, 352, 't_bridge').setDepth(.45);   // cầu gỗ Craftpix 136x72 (phủ cả hai bờ cát), mặt ván y 340-360
    this.block(RX, 0, RW, 338); this.block(RX, 362, RW, H - 362);   // chỉ chừa lối đi trên mặt ván (lan can chặn hai bên)
    this.wetRect(RX, 0, RW, H, 8); this.dryRect(RX - 16, 338, RW + 32, 24);   // sông cấm vật nuôi, cầu đi được
    this.mm.r.push([RX, 0, RW, H, '#3a86bf']);
    this.riverZone = [[1120, 1184], [1288, 1345]];

    // ============ ĐỒI CAO (chỗ cao) ============
    const PX0 = 700, PY0 = 690, PW = 420, PH = 260;
    { const B = GROUND_BASE, hr = this.add.renderTexture(PX0, PY0, PW, PH).setOrigin(0).setDepth(.4), rnd = this.rng(77);
      hr.fill(Phaser.Display.Color.GetColor(Math.min(255, B[0] + 10), Math.min(255, B[1] + 14), Math.min(255, B[2] + 8)));   // cỏ trên đồi sáng hơn nền một chút
      if (IMG.gdet && GROUND_TUFTS.length) for (let i = 0; i < 70; i++) hr.drawFrame('gdet', 'd' + GROUND_TUFTS[Math.floor(rnd() * GROUND_TUFTS.length)], GROUND_SCALE * Math.floor(rnd() * ((PW - GS) / GROUND_SCALE + 1)), GROUND_SCALE * Math.floor(rnd() * ((PH - GS) / GROUND_SCALE + 1))); }
    { const g = this.add.graphics().setDepth(.41);
      g.fillStyle(0x4d8738); g.fillRect(PX0, PY0, PW, 8); g.fillRect(PX0, PY0, 8, PH); g.fillRect(PX0 + PW - 8, PY0, 8, PH);
      g.fillStyle(0x8a6a4a); g.fillRect(PX0 - 12, PY0 + 6, 12, PH); g.fillRect(PX0 + PW, PY0 + 6, 12, PH);
      g.fillStyle(0x5a4630); g.fillRect(PX0 - 12, PY0 + 6, 3, PH); g.fillRect(PX0 + PW + 9, PY0 + 6, 3, PH);
      // bậc thang đi lên đồi (x 768-832)
      for (let i = 0; i < 6; i++) { const y = 672 + i * 8; g.fillStyle(i % 2 ? 0xb7a47c : 0xd8c79e); g.fillRect(768, y, 64, 8); g.fillStyle(0x8a7850); g.fillRect(768, y + 6, 64, 2); }
      g.fillStyle(0x8a7850); g.fillRect(764, 672, 4, 48); g.fillRect(832, 672, 4, 48); }
    this.add.tileSprite(PX0, PY0 + PH, PW, 56, 'cliff').setOrigin(0).setDepth(.41);
    this.block(PX0, 684, 68, 14); this.block(832, 684, PX0 + PW - 832, 14);     // mép phía bắc (chừa cầu thang)
    this.block(PX0 - 12, 690, 14, PH); this.block(PX0 + PW - 2, 690, 14, PH);   // mép tây / đông
    this.block(PX0, PY0 + PH - 6, PW, 62);                                      // vách đá phía nam
    this.mm.r.push([PX0, PY0, PW, PH + 56, '#8fcf6a'], [768, 672, 64, 48, '#d8c79e']);
    if (this.textures.exists('v_observatory')) { this.gazebo = this.vb('observatory', 900, 930, 36, .7, '#9a8a70'); }   // đài thiên văn (Tiny Village)
    else { this.gazebo = this.add.image(900, 905, 'gazebo').setOrigin(.5, 1).setDepth(905); this.block(850, 880, 12, 14); this.block(938, 880, 12, 14); }
    this.scope = this.add.image(1040, 810, 'telescope').setOrigin(.5, 1).setDepth(810);
    this.block(1028, 796, 24, 14);
    this.add.image(1030, 890, 'bench').setOrigin(.5, 1).setDepth(890);
    { const rnd = this.rng(5), cols = [0xff6f91, 0xffd54a, 0xffffff, 0xb28cff];
      for (let i = 0; i < 26; i++) { const fx = PX0 + 24 + rnd() * (PW - 48), fy = PY0 + 40 + rnd() * (PH - 60); if (fx > 800 && fx < 1000 && fy > 700) continue; this.add.image(fx, fy, 'flower').setTint(cols[i % 4]).setDepth(fy); } }
    place('tree', 745, 770); place('tree', 1085, 745); place('tree', 1085, 905);

    // ============ KHU VƯỜN HOA (chỗ thấp, phía tây-nam) ============
    const GX0 = 56, GY0 = 696, GW = 528, GH = 394;
    const hedge = (x, y, w, h) => { this.add.tileSprite(x, y, w, h, 'hedge').setOrigin(0).setDepth(y + h); this.block(x, y, w, h - 4); this.mm.r.push([x, y, w, h, '#2e7d32']); };
    hedge(GX0, GY0, GW, 28); hedge(GX0, GY0 + GH - 28, GW, 28); hedge(GX0, GY0, 24, GH);
    hedge(GX0 + GW - 24, GY0, 24, 136); hedge(GX0 + GW - 24, 896, 24, GY0 + GH - 896);
    const bed = (x, y, w, h, seed) => {
      this.add.rectangle(x, y, w, h, 0x7a4f2c).setOrigin(0).setStrokeStyle(3, 0x4a3320).setDepth(.5);
      const rnd = this.rng(seed), cols = [0xff6f91, 0xffd54a, 0xffffff, 0xb28cff, 0xff9a3c, 0x6ec6ff];
      for (let i = 0; i < Math.floor(w * h / 260); i++) { const fx = x + 8 + rnd() * (w - 16), fy = y + 10 + rnd() * (h - 16); this.add.image(fx, fy, 'flower').setTint(cols[Math.floor(rnd() * cols.length)]).setDepth(fy); }
      this.mm.r.push([x, y, w, h, '#d86a9a']);
    };
    bed(96, 736, 130, 80, 3); bed(350, 736, 190, 80, 4); bed(96, 930, 130, 90, 5); bed(350, 930, 190, 90, 6);
    place('fountain', 288, 972);
    this.daisy = this.npc('daisy', 206, 872, 'Daisy 🌼');
    this.add.image(150, 914, 'bench').setOrigin(.5, 1).setDepth(914); this.add.image(480, 914, 'bench').setOrigin(.5, 1).setDepth(914);
    this.bfly = [];
    [0xff8fc8, 0xffd54a, 0x8fd3ff, 0xc8a2ff, 0xffffff].forEach((tint, i) => {
      const b = this.add.image(120 + i * 80, 790 + (i % 2) * 150, 'a_bfly').setScale(1.6).setTint(tint).setDepth(1400); this.bfly.push(b);
      this.tweens.add({ targets: b, scaleY: { from: 1.6, to: .7 }, yoyo: true, repeat: -1, duration: 140 });
      const mv = () => this.tweens.add({ targets: b, x: Phaser.Math.Between(GX0 + 40, GX0 + GW - 60), y: Phaser.Math.Between(GY0 + 50, GY0 + GH - 60), duration: Phaser.Math.Between(1800, 3400), ease: 'Sine.InOut', onComplete: mv });
      mv();
    });

    // ============ BỜ ĐÔNG: cối xay gió + đồng cỏ ============
    if (this.textures.exists('v_mill')) { this.vb('mill', 1416, 300, 40, .75, '#e8d7b0'); this.vb('school', 1640, 300, 40, .75, '#d8c9a8'); }   // nhà xay sát sông (bánh xe nước), trường làng ở phía đông   // nhà xay bột + trường làng (Tiny Village)
    else {
      this.add.image(1590, 300, 'windmill').setOrigin(.5, 1).setDepth(300);
      this.block(1556, 268, 68, 32);
      const bl = this.add.image(1590, 196, 'blades').setDepth(301); this.tweens.add({ targets: bl, angle: 360, duration: 9000, repeat: -1 });
      this.mm.r.push([1536, 156, 108, 144, '#e8d7b0']);
    }
    this.pete = this.npc('pete', 1500, 350, 'Miller Pete');
    { const g = this.add.graphics().setDepth(.5);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.fillStyle((i + j) % 2 ? 0xffffff : 0xd33a2c); g.fillRect(1430 + i * 15, 450 + j * 15, 15, 15); } }
    this.add.text(1475, 445, '🧺', { fontSize:'22px' }).setOrigin(.5).setDepth(520);

    // ---- đèn đường: tối đến thì sáng ----
    this.lamps = [];
    [[150, 318], [540, 318], [780, 318], [1010, 318], [1150, 322], [1322, 322], [1660, 322], [236, 900], [344, 900], [545, 850]].forEach(p => {
      this.add.image(p[0], p[1], 'lamp').setOrigin(.5, 1).setDepth(p[1]);
      const glow = this.add.circle(p[0], p[1] - 42, 46, 0xffc860, 0).setDepth(2001).setBlendMode(Phaser.BlendModes.ADD);
      this.lamps.push({ glow });
    });

    // ---- cây: hàng viền + rải ngẫu nhiên ở vùng ngoại ô ----
    for (let x = 30; x < W; x += 66) {
      if (!(x > 80 && x < 360) && !inRiver(x)) place(Math.floor(x / 66) % 4 === 1 ? 'blossom' : 'tree', x, 40);
      if (x > 620 && !inRiver(x)) place('tree', x + 20, H - 36);
    }
    for (let y = 120; y < H - 40; y += 70) { if (!(y > 250 && y < 430)) place('tree', 24, y); if (!(y > 90 && y < 440)) place('tree', W - 24, y); }
    const rt = this.rng(9), nearR = (x, y) => cells.has(Math.floor(x / 64) + ',' + Math.floor(y / 64));
    for (let i = 0, n = 0; n < 45 && i < 500; i++) {
      const x = 60 + rt() * (W - 120), y = 80 + rt() * (H - 160);
      if (nearR(x, y) || !this.clearOfRoad(cells, x, y) || inRiver(x) || (x < 1150 && y < 650) || (x < 620 && y > 660) || (x > 670 && x < 1150 && y > 650 && y < 1020)
        || (x > 1330 && x < 1740 && y > 500 && y < 1050) || (x > 1320 && x < 1740 && y < 420)) continue;
      place('tree', x, y); n++;
    }
    this.solids.refresh();
    this.physics.add.collider(this.player, this.solids);

    const near = (x, y) => cells.has(Math.floor(x / 64) + ',' + Math.floor(y / 64));
    const inside = (x, y, r) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
    const blocks = [[90, 10, 350, 330], [380, 40, 780, 300], [760, 50, 1010, 300], [330, 370, 600, 630], [630, 380, 775, 520], [820, 410, 1085, 600], [1320, 40, 1740, 420]];
    this.scatter(70, 33, (x, y) => !near(x, y) && !near(x + 24, y) && !near(x - 24, y) && !near(x, y - 20) && !inRiver(x) && y < 1070
      && !(x < 600 && y > 660) && !(x > 660 && x < 1150 && y > 640 && y < 1020) && !blocks.some(r => inside(x, y, r)));

    // ---- biển tên + nhân vật ----
    const sign = (x, y, t) => this.add.text(x, y, t, { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    sign(575, 304, '🏠 Town Homes'); sign(466, 624, '🍞 Bakery'); sign(880, 304, '🛋️ Decor Shop'); sign(220, 322, '🌱 Plant Workshop'); sign(950, 596, '🏛️ Đình làng'); sign(60, 292, '← Nông trại');
    sign(1236, 268, '🌉 Cầu Sunny'); sign(800, 660, '⛰️ Đồi Cao ↓'); sign(320, 680, '🌼 Khu vườn Hoa'); sign(1416, 290, '🌾 Nhà xay bột'); sign(1640, 290, '🏫 Trường làng'); sign(1540, 530, '🐄 Đồng cỏ Bờ Đông');
    this.chef = this.npc('chef', 630, 606, 'Chef Bo');
    this.mia = this.npc('mia', 962, 296, 'Mia');
    this.sam = this.npc('ben', 440, 306, 'Sam 🎒'); this.npc('rose', 690, 308);
    const arrow = this.add.text(18, 332, '➜', { fontSize:'26px', color:'#fff', stroke:'#2a1d10', strokeThickness:4 }).setOrigin(.5).setFlipX(true).setDepth(1500);
    this.tweens.add({ targets: arrow, x: 30, yoyo: true, repeat: -1, duration: 500 });

    // ---- vật nuôi ----
    this.addAnimal('piglet', 160, 430, [100, 360, 170, 140]);
    this.addAnimal('calf', 1450, 700, [1340, 520, 380, 500]); this.addAnimal('bull', 1620, 860, [1340, 520, 380, 500]);
    this.addAnimal('sheep', 1400, 900, [1340, 520, 380, 500]); this.addAnimal('sheep', 1560, 640, [1340, 520, 380, 500]); this.addAnimal('lamb', 1660, 760, [1340, 520, 380, 500]);

    // bụi chuối miền Tây: dọc bờ sông, cạnh nhà, sân sau (không đè đường / công trình)
    this.bananas(10, 77, (x, y) => (x < 1120 || x > 1340) && !(x < 160 && y > 280 && y < 440), cells);

    // vùng bấm E: từ lưng chừng công trình xuống ~60px phía trước cửa
    const zn = im => { const r = im.getBounds(); return new Phaser.Geom.Rectangle(r.x - 24, r.bottom - 90, r.width + 48, 150); };
    this.zones = { shop: zn(this.shopB), homes: zn(this.homesB), decor: zn(this.decorB), food: zn(this.foodB), well: zn(this.wellB), dinh: zn(this.dinhB) };
    hud();
    this.time.delayedCall(450, () => toast('Welcome to Sunny Town! 🏘️ — đi sang phải để qua cầu, đi xuống để tới khu vườn và đồi cao'));
  }

  update(time, delta) {
    this.water.tilePositionY += delta * .012;
    const h = clk / 60, dim = dark(h) > .12 || wxNow() === 'rain';
    this.lamps.forEach((l, i) => l.glow.setAlpha(dim ? .3 + Math.sin(time / 300 + i) * .04 : 0));
    const fly = h >= 7 && h < 18 && wxNow() !== 'rain'; this.bfly.forEach(b => b.setVisible(fly));
    const pb = this.player.body;                                                  // lội nước: gợn sóng quanh chân
    // Town không có tile-grid `rows` (biến này chỉ thuộc bản đồ Tràm Chim).
    // Dùng vùng nước/vùng cầu đã khai báo trong Base để tránh truy cập undefined
    // khi người chơi di chuyển trong thị trấn.
    if (pb && pb.speed > 20 && this.isWet(this.player.x, this.player.y) && time > (this.wadeT || 0)) {
      this.wadeT = time + 260;
      if (this.textures.exists('tc_ripple1')) {
        const r = this.add.image(this.player.x, this.player.y + 22, 'tc_ripple1').setDepth(.56).setAlpha(.9).setScale(.5);
        this.tweens.add({ targets: r, scale: 1.7, alpha: 0, duration: 950, ease: 'Sine.Out', onComplete: () => r.destroy() });
      }
    }
    if (this.guide) this.guide.bub.setAlpha(S.tcTalk === S.day ? 0 : 1);
    super.update(time, delta);
  }

  edge() { if (this.player.x < 22) this.go('Farm'); }

  look() {
    const px = this.player.x, py = this.player.y, D = Phaser.Math.Distance.Between;
    if (this.sam && D(px, py, this.sam.x, this.sam.y) < 70) return { t:'sam' };
    if (D(px, py, this.daisy.x, this.daisy.y) < 75) return { t:'daisy' };
    if (D(px, py, this.pete.x, this.pete.y) < 75) return { t:'pete' };
    if (D(px, py, this.scope.x, this.scope.y - 10) < 80) return { t:'scope' };
    if (this.zones.shop.contains(px, py)) return { t:'shop' };
    if (this.zones.dinh.contains(px, py)) return { t:'dinh' };
    if (this.zones.homes.contains(px, py)) return { t:'homes' };
    if (D(px, py, this.mia.x, this.mia.y) < 70) return { t:'mia' };
    if (this.zones.decor.contains(px, py)) return { t:'decor' };
    if (D(px, py, this.chef.x, this.chef.y) < 70) return { t:'chef' };
    if (this.zones.food.contains(px, py)) return { t:'food' };
    if (!(py > 300 && py < 400) && this.riverZone.some(r => px > r[0] && px < r[1])) return { t:'river' };
    return null;
  }

  label(c) {
    if (!c) return 'WASD / phím mũi tên: đi · E hoặc Space: hành động · trái: nông trại · phải: qua cầu · xuống: vườn hoa & đồi cao';
    if (c.t === 'sam') return 'E: nói chuyện với Sam 🎒 (sinh viên trao đổi)';
    if (c.t === 'mia') return 'E: nói chuyện với Mia 🧺 — chợ ven sông & Decor Shop';
    if (c.t === 'chef') return 'E: nói chuyện với Chef Bo 🍲 — bếp & order';
    if (c.t === 'shop') return 'E: bước vào Plant Workshop 🌱 — mua hạt giống, cây giống';
    if (c.t === 'dinh') return 'E: bước vào Đình làng 🏛️ — gặp thầy Đình trưởng, nhận lời chúc mỗi ngày';
    if (c.t === 'homes') return 'E: gõ cửa nhà dân 🏠 (mỗi ngày nghe 1 câu mới, +EXP)';
    if (c.t === 'decor') return 'E: vào Decor Shop — mua đồ trang trí nhà 🛋️';
    if (c.t === 'daisy') return 'E: nói chuyện với Daisy 🌼 (mỗi ngày học tên 1 loài hoa)';
    if (c.t === 'pete') return 'E: nói chuyện với bác Pete ở nhà xay bột 🌾 (mỗi ngày 1 câu mới)';
    if (c.t === 'scope') return 'E: nhìn kính viễn vọng 🔭 — xem dự báo thời tiết ngày mai';
    if (c.t === 'river') return S.rod ? `E: thả câu ở sông 🎣 (⚡${COST_FISH})` : 'Cần có cần câu — hãy hỏi thuyền trưởng Hải ở Hồ Trăng ⚓';
    return 'E: mua đồ ăn 🍞 để hồi ⚡ stamina';
  }

  doAct(c) {
    if (c.t === 'sam') EF.Story.npcMenu('sam', () => this.samChat(), 'Sam · Exchange Student');
    else if (c.t === 'mia') { if (!turnIn('Town:mia')) EF.Story.npcMenu('mia', () => this.decorShop(), 'Mia · Market Keeper'); }
    else if (c.t === 'chef') { if (!turnIn('Town:food')) EF.Story.npcMenu('chef', () => this.food(), 'Chef Bo'); }
    else if (c.t === 'dinh') this.go('Guild');
    else if (c.t === 'shop') this.go('Workshop');
    else if (c.t === 'homes') EF.Story.npcMenu('homes', () => this.homes(), 'Town Homes · Archive'); else if (c.t === 'decor') this.decorShop();
    else if (c.t === 'daisy') EF.Story.npcMenu('daisy', () => this.daisyTalk(), 'Daisy 🌸'); else if (c.t === 'pete') { if (!turnIn('Town:pete')) EF.Story.npcMenu('pete', () => this.peteTalk(), 'Pete · English Corner'); } else if (c.t === 'scope') this.scopeLook();
    else if (c.t === 'river') fishing(); else this.food();
  }

  samChat() {
    snd('chat'); const L = [['Hi! I am Sam. I am studying here this summer.', 'Chào! Mình là Sam. Mình học ở đây mùa hè này.'], ['The river looks beautiful in the evening.', 'Dòng sông buổi chiều thật đẹp.'], ['Could you teach me one new word today?', 'Hôm nay bạn dạy mình một từ mới được không?']], p = L[S.day % L.length];
    modal('Sam 🎒', `<b>“${p[0]}”</b><br>${p[1]}`, [{ label:'Nice to meet you! 👋', fn:closeModal }]);
  }

  daisyTalk() {
    snd('chat');
    const FL = [['Rose', 'hoa hồng', 'A red rose smells sweet.', 'Một đóa hồng đỏ thơm ngát.'], ['Lily', 'hoa loa kèn', 'The white lily is tall and graceful.', 'Hoa loa kèn trắng cao và thanh nhã.'],
      ['Tulip', 'hoa tulip', 'Tulips bloom in spring.', 'Hoa tulip nở vào mùa xuân.'], ['Daisy', 'hoa cúc', 'A daisy has white petals and a yellow centre.', 'Hoa cúc có cánh trắng và nhụy vàng.'],
      ['Sunflower', 'hoa hướng dương', 'Sunflowers always face the sun.', 'Hoa hướng dương luôn hướng về mặt trời.'], ['Orchid', 'hoa lan', 'This orchid is very rare.', 'Đóa lan này rất hiếm.'],
      ['Lotus', 'hoa sen', 'The lotus grows in a quiet pond.', 'Hoa sen mọc trong ao yên tĩnh.'], ['Jasmine', 'hoa nhài', 'Jasmine tea has a lovely smell.', 'Trà hoa nhài có mùi rất dễ chịu.']];
    const f = FL[(S.day - 1) % FL.length];
    if (S.daisyDay === S.day) return modal('Daisy 🌼', '<b>“The flowers are happy today!”</b><br>(Hôm nay hoa vui lắm!) Mai ghé lại, mình sẽ dạy bạn tên một loài hoa mới.', [{ label:'Đóng', fn:closeModal }]);
    S.daisyDay = S.day; save();
    const seed = Math.random() < .5 ? rewardSeed() : null;
    modal('Daisy 🌼', `<b>“${f[0]}”</b> = ${f[1]}<div class="sent">${f[2]}</div>${f[3]}<br>🎓 +5 EXP${seed ? ' · 🌱 +1 ' + sico(seed, 20) + ' ' + crop(seed).en : ''}`, [{ label:'Thank you! 🌸', fn:closeModal }]);
    gainExp(5);
  }

  peteTalk() {
    snd('chat');
    if (S.peteDay === S.day) return modal('Miller Pete 🌬️', '<b>“The wind is calm today.”</b><br>(Hôm nay gió lặng.) Mai bác sẽ kể cháu nghe một câu mới.', [{ label:'Đóng', fn:closeModal }]);
    const p = PHRASES[(S.day * 5) % PHRASES.length]; S.peteDay = S.day; save();
    modal('Miller Pete 🌬️', `<b>“${p.en}”</b><br>${p.vi}<br><small>💡 ${p.tip}</small><br>🎓 +5 EXP`, [{ label:'Thank you! 👍', fn:closeModal }]);
    gainExp(5);
  }

  scopeLook() {
    snd('select');
    const n = S.nextWx || { k:'sun' };
    const T = { sun:['It will be sunny tomorrow.', 'Ngày mai trời sẽ nắng.'], cloud:['It will be cloudy tomorrow.', 'Ngày mai trời nhiều mây.'], rain:['It will rain tomorrow. Take an umbrella!', 'Ngày mai trời sẽ mưa. Nhớ mang ô!'] }[n.k];
    const first = S.scopeDay !== S.day; S.scopeDay = S.day; save();
    modal('Kính viễn vọng 🔭', `<div class="big">${n.k === 'rain' ? '🌧️' : n.k === 'cloud' ? '☁️' : '☀️'}</div><b>“${T[0]}”</b><br>${T[1]}<br><small>${WX_NAME[n.k]}${n.k === 'rain' ? ` · mưa khoảng ${n.a}h–${n.b}h (cây sẽ được tưới tự nhiên)` : ''}</small><br>${first ? '🎓 +3 EXP' : '<small>Hôm nay bạn đã xem rồi.</small>'}`, [{ label:'OK 👍', fn:closeModal }]);
    if (first) gainExp(3);
  }

  shop(tab = 'buy', keep = false) {
    this.qty = this.qty || 1;
    if (!keep) this.shopSay = null;
    const old = $('#mText .sh-list'), st = old ? old.scrollTop : 0;
    const items = CROPS.map(c => {
      const lock = S.lvl < REQ_LVL(c), pr = SEED_PRICE(c) * this.qty;
      return { icon:sico(c.id, 32), name:c.en, vi:c.vi, price:pr, lock, lvl:REQ_LVL(c), own:seedCount(c.id), off: lock || S.coins < pr,
        fn:() => { S.coins -= pr; addSeed(c.id, this.qty); S.sel = c.id; snd('buy'); hud(); save(); toast(`Đã mua ${this.qty} hạt ${c.en} 🌱`);
          this.shopSay = ['Thank you! Anything else?', 'Cảm ơn bạn! Cần gì nữa không?']; this.shop('buy', true); } };
    });
    const inv = CROPS.filter(c => seedCount(c.id) > 0).map(c => ({ icon:sico(c.id, 28), n:seedCount(c.id), sel:S.sel === c.id, tip:`${c.en} (${c.vi})`,
      fn:() => { S.sel = c.id; hud(); save(); this.shop('buy', true); } }));
    const o = { npc:'lily', say:this.shopSay || ['Welcome to my plant workshop!', 'Chào mừng đến xưởng cây của mình!'], coins:S.coins, lvl:S.lvl, qty:this.qty, items, inv,
      setQty:q => { this.qty = q; this.shop('buy', true); } };
    modal('Lily · Plant Workshop', EF.ShopUI.html(o), [{ label:'Đóng', fn:closeModal }], keep, '-');
    $('.card').classList.add('shop');
    EF.ShopUI.bind($('#mText'), o);
    const l2 = $('#mText .sh-list'); if (l2) l2.scrollTop = st;
  }

  food() {
    const btns = FOOD.map(f => ({
      label: `${f.e} ${f.en} (${f.vi}) — ${f.cost} 🪙 · +${f.st} ⚡`,
      off: S.coins < f.cost || S.stamina >= maxSt(),
      fn: () => { S.coins -= f.cost; S.stamina = Math.min(maxSt(), S.stamina + f.st); snd('eat'); hud(); save(); toast(`Yummy! ${f.e} +${f.st} ⚡`); this.food(); }
    }));
    btns.push({ label:'Đóng', fn:closeModal });
    modal('Chef Bo · Food Stall', '<b>“What would you like to eat?”</b><br>(Bạn muốn ăn gì nào?)<br>' +
      `<small>⚡ ${S.stamina}/${maxSt()} · 🪙 ${S.coins}${S.stamina >= maxSt() ? ' — bạn đang no, không cần ăn thêm.' : ''}</small>`, btns);
  }

  decorShop(tab) {
    if (!tab) {
      const n = Object.keys(S.placed).length;
      return modal('Mia · Decor Shop', `<b>“Hi! Let's make your home beautiful.”</b><br>(Chào bạn! Cùng làm ngôi nhà thật xinh nhé.)<br><small>🪙 ${S.coins} · Về nhà để bày đồ vào các ô trống. Nhà có từ 3 món trở lên sẽ thêm EXP mỗi lần ngủ (đang bày ${n} món).</small>`, [
        { label:'🖼️ Treo tường (Wall)', fn:() => this.decorShop('wall') },
        { label:'🪑 Đặt sàn (Floor)', fn:() => this.decorShop('floor') },
        { label:'Đóng', fn:closeModal }]);
    }
    const btns = DECOR.filter(d => d.kind === tab).map(d => ({
      label: `${d.e} ${d.en} (${d.vi}) — ${d.cost} 🪙${S.own[d.id] ? ' · có ' + S.own[d.id] : ''}`, off: S.coins < d.cost,
      fn: () => { S.coins -= d.cost; S.own[d.id] = (S.own[d.id] || 0) + 1; snd('buy'); hud(); save(); toast(`Đã mua ${d.en} ${d.e}`); this.decorShop(tab); }
    }));
    btns.push({ label:'⬅ Quay lại', fn:() => this.decorShop() });
    modal(tab === 'wall' ? 'Đồ treo tường' : 'Đồ đặt sàn', `<b>“What would you like?”</b> <small>🪙 ${S.coins}</small>`, btns);
  }

  dinh() {
    const W = [
      ['A journey of a thousand miles begins with a single step.', 'Hành trình ngàn dặm bắt đầu từ một bước chân.'],
      ['Practice makes perfect.', 'Có công mài sắt có ngày nên kim.'],
      ['Where there is a will, there is a way.', 'Có chí thì nên.'],
      ['Actions speak louder than words.', 'Hành động có sức nặng hơn lời nói.'],
      ['A friend in need is a friend indeed.', 'Bạn bè thật sự là người giúp ta lúc khó khăn.'],
      ['Every cloud has a silver lining.', 'Trong cái rủi có cái may.'],
      ['Rome was not built in a day.', 'Việc lớn cần thời gian, đừng nóng vội.'],
      ['Better late than never.', 'Muộn còn hơn không.']
    ];
    const w = W[(S.day - 1) % W.length];
    if (S.dinhDay === S.day) {
      return modal('Đình làng 🏛️', '<b>“Peace and good harvest!”</b> (Bình an và mùa màng bội thu!)<br>Hôm nay bạn đã thắp hương rồi. Mai quay lại nhận lời chúc mới nhé.', [{ label:'Đóng', fn:closeModal }]);
    }
    S.dinhDay = S.day; S.stamina = Math.min(maxSt(), S.stamina + 10); save(); snd('chat');
    modal('Đình làng 🏛️', `<b>“${w[0]}”</b><br>${w[1]}<br>🎓 +10 EXP · ⚡ +10 stamina`, [{ label:'Thank you! 🙏', fn:closeModal }]);
    gainExp(10);
  }

  homes() {
    if (S.phraseDay === S.day) {
      return modal('Nhà dân 🏠', '<b>“See you tomorrow!”</b> (Hẹn mai gặp lại!)<br>Hôm nay bạn đã nghe câu mới rồi. Ngủ một giấc ở nhà để sang ngày mới nhé.', [{ label:'Đóng', fn:closeModal }]);
    }
    const i = (S.day - 1) % PHRASES.length, p = PHRASES[i], who = VILLAGERS[(S.day - 1) % VILLAGERS.length];
    S.phraseDay = S.day; save(); snd('chat');
    modal(who + ' 🏠', `<b>“${p.en}”</b><br>${p.vi}<br><small>💡 ${p.tip}</small><br>🎓 +5 EXP`, [{ label:'Thank you! 👍', fn:closeModal }]);
    gainExp(5);
  }
}


// ====== CẢNH: TRONG PLANT WORKSHOP (phòng 224x176 vẽ sẵn bằng tools/pack_plants.py, phóng 3x như nhà chính) ======
class Workshop extends Base {
  constructor() { super('Workshop'); }

  create() {
    const K = 3, W = 224 * K, H = 176 * K;
    this.boot(W, H, 112 * K, 142 * K);
    this.player.setScale(HOME_HERO); this.shadow.setScale(HOME_HERO);
    this.add.rectangle(0, 0, W, H, 0x2f2929).setOrigin(0).setDepth(0);
    this.add.image(0, 0, 'b_shoproom').setOrigin(0).setScale(K).setDepth(.05);
    this.add.text(112 * K, 168 * K, '⬇ Ra ngoài', { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    [[0, 0, 224, 50], [0, 0, 5, 176], [219, 0, 5, 176], [0, 172, 96, 4], [128, 172, 96, 4], [4, 16, 80, 58], [142, 16, 82, 58], [56, 90, 112, 20]]
      .forEach(r => this.block(r[0] * K, r[1] * K, r[2] * K, r[3] * K));   // tường · mép phòng · 2 cụm kệ · quầy
    this.lily = this.npc('lily', 112 * K, 82 * K, 'Lily', NPC_SC * HOME_HERO);
    hud();
  }

  edge() {
    this.night.setAlpha(this.night.alpha * .25);
    if (this.player.y > this.H - 36 && this.player.x > 96 * 3 && this.player.x < 128 * 3) this.go('Town');
  }

  look() { const p = this.player; return p.y < 128 * 3 && p.x > 50 * 3 && p.x < 174 * 3 ? { t:'shop' } : null; }
  label(c) { return c ? 'E: nói chuyện với Lily — mua hạt giống, cây giống 🌱' : 'WASD / phím mũi tên: đi · lại gần quầy để gặp Lily · đi xuống cửa để ra ngoài'; }
  doAct() { if (!turnIn('Town:shop')) EF.Story.npcMenu('lily', () => this.shop(), 'Lily · Plant Workshop'); }
}
Workshop.prototype.shop = Town.prototype.shop;

// ====== CẢNH: TRONG ĐÌNH LÀNG (phòng 336x224 vẽ bằng tools/pack_guild.py: bàn thờ, hoành phi, câu đối, cột sơn son, chiếu + mâm trà, trống đình; phóng 3x như nhà chính) ======
class Guild extends Base {
  constructor() { super('Guild'); }

  create() {
    const K = 3, W = 336 * K, H = 224 * K;
    this.boot(W, H, 168 * K, 176 * K);
    this.player.setScale(HOME_HERO); this.shadow.setScale(HOME_HERO);
    this.add.rectangle(0, 0, W, H, 0x2f2929).setOrigin(0).setDepth(0);
    this.add.image(0, 0, 'guildroom').setOrigin(0).setScale(K).setDepth(.05);
    this.add.text(168 * K, 187 * K, '⬇ Ra ngoài', { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    // vật cản (px phòng đã phóng 3x): tường · chái · bàn thờ · 2 cột · bảng tin · tủ sổ · trống + chiêng · lọ hoa · cụ Đình trưởng + mâm trà
    [[0, 0, 1008, 236], [396, 225, 204, 60], [0, 236, 192, 80], [804, 236, 210, 80], [0, 236, 54, 440], [954, 236, 60, 440],
     [0, 471, 198, 210], [804, 471, 204, 210], [0, 573, 426, 100], [580, 573, 428, 100],
     [264, 256, 36, 26], [696, 256, 36, 26], [66, 300, 114, 36], [816, 300, 126, 36], [846, 430, 36, 42],
     [60, 360, 180, 100], [204, 510, 48, 42], [750, 510, 48, 42], [440, 282, 126, 160]].forEach(r => this.block(r[0], r[1], r[2], r[3]));
    this.talkZone = new Phaser.Geom.Rectangle(300, 235, 400, 300);
    // chữ hoành phi + khói hương + lửa nến (hiệu ứng nhẹ)
    const G = GLD || {}, pl = G.plaque || [166, 41], bu = G.burner || [166, 46];
    this.add.text(pl[0] * K, pl[1] * K, 'ĐÌNH LÀNG', { fontFamily:'VT323, serif', fontSize:'34px', color:'#f8dc78', stroke:'#4a0f0a', strokeThickness:4 }).setOrigin(.5).setDepth(.2);
    this.time.addEvent({ delay: 520, loop: true, callback: () => {
      const p = this.add.circle(bu[0] * K + Phaser.Math.Between(-5, 5), bu[1] * K, Phaser.Math.Between(3, 6), 0xe8e4dc, .5).setDepth(.3);
      this.tweens.add({ targets: p, y: p.y - 70, x: p.x + Phaser.Math.Between(-14, 14), alpha: 0, scale: 2.2, duration: 2600, onComplete: () => p.destroy() }); } });
    (G.candles || []).forEach((c, i) => { const f = this.add.circle(c[0] * K, c[1] * K, 5, 0xffc24a, .5).setDepth(.3).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: f, alpha: { from: .25, to: .7 }, scale: { from: .8, to: 1.35 }, yoyo: true, repeat: -1, duration: 380 + i * 120 }); });
    hud();
  }

  edge() {
    this.night.setAlpha(this.night.alpha * .25);
    if (this.player.y > this.H - 100 && this.player.x > 430 && this.player.x < 580) this.go('Town');
  }

  look() { return this.talkZone.contains(this.player.x, this.player.y) ? { t:'master' } : null; }
  label(c) { return c ? 'E: chào cụ Đình trưởng 📜 — thắp hương nhận lời chúc mỗi ngày, nhận / nộp nhiệm vụ' : 'WASD / phím mũi tên: đi · lại gần bàn thờ, hỏi chuyện cụ Đình trưởng · đi xuống cửa để ra ngoài'; }
  doAct() { if (!turnIn('Town:dinh')) EF.Story.npcMenu('dinh', () => this.dinh(), 'Cụ Đình trưởng · Đình làng'); }
}
Guild.prototype.dinh = Town.prototype.dinh;

// ====== CẢNH 4: RỪNG SƯƠNG (phía bắc nông trại) ======
const FORAGE = ['mushroom', 'cabbage', 'tea', 'chili', 'cauliflower'];   // hiện ở dạng quả/củ (icon), không phải cây
const FSPOTS = [[150, 130], [470, 150], [830, 100], [1110, 210], [990, 430], [250, 530], [1150, 630], [820, 600]];
class Forest extends Base {
  constructor() { super('Forest'); }

  create() {
    const W = 1280, H = 800;
    const back = this.from === 'TramChim'; this.boot(W, H, back ? 736 : 640, back ? 70 : 735);
    const cells = new Set(), road = (x0, y0, x1, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) cells.add(x + ',' + y); };
    road(9, 8, 10, 12); road(4, 8, 10, 8); road(4, 3, 5, 8); road(3, 2, 6, 3); road(11, 0, 11, 8);   // nhánh cuối đi lên Tràm Chim
    this.paintGround(cells);
    this.add.rectangle(0, 0, W, H, 0x0b3d1a, .17).setOrigin(0).setDepth(1990);
    if (S.forageDay !== S.day) { S.forageDay = S.day; S.foraged = []; save(); }
    const near = (x, y, r = 40) => cells.has(Math.floor(x / 64) + ',' + Math.floor(y / 64)) || cells.has(Math.floor((x + r) / 64) + ',' + Math.floor(y / 64)) || cells.has(Math.floor((x - r) / 64) + ',' + Math.floor(y / 64));
    const rnd = this.rng(11);
    for (let i = 0, n = 0; n < 95 && i < 600; i++) {
      const x = 30 + rnd() * (W - 60), y = 50 + rnd() * (H - 80);
      if (near(x, y) || !this.clearOfRoad(cells, x, y) || (x > 420 && x < 670 && y < 270) || (x > 680 && x < 790 && y < 130) || FSPOTS.some(p => Math.hypot(p[0] - x, p[1] - y) < 56)) continue;
      const t = this.solids.create(x, y, Math.random() < .5 ? 'pine' : 'tree'); t.setDepth(y + 28); n++;
    }
    this.solids.refresh();
    this.physics.add.collider(this.player, this.solids);
    this.spots = FSPOTS.map((p, i) => {
      const id = FORAGE[(i + S.day) % FORAGE.length];
      const img = this.add.image(p[0], p[1], 'ic_' + id).setScale(.5).setDepth(p[1]).setVisible(!S.foraged.includes(i));
      this.tweens.add({ targets: img, y: p[1] - 4, yoyo: true, repeat: -1, duration: 900 + i * 60 });
      return { x: p[0], y: p[1], id, img };
    });
    this.vb('wizard', 540, 244, 34, .7, '#6a4a8a');   // chòi phù thủy của cụ Moss (Tiny Village)
    this.moss = this.npc('moss', 330, 205, 'Elder Moss 🧙');
    for (let i = 0; i < 3; i++) this.addAnimal(i === 1 ? 'piglet' : 'rooster', 300 + i * 220, 400 + i * 40, [80, 250, 1100, 450]);
    this.add.text(640, 770, '↓ Nông trại', { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    this.add.text(330, 150, '🌲 Rừng Sương', { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    this.add.text(736, 34, '🦢 Tràm Chim ↑', { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    this.mm.exits.push([520, H - 8, 240, 8], [704, 0, 64, 8]);
    this.mm.spots = this.spots;
    hud();
    this.time.delayedCall(450, () => toast('Mist Forest 🌲 — nhặt nấm, quả mọng, thảo dược!'));
  }

  edge() {
    const p = this.player;
    if (p.y > this.H - 14 && p.x > 520 && p.x < 760) this.go('Farm');
    else if (p.y < 14 && p.x > 690 && p.x < 780) {
      this.go('TramChim');
    }
  }

  look() {
    const px = this.player.x, py = this.player.y;
    if (Phaser.Math.Distance.Between(px, py, this.moss.x, this.moss.y) < 80) return { t:'moss' };
    let best = null, d = 54;
    this.spots.forEach((s, i) => { if (S.foraged.includes(i)) return; const dd = Phaser.Math.Distance.Between(px, py, s.x, s.y); if (dd < d) { d = dd; best = { t:'forage', i }; } });
    return best;
  }

  label(c) {
    if (!c) return 'WASD / phím mũi tên: đi · E hoặc Space: nhặt đồ trong rừng · đi xuống: về nông trại';
    if (c.t === 'moss') return 'E: nói chuyện với cụ Moss 🧙';
    const cc = crop(this.spots[c.i].id);
    return `E: nhặt ${cc.en} (${cc.vi}) 🌿 (⚡1)`;
  }

  doAct(c) {
    if (c.t === 'moss') return this.talkMoss();
    const s = this.spots[c.i];
    if (!can(1)) return;
    use(2); S.foraged.push(c.i); s.img.setVisible(false);
    const cc = crop(s.id); S.inv.crops[cc.id] = (S.inv.crops[cc.id] || 0) + 1; S.story.cnt.forage++; EF.Quest.emit('forage', { id:cc.id });
    let extra = ''; if (Math.random() < .25) { const sid = rewardSeed(); extra = ' + hạt ' + crop(sid).en; }
    snd('harvest'); EF_ANIM.act(this, '✋'); toast(`+1 ${cc.en} (${cc.vi})${extra}`); gainExp(2); save();
  }

  talkMoss() {
    if (turnIn('Forest:moss')) return;
    return EF.Story.npcMenu('moss', () => this.mossChat(), 'Cụ Mộc · Elder Moss');
  }
  mossChat() {
    snd('chat');
    if (S.mossDay === S.day) return modal('Elder Moss 🧙', '<b>“The forest is quiet today.”</b><br>(Hôm nay rừng yên ắng.) Mai cụ sẽ kể bạn nghe một câu mới.', [{ label:'Đóng', fn:closeModal }]);
    const p = PHRASES[(S.day * 3) % PHRASES.length]; S.mossDay = S.day; save();
    modal('Elder Moss 🧙', `<b>“${p.en}”</b><br>${p.vi}<br><small>💡 ${p.tip}</small><br>🎓 +5 EXP`, [{ label:'Thank you! 🙏', fn:closeModal }]);
    gainExp(5);
  }
}

// ===== TRÀM CHIM: bản đồ thiết kế sẵn (tools/gen_tramchim_map.js) + nền vẽ bằng pxl, nhìn 3/4 =====
// Ký tự ô: ~ nước sâu (chặn) · - nông · o nông có sen · m/r bùn · d bùn khô · g cỏ · s cỏ năn · w rừng tràm · p lối đất · = ván gỗ
const TCW = 50, TCH = 40;

// ====== CẢNH 6: VƯỜN QUỐC GIA TRÀM CHIM (phía bắc Rừng Sương; mở khi đạt TC_NEED) ======
const WET = [
  { en:'Wetland', vi:'Vùng đất ngập nước', tip:'A wetland is land covered by shallow water for much of the year.' },
  { en:'Melaleuca trees grow in flooded soil.', vi:'Cây tràm mọc được trên đất ngập nước.', tip:'melaleuca = cây tràm' },
  { en:'The sarus crane is the tallest flying bird in the world.', vi:'Sếu đầu đỏ là loài chim bay cao nhất thế giới.', tip:'tallest = cao nhất' },
  { en:'A floodplain is flat land that floods in the rainy season.', vi:'Đồng bằng ngập lũ là vùng đất bằng bị ngập vào mùa mưa.', tip:'flood = lũ / ngập' },
  { en:'Sedge looks like grass, but it grows in wet places.', vi:'Cỏ năn trông như cỏ nhưng mọc ở nơi ẩm ướt.', tip:'sedge = cỏ năn · reed = cây sậy' },
  { en:'Water lilies float on still water.', vi:'Hoa súng nổi trên mặt nước tĩnh.', tip:'float = nổi · still = yên tĩnh' }
];
// ===== Chú Tư kể chuyện Tràm Chim: mỗi trang có lời kể (VI) + một câu tiếng Anh để học =====
// Mốc lịch sử/số liệu theo Ban quản lý VQG Tràm Chim, VietnamPlus, VnExpress, SGGP (đối chiếu 10/2026)
const TC_TOUR = [
  { id:'history', icon:'📜', title:'Lịch sử Tràm Chim', pages:[
    { vi:'Ngày xưa, nơi này là một phần của <b>Đồng Tháp Mười</b> — vùng đất trũng mênh mông, mùa lũ nước ngập trắng đồng, đầy cỏ năn, rừng tràm và chim muông. Cái tên “Tràm Chim” nghe là hiểu liền: rừng tràm và những đàn chim!', en:'Tram Chim is a small piece of the old Đồng Tháp Mười.', envi:'Tràm Chim là một mảnh nhỏ của Đồng Tháp Mười xưa.', tip:'piece = mảnh · old = xưa, cũ' },
    { vi:'Năm <b>1985</b>, tỉnh Đồng Tháp lập Nông Lâm Ngư trường Tràm Chim — lúc đầu để trồng tràm, khai thác thủy sản, và giữ lại một phần hình ảnh Đồng Tháp Mười xưa. Năm <b>1986</b>, loài sếu đầu đỏ được tái phát hiện ở đây.', en:'In 1985, people planted melaleuca trees here.', envi:'Năm 1985, người ta trồng cây tràm ở đây.', tip:'melaleuca = cây tràm · plant = trồng' },
    { vi:'Năm <b>1991</b>, nơi này trở thành Khu bảo tồn thiên nhiên cấp tỉnh. Mục tiêu lớn nhất: bảo vệ loài sếu đầu đỏ.', en:'A nature reserve protects wild animals and plants.', envi:'Khu bảo tồn thiên nhiên bảo vệ động vật và thực vật hoang dã.', tip:'reserve = khu bảo tồn · protect = bảo vệ' },
    { vi:'Ngày <b>29/12/1998</b>, Thủ tướng ký Quyết định 253/1998/QĐ-TTg: Tràm Chim chính thức trở thành <b>Vườn quốc gia</b>.', en:'In 1998, Tram Chim became a national park.', envi:'Năm 1998, Tràm Chim trở thành vườn quốc gia.', tip:'national park = vườn quốc gia · became = đã trở thành' },
    { vi:'Ngày <b>22/5/2012</b>, Tràm Chim được công nhận là khu <b>Ramsar thứ 2.000</b> của thế giới — thứ tư của Việt Nam và là khu Ramsar đầu tiên của miền Tây. “Ramsar” là danh hiệu cho những vùng đất ngập nước quan trọng toàn cầu.', en:'A Ramsar site is a wetland of international importance.', envi:'Khu Ramsar là vùng đất ngập nước có tầm quan trọng quốc tế.', tip:'wetland = đất ngập nước · international = quốc tế' }
  ] },
  { id:'crane', icon:'🦩', title:'Sếu đầu đỏ', pages:[
    { vi:'Sếu đầu đỏ (<i>Grus antigone</i>) là loài lớn nhất trong họ Hạc, và là loài cao nhất trong các loài chim biết bay. Đầu và cổ có mảng da đỏ rực nên mới có tên như vậy.', en:'The sarus crane is the tallest flying bird in the world.', envi:'Sếu đầu đỏ là loài chim biết bay cao nhất thế giới.', tip:'sarus crane = sếu đầu đỏ · tallest = cao nhất' },
    { vi:'Sếu về Tràm Chim vào <b>mùa khô</b>, khoảng từ tháng 12 đến tháng 4 năm sau, để kiếm ăn trên đồng cỏ năn. Các tháng 2–5 là lúc dễ ngắm sếu nhất.', en:'The cranes come here in the dry season.', envi:'Sếu về đây vào mùa khô.', tip:'dry season = mùa khô · rainy season = mùa mưa' },
    { vi:'Năm 1998, có tới <b>1.052</b> con sếu về Tràm Chim. Đến năm 2017 chỉ còn <b>9</b> con; năm 2018 và 2019 mỗi năm 11 con. Năm 2020, lần đầu tiên không có con sếu nào về.', en:'There were 1,052 cranes in 1998, but only nine in 2017.', envi:'Năm 1998 có 1.052 con sếu, nhưng năm 2017 chỉ còn chín con.', tip:'only = chỉ · but = nhưng' },
    { vi:'Vì sao? Hệ sinh thái đất ngập nước ở đây không còn được giữ như thuở đầu — mực nước và đồng cỏ năn thay đổi, sếu mất chỗ kiếm ăn. Tháng 4 năm 2021, một <b>gia đình sếu 3 con</b> đã quay lại phân khu A4. Ai cũng mừng!', en:'A crane family came back in 2021.', envi:'Một gia đình sếu đã quay về vào năm 2021.', tip:'family = gia đình · came back = quay lại' },
    { vi:'Hôm nay, Đồng Tháp đang phục hồi sinh cảnh và triển khai dự án bảo tồn, phát triển sếu đầu đỏ cùng các tổ chức quốc tế để gầy dựng lại đàn sếu. Mình giúp được bằng cách <b>đi nhẹ, nói khẽ, không xả rác</b>.', en:'Please be quiet near the cranes.', envi:'Xin hãy giữ yên lặng khi ở gần đàn sếu.', tip:'quiet = yên lặng · near = gần' }
  ] },
  { id:'eco', icon:'🌿', title:'Đồng Tháp Mười thu nhỏ', pages:[
    { vi:'Tràm Chim rộng hơn <b>7.000 héc-ta</b>, với gần <b>150 loài chim</b>. Người ta gọi đây là “Đồng Tháp Mười thu nhỏ” vì còn giữ được cảnh đồng ngập nước thuở xưa.', en:'Tram Chim is a wetland with nearly 150 kinds of birds.', envi:'Tràm Chim là vùng đất ngập nước với gần 150 loài chim.', tip:'nearly = gần như · kinds of = các loại' },
    { vi:'Cây <b>tràm</b> mọc được trong đất ngập nước, tán nhẹ như lông vũ. <b>Cỏ năn</b> vàng óng là nơi sếu tìm củ ăn; sen, súng, lục bình phủ kín mặt hồ.', en:'Melaleuca trees grow in flooded soil.', envi:'Cây tràm mọc được trên đất ngập nước.', tip:'flooded = bị ngập · soil = đất' },
    { vi:'<b>Mùa nước nổi</b> (khoảng tháng 9 đến tháng 12 dương lịch), rừng tràm như nổi giữa biển nước. Chèo xuồng ba lá len giữa rừng tràm là trải nghiệm khó quên!', en:'In the flood season, we travel by boat.', envi:'Vào mùa nước nổi, chúng ta đi lại bằng xuồng.', tip:'flood season = mùa nước nổi · boat = thuyền, xuồng' },
    { vi:'Người dân vùng đệm làm <b>lúa sinh thái</b>, nuôi cá tự nhiên mùa lũ và đón khách du lịch trải nghiệm — vừa có thu nhập, vừa giữ rừng, giữ chim.', en:'Tourism can help people and nature together.', envi:'Du lịch có thể giúp cả con người và thiên nhiên.', tip:'tourism = du lịch · nature = thiên nhiên' }
  ] }
];
const TC_STAY = [0, 1, 4];   // sếu có mặt trước khi đàn trở về (số thứ tự trong layout.cranes)
const TC_QUEST = () => EF.Story.index() === 4 && !EF.Quest.isDone('voice_for_cranes');   // đang có việc với Chú Tư
const TC_QUIZ = [
  { q:'Tràm Chim chính thức trở thành Vườn quốc gia vào năm nào?', a:['1985', '1998', '2012'], ok:1, why:'Ngày 29/12/1998 (Quyết định 253/1998/QĐ-TTg).' },
  { q:'Tràm Chim là khu Ramsar thứ mấy của thế giới?', a:['Thứ 100', 'Thứ 1.000', 'Thứ 2.000'], ok:2, why:'Được công nhận ngày 22/5/2012 — khu Ramsar thứ 2.000 của thế giới.' },
  { q:'Năm 1998 có khoảng bao nhiêu con sếu đầu đỏ về Tràm Chim?', a:['52 con', '1.052 con', '10.052 con'], ok:1, why:'1.052 con — nhưng đến năm 2017 chỉ còn 9 con.' },
  { q:'“Sếu đầu đỏ” trong tiếng Anh là gì?', a:['red duck', 'sarus crane', 'sedge bird'], ok:1, why:'Sarus crane — loài chim biết bay cao nhất thế giới.' },
  { q:'“Wetland” nghĩa là gì?', a:['đất ngập nước', 'đất khô cằn', 'sa mạc'], ok:0, why:'Wetland = vùng đất ngập nước, như Tràm Chim.' }
];
const TC_BOARDS = [
  { title:'Ramsar là gì?', vi:'Công ước Ramsar bảo vệ những vùng đất ngập nước quan trọng của thế giới. Tràm Chim được công nhận ngày 22/5/2012 — khu Ramsar thứ 2.000.', en:'A wetland is land covered by water.', envi:'Đất ngập nước là vùng đất được nước bao phủ.', tip:'covered = được bao phủ' },
  { title:'Sếu về, sếu đi', vi:'Năm 1998: 1.052 con. Năm 2017: 9 con. Mỗi con sếu quay lại đều là một tin vui cho cả vùng đất ngập nước.', en:'Every crane is precious.', envi:'Mỗi con sếu đều quý giá.', tip:'precious = quý giá' },
  { title:'Quy tắc cho du khách', vi:'Đi nhẹ, nói khẽ, không xả rác, không đuổi chim và giữ khoảng cách với sếu nhé!', en:'Walk softly and do not litter.', envi:'Hãy đi nhẹ nhàng và đừng xả rác.', tip:'softly = nhẹ nhàng · litter = xả rác' }
];
// vùng va chạm của từng vật thể (px game, quanh chân: [rộng, cao]); không có = đi xuyên (cỏ, lau sậy, bụi nhỏ)
const TC_SOLID = { tram0:[16, 12], tram1:[14, 10], tram2:[18, 12], sapling:[8, 8], tram_dead0:[10, 10], tram_dead1:[10, 10], rock0:[24, 14], rock1:[30, 16], rock2:[18, 12], stump:[22, 12], log:[40, 12], netrack:[64, 14], bench:[44, 12], birdbox:[10, 8], haystack:[48, 22], lampost:[10, 8], sign:[16, 8], bush0:[30, 12], bush1:[30, 12], kiosk:[76, 16], infoboard:[18, 8] };
class TramChim extends Base {
  constructor() { super('TramChim'); }

  create() {
    const L = TC.layout, TS = 32, W = TCW * TS, H = TCH * TS, rnd = this.rng(77), rows = L.rows;
    this.boot(W, H, L.spawn[0], L.spawn[1]);
    const at = (x, y) => (rows[y] && rows[y][x]) || '~', land = k => 'gswdmrp'.includes(k), waterK = k => k === '~' || k === '-' || k === 'o';
    // nước: 2 lớp cuộn chậm bên dưới, nền (đất, bờ, ván — chỗ nước để trống) vẽ đè lên
    this.wA = this.add.tileSprite(0, 0, W, H, 'tc_water_a').setOrigin(0).setDepth(-.9);
    this.wB = this.add.tileSprite(0, 0, W, H, 'tc_water_b').setOrigin(0).setDepth(-.8).setAlpha(.8);
    this.add.image(0, 0, 'tc_ground').setOrigin(0).setDepth(-.5);
    // nước sâu chặn đường (gộp theo hàng), thụt vào 3px cho khớp bờ cong
    const blk = this.physics.add.staticGroup(), wall = (x, y, w, h) => blk.add(this.add.zone(x, y, w, h));
    for (let y = 0; y < TCH; y++) for (let x = 0; x < TCW; x++) if (rows[y][x] === '~') { let n = 1; while (x + n < TCW && rows[y][x + n] === '~') n++; wall(x * TS + n * TS / 2, y * TS + TS / 2, n * TS - 6, TS - 6); x += n - 1; }
    // ---- vật thể (cây, lau sậy, đồ vật…) theo bố cục ----
    const mk = (k, x, y, d, o) => this.add.image(x, y, 'tc_' + k).setOrigin(o ? o[0] : .5, o ? o[1] : 1).setDepth(d === undefined ? y : d);
    this.lampFx = []; this.boards = []; this.rows = rows;
    // bóng phản chiếu dưới mặt nước (vẽ giữa lớp nước và lớp nền → chỉ lộ ra ở chỗ nước, đất tự che)
    const wetBelow = (x, y) => { const cx = Math.floor(x / TS); for (const dy of [10, 34, 58]) if (waterK(at(cx, Math.floor((y + dy) / TS)))) return true; return false; };
    const reflect = (k, x, y, a, sc) => { const r = this.add.image(x, y + 1, 'tc_' + k).setOrigin(.5, 0).setFlipY(true).setScale(1, sc || .5).setAlpha(a || .2).setTint(0x1b5a68).setDepth(-.6);
      if (rnd() < .6) this.tweens.add({ targets: r, x: x + 1.5, scaleX: 1.02, yoyo: true, repeat: -1, duration: 1800 + rnd() * 1600, ease: 'Sine.InOut' }); return r; };
    for (const o of L.objs) {
      if (!this.textures.exists('tc_' + o.k)) continue;
      let s;
      if (o.k === 'boat') { s = mk('boat', o.x, o.y, .4, [.5, .5]); this.tweens.add({ targets: s, y: s.y + 2, angle: 1.2, yoyo: true, repeat: -1, duration: 2300, ease: 'Sine.InOut' }); continue; }
      s = mk(o.k, o.x, o.y);
      if (o.k === 'kiosk') s.setScale(.75); else if (o.k === 'infoboard') { s.setScale(.8); this.boards.push(o); }
      if (/^(tram[012]|tram_dead[01]|sapling)$/.test(o.k) && (o.w || wetBelow(o.x, o.y))) reflect(o.k, o.x, o.y, .22);
      else if ((o.k === 'post' || o.k === 'lampost') && wetBelow(o.x, o.y)) reflect(o.k, o.x, o.y, .26, .6);
      if (o.k === 'post' && o.lamp) { mk('lantern', o.x, o.y - 22, o.y + 1, [.5, 0]); }
      if (o.k === 'sign') this.add.text(o.x, o.y - 40, o.text || '', { fontFamily:'VT323, monospace', fontSize:'17px', color:'#4a3320' }).setOrigin(.5).setDepth(o.y + 1);
      if (/^(reed|cattail|sedgep|gtall|fern)/.test(o.k) && rnd() < .5) this.tweens.add({ targets: s, angle: rnd() < .5 ? 1.6 : -1.6, yoyo: true, repeat: -1, duration: 1600 + rnd() * 1800, ease: 'Sine.InOut', delay: rnd() * 1500 }).targets[0].setOrigin(.5, 1);
      if (/^tram[012]$/.test(o.k) && rnd() < .6) this.tweens.add({ targets: s, angle: 0.8, yoyo: true, repeat: -1, duration: 2600 + rnd() * 2400, ease: 'Sine.InOut', delay: rnd() * 2000 }).targets[0].setOrigin(.5, .97);
      const sd = TC_SOLID[o.k]; if (sd) wall(o.x, o.y - sd[1] / 2, sd[0], sd[1]);
    }
    // chòi quan sát trên đảo
    const hut = L.hut; mk('hut', hut.x, hut.y); wall(hut.x, hut.y - 16, 124, 32);
    reflect('hut', hut.x, hut.y, .2, .42);
    this.shelter = { x: hut.x, y: hut.y };
    // sen, súng, lục bình trôi, sen cao
    for (const p of L.pads) {
      const s = this.add.image(p.x, p.y, 'tc_' + p.k).setDepth(.3);
      if (p.drift) this.tweens.add({ targets: s, x: s.x + 8 + rnd() * 8, y: s.y + (rnd() - .5) * 6, yoyo: true, repeat: -1, duration: 3500 + rnd() * 2500, ease: 'Sine.InOut' });
      else if (rnd() < .28) this.tweens.add({ targets: s, y: s.y + 1.5, yoyo: true, repeat: -1, duration: 1600 + rnd() * 1600, ease: 'Sine.InOut', delay: rnd() * 1600 });
    }
    for (const p of L.bigLotus) { const s = mk(p.k, p.x, p.y).setOrigin(.5, .92); if (rnd() < .6) this.tweens.add({ targets: s, angle: 2, yoyo: true, repeat: -1, duration: 2200 + rnd() * 1800, ease: 'Sine.InOut', delay: rnd() * 2000 }); }
    // ---- Chú Tư: hướng dẫn viên ở cổng — đi dạo quanh quầy, quay mặt về phía người chơi khi lại gần ----
    {
      const gp = L.guide, seq = [1, 0, 2, 0], gd = this.physics.add.sprite(gp.x, gp.y, 'tc_guide_s0').setOrigin(.5, 1).setImmovable(true).setDepth(gp.y);
      gd.body.setSize(22, 14).setOffset(14, 54); gd.dir = 's'; gd.walking = false; gd.step = 0; this.guide = gd;
      this.add.image(gp.x, gp.y - 1, 'shadow').setDepth(.5).setScale(1.1);
      gd.lbl = this.add.text(gp.x, gp.y - 82, 'Chú Tư · Hướng dẫn viên', { fontSize:'14px', color:'#fff', backgroundColor:'#00000088', padding:{ x:4, y:1 } }).setOrigin(.5).setDepth(1500);
      gd.bub = this.add.text(gp.x, gp.y - 104, '💬', { fontSize:'20px' }).setOrigin(.5).setDepth(1500);
      this.tweens.add({ targets: gd.bub, y: '-=5', yoyo: true, repeat: -1, duration: 700, ease: 'Sine.InOut' });
      this.physics.add.collider(this.player, gd); this.mm.n.push(gd);
      const pose = () => gd.setTexture('tc_guide_' + gd.dir + (gd.walking ? seq[gd.step] : 0));
      const face = (dx, dy) => { gd.dir = Math.abs(dx) > Math.abs(dy) * 1.1 ? (dx < 0 ? 'l' : 'r') : (dy < 0 ? 'n' : 's'); pose(); };
      this.time.addEvent({ delay: 165, loop: true, callback: () => { if (gd.walking) { gd.step = (gd.step + 1) % 4; pose(); } } });
      const follow = () => { gd.setDepth(gd.y); gd.body.updateFromGameObject(); gd.lbl.setPosition(gd.x, gd.y - 82); gd.bub.x = gd.x; };
      const patrol = () => {
        const p = this.player, d = Phaser.Math.Distance.Between(p.x, p.y, gd.x, gd.y);
        if (open || d < 120) { if (d < 120) face(p.x - gd.x, p.y - gd.y); this.time.delayedCall(600, patrol); return; }
        const tx = gp.x + (rnd() - .5) * 120, ty = gp.y + (rnd() - .5) * 28, k = at(Math.floor(tx / TS), Math.floor(ty / TS));
        if (!'gsp'.includes(k) || Math.abs(tx - gd.x) < 14) { this.time.delayedCall(1200, patrol); return; }
        face(tx - gd.x, ty - gd.y); gd.walking = true; gd.step = 0; pose();
        this.tweens.add({ targets: gd, x: tx, y: ty, duration: Phaser.Math.Distance.Between(gd.x, gd.y, tx, ty) / 38 * 1000, onUpdate: follow,
          onComplete: () => { gd.walking = false; face(0, 1); follow(); this.time.delayedCall(2200 + rnd() * 3600, patrol); } });
      };
      this.time.delayedCall(1500, patrol);
    }
    blk.refresh(); this.physics.add.collider(this.player, blk);
    // đạo dạo trên bản đồ nhỏ: mặt nước + chòi
    for (let y = 0; y < TCH; y++) for (let x = 0; x < TCW; x++) if (waterK(rows[y][x])) { let n = 1; while (x + n < TCW && waterK(rows[y][x + n])) n++; this.mm.r.push([x * TS, y * TS, n * TS, TS, '#3a8f9a']); x += n - 1; }
    this.mm.r.push([hut.x - 60, hut.y - 60, 120, 60, '#a18f52']);
    // ---- sếu đầu đỏ: đi lang thang trên đất liền, lùi xa khi người chơi lại gần; E để quan sát ----
    this.cranes = [];
    // cốt truyện chương 5: ban đầu chỉ còn vài con; kể xong câu chuyện (cờ tc.cranes) thì cả đàn trở về
    const home = EF.Quest.hasFlag('tc.cranes'), addCrane = i => { const c = L.cranes[i], s = this.add.image(c[0], c[1], 'tc_crane_s0').setOrigin(.5, .95).setDepth(c[1]); s.dir = 's'; s.st = 0; s.id = i; this.cranes.push(s); return s; };
    L.cranes.forEach((c, i) => { if (home || TC_STAY.includes(i)) addCrane(i); });
    const face = (s, dx, dy) => { s.dir = Math.abs(dx) > Math.abs(dy) ? 'e' : dy > 0 ? 's' : 'n'; s.setFlipX(dx < 0 && s.dir === 'e'); };
    const pose = s => s.setTexture('tc_' + (s.kind || 'crane') + '_' + s.dir + s.st);
    const roam = s => {
      if (!s.active) return; const p = this.player, near = Phaser.Math.Distance.Between(p.x, p.y, s.x, s.y) < 90;
      const a = near ? Math.atan2(s.y - p.y, s.x - p.x) : rnd() * 6.283, d = near ? 80 : 24 + rnd() * 60;
      let nx = s.x + Math.cos(a) * d, ny = s.y + Math.sin(a) * d; const k = at(Math.floor(nx / TS), Math.floor(ny / TS));
      if (!land(k) || k === 'w') { nx = s.x; ny = s.y; this.time.delayedCall(900 + rnd() * 1800, () => roam(s)); return; }
      face(s, nx - s.x, ny - s.y);
      const step = this.time.addEvent({ delay: 230, loop: true, callback: () => { s.st ^= 1; pose(s); } });
      this.tweens.add({ targets: s, x: nx, y: ny, duration: near ? 650 : 2200 + rnd() * 1800, onUpdate: () => s.setDepth(s.y), onComplete: () => { step.remove(); s.st = 0; pose(s); this.time.delayedCall(near ? 100 : 1200 + rnd() * 3200, () => roam(s)); } });
    };
    this.cranes.forEach(s => this.time.delayedCall(rnd() * 2500, () => roam(s)));
    this.landCranes = () => L.cranes.forEach((c, i) => {
      if (this.cranes.some(s => s.id === i)) return;
      const s = addCrane(i); s.setAlpha(0).y -= 60;
      this.tweens.add({ targets: s, y: c[1], alpha: 1, duration: 1400, delay: i * 180, ease: 'Sine.Out', onComplete: () => roam(s) });
    });
    EF.Quest.emit('visit', { scene:'TramChim' });
    if (S.tcTour && S.tcTour.crane) EF.Quest.emit('interact', { tag:'crane_story' });   // đã nghe chuyện từ trước chương 5
    // cò trắng đứng im trong nước nông (trang trí, thỉnh thoảng cúi mổ)
    for (let i = 0, n = 0; n < 9 && i < 600; i++) {
      const x = 1 + Math.floor(rnd() * (TCW - 2)), y = 1 + Math.floor(rnd() * (TCH - 8));
      if (at(x, y) !== '-' || !['g', 's', 'm', 'r', 'w'].some(k => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => at(x + d[0], y + d[1]) === k))) continue;
      const e = mk('egret_' + (rnd() < .5 ? 'e0' : 's0'), x * TS + 16, y * TS + 26).setFlipX(rnd() < .5); n++;
      this.tweens.add({ targets: e, scaleY: .96, yoyo: true, repeat: -1, duration: 2500 + rnd() * 2500, delay: rnd() * 3000, hold: rnd() * 2500, ease: 'Sine.InOut' }).targets[0].setOrigin(.5, 1);
    }
    // ---- đàn sếu bay ngang bầu trời, có bóng lướt trên nền ----
    for (let i = 0; i < 4; i++) {
      const y0 = 100 + rnd() * (H - 300), b = this.add.image(-60, y0, 'tc_bird0').setDepth(1800), sh = this.add.image(-60, y0 + 110, 'tc_bird0').setDepth(1.5).setTintFill(0x0a2a2a).setAlpha(.17).setScale(.75);
      const dx = W + 120, dur = 22000 + rnd() * 9000, ty = y0 + (rnd() - .5) * 200;
      this.tweens.add({ targets: b, x: dx, y: ty, duration: dur, delay: i * 5200, repeat: -1, repeatDelay: 3000, onUpdate: () => { sh.x = b.x - 14; sh.y = b.y + 100; } });
      let fr = 0; this.time.addEvent({ delay: 170, loop: true, callback: () => { fr = (fr + 1) % 4; const t = 'tc_bird' + (fr === 3 ? 1 : fr); b.setTexture(t); sh.setTexture(t); } });
    }
    this.mkAtmosphere(L, rnd, at, W, H);
    const sg = (x, y, s) => this.add.text(x, y, s, { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    sg(23 * TS + 16, H - 24, '↓ Rừng Sương'); sg(23 * TS + 16, H - 150, '🦢 Vườn quốc gia Tràm Chim');
    this.mm.exits.push([18 * TS, H - 8, 11 * TS, 8]);
    hud();
    // nước vỗ bờ, giọt nước: lớp âm thanh dày hơn tiếng ngẫu nhiên chung của game
    this.time.addEvent({ delay:3100, loop:true, callback: () => { if (open || !AU.on || !AU.c || !window.TC_AUDIO || TC_AUDIO.busy) return; if (Math.random() < .6) (Math.random() < .55 ? TC_AUDIO.fx.lap : TC_AUDIO.fx.drop)(0, .8); } });
    const hint = () => toast('Tràm Chim 🦢 — hồ sen, rừng tràm và sếu đầu đỏ. Theo ván gỗ ra chòi quan sát nhé!');
    // Mỗi lần bước vào Tràm Chim đều có phim giới thiệu; người chơi có thể bỏ qua bất cứ lúc nào.
    if (window.TC_CINE) this.time.delayedCall(700, () => this.cutscene(hint));
    else this.time.delayedCall(450, hint);
  }

  // Chương 5: đàn sếu bay về qua đầu người chơi rồi đáp xuống → Chú Tư trao trang sổ
  cranesReturn() {
    EF.Quest.flag('tc.cranes'); save();
    open = true; this.player.setVelocity(0); this.target = null; this.animate(0, 0, false);
    const v = this.cameras.main.worldView, cy = v.centerY - 30, call = d => this.time.delayedCall(d, () => { if (window.TC_AUDIO && TC_AUDIO.ready && AU.on) TC_AUDIO.fx.crane(0, .9); else snd('bird'); });
    [0, 0, 1, -1, 2, -2, 3, -3, 4, -4].slice(1).forEach(n => {
      const x0 = v.x - 60 - Math.abs(n) * 56, y0 = cy + n * 36, b = this.add.image(x0, y0, 'tc_bird0').setDepth(1980).setScale(1.5), sh = this.add.image(x0, y0 + 110, 'tc_bird0').setDepth(1.5).setTintFill(0x0a2a2a).setAlpha(.17);
      let fr = Math.abs(n) % 4; const flap = this.time.addEvent({ delay: 150, loop: true, callback: () => { fr = (fr + 1) % 4; const t = 'tc_bird' + (fr === 3 ? 1 : fr); b.setTexture(t); sh.setTexture(t); } });
      this.tweens.add({ targets: b, x: x0 + v.width + 420, y: y0 - 40, duration: 4600, ease: 'Sine.InOut', onUpdate: () => sh.setPosition(b.x - 14, b.y + 110), onComplete: () => { flap.remove(); b.destroy(); sh.destroy(); } });
    });
    call(200); call(1500); call(2900);
    this.time.delayedCall(2200, this.landCranes);
    this.time.delayedCall(4300, () => talk(EF.TRAMCHIM.back, () => { storyCheck(); hud(); }));
  }

  // phim giới thiệu Vườn quốc gia Tràm Chim: khoá điều khiển trong lúc chiếu, trả lại camera khi xong
  cutscene(after) {
    if (!window.TC_CINE || TC_CINE.on) return;
    if (AU.on) au();
    open = true; this.player.setVelocity(0); this.target = null; this.animate(0, 0, false);
    let ok = false;
    try { ok = TC_CINE.play(this, { mood: moodNow(), snd, onEnd: () => { open = false; S.tcIntro = 1; save(); if (after) this.time.delayedCall(600, after); } }); }
    catch (err) { console.error('[TC_CINE] không chiếu được:', err); if (TC_CINE.skip) TC_CINE.skip(); TC_CINE.on = false; document.getElementById('farm-app').classList.remove('tc-cine'); const e = document.getElementById('tcCine'); if (e) e.remove(); this.cameras.main.setZoom(Math.max(1, Math.min(this.scale.height / 432, this.scale.width / 640))); this.cameras.main.startFollow(this.player, false, .12, .12); open = false; if (after) this.time.delayedCall(600, after); }
    if (!ok) open = false;
  }

  // không khí: lấp lánh mặt nước, gợn sóng, sương, tia nắng, cánh hoa, chuồn chuồn, đom đóm + đèn lồng khi tối
  mkAtmosphere(L, rnd, at, W, H) {
    const TS = 32, rows = L.rows, wet = [], dry = [];
    for (let y = 0; y < TCH; y++) for (let x = 0; x < TCW; x++) { const k = rows[y][x]; if (k === '~' || k === '-' || k === 'o') wet.push([x, y]); else if (k !== '=') dry.push([x, y]); }
    const pickW = () => { const c = wet[Math.floor(rnd() * wet.length)]; return [c[0] * TS + rnd() * TS, c[1] * TS + rnd() * TS]; };
    // lấp lánh (nhấp nháy, đổi chỗ mỗi lần tắt)
    for (let i = 0; i < 130; i++) {
      const [x, y] = pickW(), g = this.add.image(x, y, 'tc_glint' + (i % 4)).setDepth(.6).setAlpha(0).setScale(1 + (i % 3 === 0 ? .5 : 0));
      this.tweens.add({ targets: g, alpha: .95, yoyo: true, repeat: -1, duration: 500 + rnd() * 900, delay: rnd() * 4000, repeatDelay: 600 + rnd() * 3000, onRepeat: () => { const p = pickW(); g.setPosition(p[0], p[1]); } });
    }
    // gợn sóng loang ra
    this.time.addEvent({ delay: 650, loop: true, callback: () => {
      const cam = this.cameras.main, w = cam.worldView; let p = null;
      for (let t = 0; t < 12 && !p; t++) { const q = pickW(); if (q[0] > w.x - 40 && q[0] < w.right + 40 && q[1] > w.y - 40 && q[1] < w.bottom + 40) p = q; }
      if (!p) return; const r = this.add.image(p[0], p[1], 'tc_ripple2').setDepth(.55).setAlpha(.8).setScale(.45);
      this.tweens.add({ targets: r, scale: 1.7, alpha: 0, duration: 2200, ease: 'Sine.Out', onComplete: () => r.destroy() });
    } });
    // sương trôi trên hồ (đậm hơn lúc sáng sớm / hoàng hôn)
    this.mist = [];
    for (let i = 0; i < 9; i++) { const c = wet[Math.floor(rnd() * wet.length)], m = this.add.image(c[0] * TS, c[1] * TS, 'tc_mist').setDepth(1900).setScale(3 + rnd() * 2.2).setAlpha(.2);
      this.tweens.add({ targets: m, x: m.x + 140 + rnd() * 120, y: m.y + (rnd() - .5) * 50, yoyo: true, repeat: -1, duration: 16000 + rnd() * 12000, ease: 'Sine.InOut' }); this.mist.push(m); }
    // tia nắng xuyên rừng tràm (chỉ ban ngày)
    this.shafts = [];
    const wood = dry.filter(c => rows[c[1]][c[0]] === 'w');
    for (let i = 0; i < 7 && wood.length; i++) { const c = wood[Math.floor(rnd() * wood.length)], s = this.add.image(c[0] * TS, c[1] * TS - 60, 'tc_shaft').setOrigin(.3, 0).setDepth(1950).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5 + rnd(), 1.7 + rnd() * .8).setAlpha(0);
      s.ph = rnd() * 6.28; this.shafts.push(s); }
    // cánh hoa / lá bay
    for (let i = 0; i < 22; i++) {
      const s = this.add.image(rnd() * W, rnd() * H, 'tc_petal' + (i % 3 === 0 ? 1 : 0)).setDepth(1850).setScale(1.2 + rnd() * .5).setAlpha(.9);
      const go = () => { s.setPosition(rnd() * W * .8, rnd() * H * .8); this.tweens.add({ targets: s, x: s.x + 260 + rnd() * 160, y: s.y + 100 + rnd() * 120, angle: 360 * (rnd() < .5 ? 1 : -1), duration: 14000 + rnd() * 10000, onComplete: go }); };
      this.time.delayedCall(rnd() * 8000, go);
    }
    // chuồn chuồn lượn trên sen
    this.flies = [];
    for (let i = 0; i < 7; i++) {
      const c = L.pads[Math.floor(rnd() * L.pads.length)], d = this.add.image(c.x, c.y - 16, 'tc_dragonfly0').setDepth(1700); let fr = 0;
      this.time.addEvent({ delay: 70, loop: true, callback: () => { fr ^= 1; d.setTexture('tc_dragonfly' + fr); } });
      const hop = () => { const nx = c.x + (rnd() - .5) * 150, ny = c.y - 12 - rnd() * 24; d.setFlipX(nx < d.x); this.tweens.add({ targets: d, x: nx, y: ny, duration: 500 + rnd() * 900, ease: 'Sine.InOut', onComplete: () => this.time.delayedCall(300 + rnd() * 1200, hop) }); };
      this.time.delayedCall(rnd() * 2000, hop);
    }
    // đom đóm (tối) + quầng sáng đèn lồng
    this.ffs = [];
    for (let i = 0; i < 46; i++) {
      const c = dry.concat(wet)[Math.floor(rnd() * (dry.length + wet.length))], f = this.add.image(c[0] * TS + rnd() * TS, c[1] * TS + rnd() * TS, 'tc_firefly').setDepth(1960).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setScale(1.3); f.ph = rnd() * 6.28; this.ffs.push(f);
      const wander = () => this.tweens.add({ targets: f, x: f.x + (rnd() - .5) * 90, y: f.y + (rnd() - .5) * 60, duration: 2200 + rnd() * 2600, ease: 'Sine.InOut', onComplete: wander }); wander();
    }
    this.glows = L.lamps.map(p => this.add.image(p[0], p[1], 'efglow').setTint(0xffc860).setDepth(1990).setBlendMode(Phaser.BlendModes.ADD).setScale(1.7).setAlpha(0));
  }

  update(time, delta) {
    if (this.guide) { const q = TC_QUEST(); this.guide.bub.setText(q ? '❗' : '💬').setAlpha(q || S.tcTalk !== S.day ? 1 : 0); }
    this.wA.tilePositionX += delta * .006; this.wA.tilePositionY += delta * .002;
    this.wB.tilePositionX -= delta * .011; this.wB.tilePositionY += delta * .004;
    const dk = Phaser.Math.Clamp(EF_ANIM.darkness(), 0, 1), h = EF_ANIM.hour(), day = h >= 6.5 && h < 17.5 ? 1 : 0, t = time / 1000;
    if (this.mist) { const a = (h < 9 || h >= 16.5 ? .34 : .13) * (1 - dk * .5); this.mist.forEach(m => m.setAlpha(m.alpha + (a - m.alpha) * .02)); }
    if (this.shafts) this.shafts.forEach(s => s.setAlpha(day * (.2 + .1 * Math.sin(t * .5 + s.ph)) * (EF_ANIM.raining() ? .3 : 1)));
    if (this.ffs) this.ffs.forEach(f => f.setAlpha(Math.max(0, dk - .2) * 1.25 * (.45 + .55 * Math.sin(t * 2.2 + f.ph))));
    if (this.glows) this.glows.forEach((g, i) => g.setAlpha(Math.min(.85, dk * 1.3) * (.85 + .15 * Math.sin(t * 3 + i))));
    super.update(time, delta);
  }

  edge() { if (this.player.y > this.H - 14 && this.player.x > 560 && this.player.x < 930) this.go('Forest'); }

  look() {
    const p = this.player; let best = null, d = 56;
    const D = (x, y) => Phaser.Math.Distance.Between(p.x, p.y, x, y);
    if (this.guide && D(this.guide.x, this.guide.y - 20) < 84) return { t:'guide' };
    const bi = this.boards.findIndex(b => D(b.x, b.y - 10) < 62); if (bi >= 0) return { t:'board', i:this.boards[bi].id };
    if (this.shelter && D(this.shelter.x, this.shelter.y + 8) < 78) return { t:'shelter' };
    d = 112;   // xa hơn khoảng cách sếu giật mình (90) → đứng yên từ xa vẫn quan sát được
    this.cranes.forEach(s => { const dd = D(s.x, s.y); if (dd < d) { d = dd; best = { t:'crane', i:s.id }; } });
    return best;
  }

  label(c) {
    if (!c) return 'WASD / phím mũi tên: đi · gặp Chú Tư ở cổng để nghe kể chuyện Tràm Chim · đến chòi quan sát hoặc lại gần sếu rồi bấm E · nước sâu không đi qua được · đi xuống: về Rừng Sương';
    if (c.t === 'guide' && TC_QUEST()) return 'E: nói chuyện với Chú Tư — nhiệm vụ chương 5 ❗';
    if (c.t === 'guide') return 'E: nói chuyện với Chú Tư — nghe kể về lịch sử Tràm Chim 🎙️';
    if (c.t === 'board') return 'E: đọc bảng thông tin 📋';
    return c.t === 'shelter' ? 'E: lên chòi quan sát 🔭' : 'E: quan sát sếu đầu đỏ 🦩 (nhẹ nhàng, sếu dễ giật mình)';
  }

  doAct(c) {
    if (c.t === 'guide') return this.tour();
    if (c.t === 'board') return this.board(c.i);
    if (S.tcDay !== S.day) { S.tcDay = S.day; S.tcSeen = []; }
    const key = c.t === 'shelter' ? 's' : 'c' + c.i, p = WET[(S.day + (c.t === 'shelter' ? 0 : c.i + 1)) % WET.length], exp = c.t === 'shelter' ? 10 : 4;
    if (c.t === 'crane' && window.TC_AUDIO && TC_AUDIO.ready) TC_AUDIO.fx.crane(0, .9); else snd('chat');
    modal(c.t === 'shelter' ? 'Chòi quan sát 🔭' : 'Sếu đầu đỏ 🦩', `<b>“${p.en}”</b><br>${p.vi}<br><small>💡 ${p.tip}</small>${S.tcSeen.includes(key) ? '' : '<br>🎓 +' + exp + ' EXP'}`, [{ label:'OK 👍', fn:closeModal }]);
    if (!S.tcSeen.includes(key)) { S.tcSeen.push(key); gainExp(exp); save(); }
    if (c.t === 'crane') EF.Quest.emit('interact', { tag:'crane_watch', id:key });
  }

  // bảng thông tin dọc đường: một sự thật ngắn + một câu tiếng Anh
  board(i) {
    const b = TC_BOARDS[i % TC_BOARDS.length]; S.tcBoards = S.tcBoards || {}; const first = !S.tcBoards[i];
    snd('page');
    modal('Bảng thông tin 📋', `<b>${b.title}</b><br>${b.vi}<br><br><b>“${b.en}”</b><br>${b.envi}<br><small>💡 ${b.tip}</small>${first ? '<br>🎓 +4 EXP' : ''}`, [{ label:'OK 👍', fn:closeModal }], false, '-');
    if (first) { S.tcBoards[i] = 1; gainExp(4); save(); }
  }

  // Chú Tư: menu chủ đề → từng trang lời kể → đố vui
  tour() {
    S.tcTour = S.tcTour || {}; S.tcTalk = S.day; snd('chat'); EF.Life.talked('guide');
    const n = TC_TOUR.filter(t => S.tcTour[t.id]).length;
    // cốt truyện chương 5 (mở lại để luyện sau khi xong)
    const btns = EF.Story.index() < 4 ? [] : [{ label:(EF.Quest.isDone('voice_for_cranes') ? '✔ ' : '❗ ') + '🗣️ A Voice for the Cranes — kể chuyện đàn sếu', fn:() => {
      if (!EF.Quest.isDone('road_to_tramchim')) { toast('Hãy nghe chuyện “Sếu đầu đỏ” và quan sát 2 con sếu trước nhé.'); return snd('error'); }
      EF.DialogueUI.run('tc_cranes', { onEnd: r => { if (r.success && !EF.Quest.hasFlag('tc.cranes')) this.cranesReturn(); else this.tour(); } });
    } }];
    TC_TOUR.forEach(t => btns.push({ label:(S.tcTour[t.id] ? '✔ ' : '') + t.icon + ' ' + t.title, fn:() => this.tourPage(t, 0) }));
    btns.push(...EF.Life.menu('guide', () => this.tour()));
    btns.push({ label:'❓ Đố vui cùng Chú Tư', fn:() => this.quiz(0, 0) }, { label:'🎬 Xem lại phim Tràm Chim', fn:() => { closeModal(); this.cutscene(); } }, { label:'Đóng', fn:closeModal });
    modal('Chú Tư · Hướng dẫn viên', `<b>“Welcome to Tram Chim National Park!”</b><br>(Chào mừng đến Vườn quốc gia Tràm Chim!)<br>Chú là Tư, hướng dẫn viên ở đây. Cháu muốn nghe chú kể chuyện gì nào?<br><small>📖 Đã nghe ${n}/${TC_TOUR.length} câu chuyện · nghe xong lần đầu mỗi câu chuyện được +8 EXP</small>`, btns, false, 'guide');
  }

  tourPage(t, i) {
    const p = t.pages[i], last = i === t.pages.length - 1; snd('page');
    const btns = [];
    if (i > 0) btns.push({ label:'◀ Trước', fn:() => this.tourPage(t, i - 1) });
    btns.push(last ? { label:'Xong ✔', fn:() => { if (!S.tcTour[t.id]) { S.tcTour[t.id] = 1; gainExp(8); save(); toast('🎓 +8 EXP — ' + t.title); } if (t.id === 'crane') EF.Quest.emit('interact', { tag:'crane_story' }); this.tour(); } } : { label:'Tiếp ▶', fn:() => this.tourPage(t, i + 1) });
    btns.push({ label:'Đóng', fn:closeModal });
    modal('Chú Tư · ' + t.title, `${p.vi}<br><br><b>“${p.en}”</b><br>${p.envi}<br><small>💡 ${p.tip}</small><br><small>Trang ${i + 1}/${t.pages.length}</small>`, btns, false, 'guide');
  }

  quiz(i, sc) {
    const Q = TC_QUIZ;
    if (i >= Q.length) {
      const first = S.tcQuizDay !== S.day, exp = 3 * sc;
      if (first) { S.tcQuizDay = S.day; if (exp) gainExp(exp); save(); }
      snd(sc >= 4 ? 'levelup' : 'ok');
      return modal('Chú Tư · Đố vui', `<div class="big">${sc >= 4 ? '🏆' : sc >= 2 ? '👍' : '📚'}</div><b>${sc}/${Q.length} câu đúng!</b><br>${sc >= 4 ? 'Giỏi quá — cháu hiểu Tràm Chim rồi đó!' : 'Nghe thêm chuyện của chú rồi thử lại nhé!'}<br>${first ? (exp ? '🎓 +' + exp + ' EXP' : '') : '<small>Hôm nay cháu đã nhận thưởng đố vui rồi.</small>'}`,
        [{ label:'Chơi lại', fn:() => this.quiz(0, 0) }, { label:'↩ Về menu', fn:() => this.tour() }, { label:'Đóng', fn:closeModal }], false, 'guide');
    }
    const q = Q[i], rot = (S.day + i) % q.a.length, order = q.a.map((_, k) => (k + rot) % q.a.length);
    snd('page');
    modal('Chú Tư · Đố vui', `<small>Câu ${i + 1}/${Q.length}</small><br><b>${q.q}</b>`,
      order.map(k => ({ label:q.a[k], fn:() => {
        const ok = k === q.ok; snd(ok ? 'ok' : 'wrong');
        modal('Chú Tư · Đố vui', `<b>${ok ? '✅ Chính xác!' : '❌ Chưa đúng rồi!'}</b><br>${q.why}`, [{ label:i + 1 >= Q.length ? 'Xem kết quả ▶' : 'Tiếp ▶', fn:() => this.quiz(i + 1, sc + (ok ? 1 : 0)) }], false, 'guide');
      } })), false, 'guide');
  }
}

// ====== CẢNH 5: HỒ TRĂNG (phía nam nông trại) ======
class Lake extends Base {
  constructor() { super('Lake'); }

  create() {
    const W = 1280, H = 800;
    this.boot(W, H, 640, 70);
    const cells = new Set(), road = (x0, y0, x1, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) cells.add(x + ',' + y); };
    road(9, 0, 10, 3); road(8, 3, 12, 3);
    this.paintGround(cells);
    // mặt hồ + cầu tàu (vật cản chừa lối đi trên cầu)
    this.water = this.add.tileSprite(160, 300, 960, 440, 'water').setOrigin(0).setDepth(.2);
    this.wetRect(160, 300, 960, 440, 6); this.dryRect(608, 268, 64, 272);   // mặt hồ cấm vật nuôi; cầu tàu đi được
    if (IMG.t_pier) this.add.image(607, 268, 't_pier').setOrigin(0).setDepth(.4); else this.add.tileSprite(608, 270, 64, 270, 'wood').setOrigin(0).setDepth(.4);
    this.add.rectangle(160, 300, 960, 440).setOrigin(0).setStrokeStyle(4, 0x1e4f73).setDepth(.3);
    [[160, 300, 448, 440], [672, 300, 448, 440], [608, 540, 64, 200]].forEach(r => { const z = this.add.zone(r[0] + r[2] / 2, r[1] + r[3] / 2, r[2], r[3]); this.physics.add.existing(z, true); this.physics.add.collider(this.player, z); });
    const rnd = this.rng(23);
    for (let i = 0, n = 0; n < 40 && i < 400; i++) {
      const x = 30 + rnd() * (W - 60), y = 40 + rnd() * (H - 60);
      if ((x > 120 && x < 1160 && y > 240 && y < 780) || (x > 520 && x < 760 && y < 280) || (x > 780 && x < 1200 && y < 340) || y < 30) continue;
      const t = this.solids.create(x, y, 'tree'); t.setDepth(y + 28); n++;
    }
    this.solids.refresh();
    this.physics.add.collider(this.player, this.solids);
    this.scatter(26, 41, (x, y) => !(x > 140 && x < 1140 && y > 280 && y < 760) && !(x > 540 && x < 740 && y < 300));
    if (this.textures.exists('mk_fisher') && this.textures.exists('mk_boat')) {
      // nhà sàn ngư dân (miền Tây): sàn nhà vắt ra mặt nước, chân cột cắm xuống hồ; ghe đậu ngay trước thang, bập bềnh nhẹ + buộc dây vào cột nhà
      const hx = 960, hb = 352;
      this.fisherB = this.add.image(hx, hb, 'mk_fisher').setOrigin(.5, 1).setDepth(hb);
      this.block(hx - 82, 268, 164, 36); this.mm.r.push([hx - 96, hb - 173, 192, 173, '#8a5e34']);
      EF_ANIM.building(this, 'fisherhouse', this.fisherB);
      this.boatShadow = this.add.ellipse(962, 444, 232, 12, 0x12304a, .34).setDepth(.5);
      this.boat = this.add.image(962, 446, 'mk_boat').setOrigin(.5, 1).setDepth(446);
      this.rope = this.add.graphics().setDepth(400);
      this.time.addEvent({ delay: 560, loop: true, callback: () => {   // gợn sóng quanh thân ghe
        const x = this.boat.x + (Math.random() - .5) * 220, y = this.boat.y - 2 + Math.random() * 3;
        const e = this.add.ellipse(x, y, 18, 4).setStrokeStyle(1, 0xe4f3ff, .55).setDepth(.55);
        this.tweens.add({ targets: e, scaleX: 2.3, scaleY: 1.7, alpha: 0, duration: 1600, ease: 'Sine.Out', onComplete: () => e.destroy() }); } });
      this.time.addEvent({ delay: 330, loop: true, callback: () => {   // lấp lánh trên mặt nước
        const x = 770 + Math.random() * 380, y = 452 + Math.random() * 90;
        const g = this.add.rectangle(x, y, 4, 1, 0xffffff, 0).setDepth(.55);
        this.tweens.add({ targets: g, alpha: .75, yoyo: true, duration: 520, onComplete: () => g.destroy() }); } });
    } else this.vb('fisher', 960, 330, 34, .75, '#8a5e34');   // chòi câu cá (Tiny Village) — dự phòng khi thiếu mekong_assets.js
    this.hai = this.npc('hai', 830, 285, 'Captain Hai ⚓');
    for (let i = 0; i < 3; i++) this.addAnimal('chick', 220 + i * 70, 170, [170, 70, 330, 150]);   // bờ tây-bắc (trước đây nằm giữa hồ)
    this.fishZone = new Phaser.Geom.Rectangle(150, 285, 980, 470);
    const sg = (x, y, t) => this.add.text(x, y, t, { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    sg(640, 28, '↑ Nông trại'); sg(640, 255, '🎣 Hồ Trăng');
    this.mm.r.push([160, 300, 960, 440, '#3a86bf'], [608, 270, 64, 270, '#b9854f']);
    this.mm.exits.push([520, 0, 240, 8]);
    this.bananas(2, 13, () => true, cells, [1075, 270, 1160, 296]);    // hai bên nhà sàn ngư dân
    this.bananas(1, 17, () => true, cells, [710, 270, 790, 296]);
    this.bananas(5, 29, (x, y) => !(x > 140 && x < 1140 && y > 270 && y < 780) && !(x > 520 && x < 760 && y < 330) && !(x > 780 && x < 1200 && y < 360), cells);
    hud();
    this.time.delayedCall(450, () => toast('Moon Lake 🎣 — đứng gần mặt nước và bấm E để câu cá!'));
  }

  update(time, delta) {
    this.water.tilePositionX += delta * .01; this.water.tilePositionY += delta * .004;
    if (this.boat) {   // ghe bập bềnh nhẹ: nhấp nhô ~1.5px + nghiêng rất nhẹ, bóng nước co giãn theo, dây neo nối cột nhà → mũi ghe
      const t = time / 1000, b = this.boat;
      b.y = 446 + Math.sin(t * 1.5) * 1.6; b.x = 962 + Math.sin(t * .7) * 1.2; b.rotation = Math.sin(t * 1.1) * .004;
      this.boatShadow.setPosition(b.x, b.y - 2).setScale(1 + Math.sin(t * 1.5 + 1) * .02, 1);
      const ax = 899, ay = 341, bx = b.x - 106, by = b.y - 58, g = this.rope; g.clear(); g.lineStyle(2, 0x6b4a2a, 1); g.beginPath(); g.moveTo(ax, ay);
      for (let i = 1; i <= 8; i++) { const u = i / 8; g.lineTo(ax + (bx - ax) * u, ay + (by - ay) * u + Math.sin(u * Math.PI) * 7); } g.strokePath();
    }
    super.update(time, delta);
  }

  edge() { if (this.player.y < 14 && this.player.x > 520 && this.player.x < 760) this.go('Farm'); }

  look() {
    const px = this.player.x, py = this.player.y;
    if (Phaser.Math.Distance.Between(px, py, this.hai.x, this.hai.y) < 80) return { t:'captain' };
    if (this.fishZone.contains(px, py)) return { t:'fish' };
    return null;
  }

  label(c) {
    if (!c) return 'WASD / phím mũi tên: đi · lại gần mặt nước để câu cá · đi lên: về nông trại';
    if (c.t === 'captain') return 'E: nói chuyện với thuyền trưởng Hải ⚓ (bán cá)';
    return S.rod ? `E: thả câu 🎣 (⚡${COST_FISH})` : 'Cần có cần câu — hãy hỏi thuyền trưởng Hải ⚓';
  }

  doAct(c) { if (c.t === 'captain') { if (!turnIn('Lake:captain')) EF.Story.npcMenu('hai', captain, 'Chú Hai · Captain Hai'); } else fishing(); }
}

// ====== CẢNH 3: TRONG NHÀ ======
class Home extends Base {
  constructor() { super('Home'); }

  create() {
    const T = HOME_T, W = 17 * T, H = 13 * T;
    this.boot(W, H, 13.5 * T, 11.2 * T);
    this.player.setScale(HOME_HERO); this.shadow.setScale(HOME_HERO); // phòng vẽ ở tỉ lệ 3x → nhân vật cũng phóng to cho cân với đồ đạc
    this.add.rectangle(0, 0, W, H, 0x2f2929).setOrigin(0).setDepth(0);
    this.add.image(0, 0, 'room').setOrigin(0).setScale(3).setDepth(.05);
    this.add.text(14 * T, 10.9 * T, '⬇ Ra ngoài', { fontSize:'15px', color:'#fff', backgroundColor:'#4a3320', padding:{ x:6, y:2 } }).setOrigin(.5).setDepth(1500);
    const free = (x, y) => (HOME_GRID[y] || '')[x] === '.';
    HOME_GRID.forEach((row, y) => [...row].forEach((c, x) => { // ô tường/đồ nằm cạnh sàn → thành vật cản
      if (c === '.' || ![-1, 0, 1].some(dy => [-1, 0, 1].some(dx => free(x + dx, y + dy)))) return;
      const z = this.add.zone(x * T + T / 2, y * T + T / 2, T, T); this.physics.add.existing(z, true); this.solids.add(z);
    }));
    this.bed = { x:235, y:195 }; // giường (vẽ sẵn trong room.png)
    this.solids.refresh();
    this.physics.add.collider(this.player, this.solids);
    this.slotV = SLOTS.map(s => ({
      box: this.add.rectangle(s.x, s.y, 44, 44).setStrokeStyle(2, 0xffffff, .55).setDepth(.4),
      em: this.add.text(s.x, s.y, '', { fontSize: s.kind === 'wall' ? '36px' : '44px' }).setOrigin(.5).setDepth(s.kind === 'wall' ? 5 : s.y)
    }));
    this.refreshSlots();
    hud();
  }

  refreshSlots() {
    SLOTS.forEach((s, i) => {
      const d = DECOR.find(x => x.id === S.placed[i]);
      this.slotV[i].em.setText(d ? d.e : ''); this.slotV[i].box.setVisible(!d);
    });
  }

  edge() {
    this.night.setAlpha(this.night.alpha * .25); // trong nhà sáng hơn
    if (this.player.y > this.H - 1.3 * HOME_T && this.player.x > 13 * HOME_T && this.player.x < 15 * HOME_T) this.go('Farm');
  }

  look() {
    const px = this.player.x, py = this.player.y;
    if (Phaser.Math.Distance.Between(px, py, this.bed.x, this.bed.y) < 90) return { t:'bed' };
    let best = null, d = 999;
    SLOTS.forEach((s, i) => {
      const dd = Phaser.Math.Distance.Between(px, py, s.x, s.y);
      if (dd < (s.kind === 'wall' ? 120 : 62) && dd < d) { d = dd; best = { t:'slot', i }; }
    });
    return best;
  }

  label(c) {
    if (!c) return 'WASD / phím mũi tên: đi · E hoặc Space: hành động · đi xuống cửa để ra ngoài';
    if (c.t === 'bed') return 'E: ngủ trên giường 🛏️ — hồi đầy ⚡, sang ngày mới';
    const d = DECOR.find(x => x.id === S.placed[c.i]);
    return d ? `E: đổi hoặc cất ${d.e} ${d.en}` : (SLOTS[c.i].kind === 'wall' ? 'E: treo đồ lên tường 🖼️' : 'E: đặt đồ trang trí vào đây 🪑');
  }

  doAct(c) { if (c.t === 'bed') this.sleep(); else this.slot(c.i); }

  slot(i) {
    const sl = SLOTS[i], cur = DECOR.find(x => x.id === S.placed[i]);
    const avail = DECOR.filter(d => d.kind === sl.kind && (S.own[d.id] || 0) - placedCount(d.id) > 0);
    const btns = avail.map(d => ({ label: `${d.e} ${d.en}`, fn: () => {
      S.placed[i] = d.id; save(); this.refreshSlots(); closeModal(); snd('place'); toast(`${d.en} = ${d.vi}`);
    } }));
    if (cur) btns.push({ label:'📦 Cất đồ này đi', fn: () => { delete S.placed[i]; save(); this.refreshSlots(); closeModal(); toast('Đã cất ' + cur.en); } });
    btns.push({ label:'Đóng', fn:closeModal });
    modal(sl.kind === 'wall' ? 'Tường 🖼️' : 'Sàn nhà 🪑',
      (cur ? `Đang bày: ${cur.e} <b>${cur.en}</b> (${cur.vi})<br>` : '') +
      (avail.length ? 'Chọn món để bày:' : 'Chưa có món phù hợp. Hãy mua ở <b>Decor Shop</b> trong thị trấn nhé!'), btns);
  }

  sleep() {
    const n = Object.keys(S.placed).length, cozy = Math.min(3, Math.floor(n / 3)) * 2, nb = binCount();
    modal('Đi ngủ 🛏️', '<b>“Good night!”</b> (Chúc ngủ ngon!)<br>Cây đã tưới sẽ lớn thêm một ngày, và bạn được hồi đầy ⚡ stamina.' +
      (nb ? `<br>📦 Thùng bán hàng có ${nb} món (~${binValue()} 🪙) — sáng mai tiền sẽ vào ví.` : '<br><small>📦 Thùng bán hàng đang trống.</small>') +
      (cozy ? `<br>🛋️ Nhà ấm cúng: +${cozy} EXP` : '<br><small>Bày từ 3 món đồ trang trí để nhận thêm EXP khi ngủ.</small>'), [
      { label:'Ngủ 🌙', fn:() => {
        closeModal(); this.leaving = true; snd('sleep');
        const cam = this.cameras.main; cam.fadeOut(500);
        cam.once('camerafadeoutcomplete', () => sleepSummary(this, { cozy }));
      } },
      { label:'Hủy', fn:closeModal }
    ]);
  }
}

EF.host = { clk:() => clk, wx:wxNow, isOpen:() => open, modalHidden:() => $('#modal').hidden, cine:v => { open = v; CINE.on = v; }, fish:() => FISH,
  giftItems:() => listItems(S.inv), takeItem:x => { const b = S.inv[x.k]; if (!(b[x.id] > 0)) return false; if (--b[x.id] <= 0) delete b[x.id]; save(); return true; }, img:() => IMG, scene:() => activeScene(), invItems, holdSeed, bin:() => ({ n:binCount(), v:binValue() }), S:() => S, modal, closeModal, toast, snd, gainExp, save, hud, use, talk, rewardSeed, sico, crop, maxSt, LESSON, B2_LEVEL, oldWordBook };
['Lang', 'Quest', 'Story', 'Dialogue', 'Inventory'].forEach(k => EF[k].init(EF.host));
let game;
// Vòng lặp Phaser chạy trong requestAnimationFrame: chỉ một lỗi JS ném ra trong update/create/tween là vòng lặp CHẾT
// (màn hình đứng im, đen mãi). Bọc lại để lỗi chỉ được ghi log + báo một lần, game vẫn tiếp tục chạy.
function efGuardLoop(g) {
  let shown = 0;
  const wrap = fn => function (...a) { try { return fn.apply(this, a); } catch (err) { console.error('[EF] lỗi trong vòng lặp game (đã chặn để không bị treo):', err); if (shown++ < 2) { try { toast('⚠ Lỗi trong game: ' + ((err && err.message) || err)); } catch (e) {} } } };
  g.step = wrap(g.step);   // game.start() gắn g.step vào vòng lặp sau khi texture sẵn sàng
  if (g.loop && typeof g.loop.callback === 'function' && !g.loop.callback.__ef) { g.loop.callback = wrap(g.loop.callback); g.loop.callback.__ef = 1; }
}
const startGame = () => { game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game-container', pixelArt: true, backgroundColor: '#1d2b19',
  render: { pixelArt: true, antialias: false, roundPixels: false },   // không làm tròn pixel → di chuyển mượt
  input: { activePointers: 3 },
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' }, // lấp đầy khung, không còn viền
  physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false, fps: window.EF_TOUCH && EF_TOUCH.on ? 120 : 240 } }, // bước vật lý nhỏ → hết giật
  scene: [Boot, Farm, Town, Workshop, Guild, Forest, TramChim, Lake, Home]
}); efGuardLoop(game); };
const loadImg = (key, src) => new Promise(r => { const i = new Image(); i.onload = () => { IMG[key] = i; r(); }; i.onerror = r; i.src = src; });
Promise.all(['crops', 'hero', 'shop'].map(k => loadImg(k, window.ASSETS[k]))
  .concat([(document.fonts && document.fonts.load ? document.fonts.load('28px "VT323"').catch(() => 0) : Promise.resolve())])
  .concat(window.ASSET_META.crops.map(k => loadImg('ic_' + k, window.ASSETS.icons[k])))
  .concat(Object.keys(window.ASSETS.bld || {}).map(k => loadImg('b_' + k, k === 'home' ? HOUSE.house : (MK && (k === 'dinh' || k === 'seedshop') && MK[k]) || (k === 'dinh' && TW.dinh) || window.ASSETS.bld[k]))) // nhà chính: ảnh mới · tiệm hạt giống + Đình làng: bộ miền Tây (mekong_assets.js)
  .concat(['room', 'smoke'].map(k => loadImg(k, HOUSE[k])))
  .concat(Object.keys(SPR).map(k => loadImg('s_' + k, SPR[k])))
  .concat([loadImg('road', GR.road)]).concat(GR.road2 ? [loadImg('road2', GR.road2)] : [])
  .concat(MK ? ['fisher', 'boat', 'banana', 'bananaM', 'bananaS'].map(k => loadImg('mk_' + k, MK[k])) : [])
  .concat(Object.keys(VIL).map(k => loadImg('v_' + k, VIL[k].src))).concat(GLD ? [loadImg('guildroom', GLD.room)] : [])
  .concat(['tiles', 'objs', 'chars'].reduce((a, g) => a.concat(Object.keys(TC[g] || {}).map(k => loadImg('tc_' + k, TC[g][k]))), []))
  .concat(['bridge', 'pier'].filter(k => TW[k]).map(k => loadImg('t_' + k, TW[k])))
  .concat(Object.keys(TW.npc).map(k => loadImg('n_' + k, TW.npc[k]))).concat(GR.det ? [loadImg('gdet', GR.det)] : [])
  .concat(Object.keys(NAT.trees).map(k => loadImg('tr_' + k, NAT.trees[k].src)))
  .concat(Object.keys(NAT.decor).map(k => loadImg('nd_' + k, NAT.decor[k])))
  .concat(Object.keys(AN).map(k => loadImg('an_' + k, AN[k].src)))).then(() => { EF.Char.setBase(IMG.hero); return S.character.created ? Promise.resolve() : EF.UI.characterCreator(); })
  .then(() => EF.Char.prepare(IMG, S.character.appearance)).then(() => { startGame(); uiSkin(); });

// icon pixel-art cho thanh HUD (stamina, EXP, túi, bản đồ)
function uiSkin() {
  // nút HUD mới là ảnh nền (ui/hud.css) nên không đổi nội dung nút; chỉ vẽ chân dung + nhãn âm thanh
  drawPortrait();
  sndLabel();
  storyCheck();
}
// chân dung trong khung tròn: đầu + thân trên của nhân vật đã tùy chỉnh (IMG.hero, khung đứng nhìn thẳng)
function drawPortrait() {
  const cv = $('#ptCv'), M = window.ASSET_META; if (!cv || !IMG.hero) return;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, cv.width, cv.height);
  g.save(); g.beginPath(); g.arc(44, 44, 32, 0, Math.PI * 2); g.clip();
  const gr = g.createLinearGradient(0, 12, 0, 76); gr.addColorStop(0, '#8fd0e8'); gr.addColorStop(1, '#bfe6c0'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(IMG.hero, 0, 3, M.hero[0], M.hero[1] - 3, 44 - M.hero[0] / 2, 15, M.hero[0], M.hero[1] - 3);
  g.restore();
}
// ====== MENU TẠM DỪNG (nút QUIT / phím Esc) ======
function pauseMenu() {
  if (open || CINE.on) return;
  const fs = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  const btns = [
    { label:'Tiếp tục', cls:'ok', fn:closeModal },
    { label:'📜 Nhiệm vụ', fn:() => { closeModal(); questLog(); } },
    { label:'📅 Hôm nay · huy hiệu · bạn bè · album', fn:() => { closeModal(); snd('page'); EF.Daily.open(); } },
    { label:'📖 Sổ từ', fn:() => { closeModal(); snd('page'); wordBook(); } },
    { label:(AU.on ? '🔊 Tắt' : '🔇 Bật') + ' âm thanh', fn:() => { $('#sndBtn').click(); closeModal(); pauseMenu(); } },
    { label:(BGM.on ? '🎵 Tắt' : '🎵 Bật') + ' nhạc nền', fn:() => { BGM.on = !BGM.on; try { localStorage.setItem('efMusic', BGM.on ? '1' : '0'); } catch (e) {} bgmSync(); closeModal(); pauseMenu(); } }
  ];
  if (fs) btns.push({ label:'⛶ Toàn màn hình', fn:() => { closeModal(); const f = $('#fsBtn'); if (f) f.click(); } });
  btns.push({ label:'💾 Lưu & thoát', cls:'no', fn:() => { save(); modal('Đã lưu ✔', 'Tiến trình đã được lưu. Chơi tiếp hoặc tải lại trang để về màn hình đầu.', [{ label:'Chơi tiếp', cls:'ok', fn:closeModal }, { label:'Tải lại trang', fn:() => location.reload() }]); } });
  modal('Menu ⏸', 'Game đang tạm dừng.', btns);
}
$('#journalBtn').onclick = () => { if (!open) { snd('page'); EF.UI.journal(); } };
$('#bookBtn').onclick = () => { if (!open) { snd('page'); wordBook(); } };
$('#bagBtn').onclick = () => { if (!open) bag(); };
$('#questBtn').onclick = () => { if (!open) questLog(); };
$('#mapBtn').onclick = () => { if (!open) worldMap(); };
$('#quitBtn').onclick = () => { snd('click'); pauseMenu(); };
$('#minimap').onclick = () => { MM.big = !MM.big; };
const sndLabel = () => { const b = $('#sndBtn'), k = AU.on ? 'ui_sound' : 'ui_mute'; if (SPR[k]) b.innerHTML = spImg(k, 22); else b.textContent = AU.on ? '🔊' : '🔇'; };
$('#sndBtn').onclick = () => { AU.on = !AU.on; try { localStorage.setItem('efSound', AU.on ? '1' : '0'); } catch (e) {} sndLabel(); if (AU.on) snd('select'); bgmSync(); };
sndLabel();
// trình duyệt chỉ cho phát âm thanh sau lần tương tác đầu tiên
const unlockAudio = () => { au(); startMusic(); };
window.addEventListener('pointerdown', unlockAudio, { once:true });
window.addEventListener('keydown', unlockAudio, { once:true });
// iOS chỉ cho bật âm thanh sau touchend / click; và tạm dừng âm thanh khi chuyển tab để đỡ pin
['touchend', 'click'].forEach(ev => window.addEventListener(ev, () => { au(); startMusic(); if (AU.c && AU.c.state !== 'running' && AU.on) AU.c.resume(); }, { passive:true }));
document.addEventListener('visibilitychange', () => { if (!AU.c) return; try { document.hidden ? AU.c.suspend() : (AU.on && AU.c.resume()); } catch (e) {} });
// nút đổi hạt giống cho cảm ứng (giống phím ])
$('#seedBtn').onclick = () => { if (open) return; const o = owned(); if (!o.length) return; S.sel = o[(Math.max(0, o.indexOf(S.sel)) + 1) % o.length]; snd('select'); hud(); save(); };
$('#actBtn').onclick = () => { const s = activeScene(); if (s && s.act) s.act(); };
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !CINE.on) { if (open) closeModal(); else pauseMenu(); }
  const n = parseInt(e.key, 10), o = owned();
  if (!open && n >= 1 && n <= o.length) { S.sel = o[n - 1]; snd('select'); hud(); save(); }
  if (!open && (e.key === '[' || e.key === ']') && o.length) { const k = o.length; S.sel = o[(Math.max(0, o.indexOf(S.sel)) + (e.key === ']' ? 1 : k - 1)) % k]; snd('select'); hud(); save(); }
  if (!open && (e.key === 'm' || e.key === 'M')) MM.big = !MM.big;
  if (!open && (e.key === 'q' || e.key === 'Q')) questLog();
  if (!open && (e.key === 'j' || e.key === 'J')) EF.UI.journal();
  if (/^[biBI]$/.test(e.key) && !e.ctrlKey && !e.metaKey) { if (open && EF.Inventory.isOpen() && !CINE.on) closeModal(); else if (!open) bag(); }
});
hud(); EF.Daily.start();
requestAnimationFrame(fxLoop);
})();
