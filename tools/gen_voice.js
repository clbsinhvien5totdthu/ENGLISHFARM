// Sinh giọng nhân vật bằng Gemini TTS (Google AI Studio) -> audio/voice/*.mp3 + manifest.json
// Cần: Node 18+, ffmpeg, biến môi trường GEMINI_API_KEY (không đưa khóa vào repo).
// Dùng:  node tools/gen_voice.js --dry          đếm số câu, không gọi API
//        node tools/gen_voice.js --only emma    chỉ sinh nhân vật emma (nghe thử)
//        node tools/gen_voice.js                sinh tất cả (câu đã có file thì bỏ qua)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'audio', 'voice'), MAN = path.join(OUT, 'manifest.json');
const args = process.argv.slice(2), DRY = args.includes('--dry'), ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;

// voice = giọng Gemini · style = lời chỉ dẫn cảm xúc
const CAST = {
  emma:    { voice:'Sulafat', style:'Say warmly at a natural, lively conversational pace, like a kind English teacher' },
  lily:    { voice:'Zephyr',  style:'Say in a bright, cheerful, enthusiastic young woman’s voice' },
  mia:     { voice:'Aoede',   style:'Say in a friendly, quick, lively market seller’s voice' },
  daisy:   { voice:'Leda',    style:'Say in a gentle, helpful, youthful guide’s voice' },
  hai:     { voice:'Orus',    style:'Say in a calm, deep, friendly river boatman’s voice' },
  moss:    { voice:'Algenib', style:'Say at a steady natural pace in a deep, gravelly, wise elderly man’s voice' },
  guide:   { voice:'Iapetus', style:'Say in a warm, down-to-earth, friendly middle-aged park guide’s voice' },
  grandpa: { voice:'Charon',  style:'Say at a natural pace, tenderly, in a warm older man’s voice' },
  chef:    { voice:'Fenrir',  style:'Say in a hearty, enthusiastic chef’s voice' },
  pete:    { voice:'Puck',    style:'Say in an upbeat, friendly young man’s voice' },
  sam:     { voice:'Achird',  style:'Say in a friendly, slightly curious young exchange student’s voice' }
};
const STRANGERS = [
  { voice:'Kore',   style:'Say politely and clearly, like a friendly woman visitor' },
  { voice:'Alnilam',style:'Say politely and clearly, like a friendly man visitor' },
  { voice:'Vindemiatrix', style:'Say politely and clearly, like a calm woman' },
  { voice:'Achernar', style:'Say politely and clearly, like a cheerful woman' }
];
const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
const strangerOf = id => STRANGERS[hash(id) % STRANGERS.length];

// nạp dữ liệu hội thoại bằng "window" giả
global.window = { EF:{} }; require(path.join(ROOT, 'data', 'dialogue_data.js'));
const D = window.EF.DIALOGUES, lines = new Map();   // khóa → { text, who, key, cfg }
const stranger = (name, d) => /customer|guest|visitor/i.test(name || d.name);
const add = (d, name, text) => {
  if (!text) return;
  const st = stranger(name, d), who = st ? '' : d.speaker, key = st ? d.id : '';
  const k = (who || '~' + key) + '|' + text;
  if (!lines.has(k)) lines.set(k, { k, text, who, cfg: st ? strangerOf(d.id) : CAST[d.speaker] });
};
Object.keys(D).forEach(id => {
  const d = D[id];
  (d.turns || []).forEach(t => add(d, d.name, t.en));
  if (d.nodes) Object.keys(d.nodes).forEach(n => add(d, d.name, d.nodes[n].text));
});
let list = [...lines.values()].filter(l => l.cfg && (!ONLY || l.who === ONLY));
console.log('Số câu cần sinh:', list.length, ONLY ? '(nhân vật ' + ONLY + ')' : '');
if (DRY) { const by = {}; list.forEach(l => { by[l.who || 'khách lạ'] = (by[l.who || 'khách lạ'] || 0) + 1; }); console.log(by); process.exit(0); }

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error('Chưa có GEMINI_API_KEY. Đặt khóa vào biến môi trường rồi chạy lại.'); process.exit(1); }
const API = 'https://generativelanguage.googleapis.com/v1beta';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async (url, body) => {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(API + url, { method:body ? 'POST' : 'GET', headers:{ 'x-goog-api-key':KEY, 'content-type':'application/json' }, body:body ? JSON.stringify(body) : undefined });
    if (r.status === 429 || r.status >= 500) { await sleep(4000 * (i + 1)); continue; }
    const j = await r.json(); if (!r.ok) throw new Error(r.status + ' ' + JSON.stringify(j.error || j).slice(0, 300)); return j;
  }
  throw new Error('Hết lượt thử lại');
};
(async () => {
  const models = (await api('/models?pageSize=200')).models.map(m => m.name.replace('models/', '')).filter(n => /tts/i.test(n));
  const model = process.env.GEMINI_TTS_MODEL || models.find(n => /flash.*tts/i.test(n)) || models[0];
  if (!model) throw new Error('Không thấy mô hình TTS nào cho khóa này');
  console.log('Mô hình:', model);
  fs.mkdirSync(OUT, { recursive:true });
  const man = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, 'utf8')) : {};
  let n = 0, fail = 0;
  for (const l of list) {
    const h = String(hash(l.k)), file = h + '.mp3';
    if (man[h] && fs.existsSync(path.join(OUT, file))) continue;
    try {
      const j = await api('/models/' + model + ':generateContent', {
        contents:[{ parts:[{ text:l.cfg.style + ': ' + l.text }] }],
        generationConfig:{ responseModalities:['AUDIO'], speechConfig:{ voiceConfig:{ prebuiltVoiceConfig:{ voiceName:l.cfg.voice } } } }
      });
      const part = j.candidates[0].content.parts.find(p => p.inlineData), pcm = Buffer.from(part.inlineData.data, 'base64');
      const raw = path.join(OUT, h + '.pcm'); fs.writeFileSync(raw, pcm);
      cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', raw, '-b:a', '64k', path.join(OUT, file)]);
      fs.unlinkSync(raw); man[h] = file; n++;
      fs.writeFileSync(MAN, JSON.stringify(man));
      console.log(n + '/' + list.length, l.who || 'khách', '·', l.text.slice(0, 50));
    } catch (e) { fail++; console.error('Lỗi:', l.text.slice(0, 40), '→', e.message); }
    await sleep(600);
  }
  console.log('Xong. Mới sinh:', n, '· lỗi:', fail, '· tổng trong manifest:', Object.keys(man).length);
})().catch(e => { console.error(e.message); process.exit(1); });
