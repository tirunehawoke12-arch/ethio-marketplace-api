'use strict';
/* 📦 ትልቅ ፋይል (>20MB) መቀበያ (v48)፦ Telegram Bot API ከ20MB በላይ ማውረድ አይፈቅድም → ቦቱ ጊዜያዊ (1 ሰዓት) የመጫኛ አድራሻ ይሰጣል፤ ተጠቃሚው ከስልኩ ብሮውዘር በቀጥታ ወደ ሰርቨሩ ይጭናል (ዥረት → ጊዜያዊ ፋይል፣ RAM አይሞላም)።
   BIGFILE_MAX_MB (ነባሪ 100፤ Render ነፃ RAM 512MB ስለሆነ ከዚህ በላይ አይመከርም)። ያለ ጥገኛ፤ የ HMAC ፊርማ ያለው ቶከን (ምንም ማከማቻ አያስፈልግም)። */
const crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path');
const EXT = { pdf: 'application/pdf', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', txt: 'text/plain', md: 'text/plain', csv: 'text/csv', json: 'application/json' };
const b64 = s => Buffer.from(s).toString('base64url'), unb64 = s => Buffer.from(s, 'base64url').toString();
module.exports = function bigfile({ app, secret, baseUrl, onDone = () => { }, dir = os.tmpdir(), maxMb, ttlMs = 3600e3 }) {
  const MAX = (Number(maxMb || process.env.BIGFILE_MAX_MB) || 100) * 1048576, key = String(secret || process.env.TOKEN_SECRET || 'etio'), used = new Map();
  const sig = p => crypto.createHmac('sha256', key).update(p).digest('base64url').slice(0, 24);
  const make = (chat, purpose) => { const p = b64(`${chat}|${purpose || 'file'}|${Date.now() + ttlMs}`); return p + '.' + sig(p); };
  const check = t => { const [p, s] = String(t || '').split('.'); if (!p || !s || s !== sig(p)) return null; const [chat, purpose, exp] = unb64(p).split('|'); if (!(Number(exp) > Date.now())) return null; return { chat, purpose }; };
  const link = (chat, purpose) => `${String(baseUrl || '').replace(/\/+$/, '')}/upload/${make(chat, purpose)}`;
  const page = t => `<!doctype html><html lang="am"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ፋይል ጫን</title><style>body{font-family:system-ui,sans-serif;margin:0;padding:20px;background:#f5f7fb;color:#111}.c{max-width:480px;margin:auto;background:#fff;border-radius:16px;padding:20px;box-shadow:0 2px 12px #0001}h1{font-size:20px;margin:0 0 8px}p{color:#555;font-size:14px}input,button{width:100%;font-size:16px;padding:12px;margin-top:12px;border-radius:10px;box-sizing:border-box}button{background:#0a7d4f;color:#fff;border:0}progress{width:100%;height:18px;margin-top:14px}#m{margin-top:12px;font-weight:600}</style></head><body><div class="c"><h1>📦 ትልቅ ፋይል ጫን</h1><p>PDF · PPTX · DOCX · TXT — እስከ ${Math.round(MAX / 1048576)}MB። ካለቀ በኋላ ወደ ቴሌግራም ተመልሰው ይቀጥሉ።</p><input id="f" type="file" accept=".pdf,.pptx,.docx,.txt,.md,.csv,.json"><button id="b">⬆️ ጫን</button><progress id="p" value="0" max="100" hidden></progress><div id="m"></div></div><script>
var T=${JSON.stringify(t)},f=document.getElementById('f'),b=document.getElementById('b'),p=document.getElementById('p'),m=document.getElementById('m');
b.onclick=function(){var x=f.files[0];if(!x){m.textContent='ፋይል ይምረጡ';return}if(x.size>${MAX}){m.textContent='ፋይሉ ከ ${Math.round(MAX / 1048576)}MB በላይ ነው';return}
b.disabled=true;p.hidden=false;var r=new XMLHttpRequest();r.open('PUT','/api/bigfile/'+T+'?name='+encodeURIComponent(x.name));r.setRequestHeader('content-type','application/octet-stream');
r.upload.onprogress=function(e){if(e.lengthComputable){p.value=e.loaded*100/e.total;m.textContent=Math.round(e.loaded*100/e.total)+'%'}};
r.onload=function(){if(r.status==200){m.textContent='✅ ተጭኗል! ወደ ቴሌግራም ይመለሱ — ቦቱ እያነበበው ነው።'}else{b.disabled=false;try{m.textContent='⚠️ '+JSON.parse(r.responseText).error}catch(e){m.textContent='⚠️ አልተሳካም ('+r.status+')'}}};
r.onerror=function(){b.disabled=false;m.textContent='⚠️ ግንኙነት ተቋረጠ — እንደገና ይሞክሩ'};r.send(x)};</script></body></html>`;
  app.get('/upload/:t', (req, res) => { const v = check(req.params.t); res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Content-Type': 'text/html; charset=utf-8' }); if (!v) return res.status(410).send('⌛ አድራሻው ጊዜው አልፏል — ከቦቱ አዲስ ይጠይቁ።'); res.send(page(req.params.t)); });
  app.put('/api/bigfile/:t', (req, res) => {
    const v = check(req.params.t), fail = (c, e) => { try { res.status(c).json({ ok: false, error: e }); } catch (x) { } };
    if (!v) return fail(410, 'አድራሻው ጊዜው አልፏል'); const n = (used.get(req.params.t) || 0); if (n >= 3) return fail(429, 'በዚህ አድራሻ ከ3 ፋይል በላይ አይቻልም'); const name = String((req.query && req.query.name) || 'file').replace(/[^\wሀ-፿.\- ]+/g, '_').slice(0, 120) || 'file', ext = (/\.(\w{1,5})$/.exec(name) || [])[1];
    if (!ext || !EXT[ext.toLowerCase()]) return fail(400, 'PDF፣ PPTX፣ DOCX፣ TXT ብቻ');
    const len = Number((req.headers || {})['content-length'] || 0); if (len > MAX) return fail(413, `ፋይሉ ከ ${Math.round(MAX / 1048576)}MB በላይ ነው`);
    const tmp = path.join(dir, 'etio-big-' + crypto.randomBytes(8).toString('hex') + '.' + ext.toLowerCase()), ws = fs.createWriteStream(tmp, { mode: 0o600 }); let got = 0, dead = false;
    const kill = (c, e) => { if (dead) return; dead = true; try { req.unpipe(ws); ws.destroy(); fs.unlink(tmp, () => { }); } catch (x) { } fail(c, e); };
    req.on('data', ch => { got += ch.length; if (got > MAX) kill(413, `ፋይሉ ከ ${Math.round(MAX / 1048576)}MB በላይ ነው`); }); req.on('aborted', () => kill(499, 'ተቋርጧል')); req.on('error', () => kill(400, 'ስህተት')); ws.on('error', () => kill(500, 'ማከማቻ ስህተት'));
    req.pipe(ws); ws.on('finish', () => { if (dead) return; if (!got) { fs.unlink(tmp, () => { }); return fail(400, 'ባዶ ፋይል'); } used.set(req.params.t, n + 1); if (used.size > 500) used.delete(used.keys().next().value); res.json({ ok: true, size: got }); Promise.resolve().then(() => onDone(v.chat, { path: tmp, name, size: got, mime: EXT[ext.toLowerCase()], purpose: v.purpose })).catch(e => console.warn('bigfile onDone', e && e.message)); });
  });
  return { link, check, MAX };
};
