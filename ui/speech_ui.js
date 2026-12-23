// ====== NGHE & NÓI: đọc câu của NPC + nhận giọng nói (Web Speech API của trình duyệt) ======
// Không hỗ trợ thì nút tự ẩn, game vẫn chơi bằng chọn câu / gõ như cũ.
(() => {
const EF = (window.EF = window.EF || {});
const P = EF.Speech = {};
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
let rec = null;
P.canSpeak = true;   // có giọng thu sẵn hoặc giọng trình duyệt
const canTTS = !!(synth && window.SpeechSynthesisUtterance);
P.canListen = !!Rec;
P.ready = () => canTTS && voices().all.length > 0;   // máy có giọng đọc tiếng Anh
if (canTTS) synth.getVoices();   // một số trình duyệt nạp danh sách giọng trễ

// Giọng từng nhân vật: g = 'f' nữ / 'm' nam / '' tùy máy · pitch = cao độ · rate = tốc độ.
// Giọng thật lấy từ máy người chơi; Edge có giọng "Natural" truyền cảm nhất.
const CAST = {
  emma:    { g:'f', pitch:1.05, rate:.88 },   // cô giáo: ấm, chậm rõ
  lily:    { g:'f', pitch:1.2,  rate:.95 },   // vui tươi
  mia:     { g:'f', pitch:1.12, rate:1.0 },   // nhanh nhẹn ngoài chợ
  daisy:   { g:'f', pitch:1.18, rate:.95 },
  hai:     { g:'m', pitch:.85,  rate:.9 },    // người sông nước, trầm
  guide:   { g:'m', pitch:.92,  rate:.95 },   // Chú Tư: hướng dẫn viên hồn hậu
  moss:    { g:'m', pitch:.7,   rate:.78 },   // cụ già, chậm rãi
  grandpa: { g:'m', pitch:.75,  rate:.8 },
  chef:    { g:'m', pitch:.95,  rate:1.0 },
  pete:    { g:'m', pitch:1.0,  rate:.98 },
  sam:     { g:'',  pitch:1.1,  rate:.95 }    // sinh viên trao đổi
};
// khách lạ: mỗi hội thoại giữ một giọng, nam nữ xen kẽ
const STRANGERS = [{ g:'f', pitch:1.1, rate:.95 }, { g:'m', pitch:.95, rate:.95 }, { g:'f', pitch:1.0, rate:.92 }, { g:'m', pitch:1.05, rate:1.0 }];
const FEMALE = /female|woman|zira|aria|jenny|michelle|\bana\b|emma|ava\b|ashley|cora|elizabeth|jane|nancy|sara|amber|monica|libby|sonia|maisie|hazel|susan|natasha|clara|samantha|victoria|karen|moira|tessa|fiona|allison|serena|kate|catherine|zoe/i;
const MALE = /\bmale\b|david|mark\b|guy\b|christopher|eric\b|roger|steffan|brian|andrew|davis|jason|tony|ryan|thomas|george|william|liam|daniel|alex\b|fred\b|oliver|arthur|aaron|\btom\b|gordon|james/i;
const gOf = v => /female/i.test(v.name) ? 'f' : /\bmale\b/i.test(v.name) ? 'm' : FEMALE.test(v.name) ? 'f' : MALE.test(v.name) ? 'm' : /google us english$/i.test(v.name) ? 'f' : '';
const rank = v => (/natural|neural|online/i.test(v.name) ? 4 : /google/i.test(v.name) ? 2 : 0) + (/^en[-_]US/i.test(v.lang) ? 1 : 0);
let pool = null;
const voices = () => {
  if (pool) return pool;
  const en = synth.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => rank(b) - rank(a));
  if (!en.length) return { f:[], m:[], all:[] };   // chưa nạp xong: lần sau thử lại
  return (pool = { f:en.filter(v => gOf(v) === 'f'), m:en.filter(v => gOf(v) === 'm'), all:en });
};
if (canTTS && synth.addEventListener) synth.addEventListener('voiceschanged', () => { pool = null; });
const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
// mỗi nhân vật luôn giữ một giọng; cùng giới tính thì chia giọng khác nhau nếu máy có nhiều giọng
P.cast = (who, key) => {
  const c = CAST[who] || STRANGERS[hash(key || who || '') % STRANGERS.length], V = voices();
  const list = c.g && V[c.g].length ? V[c.g] : V.all, top = list.filter(v => rank(v) === rank(list[0]));
  const v = top.length ? top[hash(who || key || '') % top.length] : null;
  // máy không có giọng đúng giới tính → chỉnh cao độ để nghe gần hơn
  const off = c.g && v && gOf(v) && gOf(v) !== c.g ? (c.g === 'f' ? .35 : -.35) : 0;
  return { voice:v, gender:v ? gOf(v) : '', pitch:Math.max(.1, Math.min(2, c.pitch + off)), rate:c.rate };
};

// Giọng thu sẵn (Gemini TTS, tools/gen_voice.js): audio/voice/manifest.json ánh xạ câu → file mp3.
// Không có file / không tải được thì dùng giọng của trình duyệt.
let man = null, clip = null;
P.speed = 1.2;   // giọng thu sẵn hơi chậm → phát nhanh hơn 20% (giữ nguyên cao độ)
if (window.fetch) fetch('audio/voice/manifest.json').then(r => r.ok ? r.json() : null).then(j => { man = j; }).catch(() => {});
const clipOf = (text, who, key) => { if (!man) return null; const f = man[hash((who || '~' + (key || '')) + '|' + text)]; return f ? 'audio/voice/' + f : null; };

// say(câu, mã nhân vật, khóa cho khách lạ)
P.say = (text, who, key) => {
  const url = clipOf(text, who, key);
  if (url) { P.stop(); const a = clip = new Audio(url); a.playbackRate = P.speed; a.play().catch(() => { if (clip === a) { clip = null; speak(text, who, key); } }); return; }
  speak(text, who, key);
};
const speak = (text, who, key) => {
  if (!canTTS) return;
  P.stop();
  const c = P.cast(who, key);
  // bỏ emoji, ký hiệu để máy không đọc thành tiếng; "..." thành nhịp ngắt
  const clean = String(text).replace(/…|\.{3}/g, ', ').replace(/[^A-Za-z0-9 .,!?;:'’"-]/g, ' ');
  const u = new SpeechSynthesisUtterance(clean);
  if (c.voice) u.voice = c.voice;
  u.lang = c.voice ? c.voice.lang : 'en-US'; u.pitch = c.pitch; u.rate = c.rate;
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
  if (clip) { clip.pause(); clip = null; }
  if (rec) { const r = rec; rec = null; r.abort(); }
  if (canTTS) synth.cancel();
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
