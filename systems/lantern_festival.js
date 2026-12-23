// ====== LỄ HỘI ĐÈN LỒNG (kết chương 8): mỗi chiếc đèn trên sông mang một từ bạn đã học ======
// Vẽ cảnh ở độ phân giải thấp (cao 270 điểm ảnh) rồi phóng to; chữ vẽ ở độ phân giải thật cho dễ đọc.
(() => {
const EF = (window.EF = window.EF || {});
const F = EF.Festival = {};
const H = () => EF.host, esc = s => EF.Life.esc(s);
const VH = 270, BANK = 214, FAR = 138;                 // bờ gần · bờ xa
const WISHES = ['I am brave enough to speak.', 'Thank you, my dear village.', 'Every word is a small light.'];
const EXTRA = ['home', 'river', 'friend', 'brave', 'light', 'garden', 'listen', 'story'];
const COLS = [['#ff8fb0', '#ffc3d3'], ['#ffb347', '#ffe0a0'], ['#ff6f61', '#ffb3a0'], ['#c79bff', '#e6d2ff'], ['#7fd6c2', '#c8f5e6']];

F.unlocked = () => { const s = H().S().story; return EF.Story.finished() || (s.finalWords || []).length > 0; };
// từ đã học: Quả trước, rồi Mầm, rồi Hạt; tối đa 22
const words = () => {
  const W = EF.Lang.data().words, a = Object.keys(W).filter(w => EF.vocabByEn(w)).sort((x, y) => W[y].st - W[x].st || W[y].c - W[x].c).slice(0, 22);
  return a.length >= 6 ? a : a.concat(EXTRA.filter(x => !a.includes(x))).slice(0, 10);
};

F.play = fin => {
  const el = document.querySelector('#farm-app #cine'), host = H(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  host.closeModal(); host.cine(true); el.hidden = false; el.className = 'fest';
  el.innerHTML = '<canvas class="ft-cv"></canvas><div class="ft-cap" aria-live="polite"></div><div class="ft-word" hidden></div><div class="ft-count" hidden></div><div class="ft-ask" hidden></div><button type="button" class="ft-skip">⏭ Bỏ qua</button>';
  const cv = el.querySelector('.ft-cv'), g = cv.getContext('2d'), low = document.createElement('canvas'), q = low.getContext('2d');
  const cap = el.querySelector('.ft-cap'), wd = el.querySelector('.ft-word'), cnt = el.querySelector('.ft-count'), ask = el.querySelector('.ft-ask'), skip = el.querySelector('.ft-skip');
  let K = 1, VW = 480, dead = false, t0 = performance.now(), last = t0, fade = 0, timers = [], released = 0;
  const list = words(), lan = [], sky = [], I = host.img();
  const later = (ms, fn) => timers.push(setTimeout(() => { if (!dead) fn(); }, ms));
  const fit = () => { const r = el.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d)); K = cv.height / VH; VW = Math.ceil(cv.width / K); low.width = VW; low.height = VH; back = null; };
  let back = null;

  // ---- nền tĩnh: trời, trăng, hàng cây, Đình làng, bờ ----
  const paintBack = () => {
    back = document.createElement('canvas'); back.width = VW; back.height = VH; const b = back.getContext('2d'), R = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), w, h); };
    b.imageSmoothingEnabled = false; let sd = 9; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    ['#0b1038', '#101747', '#172057', '#202a68', '#2c3478', '#3d3f86', '#544b90', '#6d5693'].forEach((c, i) => R(0, i * 18, VW, 18, c));
    for (let i = 0; i < 90; i++) R(rn() * VW, rn() * 96, 1, 1, rn() < .3 ? '#ffffff' : '#9fb0e6');
    const mx = VW * .78, my = 38; for (let y = -15; y <= 15; y++) { const w = Math.floor(Math.sqrt(225 - y * y)); R(mx - w, my + y, w * 2, 1, '#fff3cf'); } R(mx - 7, my - 5, 5, 4, '#ecd9a8'); R(mx + 3, my + 3, 6, 4, '#ecd9a8'); R(mx - 2, my - 10, 3, 2, '#ecd9a8');
    for (let x = -10; x < VW + 10; x += 5) { const h = 20 + Math.sin(x / 23) * 7 + rn() * 9; R(x, FAR - h, 6, h, '#17224a'); }
    for (let x = 14; x < VW; x += 46 + rn() * 40) { const h = 34 + rn() * 16; R(x, FAR - h, 2, h, '#121a3c'); [[-9, 3], [-7, 0], [3, 0], [5, 3]].forEach(([a, c]) => R(x + a, FAR - h + c, 6, 2, '#121a3c')); R(x - 4, FAR - h - 2, 9, 2, '#121a3c'); }
    R(0, FAR - 6, VW, 8, '#24452f'); R(0, FAR - 6, VW, 1, '#3c6a43');
    const im = I.b_dinh; if (im) { const w = Math.round(im.width * .5), h = Math.round(im.height * .5), x = Math.round(VW / 2 - w / 2); b.filter = 'brightness(.72) saturate(.9)'; b.drawImage(im, x, FAR - h + 1, w, h); b.filter = 'none'; }
    // bờ gần
    for (let x = 0; x < VW; x++) { const y = BANK + Math.round(Math.sin(x / 31) * 3 + Math.sin(x / 9)); R(x, y, 1, VH - y, '#2a5a38'); R(x, y, 1, 2, '#4f8a4c'); }
    for (let i = 0; i < 160; i++) R(rn() * VW, BANK + 8 + rn() * 46, 1, 2, rn() < .5 ? '#3d7646' : '#1f4a2f');
  };
  const glow = (x, y, r, c, a) => { const gr = q.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'lighter'; q.globalAlpha = a; q.fillStyle = gr; q.fillRect(x - r, y - r, r * 2, r * 2); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; };
  // đèn hoa sen
  const lotus = (x, y, s, c, fl) => {
    const P = (a, b, w, h, col) => { q.fillStyle = col; q.fillRect(Math.round(x + a * s), Math.round(y + b * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))); };
    P(-8, 0, 16, 2, '#2d6a4a'); P(-7, -4, 4, 5, c[0]); P(3, -4, 4, 5, c[0]); P(-4, -7, 8, 8, c[1]); P(-5, -5, 2, 5, c[0]); P(3, -5, 2, 5, c[0]); P(-1, -10 - fl, 2, 4 + fl, '#fff6b8'); P(-1, -7, 2, 3, '#ffb347');
  };

  const LANE = [-.4, .16, -.16, .4, -.28, .28, -.4, .16, -.16, .4];   // hai đèn liên tiếp luôn cách xa nhau
  const add = (text, main) => {
    const i = released++, c = COLS[i % COLS.length], side = main ? 0 : LANE[i % LANE.length] + (Math.random() - .5) * .03;
    lan.push({ text, main, c, x:.5 + side, tx:.5 + side * .86, p:0, a:0, v:main ? .03 : .042 + Math.random() * .008, ph:Math.random() * 6 });
    if (i % 3 === 0) sky.push({ x:.08 + Math.random() * .84, y:FAR - 12, v:5 + Math.random() * 4, ph:Math.random() * 6 });
    host.snd('lantern'); if (!main) { cnt.hidden = false; cnt.textContent = `🏮 ${i} / ${list.length} từ của bạn`; }
  };
  const at = l => { const e = 1 - Math.pow(1 - Math.min(1, l.p), 1.6); return { x:VW * (l.x + (l.tx - l.x) * e),   // x lưu theo tỉ lệ để xoay điện thoại không lệch
       y:BANK - 4 - e * (BANK - FAR - 14), s:(l.main ? 1.5 : 1.15) * (1 - e * .62) }; };

  const frame = now => {
    if (dead) return; const dt = Math.min(.1, (now - last) / 1000), t = (now - t0) / 1000; last = now; fade = Math.min(1, fade + dt * .8);
    if (!back) paintBack();
    q.imageSmoothingEnabled = false; q.drawImage(back, 0, 0);
    // sông + bóng trăng
    for (let y = FAR + 2; y < BANK + 5; y += 3) { const k = (y - FAR) / (BANK - FAR); q.fillStyle = `rgb(${18 + k * 10 | 0},${34 + k * 26 | 0},${84 + k * 22 | 0})`; q.fillRect(0, y, VW, 3); }
    for (let i = 0; i < 46; i++) { const y = FAR + 5 + (i * 37 % (BANK - FAR - 8)), x = ((i * 97 + t * (still ? 0 : 4 + i % 5)) % (VW + 30)) - 15; q.fillStyle = 'rgba(150,185,240,.22)'; q.fillRect(x | 0, y, 6 + (i % 4) * 4, 1); }
    for (let i = 0; i < 15; i++) { const w = 5 + Math.sin(t * 2 + i) * 4 + i * .7; q.fillStyle = 'rgba(255,240,195,.34)'; q.fillRect((VW * .78 - w / 2) | 0, FAR + 5 + i * 5, w | 0, 1); }
    // vẽ lại mép bờ gần đè lên nước
    q.drawImage(back, 0, BANK - 4, VW, VH - BANK + 4, 0, BANK - 4, VW, VH - BANK + 4);
    for (let x = 0; x < VW; x += 3) { const y = BANK + Math.round(Math.sin(x / 31) * 3 + Math.sin(x / 9)); if (y > BANK - 4) { q.fillStyle = 'rgb(28,59,105)'; q.fillRect(x, BANK - 4, 3, y - BANK + 4); } }
    // dây đèn quanh Đình
    for (let i = 0; i < 13; i++) { const x = VW / 2 - 96 + i * 16, y = FAR - 30 + Math.abs(i - 6) * -1.2 + Math.sin(i) * 2; q.fillStyle = '#ff5a36'; q.fillRect(x - 1, y, 3, 4); q.fillStyle = '#ffe08a'; q.fillRect(x, y + 1, 1, 2); glow(x, y + 2, 9, '#ff9a4a', .45 + .15 * Math.sin(t * 3 + i)); }
    glow(VW / 2, FAR - 14, 74, '#ffb45a', .3);
    // đèn trời
    sky.forEach(s => { s.y -= s.v * dt; const x = VW * s.x + Math.sin(t * .6 + s.ph) * 5; if (s.y < -8) return; q.fillStyle = '#ffb45a'; q.fillRect(x - 2 | 0, s.y | 0, 5, 6); q.fillStyle = '#fff0b8'; q.fillRect(x - 1 | 0, s.y + 3 | 0, 3, 3); glow(x, s.y + 3, 12, '#ff9a3c', .5); });
    // đèn sông: xa trước, gần sau
    lan.forEach(l => { l.p += l.v * dt * (still ? 2 : 1) * (l.p < .12 ? 2.4 : 1); }); lan.sort((a, b) => b.p - a.p);
    lan.forEach(l => { const o = at(l), by = Math.sin(t * 1.6 + l.ph) * .9; for (let i = 0; i < 5; i++) { q.fillStyle = 'rgba(255,190,110,.26)'; q.fillRect(o.x - (4 - i * .5) * o.s | 0, o.y + 3 + i * 3 | 0, (8 - i) * o.s | 0, 1); } lotus(o.x, o.y + by, o.s, l.c, Math.sin(t * 9 + l.ph) > .2 ? 1 : 0); glow(o.x, o.y - 6 * o.s + by, 24 * o.s, l.c[0], .5); });
    // dân làng đứng hai bên, bạn ở giữa quay mặt ra sông
    const V = VW < 300 ? ['lily', 'emma', null, null, 'hai', 'moss'] : ['moss', 'lily', 'chef', 'daisy', 'emma', null, null, 'ben', 'hai', 'mia', 'pete', 'rose'], gap = Math.min(34, VW / (V.length + .5));   // màn hình dọc: ít người hơn cho khỏi chen
    V.forEach((k, i) => { const im = k && I['s_' + k]; if (!im) return; const x = VW / 2 + (i - (V.length - 1) / 2) * gap, hop = still ? 0 : Math.max(0, Math.sin(t * 2.2 + i * 1.3)) * 1.5; q.fillStyle = 'rgba(0,0,0,.28)'; q.fillRect(x - 9 | 0, 259 + (i % 2) * 3, 18, 3); q.drawImage(im, Math.round(x - im.width / 2), Math.round(213 + (i % 2) * 3 - hop)); });
    const A = window.ASSET_META.hero, up = window.ASSET_META.heroAnim.up; if (I.hero) { q.fillStyle = 'rgba(0,0,0,.3)'; q.fillRect(VW / 2 - 10, 264, 20, 3); q.drawImage(I.hero, up.idle * A[0], up.row * A[1], A[0], A[1], Math.round(VW / 2 - A[0] / 2), 204, A[0], A[1]); }
    // phóng to ra màn hình + chữ
    g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.fillStyle = '#060a22'; g.fillRect(0, 0, cv.width, cv.height); g.globalAlpha = fade; g.drawImage(low, 0, 0, VW * K, VH * K);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    // chữ: đèn của bạn trước, rồi đèn gần tới đèn xa; chữ nào bị đè thì mờ đi
    const box = [];
    lan.slice().sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0) || a.p - b.p).forEach(l => {
      const o = at(l), fs = Math.max(11, (l.main ? 11 : 13) * o.s) * K * .92, y = (o.y - 13 * o.s) * K;
      l.px = o.x * K; l.py = (o.y - 5 * o.s) * K; l.pr = Math.max(22, 15 * o.s * K);
      g.font = `${fs}px VT323, monospace`; const w = g.measureText(l.text).width / 2 + K * 2, gone = l.main && l.p > .55, hit = gone || box.some(b => Math.abs(b[0] - l.px) < b[2] + w && Math.abs(b[1] - y) < (b[3] + fs) * .42);
      if (!hit) box.push([l.px, y, w, fs]);
      l.a += ((hit ? 0 : l.p > .82 ? Math.max(.25, 1 - (l.p - .82) * 4) : 1) - l.a) * Math.min(1, dt * 6); if (l.a < .03) return;
      g.globalAlpha = fade * l.a; g.lineWidth = K * 1.5; g.strokeStyle = '#1a1030'; g.strokeText(l.text, l.px, y); g.fillStyle = l.main ? '#fff3b0' : '#ffffff'; g.fillText(l.text, l.px, y);
    });
    g.globalAlpha = 1; requestAnimationFrame(frame);
  };

  const say = (en, vi, who) => { cap.innerHTML = `<b>${esc(en)}</b><span>${esc(vi)}</span>`; cap.classList.remove('on'); void cap.offsetWidth; cap.classList.add('on'); if (who && EF.Speech) EF.Speech.say(en, who); };
  const end = () => { if (dead) return; dead = true; timers.forEach(clearTimeout); window.removeEventListener('resize', fit); if (EF.Speech) EF.Speech.stop(); el.hidden = true; el.innerHTML = ''; el.className = ''; host.cine(false); host.hud();
    if (EF.Daily) EF.Daily.track('lantern'); if (fin) fin(); };
  skip.onclick = end;
  // chạm vào đèn → xem nghĩa và nghe
  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
    const l = lan.filter(a => a.px && Math.hypot(a.px - x, a.py - y) < a.pr * 1.4).sort((a, b) => Math.hypot(a.px - x, a.py - y) - Math.hypot(b.px - x, b.py - y))[0]; if (!l) return;
    const w = EF.vocabByEn(l.text); wd.innerHTML = `<b>${esc(l.text)}</b>${w ? `<span>${esc(w.vi)}</span>` : ''}`; wd.hidden = false; clearTimeout(wd._t); wd._t = setTimeout(() => { wd.hidden = true; }, 3200); if (EF.Speech) EF.Speech.say(l.text, 'emma'); });

  const release = wish => {
    ask.hidden = true; ask.innerHTML = ''; host.S().story.lantern = wish; host.save();
    add(wish, true); say('Your lantern leads the way.', 'Chiếc đèn của bạn dẫn đường.', 'emma');
    const gap = Math.max(650, Math.min(1300, 20000 / list.length)); list.forEach((w, i) => later(3200 + i * gap, () => add(w, false)));
    later(4200, () => say('Look! Every light is a word you know.', 'Nhìn kìa! Mỗi ánh đèn là một từ bạn biết.'));
    later(9500, () => say('Touch a lantern to hear it.', 'Chạm vào một chiếc đèn để nghe.'));
    later(3200 + list.length * gap + 1500, () => { say(EF.CLOSING, 'Khu vườn nuôi ta bằng hoa trái. Cộng đồng nuôi lớn sự tự tin. Và ngôn ngữ lớn lên mỗi khi ai đó dám cất lời.', 'grandpa'); skip.textContent = 'Về làng 🌾'; skip.classList.add('go'); host.snd('levelup'); });
  };
  const askWish = () => {
    const lastW = (host.S().story.finalWords || []).slice(-1)[0] || '';
    ask.innerHTML = `<b>✍️ Write on your lantern</b><small>Viết điều bạn muốn gửi theo dòng sông (bằng tiếng Anh).</small><input id="ftIn" maxlength="44" placeholder="My wish is…" value="${esc(lastW.slice(0, 44))}"><div>${WISHES.map(w => `<button type="button" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div><button type="button" class="ft-go">Thả đèn 🏮</button>`;
    ask.hidden = false; const n = ask.querySelector('#ftIn'); ['keydown', 'keyup', 'keypress'].forEach(k => n.addEventListener(k, e => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Enter') go(); }));
    const go = () => release((n.value.trim() || WISHES[0]).slice(0, 44));
    ask.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => { n.value = b.dataset.w; host.snd('select'); }; }); ask.querySelector('.ft-go').onclick = go; if (!(window.EF_TOUCH && EF_TOUCH.on)) n.focus();
  };
  fit(); window.addEventListener('resize', fit); requestAnimationFrame(frame);
  host.snd('bellsDusk');
  later(600, () => say('Tonight, the whole village is here.', 'Đêm nay, cả làng đều có mặt.', 'emma'));
  later(4300, () => say('Each lantern carries a word you have learned.', 'Mỗi chiếc đèn mang một từ bạn đã học.', 'emma'));
  later(8200, () => { cap.classList.remove('on'); askWish(); });
  F._debug = { lan, askWish, release };
};
})();
