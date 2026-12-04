'use strict';
/* 🕶 ስም-አልባ ግሩፕ (v50) — በቦቱ አፕ ስቶር የሚጫን ድር አፕ (Telegram Mini App)።
   • አባል ለመሆን ጥያቄ ይልካል → አድሚን ብቻ ይቀበላል/ይከለክላል።
   • በግሩፑ የተጻፈ መልእክት ላኪውን ለአድሚን ብቻ ያሳያል፤ ለሌሎች አባላት ስም/ID/ምልክት ምንም አይታይም (ሰርቨሩ ላኪውን ለሌሎች በፍጹም አይልክም)።
   • አድሚንም በአባላት ዘንድ እንደ ማንኛውም ስም-አልባ አባል ይታያል (ምልክት/ባጅ የለም፤ በአባላት ቁጥር ውስጥ ይቆጠራል)።
   • ማንነት በ Telegram initData (HMAC) ይረጋገጣል፤ መረጃ በ `_grp` (ከውጭ API የማይነበብ፣ `_` ቅድመ-ቅጥያ)። */
const { checkInitData } = require('./learn');
const LIM = { text: 1000, keep: 400, first: 100, members: 2000, reqs: 300 };
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f‪-‮]/g, '').trim().slice(0, n);

module.exports = function anongroup({ app, col, limit, persist, pool, pgUpsert, token, adminChat, notifyAdmin = () => { }, tg = async () => { }, baseUrl = '', now = () => Date.now() }) {
  const P = '_grp', G = () => { const c = col(P); return c.g || (c.g = { name: 'ስም-አልባ ግሩፕ', members: {}, reqs: {}, banned: {}, msgs: [], seq: 0 }); };
  let timer = null;
  const save = () => { if (!pool) return persist(); clearTimeout(timer); timer = setTimeout(() => { try { Promise.resolve(pgUpsert(P, 'g', G())).catch(e => console.error('anon save', e.message)); } catch (e) { } }, 2000); };
  const adminId = () => String(typeof adminChat === 'function' ? adminChat() || '' : adminChat || '');
  const auth = (req, res) => {
    res.set('cache-control', 'no-store');
    const u = checkInitData(req.headers['x-tg-init'], token, now()); if (!u) { res.status(401).json({ ok: false, error: 'telegram_only' }); return null; }
    if (!limit('ag' + u.id, 120, 60e3)) { res.status(429).json({ ok: false, error: 'slow' }); return null; }
    const g = G(), a = u.id === adminId(); if (a && !g.members[u.id]) { g.members[u.id] = { n: u.first, ts: now() }; save(); }
    return { id: u.id, first: u.first, admin: a, g, member: !!g.members[u.id] };
  };
  const roleOf = u => u.g.banned[u.id] ? 'banned' : u.member ? 'member' : u.g.reqs[u.id] ? 'pending' : 'none';
  /* ላኪ ለአድሚን ብቻ (`w`)፤ ለሌሎች ምንም የለም። */
  const view = (m, u) => { const o = { i: m.i, ts: m.ts, mine: m.s === u.id }; if (m.x) o.x = 1; else o.t = m.t; if (u.admin && !o.mine) o.w = (u.g.members[m.s] || {}).n || '?'; return o; };

  app.get('/api/anon/state', (req, res) => { const u = auth(req, res); if (!u) return; res.json({ ok: true, role: roleOf(u), name: u.g.name, count: Object.keys(u.g.members).length, admin: u.admin, reqs: u.admin ? Object.keys(u.g.reqs).length : 0 }); });
  app.post('/api/anon/join', (req, res) => {
    const u = auth(req, res); if (!u) return; const g = u.g; if (g.banned[u.id]) return res.status(403).json({ ok: false, error: 'banned' }); if (u.member) return res.json({ ok: true, role: 'member' });
    if (!g.reqs[u.id]) { if (Object.keys(g.reqs).length >= LIM.reqs) return res.status(429).json({ ok: false, error: 'full' }); g.reqs[u.id] = { n: u.first, ts: now() }; save(); try { notifyAdmin(`🕶 «${g.name}» — አዲስ የአባልነት ጥያቄ፦ ${clean(u.first, 40) || 'ስም የለም'} (${u.id})\nአፕ ውስጥ ገብተው ይቀበሉ ወይም ይከልክሉ።`); } catch (e) { } }
    res.json({ ok: true, role: 'pending' });
  });
  app.get('/api/anon/msgs', (req, res) => {
    const u = auth(req, res); if (!u) return; if (!u.member) return res.status(403).json({ ok: false, error: 'not_member' });
    const after = Number(req.query.after) || 0, all = u.g.msgs, list = after ? all.filter(m => m.i > after) : all.slice(-LIM.first);
    res.json({ ok: true, msgs: list.map(m => view(m, u)), last: u.g.seq, count: Object.keys(u.g.members).length, name: u.g.name });
  });
  app.post('/api/anon/send', (req, res) => {
    const u = auth(req, res); if (!u) return; if (!u.member) return res.status(403).json({ ok: false, error: 'not_member' });
    if (!limit('as' + u.id, 20, 60e3)) return res.status(429).json({ ok: false, error: 'slow' });
    const t = clean(req.body && req.body.text, LIM.text); if (!t) return res.status(400).json({ ok: false, error: 'empty' });
    const g = u.g, m = { i: ++g.seq, s: u.id, t, ts: now() }; g.msgs.push(m); while (g.msgs.length > LIM.keep) g.msgs.shift(); save(); res.json({ ok: true, msg: view(m, u) });
  });
  app.post('/api/anon/del', (req, res) => {
    const u = auth(req, res); if (!u) return; const m = u.g.msgs.find(x => x.i === Number(req.body && req.body.i)); if (!m) return res.status(404).json({ ok: false });
    if (!u.admin && m.s !== u.id) return res.status(403).json({ ok: false }); m.x = 1; m.t = ''; save(); res.json({ ok: true });
  });
  app.get('/api/anon/admin', (req, res) => {
    const u = auth(req, res); if (!u) return; if (!u.admin) return res.status(403).json({ ok: false });
    const g = u.g, rows = o => Object.keys(o).map(id => ({ id, n: o[id].n || '', ts: o[id].ts }));
    res.json({ ok: true, reqs: rows(g.reqs), members: rows(g.members).filter(x => x.id !== u.id), banned: Object.keys(g.banned), name: g.name });
  });
  app.post('/api/anon/admin', (req, res) => {
    const u = auth(req, res); if (!u) return; if (!u.admin) return res.status(403).json({ ok: false });
    const g = u.g, { act } = req.body || {}, id = String((req.body || {}).id || '').replace(/\D/g, '').slice(0, 20);
    if (act === 'rename') { g.name = clean(req.body.name, 60) || g.name; save(); return res.json({ ok: true }); }
    if (!id || id === u.id) return res.status(400).json({ ok: false });
    if (act === 'approve') { const r = g.reqs[id]; if (!r) return res.status(404).json({ ok: false }); if (Object.keys(g.members).length >= LIM.members) return res.status(429).json({ ok: false, error: 'full' }); g.members[id] = { n: r.n, ts: now() }; delete g.reqs[id]; try { Promise.resolve(tg('sendMessage', { chat_id: id, text: `✅ «${g.name}» ውስጥ ተቀባይነት አግኝተዋል። አሁን መጻፍ ይችላሉ — ማንነትዎ ለማንም አባል አይታይም።`, reply_markup: { inline_keyboard: [[{ text: '🕶 ግሩፑን ክፈት', web_app: { url: String(baseUrl).replace(/\/+$/, '') + '/anon' } }]] } })).catch(() => { }); } catch (e) { } }
    else if (act === 'reject') { delete g.reqs[id]; try { Promise.resolve(tg('sendMessage', { chat_id: id, text: `ℹ️ «${g.name}» የአባልነት ጥያቄዎ አልተፈቀደም።` })).catch(() => { }); } catch (e) { } }
    else if (act === 'kick') { delete g.members[id]; }
    else if (act === 'ban') { delete g.members[id]; delete g.reqs[id]; g.banned[id] = 1; }
    else if (act === 'unban') { delete g.banned[id]; }
    else return res.status(400).json({ ok: false });
    save(); res.json({ ok: true });
  });
  app.get('/anon', (req, res) => { res.set({ 'cache-control': 'no-store', 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' }); res.send(PAGE); });
  return { G, roleOf };
};

const PAGE = `<!doctype html><html lang="am"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>ስም-አልባ ግሩፕ</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>:root{--bg:var(--tg-theme-bg-color,#fff);--tx:var(--tg-theme-text-color,#111);--hint:var(--tg-theme-hint-color,#777);--bt:var(--tg-theme-button-color,#2a7ae2);--bx:var(--tg-theme-button-text-color,#fff);--sec:var(--tg-theme-secondary-bg-color,#f1f3f6)}
*{box-sizing:border-box}html,body{height:100%;margin:0}body{font-family:system-ui,sans-serif;background:var(--bg);color:var(--tx);display:flex;flex-direction:column}
header{padding:10px 14px;background:var(--sec);display:flex;align-items:center;gap:8px}header b{flex:1;font-size:16px}header small{color:var(--hint)}
button{font:inherit;border:0;border-radius:10px;padding:9px 14px;background:var(--bt);color:var(--bx)}button.g{background:var(--sec);color:var(--tx)}button.r{background:#d33;color:#fff}
#c{flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:6px}.m{max-width:80%;padding:8px 11px;border-radius:14px;background:var(--sec);word-wrap:break-word;white-space:pre-wrap;align-self:flex-start}.m.me{align-self:flex-end;background:var(--bt);color:var(--bx)}
.m i{display:block;font-size:11px;opacity:.7;font-style:normal;margin-top:3px}.m .w{font-size:11px;color:#c60;margin-bottom:2px}.m.x{opacity:.5;font-style:italic}
#f{display:flex;gap:8px;padding:8px;background:var(--sec)}#t{flex:1;font:inherit;padding:10px;border-radius:12px;border:1px solid #8884;background:var(--bg);color:var(--tx);resize:none}
.box{margin:auto;text-align:center;padding:24px;max-width:420px}.box p{color:var(--hint)}.row{display:flex;gap:6px;align-items:center;padding:8px 0;border-bottom:1px solid #8883}.row span{flex:1}
#adm{display:none;position:fixed;inset:0;background:var(--bg);padding:14px;overflow:auto}h3{margin:14px 0 4px}</style></head><body>
<header><b id="h">🕶 ግሩፕ</b><small id="n"></small><button class="g" id="ab" style="display:none">⚙️</button></header>
<div id="c"></div><form id="f" style="display:none"><textarea id="t" rows="1" maxlength="1000" placeholder="መልእክት ይጻፉ… (ማንነትዎ አይታይም)"></textarea><button>➤</button></form>
<div id="adm"></div>
<script>
var W=window.Telegram&&Telegram.WebApp,I=W?W.initData:'';if(W){W.ready();W.expand()}
var C=document.getElementById('c'),F=document.getElementById('f'),T=document.getElementById('t'),last=0,role='',isA=false,seen={};
function api(m,u,b){return fetch(u,{method:m,headers:{'content-type':'application/json','x-tg-init':I},body:b?JSON.stringify(b):undefined}).then(function(r){return r.json().catch(function(){return{ok:false}})})}
function box(h,p,btn,fn){C.innerHTML='';F.style.display='none';var d=document.createElement('div');d.className='box';d.innerHTML='<h2></h2><p></p>';d.firstChild.textContent=h;d.lastChild.textContent=p;if(btn){var b=document.createElement('button');b.textContent=btn;b.onclick=fn;d.appendChild(b)}C.appendChild(d)}
function tm(ts){var d=new Date(ts);return d.getHours()+':'+('0'+d.getMinutes()).slice(-2)}
function add(m){if(seen[m.i]){var o=seen[m.i];if(m.x&&!o.x){o.el.className='m x'+(m.mine?' me':'');o.el.textContent='🗑 መልእክት ተሰርዟል';o.x=1}return}
 var e=document.createElement('div');e.className='m'+(m.mine?' me':'')+(m.x?' x':'');
 if(m.x)e.textContent='🗑 መልእክት ተሰርዟል';else{if(m.w){var w=document.createElement('div');w.className='w';w.textContent='👁 '+m.w+' (ለአድሚን ብቻ)';e.appendChild(w)}var s=document.createElement('span');s.textContent=m.t;e.appendChild(s);var t=document.createElement('i');t.textContent=tm(m.ts);e.appendChild(t);
  if(m.mine||isA){e.oncontextmenu=function(ev){ev.preventDefault();if(confirm('ይህ መልእክት ይሰረዝ?'))api('POST','/api/anon/del',{i:m.i})};var p;e.ontouchstart=function(){p=setTimeout(function(){if(confirm('ይህ መልእክት ይሰረዝ?'))api('POST','/api/anon/del',{i:m.i})},700)};e.ontouchend=e.ontouchmove=function(){clearTimeout(p)}}}
 seen[m.i]={el:e,x:m.x};C.appendChild(e)}
function poll(){if(role!=='member')return;api('GET','/api/anon/msgs?after='+(last||0)).then(function(r){if(!r.ok)return;var bot=C.scrollHeight-C.scrollTop-C.clientHeight<80,first=!last;
 (r.msgs||[]).forEach(add);if(r.last>last)last=r.last;document.getElementById('n').textContent=r.count+' አባላት';if(r.msgs&&r.msgs.length&&(bot||first))C.scrollTop=C.scrollHeight})}
function start(){api('GET','/api/anon/state').then(function(r){if(!r.ok){box('ከ Telegram ይክፈቱ','ይህ አፕ የሚሠራው በ Telegram ቦት በኩል ሲከፈት ብቻ ነው።');return}
 role=r.role;isA=r.admin;document.getElementById('h').textContent='🕶 '+r.name;document.getElementById('ab').style.display=isA?'':'none';
 if(r.role==='member'){C.innerHTML='';F.style.display='flex';last=0;seen={};poll();return}
 if(r.role==='banned')return box('🚫 ታግደዋል','ወደዚህ ግሩፕ መግባት አይችሉም።');
 if(r.role==='pending')return box('⏳ ጥያቄዎ ተልኳል','አድሚን እስኪቀበልዎ ይጠብቁ። ሲፈቀድ ቦቱ ያሳውቅዎታል።','🔄 አድስ',start);
 box('🕶 '+r.name,'ይህ ስም-አልባ ግሩፕ ነው፤ ማንነትዎ ከአድሚን ውጭ ለማንም አይታይም። ለመግባት ጥያቄ ይላኩ።','✋ ጥያቄ ላክ',function(){api('POST','/api/anon/join').then(start)})})}
F.onsubmit=function(e){e.preventDefault();var v=T.value.trim();if(!v)return;T.value='';api('POST','/api/anon/send',{text:v}).then(function(r){if(r.ok){add(r.msg);if(r.msg.i>last)last=r.msg.i;C.scrollTop=C.scrollHeight}else if(r.error==='slow')alert('ቀስ ብለው ይላኩ')})};
T.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey&&innerWidth>700){e.preventDefault();F.onsubmit(e)}};
var A=document.getElementById('adm');document.getElementById('ab').onclick=adm;
function adm(){api('GET','/api/anon/admin').then(function(r){if(!r.ok)return;A.style.display='block';A.innerHTML='';
 function h(t){var x=document.createElement('h3');x.textContent=t;A.appendChild(x)}
 var top=document.createElement('button');top.className='g';top.textContent='← ተመለስ';top.onclick=function(){A.style.display='none';start()};A.appendChild(top);
 var nm=document.createElement('button');nm.className='g';nm.style.marginLeft='8px';nm.textContent='✏️ ስም ቀይር';nm.onclick=function(){var v=prompt('የግሩፕ ስም',r.name);if(v)api('POST','/api/anon/admin',{act:'rename',name:v}).then(adm)};A.appendChild(nm);
 function list(t,a,acts){h(t+' ('+a.length+')');if(!a.length){var p=document.createElement('p');p.textContent='—';A.appendChild(p)}a.forEach(function(x){var d=document.createElement('div');d.className='row';var s=document.createElement('span');s.textContent=(x.n||'ስም የለም')+' · '+x.id;d.appendChild(s);acts.forEach(function(k){var b=document.createElement('button');b.className=k[2]||'g';b.textContent=k[1];b.onclick=function(){api('POST','/api/anon/admin',{act:k[0],id:x.id}).then(adm)};d.appendChild(b)});A.appendChild(d)})}
 list('📨 የአባልነት ጥያቄዎች',r.reqs,[['approve','✅'],['reject','❌','r']]);list('👥 አባላት (ለአድሚን ብቻ የሚታይ)',r.members,[['kick','አስወጣ'],['ban','ከልክል','r']]);
 list('🚫 የታገዱ',r.banned.map(function(i){return{id:i,n:''}}),[['unban','ፍታ']])})}
start();setInterval(poll,2500);
</script></body></html>`;
module.exports.PAGE = PAGE;
