// ====== TRÒ CHƠI NGHE: Chú Hai gọi tên cá · Chef Bo đọc món ======
// Câu tiếng Anh được đọc lên, chữ bị ẩn. Bấm 👁 để hiện chữ (vẫn tính đúng nhưng không có thưởng "nghe giỏi").
(() => {
const EF = (window.EF = window.EF || {});
const G = EF.Listen = {};
const H = () => EF.host, V = () => EF.Life;
const esc = s => EF.Life.esc(s), shuffle = a => EF.Life.shuffle(a);
const $ = q => document.querySelector('#farm-app ' + q);
const an = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const mute = () => !EF.Speech || !EF.Speech.ready();          // máy không có giọng đọc → hiện sẵn chữ

// khung chung: nút nghe lại + chữ ẩn
const top = (text, shown) => `<div class="ls-top"><button type="button" class="ls-play" aria-label="Nghe lại">🔊 Nghe lại</button><button type="button" class="ls-eye">👁 Hiện chữ</button><span class="ls-text">${shown ? '“' + esc(text) + '”' : '• • • • •'}</span></div>`;
const wire = (st, text, who) => {
  const say = () => EF.Speech && EF.Speech.say(text, who);
  $('.ls-play').onclick = say;
  const eye = $('.ls-eye'), show = () => { st.peek = true; $('.ls-text').textContent = '“' + text + '”'; eye.disabled = true; };
  eye.onclick = show; if (mute()) { show(); st.peek = false; }
  setTimeout(() => { if ($('.ls-play')) say(); }, 350);
};
const finish = (title, npc, ok, total, coins, again, back) => {
  const first = EF.Life.data().tot['ls_' + npc] !== H().S().day, exp = ok * 3;
  if (first) { EF.Life.data().tot['ls_' + npc] = H().S().day; H().S().coins += coins; H().gainExp(exp); if (ok >= total - 1) EF.Life.add(npc, 1); }
  H().save(); H().hud(); H().snd(ok >= total - 1 ? 'levelup' : 'ok');
  H().modal(title, `<div class="big">${ok >= total ? '🏆' : ok >= total - 2 ? '👏' : '👂'}</div><b>Nghe đúng ngay: ${ok}/${total}</b><br>${ok >= total ? '“Perfect! You have sharp ears!”' : ok >= total - 2 ? '“Well done! You listen carefully.”' : '“Good try. Listen once more, slowly.”'}<br><small>${first ? `+${coins} 🪙 · 🎓 +${exp} EXP` : 'Hôm nay đã nhận thưởng rồi, chơi lại để luyện tai nhé.'}</small>`,
    [{ label:'Chơi lại 🔁', fn:again }, { label:'Xong', cls:'ok', fn:back || H().closeModal }], false, npc);
};

// ---------- Chú Hai: cá bơi, nghe rồi bắt đúng con ----------
G.fish = back => {
  const T = 'Captain Hai · Nghe tên cá', all = H().fish().filter(f => f.id !== 'boot'), total = 5; let ok = 0, i = 0;
  const low = f => f.en.toLowerCase();
  const round = () => {
    if (i >= total) return finish(T, 'hai', ok, total, ok * 4, () => G.fish(back), back);
    const set = shuffle(all).slice(0, [3, 4, 4, 5, 5][i]), a = set[0], b = set[1];
    const R = [
      { t:`Please catch ${an(low(a))}.`, seq:[a] },
      { t:`I would like the ${low(a)}, please.`, seq:[a] },
      { t:`Not the ${low(b)}. Catch the ${low(a)}!`, seq:[a] },
      { t:`I need ${an(low(a))}, but I do not need ${an(low(b))}.`, seq:[a] },
      { t:`First the ${low(a)}, then the ${low(b)}.`, seq:[a, b] }
    ][i];
    const st = { peek:false, miss:false, k:0 }, swim = shuffle(set);
    H().modal(T, `<small>Câu ${i + 1}/${total} · đúng ngay ${ok}</small>${top(R.t, false)}<div class="ls-water">${swim.map((f, n) => `<button type="button" class="ls-fish" data-id="${f.id}" aria-label="Con cá số ${n + 1}">${f.e}</button>`).join('')}</div><small class="ls-note">Nghe câu nói rồi bấm vào đúng con cá.</small>`,
      [{ label:'Thoát', cls:'no', fn:() => { if (EF.Speech) EF.Speech.stop(); if (back) back(); else H().closeModal(); } }], false, 'hai');
    wire(st, R.t, 'hai');
    const box = $('.ls-water'), els = [...box.querySelectorAll('.ls-fish')], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const sw = els.map((e, n) => ({ e, x:Math.random() * .75, y:(n + .1) / els.length * .86, v:(.05 + i * .018 + Math.random() * .05) * (Math.random() < .5 ? -1 : 1), ph:Math.random() * 6 }));
    let last = performance.now();
    const step = now => {
      if (!box.isConnected || H().modalHidden()) return;
      const dt = Math.min(.05, (now - last) / 1000), w = box.clientWidth - 58, h = box.clientHeight - 48; last = now;
      sw.forEach(s => { if (!still) s.x += s.v * dt; if (s.x < 0) { s.x = 0; s.v = Math.abs(s.v); } if (s.x > 1) { s.x = 1; s.v = -Math.abs(s.v); }
        s.e.style.transform = `translate(${s.x * w}px,${s.y * h + (still ? 0 : Math.sin(now / 500 + s.ph) * 5)}px)`; const im = s.e.firstElementChild; if (im) im.style.transform = s.v > 0 ? 'scaleX(-1)' : ''; });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    els.forEach(e => { e.onclick = () => {
      const f = all.find(x => x.id === e.dataset.id), want = R.seq[st.k];
      if (f !== want) { st.miss = true; H().snd('wrong'); e.disabled = true; $('.ls-note').innerHTML = `Đó là <b>${esc(f.en)}</b> (${esc(f.vi)}). Nghe lại nhé!`; if (R.seq.length > 1) setTimeout(() => { if (e.isConnected) e.disabled = false; }, 900); return; }
      H().snd('splash'); e.classList.add('got'); e.disabled = true; st.k++;
      if (st.k < R.seq.length) { $('.ls-note').innerHTML = `✔ <b>${esc(f.en)}</b>. Còn một con nữa!`; return; }
      if (!st.miss && !st.peek) { ok++; } if (!st.miss && EF.Daily) EF.Daily.track('listen');
      i++; H().snd('ok');
      setTimeout(() => { if (!box.isConnected) return; H().modal(T, `<div class="big">${R.seq.map(x => x.e).join(' ')}</div><b>“${esc(R.t)}”</b><br>${R.seq.map(x => `<b>${esc(x.en)}</b> = ${esc(x.vi)}`).join(' · ')}<br><small>${st.miss ? '👂 Đúng rồi, lần sau thử nghe kỹ hơn.' : st.peek ? '👁 Đúng, nhưng bạn đã xem chữ.' : '✨ Nghe đúng ngay!'}</small>`,
        [{ label:i < total ? 'Tiếp ▶' : 'Xem kết quả', cls:'ok', fn:round }], false, 'hai'); }, 450);
    }; });
  };
  if (EF.Speech) EF.Speech.stop(); round();
};

// ---------- Chef Bo: nghe món, chọn đủ nguyên liệu ----------
const ING = [['fish', '🐟', 'cá'], ['tomato', '🍅', 'cà chua'], ['rice', '🍚', 'cơm'], ['egg', '🥚', 'trứng'], ['onion', '🧅', 'hành tây'], ['pork', '🥩', 'thịt heo'], ['carrot', '🥕', 'cà rốt'], ['lemon', '🍋', 'chanh vàng'],
  ['shrimp', '🦐', 'tôm'], ['mushroom', '🍄', 'nấm'], ['chili', '🌶️', 'ớt'], ['corn', '🌽', 'bắp'], ['garlic', '🧄', 'tỏi'], ['cabbage', '🥬', 'bắp cải'], ['potato', '🥔', 'khoai tây'], ['pineapple', '🍍', 'dứa']];
const DISH = ['soup', 'fried rice', 'hot pot', 'salad', 'noodle bowl'];
G.kitchen = back => {
  const T = 'Chef Bo · Nghe gọi món', total = 4; let ok = 0, i = 0;
  const round = () => {
    if (i >= total) return finish(T, 'chef', ok, total, ok * 5, () => G.kitchen(back), back);
    const set = shuffle(ING).slice(0, 8), n = [2, 3, 3, 4][i], need = set.slice(0, n), no = set[n], w = need.map(x => x[0]), dish = EF.Life.rnd(DISH);
    const list = w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1];
    const text = [`One ${dish}, please. I need ${list}.`, `Let us make a ${dish}. Bring me ${list}.`, `For this ${dish}, add ${list}, but no ${no[0]}.`, `Quick! The ${dish} needs ${list}. Do not use ${no[0]}!`][i];
    const st = { peek:false, miss:false }, sel = new Set();
    H().modal(T, `<small>Món ${i + 1}/${total} · đúng ngay ${ok}</small>${top(text, false)}<div class="ls-ing">${shuffle(set).map(x => `<button type="button" data-id="${x[0]}" aria-pressed="false" aria-label="${x[2]}">${x[1]}</button>`).join('')}</div><small class="ls-note">Chọn đủ ${n} nguyên liệu bạn nghe được, rồi bấm Nấu.</small>`,
      [{ label:'Nấu! 🍲', cls:'ok', fn:() => {
        const good = w.filter(x => sel.has(x)).length, bad = sel.size - good;
        if (good < n || bad) { st.miss = true; H().snd('wrong'); $('.ls-note').innerHTML = `Đúng <b>${good}/${n}</b>${bad ? `, thừa <b>${bad}</b>` : ''}. Nghe lại nhé!`; return; }
        if (!st.miss && !st.peek) ok++; if (!st.miss && EF.Daily) EF.Daily.track('listen');
        i++; if (EF.Speech) EF.Speech.stop(); H().snd('eat');
        H().modal(T, `<div class="big">🍲</div><b>“${esc(text)}”</b><br>${need.map(x => `${x[1]} <b>${x[0]}</b> = ${x[2]}`).join(' · ')}<br><small>${st.miss ? '👂 Xong món! Lần sau nghe kỹ hơn nhé.' : st.peek ? '👁 Đúng, nhưng bạn đã xem chữ.' : '✨ Nghe đúng ngay!'}</small>`, [{ label:i < total ? 'Món tiếp ▶' : 'Xem kết quả', cls:'ok', fn:round }], false, 'chef');
      } }, { label:'Thoát', cls:'no', fn:() => { if (EF.Speech) EF.Speech.stop(); if (back) back(); else H().closeModal(); } }], false, 'chef');
    wire(st, text, 'chef');
    document.querySelectorAll('#farm-app .ls-ing button').forEach(b => { b.onclick = () => { const k = b.dataset.id, on = !sel.has(k); on ? sel.add(k) : sel.delete(k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); H().snd(on ? 'place' : 'click'); }; });
  };
  if (EF.Speech) EF.Speech.stop(); round();
};
})();
