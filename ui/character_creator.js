// ====== CHARACTER CREATOR: tên, đại từ, tóc, trang phục, mũ, phụ kiện ======
// Dùng sprite gốc + các lớp đổi màu / phụ kiện vẽ chồng (tiết kiệm tài nguyên, không cần sprite mới).
(() => {
const EF = (window.EF = window.EF || {});
const C = EF.Char = { base:null };
let FW = 48, FH = 64;   // cập nhật từ ASSET_META.hero (hero_assets.js) mỗi lần render
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const rgb2hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; };
const hsl2rgb = (h, s, l) => { const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  if (!s) return [l * 255, l * 255, l * 255]; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]; };
C.setBase = img => { C.base = img; };
// vẽ nhân vật đã tùy chỉnh lên canvas mới (toàn bộ sprite sheet)
C.render = (img, app) => {
  // Nhân vật mới (hero_assets.js): đổi màu TÓC (các pixel nâu sẫm thuộc cụm tóc lớn ở đầu) và ÁO (pixel xanh dương). Không còn mũ / kính / khăn.
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
  app = app || {}; const D = EF.CHAR, M = window.ASSET_META; if (M && M.hero) { FW = M.hero[0]; FH = M.hero[1]; }
  const outHue = D.outfit[app.outfit | 0] ? D.outfit[app.outfit | 0][1] : null, hair = D.hair[app.hair | 0] ? D.hair[app.hair | 0][1] : null;
  if (outHue === null && hair === null) return cv;
  const W = img.width, H = img.height, cols = Math.floor(W / FW), rows = Math.floor(H / FH);
  const id = cx.getImageData(0, 0, W, H), d = id.data;
  for (let fr = 0; fr < rows; fr++) for (let fc = 0; fc < cols; fc++) {
    const ox = fc * FW, oy = fr * FH, cand = new Uint8Array(FW * FH), shirt = [];
    let any = false;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const o = ((oy + y) * W + ox + x) * 4; if (d[o + 3] < 40) continue; any = true;
      const r = d[o], g = d[o + 1], b = d[o + 2], v = Math.max(r, g, b) / 255, [, s] = rgb2hsl(r, g, b);
      if (b > r + 50 && s > .45 && y >= 22 && y < 48) shirt.push(o);
      else if (r >= b + 6 && v < .4 && y <= 34) cand[y * FW + x] = 1;
    }
    if (!any) continue;
    if (outHue !== null) shirt.forEach(o => { const [, s, l] = rgb2hsl(d[o], d[o + 1], d[o + 2]), c = hsl2rgb(outHue / 360, s, l); d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; });
    if (hair === null) continue;
    // chỉ lấy cụm tóc lớn (bỏ mắt: cụm nhỏ rời nhau)
    const seen = new Uint8Array(FW * FH);
    for (let i = 0; i < cand.length; i++) {
      if (!cand[i] || seen[i]) continue;
      const comp = [], st = [i]; seen[i] = 1;
      while (st.length) { const k = st.pop(); comp.push(k); const kx = k % FW, ky = (k / FW) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = kx + dx, ny = ky + dy; if (nx < 0 || ny < 0 || nx >= FW || ny >= FH) continue; const n = ny * FW + nx; if (cand[n] && !seen[n]) { seen[n] = 1; st.push(n); } } }
      if (comp.length < 40) continue;
      comp.forEach(k => { const o = ((oy + ((k / FW) | 0)) * W + ox + (k % FW)) * 4, v = Math.max(d[o], d[o + 1], d[o + 2]) / 255, f = Math.max(.4, Math.min(1.5, v / .25));
        d[o] = Math.min(255, hair[0] * f); d[o + 1] = Math.min(255, hair[1] * f); d[o + 2] = Math.min(255, hair[2] * f); });
    }
  }
  cx.putImageData(id, 0, 0);
  return cv;
};
// đặt IMG.hero = ảnh đã tùy chỉnh (Phaser dùng ngay khi khởi tạo Boot)
C.prepare = (IMG, app) => new Promise(res => {
  if (!C.base) C.base = IMG.hero;
  try { const cv = C.render(C.base, app), im = new Image(); im.onload = () => { IMG.hero = im; res(); }; im.onerror = res; im.src = cv.toDataURL(); } catch (e) { res(); }
});
// ----- Giao diện tạo nhân vật -----
const sw = (k, list, cur) => list.map((x, i) => `<button type="button" class="sw${i === cur ? ' on' : ''}" data-k="${k}" data-i="${i}" title="${esc(x[0])}">${esc(x[0])}</button>`).join('');
EF.UI = EF.UI || {};
// trả về Promise, hoàn tất khi người chơi bấm “Bắt đầu”
EF.UI.characterCreator = opts => new Promise(res => {
  opts = opts || {}; const H = EF.host, S = H.S(), D = EF.CHAR;
  const cur = S.character, app = Object.assign({}, D.def, cur.appearance);
  app.acc = (app.acc || []).slice(); let name = cur.name && cur.name !== 'Gardener' ? cur.name : '';
  const draw = () => { const cv = document.querySelector('#farm-app #ccPrev'); if (!cv || !C.base) return; const r = C.render(C.base, app), cx = cv.getContext('2d'); cx.clearRect(0, 0, cv.width, cv.height); cx.imageSmoothingEnabled = false; cx.drawImage(r, 0, 0, FW, FH, 0, 0, cv.width, cv.height); };
  const html = () => `<div class="cc"><canvas id="ccPrev" width="144" height="192"></canvas>
    <label>Tên của bạn <input id="ccName" maxlength="14" placeholder="The Gardener" value="${esc(name)}"></label>
    <div class="ccrow"><b>Đại từ</b> ${D.pronouns.map(p => `<button type="button" class="sw${app.pronouns === p.id ? ' on' : ''}" data-p="${p.id}">${esc(p.label)}</button>`).join('')}</div>
    <div class="ccrow"><b>Tóc</b> ${sw('hair', D.hair, app.hair | 0)}</div>
    <div class="ccrow"><b>Áo</b> ${sw('outfit', D.outfit, app.outfit | 0)}</div>
    <small>Hiện đổi được màu tóc và màu áo của nhân vật.</small></div>`;
  const render = () => {
    H.modal(opts.title || 'Tạo nhân vật 🌱', html(), [{ label:opts.cancel ? 'Lưu thay đổi ✔' : 'Bắt đầu ✔', fn:confirm }].concat(opts.cancel ? [{ label:'Hủy', fn:() => { H.closeModal(); res(false); } }] : []), true);
    const box = document.querySelector('#farm-app #mText'), nm = box.querySelector('#ccName');
    nm.addEventListener('input', () => { name = nm.value; });
    ['keydown', 'keyup', 'keypress'].forEach(k => nm.addEventListener(k, e => e.stopPropagation()));
    box.querySelector('.cc').onclick = e => { const b = e.target.closest('button'); if (!b) return;   // gắn vào .cc, không gắn vào #mText dùng chung (nếu không, hộp thoại sau vẫn dính)
      if (b.dataset.k) app[b.dataset.k] = +b.dataset.i; else if (b.dataset.p) app.pronouns = b.dataset.p;
      else if (b.dataset.a) { const i = app.acc.indexOf(b.dataset.a); if (i >= 0) app.acc.splice(i, 1); else app.acc.push(b.dataset.a); } else return;
      const keep = nm.value; name = keep; render(); };
    draw();
  };
  const confirm = () => {
    const nmEl = document.querySelector('#farm-app #ccName'); name = (nmEl ? nmEl.value : name).trim().slice(0, 14) || 'Gardener';
    cur.name = name; cur.appearance = app; cur.created = true; H.save(); H.closeModal(); res(true);
  };
  render();
});
})();
