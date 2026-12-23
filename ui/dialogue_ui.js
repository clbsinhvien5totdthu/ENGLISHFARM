// ====== DIALOGUE UI: hiển thị hội thoại bằng modal của game ======
(() => {
const EF = (window.EF = window.EF || {});
const U = EF.DialogueUI = {};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const H = () => EF.host;
const stars = n => '⭐'.repeat(n) + '☆'.repeat(3 - n);
// run(id, { onEnd(result, sess), showVi, preface:[html] })
U.run = (id, opts) => {
  opts = opts || {};
  const sess = EF.Dialogue.create(id), d = sess.def, hist = [];
  let showVi = opts.showVi !== undefined ? opts.showVi : EF.Lang.data().profile === 'A2';
  const histHtml = () => hist.slice(-4).map(h => `<div class="${h.cls}">${h.html}</div>`).join('');
  const npcHtml = v => `<div class="npc"><b>“${esc(v.text)}”</b>${showVi && v.vi ? `<br><small class="vi">${esc(v.vi)}</small>` : ''}</div>`;
  const head = v => (sess.def.turns || v.total > 1) && v.total > 0 && !sess.def.nodes ? `<small class="turn">Lượt ${Math.min(v.turnNo, v.total)}/${v.total}</small>` : '';
  const viBtn = () => ({ label:showVi ? '🇻🇳 Ẩn dịch' : '🇻🇳 Hiện dịch', fn:() => { showVi = !showVi; show(); } });
  const SP = () => EF.Speech || {};
  const hush = () => { if (SP().stop) SP().stop(); };
  // khách lạ (Customer/Guest/Visitor) không mượn giọng của NPC giao nhiệm vụ
  const stranger = v => /customer|guest|visitor/i.test(v.name || d.name);
  const sayBtn = v => SP().canSpeak ? [{ label:'🔊 Nghe', fn:() => stranger(v) ? SP().say(v.text, '', id) : SP().say(v.text, d.speaker) }] : [];
  const quit = () => ({ label:'Thoát', fn:() => { hush(); H().closeModal(); if (opts.onQuit) opts.onQuit(); } });

  const show = () => {
    hush();
    const v = sess.view();
    if (v.free && !v.choices.length) return showFree(v);
    const btns = v.choices.map(c => ({
      html:`${esc(c.text)}${showVi && c.vi ? `<br><small>${esc(c.vi)}</small>` : ''}`, off:c.locked,
      fn:() => pick(c.i, v)
    }));
    if (v.canFree && (EF.Lang.data().profile !== 'A2' || (H().S().story.ch >= 3))) btns.push({ label:'✍️ Tự viết câu trả lời', fn:() => showFree(v) });
    if (SP().canListen) btns.push({ label:'🎤 Trả lời bằng giọng nói', fn:() => showFree(v, true) });
    btns.push(...sayBtn(v), viBtn(), quit());
    H().modal(v.name || d.name, histHtml() + head(v) + npcHtml(v), btns, false, /customer|guest|visitor/i.test(v.name || d.name) ? undefined : d.speaker);
  };
  const pick = (i, v) => {
    hush();
    const r = sess.choose(i), c = sess.cur().choices[i];
    hist.push({ cls:'npc old', html:`<small>${esc(v.name)}:</small> “${esc(v.text)}”` });
    hist.push({ cls:'you', html:`<small>Bạn:</small> “${esc(c.text)}”` });
    after(r);
  };
  const showFree = (v, voice) => {
    hush();
    let spoken = false;
    const box = () => document.querySelector('#farm-app #efFree');
    const note = msg => { const e = document.querySelector('#farm-app #efMic'); if (e) e.textContent = msg; };
    const mic = btn => {
      if (SP().listening()) return SP().finish();
      const t = box(); if (!t) return;
      btn.textContent = '⏹ Dừng ghi'; note('🎙️ Đang nghe... hãy nói bằng tiếng Anh.');
      SP().listen({
        onText:text => { if (t.isConnected) { t.value = text.slice(0, 400); spoken = true; } },
        onError:msg => note('⚠️ ' + msg),
        onEnd:() => { btn.textContent = '🎤 Nói'; const e = document.querySelector('#farm-app #efMic'); if (e && /^🎙/.test(e.textContent)) note('Kiểm tra lại câu rồi bấm Gửi.'); }
      });
    };
    const rub = sess.rubric();
    H().modal(v.name || d.name, histHtml() + npcHtml(v) + `<textarea id="efFree" rows="4" placeholder="Write your answer in English..." maxlength="400"></textarea>` + (SP().canListen ? `<small id="efMic">Bấm 🎤 Nói. Trình duyệt có thể gửi giọng nói lên máy chủ để nhận dạng.</small><br>` : '') + (rub.tip ? `<small>💡 ${esc(rub.tip)}</small>` : '<small>💡 Viết 1–2 câu, bám sát câu hỏi. Quên từ thì mô tả vòng hoặc hỏi lại.</small>'),
      [{ label:'Gửi ✔', fn:() => { const t = document.querySelector('#farm-app #efFree'); const text = t ? t.value.trim() : ''; if (!text) return; hush(); saidIt = spoken;
        if (spoken) {   // nói đúng một câu gợi ý → tính như chọn câu đó
          const i = SP().match(text, v.choices); if (i >= 0) return pick(i, v);
        }
        // hội thoại rẽ nhánh (Sam) chỉ nhận đúng câu gợi ý, để không đi sai nhánh
        if (!v.free && !v.canFree) return note('Chưa khớp câu nào. Bấm ↩ Quay lại để xem các câu gợi ý, rồi đọc to một câu.');
        hist.push({ cls:'npc old', html:`<small>${esc(v.name)}:</small> “${esc(v.text)}”` }); hist.push({ cls:'you', html:`<small>Bạn:</small> “${esc(text)}”` }); after(sess.submitFree(text)); } },
       ...(SP().canListen ? [{ label:'🎤 Nói', fn:mic }] : []), ...sayBtn(v),
       { label:'↩ Quay lại', fn:show }]);
    const t = document.querySelector('#farm-app #efFree');
    if (t) { ['keydown', 'keyup', 'keypress'].forEach(k => t.addEventListener(k, e => e.stopPropagation())); if (!voice) t.focus(); }
  };
  let saidIt = false;   // câu này nói bằng micro → tính vào nhiệm vụ mỗi ngày
  const after = r => {
    if (saidIt && !r.retry && EF.Daily) EF.Daily.track('speak'); saidIt = false;
    const mark = r.q === 2 ? '✅' : r.q === 1 ? '🟡' : '❌';
    if (r.retry) {
      if (r.reply) hist.push({ cls:'npc', html:`“${esc(r.reply)}”${showVi && r.replyVi ? `<br><small class="vi">${esc(r.replyVi)}</small>` : ''}` });
      return H().modal(d.name, histHtml() + `<div class="fb bad">${mark} ${esc(r.fb)}</div>`, [{ label:'Thử lại ↩', fn:show }]);
    }
    H().snd(r.q === 2 ? 'ok' : 'click');
    H().modal(d.name, histHtml() + `<div class="fb ${r.q === 2 ? 'good' : 'mid'}">${mark} ${esc(r.fb)}</div>`, [{ label:'Tiếp ▶', fn:() => { if (sess.advance()) finish(); else show(); } }]);
  };
  const finish = () => {
    hush();
    const res = EF.Dialogue.complete(sess), end = sess.endNode;
    const wl = (res.words || []).map(w => `<li><b>${esc(w[0])}</b> → ${EF.Lang.STAGE_VI[EF.Lang.STAGE[w[1]]]}</li>`).join('');
    const body = (end ? `<div class="npc"><b>“${esc(end.text)}”</b>${end.vi ? `<br><small class="vi">${esc(end.vi)}</small>` : ''}</div>` : '') +
      `<div class="big">${stars(res.stars)}</div><p>${res.success ? '🎉 <b>Hội thoại thành công!</b> Bạn giữ được cuộc trò chuyện.' : '🌱 Chưa đủ điểm. Không sao — thử lại, hỏi lại khi chưa hiểu cũng là kỹ năng.'}</p>` +
      `<small>Điểm: ${res.got}/${res.max} · lượt hỏi lại: ${res.repairs}</small>` + (wl ? `<ul class="sum">${wl}</ul>` : '');
    const btns = [];
    if (!res.success) btns.push({ label:'Thử lại 🔁', fn:() => U.run(id, opts) });
    btns.push({ label:'Xong', fn:() => { H().closeModal(); if (opts.onEnd) opts.onEnd(res, sess); } });
    H().modal(res.success ? 'Kết quả 🎉' : 'Kết quả', body, btns);
  };
  if (opts.preface && opts.preface.length) H().modal(d.name, opts.preface.join('<br>'), [{ label:'Bắt đầu ▶', fn:show }]);
  else show();
  return sess;
};
})();
