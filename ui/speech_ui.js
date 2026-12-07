// ====== NGHE & NÓI: đọc câu của NPC + nhận giọng nói (Web Speech API của trình duyệt) ======
// Không hỗ trợ thì nút tự ẩn, game vẫn chơi bằng chọn câu / gõ như cũ.
(() => {
const EF = (window.EF = window.EF || {});
const P = EF.Speech = {};
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
let rec = null;
P.canSpeak = !!(synth && window.SpeechSynthesisUtterance);
P.canListen = !!Rec;
if (P.canSpeak) synth.getVoices();   // một số trình duyệt nạp danh sách giọng trễ

P.say = text => {
  if (!P.canSpeak) return;
  P.stop();
  // bỏ emoji, ký hiệu để máy không đọc thành tiếng
  const u = new SpeechSynthesisUtterance(String(text).replace(/[^A-Za-z0-9 .,!?;:'’"-]/g, ' '));
  const vs = synth.getVoices(), v = vs.find(x => /^en[-_]US/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang));
  if (v) u.voice = v;
  u.lang = v ? v.lang : 'en-US'; u.rate = .9;
  synth.speak(u);
};

// listen({ onText(chữ), onEnd(), onError(thông báo) })
P.listen = h => {
  if (!Rec) return;
  P.stop();
  const r = rec = new Rec();
  r.lang = 'en-US'; r.interimResults = true; r.continuous = false;
  r.onresult = e => { if (r === rec) h.onText(Array.from(e.results).map(x => x[0].transcript).join(' ').trim()); };
  r.onerror = e => {
    if (r !== rec || e.error === 'aborted') return;
    h.onError(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Bạn chưa cho phép dùng micro.' :
      e.error === 'no-speech' ? 'Chưa nghe thấy gì, thử nói to hơn nhé.' :
      e.error === 'audio-capture' ? 'Không tìm thấy micro.' :
      e.error === 'network' ? 'Nhận giọng nói cần mạng. Bạn có thể gõ câu trả lời.' : 'Không nhận được giọng nói. Bạn có thể gõ câu trả lời.');
  };
  r.onend = () => { if (r === rec) { rec = null; h.onEnd(); } };
  try { r.start(); } catch (e) { rec = null; h.onError('Không bật được micro.'); h.onEnd(); }
};
P.listening = () => !!rec;
P.finish = () => { if (rec) rec.stop(); };   // dừng ghi nhưng vẫn lấy kết quả
P.stop = () => {                             // hủy hẳn cả đọc lẫn ghi
  if (rec) { const r = rec; rec = null; r.abort(); }
  if (P.canSpeak) synth.cancel();
};

// So câu nói được với các câu lựa chọn (bỏ dấu câu, hoa/thường) → chỉ số lựa chọn hoặc -1
const toks = s => String(s).toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g) || [];
const lcs = (a, b) => {
  const row = new Array(b.length + 1).fill(0);
  a.forEach(x => { let diag = 0; for (let j = 1; j <= b.length; j++) { const up = row[j]; row[j] = x === b[j - 1] ? diag + 1 : Math.max(up, row[j - 1]); diag = up; } });
  return row[b.length];
};
P.match = (said, choices) => {
  const a = toks(said); let best = -1, score = .8;
  choices.forEach(c => {
    const b = toks(c.text), s = a.length && b.length ? 2 * lcs(a, b) / (a.length + b.length) : 0;
    if (!c.locked && s >= score) { best = c.i; score = s; }
  });
  return best;
};
})();
