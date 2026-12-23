// ====== ĐỜI SỐNG LÀNG: bong bóng chào hỏi, biểu cảm, độ thân thiết, tặng quà, chuyện riêng, âm thanh vùng ======
// Dữ liệu câu chữ: data/life_data.js · game.js gọi EF.Life.update() mỗi khung hình · story_system.js gọi EF.Life.menu() khi mở menu NPC
(() => {
const EF = (window.EF = window.EF || {});
const V = EF.Life = {};
const H = () => EF.host;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
V.name = s => s === s.toUpperCase() ? s[0] + s.slice(1).toLowerCase() : s;   // CARROT → Carrot
V.esc = esc; V.shuffle = shuffle; V.rnd = rnd;

// dữ liệu lưu của cả nhóm tính năng này (tự bổ sung cho save cũ)
V.data = () => {
  const S = H().S(), L = S.life = S.life || {};
  ['tot', 'met', 'gift', 'talk', 'stories', 'badges', 'daily', 'album', 'streak'].forEach(k => { if (!L[k] || typeof L[k] !== 'object') L[k] = {}; });
  return L;
};

// ---------- Độ thân thiết ----------
const NEED = [2, 5, 9, 14, 20];                       // điểm cần cho 1..5 tim
const NPC_AT = { ben:'sam' };                         // khóa sprite → mã nhân vật
const FRIENDS = Object.keys(EF.GIFTS);
const TITLE = { emma:'Teacher Emma', lily:'Lily · Plant Workshop', mia:'Mia · Market Keeper', hai:'Captain Hai', moss:'Elder Moss', guide:'Chú Tư · Hướng dẫn viên', chef:'Chef Bo', sam:'Sam · Exchange Student', pete:'Pete · English Corner', daisy:'Daisy 🌸' };
V.FRIENDS = FRIENDS;
V.points = id => (H().S().relationships || {})[id] || 0;
V.hearts = id => NEED.filter(n => V.points(id) >= n).length;
V.bar = id => { const h = V.hearts(id); return `<span class="lf-hearts" aria-label="${h} trên 5 tim">${'❤️'.repeat(h)}${'🤍'.repeat(5 - h)}</span>`; };
V.add = (id, n) => {
  const S = H().S(); if (!EF.GIFTS[id] || !n) return;
  S.relationships = S.relationships || {}; const a = V.hearts(id);
  S.relationships[id] = V.points(id) + n; const b = V.hearts(id);
  V.emote(id, '❤️');
  if (b > a) { H().snd('levelup'); H().toast(`❤️ ${b} tim với ${EF.NPCS[id].name}!` + ((EF.FRIEND_STORIES[id] || []).some(s => s.h === b) ? ' Có chuyện mới để nghe.' : '')); }
  if (EF.Daily) EF.Daily.check();
};
// lần nói chuyện đầu tiên trong ngày: +1 điểm
V.talked = id => { const L = V.data(), S = H().S(); if (!EF.GIFTS[id] || L.talk[id] === S.day) return; L.talk[id] = S.day; V.add(id, 1); if (EF.Daily) EF.Daily.track('chat'); H().save(); };

// các nút thêm vào menu NPC
V.menu = (id, back) => {
  const out = [];
  if (id === 'hai') out.push({ label:'🎧 Nghe tên cá — bắt đúng con', fn:() => EF.Listen.fish(back) });
  if (id === 'chef') out.push({ label:'🎧 Nghe gọi món — chọn nguyên liệu', fn:() => EF.Listen.kitchen(back) });
  if (id === 'guide') out.push({ label:'📷 Album ảnh Tràm Chim', fn:() => EF.Album.open(back) });
  if (id === 'dinh' && EF.Festival && EF.Festival.unlocked()) out.push({ label:'🏮 Lễ hội đèn lồng', fn:() => EF.Festival.play() });
  if (!EF.GIFTS[id]) return out;
  const h = V.hearts(id), L = V.data(), S = H().S();
  (EF.FRIEND_STORIES[id] || []).forEach(s => {
    const open = h >= s.h, seen = L.stories[id + s.h];
    out.push({ label:open ? `${seen ? '✔' : '💛'} ${s.title}` : `🔒 Chuyện riêng (cần ${s.h} tim)`, off:!open, fn:() => V.story(id, s, back) });
  });
  const given = L.gift[id] === S.day;
  out.push({ label:given ? '🎁 Hôm nay đã tặng quà rồi' : '🎁 Tặng quà', off:given, fn:() => V.gift(id, back) });
  return out;
};

// ---------- Tặng quà: chọn món → chọn lời nói ----------
V.gift = (id, back) => {
  const items = H().giftItems().map(x => Object.assign({}, x, { en:V.name(x.en) })), t = TITLE[id];
  if (!items.length) return H().modal(t, `<b>“You do not have to bring me anything!”</b><br>Túi bạn chưa có gì để tặng. Hãy thu hoạch, câu cá hoặc chơi với vật nuôi nhé.`, [{ label:'↩ Quay lại', fn:back }], false, id);
  H().modal(t, `<b>Bạn muốn tặng gì?</b><br><small>${V.bar(id)} · Mỗi người có món thích riêng. Hãy thử và nhớ nhé.</small>`,
    items.map(x => ({ html:`${x.ic} ${esc(x.en)} <small>(${esc(x.vi)}) ×${x.n}</small>`, fn:() => say(id, x, back) })).concat({ label:'↩ Quay lại', fn:back }), false, id);
};
const say = (id, x, back) => {
  const g = rnd(EF.GIFT_SAY), t = TITLE[id];
  const ask = (note, off) => H().modal(t, `<div class="big">${x.ic}</div><b>Bạn sẽ nói gì khi tặng ${esc(x.en)}?</b>${note || ''}`,
    order.map(o => ({ label:o, off:off.includes(o), fn:() => { if (o === g.ok) return give(); H().snd('wrong'); ask(`<br><em>Chưa ổn. ${esc(g.why)}</em>`, off.concat(o)); } })).concat({ label:'↩ Quay lại', fn:() => V.gift(id, back) }), false, id);
  const order = shuffle([g.ok].concat(g.bad));
  const give = () => {
    if (!H().takeItem(x)) return V.gift(id, back);
    const G = EF.GIFTS[id], k = x.id === 'boot' ? 'boot' : G.love.includes(x.id) ? 'love' : G.like.includes(x.id) ? 'like' : 'ok', n = { love:3, like:2, ok:1, boot:0 }[k], r = EF.GIFT_REPLY[k];
    V.data().gift[id] = H().S().day; H().save();
    H().snd(k === 'boot' ? 'quack' : 'harvest');
    H().modal(t, `<div class="big">${x.ic}</div><b>“${esc(r[0])}”</b><br>${esc(r[1])}<br><small>${n ? '❤️ +' + n + ' điểm thân thiết' : '😅 Lần sau thử món khác nhé.'}</small><br><small>💡 ${esc(g.why)}</small>`, [{ label:'You’re welcome! 😊', cls:'ok', fn:back }], false, id);
    if (EF.Speech) EF.Speech.say(r[0], id);
    V.add(id, n); H().gainExp(3); if (EF.Daily) EF.Daily.track('gift');
  };
  ask('', []);
};

// ---------- Chuyện riêng ----------
V.story = (id, s, back) => {
  const t = TITLE[id]; let i = 0;
  const listen = en => ({ label:'🔊 Nghe', fn:() => EF.Speech && EF.Speech.say(en, id) });
  const page = () => { const p = s.pages[i];
    H().modal(t, `<small>💛 ${esc(s.title)}</small><br><b>“${esc(p[0])}”</b><br>${esc(p[1])}`, [{ label:'Tiếp ▶', fn:() => { if (EF.Speech) EF.Speech.stop(); i++; if (i < s.pages.length) page(); else reply('', []); } }, listen(p[0])], false, id); };
  const order = shuffle([s.ok].concat(s.bad));
  const reply = (note, off) => H().modal(t, `<small>💛 ${esc(s.title)}</small><br><b>Bạn sẽ đáp lại thế nào?</b>${note}`, order.map(o => ({ label:o, off:off.includes(o), fn:() => {
    if (o !== s.ok) { H().snd('wrong'); return reply('<br><em>Câu này nghe chưa hợp với câu chuyện. Thử lại nhé!</em>', off.concat(o)); }
    const L = V.data(), first = !L.stories[id + s.h]; L.stories[id + s.h] = 1; H().snd('ok');
    H().modal(t, `<b>“${esc(s.ok)}”</b><br>${esc(s.okVi)}<br><small>${esc(EF.NPCS[id].name)} mỉm cười.${first ? ' 🎓 +8 EXP' : ''}</small>`, [{ label:'Xong', cls:'ok', fn:back }], false, id);
    if (first) { H().gainExp(8); V.add(id, 1); } H().save(); } })), false, id);
  H().snd('page'); page();
};

// ---------- Danh sách bạn bè ----------
V.friends = back => {
  const S = H().S(), L = V.data();
  const rows = FRIENDS.map(id => { const n = EF.NPCS[id], h = V.hearts(id), nx = NEED[h];
    return `<li><img src="${EF.Pixel.portrait(id)}" alt="" width="44" height="44"><div><b>${esc(n.name)}</b> ${V.bar(id)}<br><small>${nx ? `còn ${nx - V.points(id)} điểm tới tim tiếp theo` : 'đã thân nhất!'} · ${L.talk[id] === S.day ? '✔ đã trò chuyện' : '💬 chưa trò chuyện'} · ${L.gift[id] === S.day ? '✔ đã tặng' : '🎁 chưa tặng'}</small></div></li>`; }).join('');
  H().modal('❤️ Bạn bè trong làng', `<small>Trò chuyện mỗi ngày +1 · tặng quà +1 đến +3 · hội thoại thành công +1.</small><ul class="lf-friends">${rows}</ul>`, [back ? { label:'↩ Quay lại', fn:back } : { label:'Đóng', fn:H().closeModal }], false, '-');
};

// ---------- Bong bóng thoại + biểu cảm trên đầu NPC ----------
const hourKey = () => { const h = H().clk() / 60; return h >= 5 && h < 11 ? 'morning' : h < 17 && h >= 11 ? 'noon' : h >= 17 && h < 21 ? 'evening' : 'night'; };
V.line = id => {
  const C = EF.GREET.common, own = EF.GREET[id] || [], r = Math.random(), k = H().wx() === 'rain' && r < .5 ? 'rain' : hourKey();
  const p = V.hearts(id) >= 3 && r > .85 ? rnd(C.friend) : own.length && r > .45 ? rnd(own) : rnd(C[k]);
  const nm = H().S().character.name, name = !nm || nm === 'Gardener' ? 'friend' : nm;
  return [p[0].replace('{name}', name), p[1].replace('{name}', nm && nm !== 'Gardener' ? nm : 'bạn')];
};
const GIVER = { 'Farm:emma':'emma', 'Town:shop':'lily', 'Town:mia':'mia', 'Lake:captain':'hai', 'Forest:moss':'moss', 'Town:food':'chef', 'Town:pete':'pete' };
const setup = sc => {
  const L = sc.efLife = { list:[], bub:null, quiet:2500, qt:0 };
  (sc.efNpcs || []).forEach(n => { const s = n.s, hh = s.height, sy = s.scaleY; L.list.push({ id:NPC_AT[n.key] || n.key, s, off:(hh === 32 ? (hh / 2 - 5) * sy : hh / 2) + 24, near:false, cool:0 }); });
  if (sc.guide) L.list.push({ id:'guide', s:sc.guide, off:96, near:false, cool:0 });
  sc.events.once('shutdown', () => { sc.efLife = null; });
  return L;
};
const say2 = (sc, n, p, ms) => {
  const L = sc.efLife; if (L.bub) L.bub.kill();
  const st = (sz, c) => ({ fontFamily:'VT323, monospace', fontSize:sz + 'px', color:c, align:'center', wordWrap:{ width:190 }, resolution:3 });
  const a = sc.add.text(0, 0, p[0], st(18, '#2a1b10')).setOrigin(.5, 0), b = sc.add.text(0, a.height, p[1], st(14, '#7a5a35')).setOrigin(.5, 0);
  const w = Math.max(a.width, b.width) + 16, h = a.height + b.height + 8, g = sc.add.graphics();
  g.fillStyle(0x2a1b10, 1).fillRoundedRect(-w / 2 - 2, -2, w + 4, h + 4, 7).fillTriangle(-8, h + 1, 8, h + 1, 0, h + 11);
  g.fillStyle(0xfff8e2, 1).fillRoundedRect(-w / 2, 0, w, h, 6).fillTriangle(-6, h - 1, 6, h - 1, 0, h + 7);
  a.y = 3; b.y = a.height + 3;
  const box = sc.add.container(0, 0, [g, a, b]).setDepth(2100).setScale(.6).setAlpha(0);
  sc.tweens.add({ targets:box, scale:1, alpha:1, duration:160, ease:'Back.Out' });
  const bub = { n, h, w, box, t:ms, kill:() => { if (L.bub === bub) L.bub = null; box.destroy(); } };
  L.bub = bub; place(sc, bub);
};
const place = (sc, b) => { const x = Math.max(b.w / 2 + 6, Math.min(sc.W - b.w / 2 - 6, b.n.s.x)); b.box.setPosition(x, Math.max(6, b.n.s.y - b.n.off - b.h - 12)); };
// biểu cảm bay lên rồi tan
const pop = (sc, n, ic) => {
  const t = sc.add.text(n.s.x + 16, n.s.y - n.off + 6, ic, { fontSize:'20px', resolution:2 }).setOrigin(.5, 1).setDepth(2101).setScale(.3);
  sc.tweens.add({ targets:t, scale:1, duration:180, ease:'Back.Out' });
  sc.tweens.add({ targets:t, y:t.y - 26, alpha:0, delay:700, duration:900, ease:'Sine.In', onComplete:() => t.destroy() });
};
V.emote = (id, ic) => { const sc = H().scene(), L = sc && sc.efLife; if (!L) return; const n = L.list.find(x => x.id === id); if (n) pop(sc, n, ic); };

V.update = (sc, time, delta) => {
  if (EF.Album) EF.Album.button(sc);
  const L = sc.efLife || setup(sc); if (!L.list.length || !sc.player) return;
  const dt = Math.min(100, delta), busy = H().isOpen() || sc.leaving, p = sc.player;
  if (L.bub) { const b = L.bub; b.t -= dt; if (busy || b.t <= 0) b.kill(); else place(sc, b); }
  // dấu nhiệm vụ: ❗ người đang chờ bạn nộp chương
  if ((L.qt -= dt) <= 0) { L.qt = 1000;
    const c = EF.Story.chapter(), who = c && EF.Quest.chapterReady(EF.Story.index()) ? GIVER[c.giver] : null;
    L.list.forEach(n => {
      if (n.id === who && !n.mark) { n.mark = sc.add.text(n.s.x, n.s.y - n.off, '❗', { fontSize:'24px', resolution:2 }).setOrigin(.5, 1).setDepth(2099); sc.tweens.add({ targets:n.mark, y:n.mark.y - 6, yoyo:true, repeat:-1, duration:450, ease:'Sine.InOut' }); }
      else if (n.id !== who && n.mark) { n.mark.destroy(); n.mark = null; }
    }); }
  if (busy) return;
  L.quiet -= dt;
  const night = H().clk() >= 1290 || H().clk() < 300, v = sc.cameras.main.worldView;
  L.list.forEach(n => {
    n.cool -= dt; const d = Math.hypot(p.x - n.s.x, p.y - n.s.y);
    if (d < 125 && !n.near) { n.near = true;
      if (n.cool <= 0) { n.cool = 40000; L.quiet = 9000; say2(sc, n, V.line(n.id), 4200); H().snd('chat');
        const f = V.hearts(n.id); pop(sc, n, f >= 3 ? '❤️' : H().wx() === 'rain' ? '☔' : f >= 1 ? '😊' : '👋');
        const D = V.data(), S = H().S(); if (D.met.day !== S.day) D.met = { day:S.day, who:[] };
        if (!D.met.who.includes(n.id)) { D.met.who.push(n.id); if (EF.Daily) EF.Daily.track('greet'); } } }
    else if (d > 170) n.near = false;
  });
  // thỉnh thoảng một người trong khung hình tự nói / tỏ cảm xúc
  if (L.quiet <= 0) { L.quiet = 7000 + Math.random() * 7000;
    const c = L.list.filter(n => v.contains(n.s.x, n.s.y) && Math.hypot(p.x - n.s.x, p.y - n.s.y) > 125); if (!c.length) return;
    const n = rnd(c); if (night) pop(sc, n, '💤'); else if (Math.random() < .55) say2(sc, n, V.line(n.id), 3600); else pop(sc, n, H().wx() === 'rain' ? '☔' : rnd(['🎵', '💭', '😊', '✨'])); }
};

// ---------- Âm thanh riêng từng vùng (bổ sung cho âm nền có sẵn trong game.js) ----------
V.sounds = ({ SND, tone, noise, vox }) => {
  const r = Math.random;
  Object.assign(SND, {
    stepWater: () => { noise(.16, 900 + r() * 500, 'bandpass', .07, 0, 350, .1); tone(420 + r() * 200, .07, 'sine', .018, .04, 900, .15); },
    stepMud:   () => { noise(.13, 260, 'lowpass', .11, 0, 120); vox(150, .07, 90, .018, .03, 500); },
    market:    () => { for (let i = 0; i < 7; i++) vox(150 + r() * 170, .1 + r() * .12, 130 + r() * 150, .008, i * .17 + r() * .08, 900, 0, 'triangle'); },
    cicada:    () => { for (let i = 0; i < 16; i++) noise(.05, 5200, 'bandpass', .012 * Math.sin(Math.PI * (i + 1) / 17), i * .075); },
    windchime: () => { [1568, 1865, 2093, 2349, 2794].forEach((f, i) => { if (r() < .75) tone(f, 1.1, 'sine', .012, i * .13 + r() * .1, 0, .6); }); },
    oar:       () => { tone(170, .18, 'triangle', .02, 0, 120); noise(.5, 700, 'bandpass', .04, .15, 300, .2); },
    shutter:   () => { noise(.03, 3500, 'highpass', .1); tone(1800, .02, 'square', .03); noise(.04, 2200, 'bandpass', .1, .07); },
    lantern:   () => { tone(660, 1.2, 'sine', .03, 0, 990, .6); tone(990, 1.4, 'sine', .02, .15, 1320, .6); noise(.5, 500, 'bandpass', .03, 0, 200, .3); }
  });
};
// trả về true nếu đã phát tiếng riêng của vùng
V.ambient = (sc, h, rain) => {
  if (rain || Math.random() > .38) return false;
  const k = sc.scene.key, p = sc.player, s = H().snd, day = h >= 7 && h < 17.5;
  if (k === 'Town' && day && p.x < 1150) { s(p.x > 780 && p.y > 420 ? 'windchime' : 'market'); return true; }
  if ((k === 'Farm' || k === 'Forest') && h >= 10 && h < 16) { s('cicada'); return true; }
  if (k === 'Lake' && day) { s('oar'); return true; }
  return false;
};
})();
