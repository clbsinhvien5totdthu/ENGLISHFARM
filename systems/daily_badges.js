// ====== NHIỆM VỤ MỖI NGÀY + HUY HIỆU + CHUỖI NGÀY ======
// Nơi khác chỉ cần gọi EF.Daily.track('gift') …; dữ liệu nhiệm vụ / huy hiệu ở data/life_data.js
(() => {
const EF = (window.EF = window.EF || {});
const D = EF.Daily = {};
const H = () => EF.host, L = () => EF.Life.data(), esc = s => EF.Life.esc(s);
const COIN = 8, EXP = 6;
let btn = null;

// 3 việc của ngày game hiện tại (cùng ngày luôn ra cùng việc)
D.today = () => {
  const S = H().S(), d = L().daily;
  if (d.day !== S.day || !Array.isArray(d.ids)) {
    const mic = EF.Speech && EF.Speech.canListen, P = EF.DAILY, at = (a, k) => a[(S.day - 1 + k) % a.length].id;
    L().daily = { day:S.day, ids:[at(P.talk.filter(t => !t.mic || mic), 0), at(P.people, 0), at(P.farm, 0)], n:{}, got:{}, all:0 };
  }
  const all = [].concat(EF.DAILY.talk, EF.DAILY.people, EF.DAILY.farm), x = L().daily;
  return x.ids.map(id => { const t = all.find(a => a.id === id); return t && { id, n:t.n, en:t.en, vi:t.vi, cur:Math.min(t.n, x.n[id] || 0), ok:(x.n[id] || 0) >= t.n }; }).filter(Boolean);
};
D.track = (k, n) => {
  if (!H()) return;
  const d = L(); d.tot[k] = (d.tot[k] || 0) + (n || 1);
  const list = D.today(), x = d.daily; x.n[k] = (x.n[k] || 0) + (n || 1);
  const t = list.find(a => a.id === k);
  if (t && x.n[k] >= t.n && !x.got[k]) {
    x.got[k] = 1; H().S().coins += COIN; H().toast(`📅 Xong: ${t.vi} +${COIN} 🪙`); H().snd('quest'); H().gainExp(EXP);
    if (!x.all && list.every(a => x.got[a.id])) { x.all = 1; d.tot.dayDone = (d.tot.dayDone || 0) + 1; const s = H().rewardSeed(); setTimeout(() => H().toast(`🌟 Xong cả 3 việc hôm nay! Tặng 1 hạt ${EF.Life.name(H().crop(s).en)}`), 1900); }
  }
  H().save(); D.check(); D.paint();
};

// ---------- huy hiệu ----------
const X = {
  tot:k => L().tot[k] || 0, words:s => EF.Lang.count(s), best:() => Math.max(0, ...EF.Life.FRIENDS.map(EF.Life.hearts)), friends:h => EF.Life.FRIENDS.filter(i => EF.Life.hearts(i) >= h).length,
  album:() => Object.keys(L().album).length, flag:f => (EF.Quest.hasFlag(f) ? 1 : 0), fish:() => Object.keys(H().S().fishDex || {}).filter(i => i !== 'boot').length, stat:k => (H().S().story.stats || {})[k] || 0, streak:() => L().streak.best || 0
};
let lock = false;
D.check = () => {
  if (lock || !H()) return; lock = true;
  try { const got = L().badges, fresh = EF.BADGES.filter(b => { if (got[b.id]) return false; const [c, n] = b.v(X); return c >= n; });
    fresh.forEach((b, i) => { got[b.id] = H().S().day; setTimeout(() => { H().toast(`${b.ic} Huy hiệu mới: ${b.en}!`); H().snd('levelup'); }, 1200 + i * 2000); });
    if (fresh.length) H().save();
  } catch (e) { console.error('[Daily]', e); } lock = false;
};

// chuỗi ngày thật
const streak = () => {
  const s = L().streak, d = new Date(), key = x => x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate(), t = key(d);
  if (s.last === t) return; const y = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  s.n = s.last === key(y) ? (s.n || 0) + 1 : 1; s.last = t; s.best = Math.max(s.best || 0, s.n); H().save();
};

// ---------- giao diện ----------
D.open = () => {
  const list = D.today(), S = H().S(), n = Object.keys(L().badges).length;
  const rows = list.map(t => `<li class="${t.ok ? 'ok' : ''}"><span>${t.ok ? '✅' : '⬜'}</span><div><b>${esc(t.en)}</b><br><small>${esc(t.vi)}</small></div><em>${t.cur}/${t.n}</em></li>`).join('');
  H().modal(`📅 Hôm nay · Ngày ${S.day}`, `<ul class="dl">${rows}</ul><small>Mỗi việc +${COIN} 🪙 +${EXP} EXP · xong cả 3 được tặng hạt giống · việc mới có sau khi bạn đi ngủ.</small><br><b>🔥 Chuỗi ${L().streak.n || 1} ngày</b> <small>(ngày thật, kỷ lục ${L().streak.best || 1})</small>`, [
    { label:`🏅 Huy hiệu (${n}/${EF.BADGES.length})`, fn:D.badges }, { label:'❤️ Bạn bè', fn:() => EF.Life.friends(D.open) }, { label:'🖼️ Album ảnh', fn:() => EF.Album.open(D.open) }, { label:'Đóng', fn:H().closeModal }], false, '-');
};
D.badges = () => {
  const got = L().badges;
  H().modal('🏅 Huy hiệu', `<div class="bd">${EF.BADGES.map(b => { const [c, n] = b.v(X), ok = got[b.id]; return `<div class="${ok ? 'ok' : ''}"><i>${b.ic}</i><b>${esc(b.en)}</b><small>${esc(b.vi)}</small><em>${ok ? '✔ Ngày ' + ok : Math.min(c, n) + '/' + n}</em></div>`; }).join('')}</div>`, [{ label:'↩ Quay lại', fn:D.open }], false, '-');
  document.querySelector('#farm-app .card').classList.add('wide');
};
// viên "Hôm nay" cạnh ô thời tiết
D.paint = () => { if (!btn) return; const l = D.today(), k = l.filter(t => t.ok).length, s = `📅 ${k}/${l.length}`; if (btn.textContent !== s) btn.textContent = s; btn.classList.toggle('done', k === l.length); };
D.start = () => {
  const box = document.querySelector('#farm-app #hudL'); if (!box || btn) return;
  btn = document.createElement('button'); btn.id = 'dayBtn'; btn.type = 'button'; btn.title = 'Việc hôm nay, huy hiệu, bạn bè, album (phím T)'; btn.setAttribute('aria-label', 'Việc hôm nay');
  btn.onclick = () => { if (!H().isOpen()) { H().snd('page'); D.open(); } }; box.appendChild(btn);
  window.addEventListener('keydown', e => { if (/^[tT]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !H().isOpen()) D.open(); });
  streak(); D.paint(); D.check();
};
})();
