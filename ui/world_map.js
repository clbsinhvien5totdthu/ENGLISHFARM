// ====== BẢN ĐỒ THẾ GIỚI: tranh pixel ghép từ hình trong game + vị trí nhân vật + bấm vùng để đi tới ======
// Tọa độ vẽ theo khung 1600x1000. Thêm vùng: thêm vào REG + ROAD, vẽ thêm vật trong SPR.
(() => {
const EF = (window.EF = window.EF || {});
const W = 1600, H = 1000, Q = 4, GW = W / Q, GH = H / Q;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));

// c = tâm vùng · r = bán kính (cũng là khung để quy đổi vị trí nhân vật) · l = chỗ đặt bảng tên
const REG = {
  TramChim:{ c:[400, 205], r:[285, 125], l:[400, 70],   icon:'🦢', vi:'Tràm Chim',      en:'Tram Chim National Park', who:'Chú Tư', what:'sếu đầu đỏ, hồ sen, chòi quan sát' },
  Forest:  { c:[790, 385], r:[235, 105], l:[815, 268],  icon:'🌲', vi:'Rừng Sương',     en:'Misty Forest',            who:'Cụ Mộc', what:'hái nấm, thảo mộc' },
  Farm:    { c:[475, 640], r:[290, 120], l:[475, 508],  icon:'🌾', vi:'Nông trại',      en:'The Farm',                who:'Cô Emma', what:'nhà của bạn, ruộng, vật nuôi, hộp thư' },
  Town:    { c:[1225, 590], r:[265, 150], l:[1225, 398], icon:'🏘️', vi:'Thị trấn Sunny', en:'Sunny Town',              who:'Lily, Mia, Chef Bo, Sam, Daisy, Pete', what:'tiệm hạt giống, chợ, quầy ăn, Đình làng' },
  Lake:    { c:[690, 880], r:[270, 70],  l:[690, 792],  icon:'🎣', vi:'Hồ Trăng',       en:'Moon Lake',               who:'Chú Hai', what:'câu cá' }
};
const INSIDE = { Home:['Farm', 'trong nhà', 'inside your house'], Workshop:['Town', 'trong Plant Workshop', 'inside the Plant Workshop'], Guild:['Town', 'trong Đình làng', 'inside the Village Hall'] };
// đường nối: hướng đi từ a sang b
const ROAD = [
  { a:'Farm', b:'Forest',   d:['north', 'south'], p:[[475, 640], [560, 560], [690, 500], [790, 385]] },
  { a:'Forest', b:'TramChim', d:['north', 'south'], p:[[790, 385], [690, 340], [560, 300], [400, 205]] },
  { a:'Farm', b:'Town',     d:['east', 'west'],   p:[[475, 640], [700, 655], [935, 640], [1225, 590]] },
  { a:'Farm', b:'Lake',     d:['south', 'north'], p:[[475, 640], [500, 730], [570, 800], [690, 880]] }
];
const DIR_VI = { north:'bắc', south:'nam', east:'đông', west:'tây' };
const RIVER = [[600, 120], [900, 150], [1010, 300], [935, 470], [935, 640], [985, 790], [860, 890], [690, 890]];

// ---------- vẽ nền ----------
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const segD = (px, py, pts) => { let m = 1e9; for (let i = 1; i < pts.length; i++) { const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(px - x1 - t * dx, py - y1 - t * dy)); } return m; };
// đường gãy → cong mềm (Catmull-Rom)
const curve = pts => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
  for (let t = 0; t < 1; t += .125) o.push([0, 1].map(k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t))); }
  o.push(pts[pts.length - 1]); return o; };
ROAD.forEach(r => { r.c = curve(r.p); });
const inR = (k, x, y) => Math.hypot((x - REG[k].c[0]) / REG[k].r[0], (y - REG[k].c[1]) / REG[k].r[1]);
const terrain = () => {
  const cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
  const g = cv.getContext('2d'), im = g.createImageData(GW, GH), riv = curve(RIVER), kind = new Uint8Array(GW * GH);
  // 0 giấy · 1 cỏ · 2 nước · 3 đường · 4 rừng · 5 đồng năn · 6 cỏ sáng (làng, nông trại)
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = i * Q, y = j * Q, n = noise(i / 9, j / 9), n2 = noise(i / 22 + 50, j / 22), edge = Math.min(x, W - x, y, H - y) - n * 26 - n2 * 22;
    let k = 1;
    if (edge < 6) k = 0;
    else {
      const wob = (n - .5) * .3, tc = inR('TramChim', x, y) + wob, fo = inR('Forest', x, y) + wob, lk = inR('Lake', x, y) + wob * .8;
      if (fo < 1.08) k = 4;
      if (inR('Farm', x, y) + wob < 1.05 || inR('Town', x, y) + wob < 1.08) k = 6;
      if (tc < 1.1) k = n2 * .65 + n * .35 > .47 ? 2 : 5;
      if (lk < .98) k = 2;
      if (segD(x, y, riv) < 19 + n * 12) k = 2;
      if (ROAD.some(r => segD(x, y, r.c) < 9 + n * 6) && lk > .5) k = 3;
    }
    kind[j * GW + i] = k;
  }
  const C = { 0:[236, 217, 170], 1:[116, 163, 84], 2:[74, 152, 186], 3:[190, 146, 96], 4:[78, 128, 74], 5:[168, 172, 92], 6:[140, 186, 96] };
  const at = (i, j) => i < 0 || j < 0 || i >= GW || j >= GH ? 0 : kind[j * GW + i];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = at(i, j), h = hash(i, j), up = at(i, j - 1), dn = at(i, j + 1), si = at(i - 1, j) !== k || at(i + 1, j) !== k; let c = C[k].slice(), m = 0;
    if (k === 2) { if (up !== 2) m = -46; else if (at(i, j - 2) !== 2) m = -24; else if (h > .985 || (hash(i >> 2, j) > .955 && h > .3)) m = 38; }
    else if (k === 0) { m = h > .93 ? -10 : 0; if (up !== 0 || dn !== 0 || si) c = [120, 88, 52]; }
    else if (k === 3) { m = h > .85 ? 16 : h < .12 ? -16 : 0; if (up !== 3 || dn !== 3 || si) m = -38; }
    else { m = h > .9 ? 14 : h < .1 ? -14 : 0; if (dn === 2) c = [122, 92, 58]; }
    const o = (j * GW + i) * 4; for (let t = 0; t < 3; t++) im.data[o + t] = Math.max(0, Math.min(255, c[t] + m)); im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); return { cv, at:(x, y) => at(Math.floor(x / Q), Math.floor(y / Q)) };
};

// ---------- vật trên bản đồ: [ảnh, x, đáy y, tỉ lệ, số khung ngang, số khung dọc] ----------
const things = T => {
  const L = [], add = (...a) => L.push(a), tree = window.NATURE ? NATURE.trees : {}, nf = k => (tree[k] ? tree[k].n : 1);
  // Tràm Chim
  [[190, 180, 0], [245, 145, 1], [560, 160, 0], [610, 205, 1], [175, 285, 1], [640, 262, 0], [300, 125, 1]].forEach(p => add('tc_tram' + p[2], p[0], p[1], .8));
  add('tc_hut', 455, 215, .62); add('tc_crane_e0', 335, 262, .85); add('tc_crane_s0', 285, 250, .75); add('tc_egret_e0', 545, 268, .7); add('tc_kiosk', 480, 325, .6);
  // Rừng Sương
  for (let i = 0; i < 40; i++) { const a = i * 2.4, r = Math.sqrt((i + 6) / 46) * 1.02, x = 790 + Math.cos(a) * r * 235, y = 400 + Math.sin(a) * r * 100;
    if (T.at(x, y) === 4 && T.at(x, y - 24) !== 3 && T.at(x - 20, y) !== 3 && T.at(x + 20, y) !== 3) add(i % 3 ? 'tr_pine' : 'tr_tree', x, y, 1.05, nf(i % 3 ? 'pine' : 'tree')); }
  // Nông trại
  add('b_home', 300, 640, .95); add('mk_bananaM', 215, 690, .8); add('mk_bananaS', 640, 585, .9); add('field', 590, 735, 1); add('an_sheep', 330, 712, 1.2, 3, 4); add('an_rooster', 392, 725, 1.2, 3, 4); add('tr_blossom', 395, 575, .95, nf('blossom'));
  // Thị trấn
  add('b_seedshop', 1060, 570, .52); add('v_homes', 1235, 535, .42); add('v_mill', 1430, 560, .62); add('v_food', 1130, 705, .5); add('b_dinh', 1310, 715, .62); add('v_school', 1480, 700, .5); add('t_bridge', 940, 684, 1.05);
  // Hồ Trăng
  add('mk_boat', 760, 900, .62); add('mk_fisher', 480, 905, .6); add('tc_lotus0', 610, 895, .7); add('tc_lotus1', 860, 915, .7); add('tc_padf0', 655, 925, .9);
  // rìa bản đồ
  [[1130, 170], [1200, 215], [1270, 160], [1350, 220], [1430, 170], [1500, 240], [1090, 255], [1170, 850], [1260, 900], [1350, 850], [1440, 905], [1500, 840], [120, 480], [150, 850], [230, 900], [320, 860], [110, 760]].forEach((p, i) => add(i % 2 ? 'tr_tree' : 'tr_pine', p[0], p[1], 1.05, nf(i % 2 ? 'tree' : 'pine')));
  // sen, súng rải trên nước Tràm Chim
  for (let i = 0; i < 70; i++) { const x = 130 + hash(i, 7) * 540, y = 110 + hash(i, 9) * 210; if (inR('TramChim', x, y) < 1 && [0, -26, 26].every(d => T.at(x + d, y) === 2) && T.at(x, y - 12) === 2) add(i % 3 ? 'tc_padf' + i % 3 : 'tc_lotus' + i % 2, x, y + 8, .62); }
  return L.sort((a, b) => a[2] - b[2]);
};
let art = null;   // chỉ vẽ một lần
const paint = () => {
  if (art) return art;
  const IMG = EF.host.img(), cv = document.createElement('canvas'), T = terrain(); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(T.cv, 0, 0, W, H);
  things(T).forEach(([k, x, y, s, nx, ny]) => {
    if (k === 'field') {   // ruộng
      g.fillStyle = '#6b4526'; g.fillRect(x - 92, y - 104, 184, 104); for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { g.fillStyle = '#87592f'; g.fillRect(x - 84 + c * 25, y - 96 + r * 24, 20, 16); g.fillStyle = r % 2 ? '#7fc455' : '#e8b63c'; g.fillRect(x - 78 + c * 25, y - 102 + r * 24, 8, 12); } return; }
    const i = IMG[k]; if (!i) return;
    const w = i.width / (nx || 1), h = i.height / (ny || 1);
    g.fillStyle = 'rgba(20,40,20,.22)'; if (!/lotus|pad|bridge|boat/.test(k)) { g.beginPath(); g.ellipse(x, y - 3, w * s * .4, 8, 0, 0, 7); g.fill(); }
    g.drawImage(i, 0, 0, w, h, Math.round(x - w * s / 2), Math.round(y - h * s), Math.round(w * s), Math.round(h * s));
  });
  // la bàn
  g.save(); g.translate(1450, 100); g.fillStyle = 'rgba(255,248,225,.92)'; g.strokeStyle = '#6b4526'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); g.stroke();
  [['#c0392b', 0], ['#6b4526', 1], ['#6b4526', 2], ['#6b4526', 3]].forEach(([c, r]) => { g.save(); g.rotate(r * Math.PI / 2); g.fillStyle = c; g.beginPath(); g.moveTo(0, -34); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); g.restore(); });
  g.fillStyle = '#4a2f18'; g.font = 'bold 22px VT323, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['N', 0, -45], ['S', 0, 46], ['E', 46, 0], ['W', -46, 0]].forEach(t => g.fillText(t[0], t[1], t[2])); g.restore();
  return (art = cv);
};

// ---------- đường đi ----------
const route = (a, b) => {   // tìm theo chiều rộng → [{ to, dir, pts }]
  const seen = { [a]:[] }, q = [a];
  while (q.length) { const k = q.shift(); if (k === b) return seen[k];
    ROAD.forEach(r => { const f = r.a === k, t = f ? r.b : r.b === k ? r.a : null; if (!t || seen[t]) return; seen[t] = seen[k].concat([{ from:k, to:t, dir:r.d[f ? 0 : 1], pts:f ? r.c : r.c.slice().reverse() }]); q.push(t); }); }
  return [];
};
const steps = rt => { const g = []; rt.forEach(s => { const l = g[g.length - 1]; if (l && l.d === s.dir) l.n++; else g.push({ d:s.dir, n:1 }); });
  return { en:'Go ' + g.map((s, i) => (i ? 'then go ' : '') + s.d + (s.n > 1 ? ' twice' : '')).join(', ') + '.', vi:'Đi về hướng ' + g.map(s => DIR_VI[s.d] + (s.n > 1 ? ' ' + s.n + ' lần' : '')).join(', rồi hướng ') + '.' }; };

// vùng có nhiệm vụ đang làm
const QUEST_AT = { grow_four:'Farm', road_to_tramchim:'TramChim', voice_for_cranes:'TramChim' };
const target = () => { const ch = EF.Story.chapter(); if (!ch) return null; const q = EF.Quest.nextTodo(EF.Story.index()); return (q && QUEST_AT[q]) || ch.giver.split(':')[0]; };

// ---------- vị trí người chơi ----------
const place = sc => {
  const key = sc.scene.key, ins = INSIDE[key], reg = ins ? ins[0] : key, R = REG[reg]; if (!R) return null;
  if (ins) { const at = { Home:[300, 668], Workshop:[1060, 600], Guild:[1310, 738] }[key]; return { reg, x:at[0], y:at[1], en:`You are ${ins[2]}.`, vi:`Bạn đang ở ${ins[1]}.` }; }
  const fx = Math.max(0, Math.min(1, sc.player.x / sc.W)), fy = Math.max(0, Math.min(1, sc.player.y / sc.H));
  const ns = fy < .36 ? 'north' : fy > .64 ? 'south' : '', ew = fx < .36 ? 'west' : fx > .64 ? 'east' : '', d = ns + ew;
  const vi = [ew && DIR_VI[ew], ns && DIR_VI[ns]].filter(Boolean).join(' ');
  return { reg, x:R.c[0] + (fx - .5) * R.r[0] * 1.35, y:R.c[1] + (fy - .5) * R.r[1] * 1.35 + 20,
    en:`You are in the ${d || 'middle'} of ${R.en.replace(/^The /, 'the ')}.`, vi:`Bạn đang ở ${d ? 'phía ' + vi : 'giữa'} ${R.vi}.` };
};

EF.UI = EF.UI || {};
EF.UI.worldMap = () => {
  const Ho = EF.host, sc = Ho.scene(), S = Ho.S(), me = sc && place(sc); if (!me) return;
  const tg = target(), name = S.character.name || 'Gardener', pc = (v, t) => (v / t * 100).toFixed(2) + '%';
  const ch = EF.Story.chapter(); let sel = null, moving = false;
  const html = `<div class="wm-me"><canvas class="wm-face" width="44" height="44"></canvas><div><b>${esc(name)}</b> <span class="wm-lv">Lv ${S.lvl}</span><br><b class="wm-en">“${esc(me.en)}”</b> <small>${esc(me.vi)}</small></div></div>
  <div class="wm-view"><div class="wm-map"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline class="wm-r0"/><polyline class="wm-r1"/></svg>` +
    Object.keys(REG).map(k => { const R = REG[k]; return `<button type="button" class="wm-reg${k === me.reg ? ' here' : ''}" data-k="${k}" style="left:${pc(R.c[0] - R.r[0], W)};top:${pc(R.l[1] - 26, H)};width:${pc(R.r[0] * 2, W)};height:${pc(R.c[1] + R.r[1] - R.l[1] + 26, H)}" aria-label="${esc(R.vi + ' – ' + R.en)}"><span class="wm-sign">${R.icon} ${esc(R.vi)}${k === tg ? ' <i class="wm-q" title="Nhiệm vụ">❗</i>' : ''}</span></button>`; }).join('') +
    `<div class="wm-pin" style="left:${pc(me.x, W)};top:${pc(me.y, H)}"><span>${esc(name)}</span><canvas width="40" height="56"></canvas></div></div></div><div class="wm-info" aria-live="polite"></div>`;
  const goTo = async () => {
    if (!sel || moving) return; moving = true;
    const rt = route(me.reg, sel), last = rt[rt.length - 1], from = last ? last.from : sc.scene.key, pin = $('.wm-pin');
    if (rt.length && pin.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      const pts = [[me.x, me.y]].concat(...rt.map(s => s.pts.slice(3)));
      const an = pin.animate(pts.map(p => ({ left:pc(p[0], W), top:pc(p[1], H) })), { duration:500 + rt.length * 450, easing:'ease-in-out', fill:'forwards' });
      await Promise.race([an.finished.catch(() => 0), new Promise(r => setTimeout(r, 700 + rt.length * 500))]);
      if (!pin.isConnected) return;   // người chơi đã đóng bản đồ giữa chừng
    }
    Ho.closeModal(); sc.go(sel, from);
  };
  Ho.modal('🗺️ Bản đồ thế giới', html, [{ label:'Đi tới', cls:'ok', fn:goTo }, { label:'Đóng', fn:Ho.closeModal }], false, '-');
  const root = document.getElementById('farm-app'), $ = q => root.querySelector(q), card = $('.card'), go = $('#mBtns button'), map = $('.wm-map'); card.classList.add('wmap'); card.scrollTop = 0;
  map.prepend(paint());
  // nhân vật: khung đứng nhìn thẳng của sprite đã tùy chỉnh
  const M = window.ASSET_META.hero, hero = Ho.img().hero, g1 = $('.wm-pin canvas').getContext('2d'), g2 = $('.wm-face').getContext('2d');
  g1.imageSmoothingEnabled = g2.imageSmoothingEnabled = false; g1.drawImage(hero, 0, 0, M[0], M[1], (40 - M[0]) / 2, 56 - M[1], M[0], M[1]); g2.drawImage(hero, 0, 3, M[0], 36, (44 - M[0]) / 2, 6, M[0], 36);
  const pick = k => {
    if (moving) return; sel = k; const R = REG[k], here = k === me.reg, inside = here && sc.scene.key !== k, rt = here ? [] : route(me.reg, k), st = rt.length ? steps(rt) : null;
    root.querySelectorAll('.wm-reg').forEach(b => b.classList.toggle('sel', b.dataset.k === k));
    const line = rt.length ? [[me.x, me.y]].concat(...rt.map(s => s.pts.slice(3))).map(p => p.map(Math.round).join(',')).join(' ') : ''; ['.wm-r0', '.wm-r1'].forEach(q => $(q).setAttribute('points', line));
    $('.wm-info').innerHTML = `<b>${R.icon} ${esc(R.vi)}</b> · <span>${esc(R.en)}</span>${here ? ' <em class="wm-tag">📍 Bạn ở đây</em>' : ''}<br><small>👥 ${esc(R.who)} · ✨ ${esc(R.what)}</small>` + (st ? `<br><b class="wm-en">“${st.en}”</b> <small>${st.vi}</small>` : '') + (k === tg && ch ? `<br><small class="wm-goal">❗ Chương ${ch.no}: ${esc(EF.Story.goal())}</small>` : '');
    go.disabled = here && !inside; go.textContent = here ? (inside ? '🚪 Ra ngoài' : '📍 Bạn đang ở đây') : '🚶 Đi tới ' + R.vi;
  };
  root.querySelectorAll('.wm-reg').forEach(b => { b.onclick = () => { Ho.snd('click'); pick(b.dataset.k); }; });
  pick(tg && tg !== me.reg ? tg : me.reg);
  const v = $('.wm-view'); v.scrollLeft = me.x / W * map.offsetWidth - v.clientWidth / 2;   // màn hình hẹp: cuộn tới nhân vật
};
})();
