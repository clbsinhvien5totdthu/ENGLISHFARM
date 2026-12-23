// ====== ALBUM ẢNH TRÀM CHIM: chụp cảnh thật trong game rồi viết một câu tiếng Anh ======
// Mỗi chủ đề (EF.PHOTO) giữ 1 tấm đẹp nhất: S.life.album[k] = { img (JPEG nhỏ), text, q, day }
(() => {
const EF = (window.EF = window.EF || {});
const A = EF.Album = {};
const H = () => EF.host, esc = s => EF.Life.esc(s);
const PW = 240, PH = 160;
let btn = null, busy = false;

// nút 📷 chỉ hiện ở Tràm Chim
A.button = sc => {
  if (!btn) {
    const box = document.querySelector('#farm-app #game-container'); if (!box) return;
    btn = document.createElement('button'); btn.id = 'camBtn'; btn.type = 'button'; btn.hidden = true; btn.innerHTML = '📷 <span>Chụp ảnh (P)</span>'; btn.setAttribute('aria-label', 'Chụp ảnh');
    ['pointerdown', 'touchstart'].forEach(e => btn.addEventListener(e, x => x.stopPropagation()));
    btn.onclick = () => { btn.blur(); A.shoot(); }; box.appendChild(btn);
    window.addEventListener('keydown', e => { if (/^[pP]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !btn.hidden && !H().isOpen()) A.shoot(); });
  }
  const off = sc.scene.key !== 'TramChim' || H().isOpen(); if (btn.hidden !== off) btn.hidden = off;
};

// chủ đề gần người chơi nhất đang nằm trong khung hình (w = độ ưu tiên: vật hiếm thắng cây cỏ)
A.subject = sc => {
  const v = sc.cameras.main.worldView, p = sc.player; let best = null, bs = 0;
  sc.children.list.forEach(o => {
    const k = o.texture && o.texture.key; if (!k || !o.visible || o.flipY || o.alpha < .3 || k.slice(0, 3) !== 'tc_') return;
    const s = EF.PHOTO.find(x => x.re.test(k)); if (!s) return;
    const y = o.y - o.displayHeight * (o.originY - .5); if (!v.contains(o.x, y)) return;
    const d = Math.min(Math.hypot(o.x - p.x, y - p.y), Math.hypot(o.x - p.x, o.y - p.y)); if (d > 230) return;   // tới giữa hoặc tới chân vật
    const sco = s.w / (d + 60) * (EF.Life.data().album[s.k] ? .45 : 1); if (sco > bs) { bs = sco; best = { s, o, y }; }
  });
  return best;
};
A.shoot = () => {
  const sc = H().scene(); if (busy || !sc || sc.scene.key !== 'TramChim' || H().isOpen() || sc.leaving) return;
  const t = A.subject(sc);
  if (!t) { H().snd('error'); return H().toast('📷 Chưa có gì để chụp. Lại gần sếu, hoa sen, chuồn chuồn… nhé!'); }
  busy = true;
  const g = sc.sys.game, cam = sc.cameras.main, z = cam.zoom, cw = Math.min(g.renderer.width, PW * z), ch = Math.min(g.renderer.height, cw * PH / PW), w = ch * PW / PH;
  const cx = (t.o.x - cam.worldView.x) * z, cy = (t.y - cam.worldView.y) * z;
  const x = Math.round(Math.max(0, Math.min(g.renderer.width - w, cx - w / 2))), y = Math.round(Math.max(0, Math.min(g.renderer.height - ch, cy - ch / 2)));
  H().snd('shutter'); const done = im => {
    busy = false; cam.flash(180, 255, 255, 255);
    const c = document.createElement('canvas'); c.width = PW; c.height = PH; const q = c.getContext('2d'); q.imageSmoothingEnabled = false;
    try { q.drawImage(im, 0, 0, PW, PH); } catch (e) { return H().toast('Không chụp được ảnh, thử lại nhé.'); }
    write(t.s, c.toDataURL('image/jpeg', .82), '', '');
  };
  g.renderer.snapshotArea(x, y, Math.round(w), Math.round(ch), done, 'image/png');
  setTimeout(() => { busy = false; }, 1500);
};

const polaroid = (img, cap, cls) => `<figure class="ph ${cls || ''}"><img src="${img}" alt=""><figcaption>${cap}</figcaption></figure>`;
const KEYS = ['keydown', 'keyup', 'keypress'];
// viết chú thích
const write = (s, img, text, note) => {
  const mic = EF.Speech && EF.Speech.canListen;
  H().modal(`📷 ${s.en}`, `${polaroid(img, `${s.ic} ${esc(s.en)} · ${esc(s.vi)}`)}<b>Viết một câu tiếng Anh tả bức ảnh:</b><textarea id="phTxt" rows="2" maxlength="140" placeholder="I can see…">${esc(text)}</textarea><div class="ph-hint">${s.hint.map(h => `<button type="button" data-h="${esc(h)}">${esc(h)}</button>`).join('')}</div><small id="phNote">${note || 'Bấm từ gợi ý để chèn vào câu.'}</small>`,
    [{ label:'Lưu vào album ✔', cls:'ok', fn:() => save(s, img) }]
      .concat(mic ? [{ label:'🎤 Nói', fn:b => { const t = document.querySelector('#farm-app #phTxt'), n = document.querySelector('#farm-app #phNote'); if (EF.Speech.listening()) return EF.Speech.finish(); b.textContent = '⏹ Dừng'; n.textContent = '🎙️ Đang nghe…';
        EF.Speech.listen({ onText:x => { if (t.isConnected) t.value = x.slice(0, 140); }, onError:m => { n.textContent = '⚠️ ' + m; }, onEnd:() => { b.textContent = '🎤 Nói'; } }); } }] : [])
      .concat({ label:'Bỏ ảnh', cls:'no', fn:() => { if (EF.Speech) EF.Speech.stop(); H().closeModal(); } }), false, '-');
  const t = document.querySelector('#farm-app #phTxt'); KEYS.forEach(k => t.addEventListener(k, e => e.stopPropagation())); if (!(window.EF_TOUCH && EF_TOUCH.on)) t.focus();
  document.querySelectorAll('#farm-app .ph-hint button').forEach(b => { b.onclick = () => { t.value = (t.value.trim() + ' ' + b.dataset.h).trim(); t.focus(); }; });
};
const save = (s, img) => {
  const t = document.querySelector('#farm-app #phTxt'), text = t ? t.value.trim() : ''; if (!text) return; if (EF.Speech) EF.Speech.stop();
  const n = (text.match(/[A-Za-z’']+/g) || []).length, low = text.toLowerCase(), hit = s.need.map(g => g.some(k => low.includes(k)));
  if (n < 4 || !hit[0]) { H().snd('wrong'); return write(s, img, text, n < 4 ? '✏️ Viết ít nhất 4 từ nhé.' : `✏️ Hãy gọi tên thứ trong ảnh: <b>${esc(s.need[0][0])}</b>.`); }
  const q = 1 + (hit[1] ? 1 : 0) + (hit[2] ? 1 : 0), L = EF.Life.data(), old = L.album[s.k], first = !old;
  if (first || q >= old.q) L.album[s.k] = { img, text, q, day:H().S().day };
  if (first) EF.Life.add('guide', 1); H().gainExp(first ? 6 + q * 2 : 2); H().save(); H().snd('levelup');
  if (EF.Daily) EF.Daily.track('photo');
  H().modal('🖼️ Đã vào album!', `${polaroid(img, `“${esc(text)}”`)}<b>${'⭐'.repeat(q)}</b> ${q === 3 ? 'Tả rất đầy đủ!' : !hit[1] ? 'Thêm một tính từ (màu sắc, kích thước) sẽ hay hơn.' : 'Thêm nơi chốn hoặc hành động sẽ hay hơn.'}<br><small>Câu mẫu: <b>“${esc(s.ex)}”</b></small><br><small>🎓 +${first ? 6 + q * 2 : 2} EXP · album ${Object.keys(L.album).length}/${EF.PHOTO.length}</small>`,
    [{ label:'🔊 Nghe câu mẫu', fn:() => EF.Speech && EF.Speech.say(s.ex, 'guide') }, { label:'Xem album', fn:() => A.open() }, { label:'Chụp tiếp', cls:'ok', fn:H().closeModal }], false, '-');
};

A.open = back => {
  const al = EF.Life.data().album, n = Object.keys(al).length;
  const cells = EF.PHOTO.map(s => { const a = al[s.k]; return a ? polaroid(a.img, `<b>${s.ic} ${esc(s.en)}</b> ${'⭐'.repeat(a.q)}<br>“${esc(a.text)}”`) : `<figure class="ph lock"><div>${s.ic}</div><figcaption><b>${esc(s.en)}</b><br>${esc(s.vi)} · chưa chụp</figcaption></figure>`; }).join('');
  H().modal('🖼️ Album Tràm Chim', `<small>${n}/${EF.PHOTO.length} chủ đề · tới Tràm Chim, lại gần rồi bấm 📷 (phím P). Chụp lại để được nhiều sao hơn.</small><div class="ph-grid">${cells}</div>`, [back ? { label:'↩ Quay lại', fn:back } : { label:'Đóng', fn:H().closeModal }], false, '-');
  document.querySelector('#farm-app .card').classList.add('wide');
};
})();
