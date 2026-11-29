const test = require('node:test'), assert = require('node:assert'), http = require('node:http'), fs = require('fs'), os = require('os'), path = require('path');
function mini() {          // express የሚመስል ትንሽ ራውተር
  const routes = [], add = m => (p, h) => routes.push({ m, re: new RegExp('^' + p.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), h }), app = { get: add('GET'), put: add('PUT') };
  const srv = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); const r = routes.find(x => x.m === req.method && x.re.test(u.pathname)); if (!r) { res.statusCode = 404; return res.end(); }
    req.params = r.re.exec(u.pathname).groups; req.query = Object.fromEntries(u.searchParams); res.status = c => { res.statusCode = c; return res; }; res.set = o => { for (const k in o) res.setHeader(k, o[k]); return res; }; res.json = o => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); }; res.send = t => res.end(t); r.h(req, res); });
  return { app, srv };
}
test('ትልቅ ፋይል፦ ፊርማ ያለው አድራሻ፣ ዥረት ጭነት፣ ገደብ፣ ቅጥያ፣ ጊዜ፣ ቁጥር', async () => {
  const { app, srv } = mini(); await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port, done = [];
  const bf = require('../server/bigfile')({ app, secret: 'S', baseUrl: base, maxMb: 0.01, onDone: (c, i) => done.push([c, i]) }), url = bf.link(7, 'tr'), t = url.split('/upload/')[1];
  try {
    const pg = await fetch(url); assert.equal(pg.status, 200); assert.match(await pg.text(), /\/api\/bigfile\//); assert.equal((await fetch(base + '/upload/' + t.slice(0, -2) + 'xx')).status, 410, 'የተበላሸ ፊርማ');
    const put = (tok, name, body) => fetch(`${base}/api/bigfile/${tok}?name=${encodeURIComponent(name)}`, { method: 'PUT', body, headers: { 'content-type': 'application/octet-stream' } });
    assert.equal((await put(t, 'a.exe', Buffer.alloc(10, 1))).status, 400, 'ቅጥያ'); assert.equal((await put(t, 'a.pdf', Buffer.alloc(20000, 1))).status, 413, 'ከገደብ በላይ'); assert.equal((await put('bad.tok', 'a.pdf', Buffer.alloc(10))).status, 410);
    const body = Buffer.from('%PDF-1.4 hello ሰላም'); const r = await put(t, 'መጽሐፍ.pdf', body); assert.equal(r.status, 200); await new Promise(r2 => setTimeout(r2, 100)); assert.equal(done.length, 1); const [chat, info] = done[0]; assert.equal(chat, '7'); assert.equal(info.purpose, 'tr'); assert.equal(info.name, 'መጽሐፍ.pdf'); assert.ok(fs.readFileSync(info.path).equals(body)); fs.unlinkSync(info.path);
    await put(t, 'b.txt', 'x'); await put(t, 'c.txt', 'x'); assert.equal((await put(t, 'd.txt', 'x')).status, 429, 'ከ3 ፋይል በላይ');
    const old = require('../server/bigfile')({ app: mini().app, secret: 'S', baseUrl: base, ttlMs: -1 }); assert.equal(old.check(old.link(1, 'file').split('/upload/')[1]), null, 'ጊዜ ያለፈ');
  } finally { srv.close(); }
});
test('ቦት፦ ከ20MB በላይ ፋይል → የመጫኛ አድራሻ፤ ከተጫነ በኋላ ወደ ምናሌ፤ /big', async () => {
  process.env.ANTHROPIC_API_KEY = 'k'; const srv = http.createServer((q, r) => { r.end('{}'); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port, sent = [];
  const svc = require('../server/aisvc')({ app: { get() { }, post() { } }, col: (() => { const d = {}; return p => d[p] || (d[p] = {}); })(), who: () => null, adminOnly: () => false, saveMany: async () => { }, bad() { }, S: (x, n) => String(x == null ? '' : x).slice(0, n || 1e9), N: Number, nid: () => 'x' + Math.random(), limit: () => true, ai: require('../server/ai').shared() });
  const bot = require('../server/bot')({ bigLink: (c, p) => `https://x.et/upload/${p}-${c}`, bigMax: 100 * 1048576, aisvc: svc, tg: async (m, p) => { sent.push([m, p]); return { ok: true }; }, tokFor: () => 't', port, baseUrl: 'https://x.et', adminChat: '999', bindAdmin() { }, adminPhone: '', token: 'T', botUsername: 'B', getDb: () => ({ accounts: { k: { chatId: 7 } } }), getStore: () => ({ docs: { 'data/users/U1': { acct: { name: 'ተ' } } } }), accKey: () => 'k', findUid: () => 'U1', normPhoneET: x => x, authApi: {}, pool: null, pgUpsert: async () => { }, isSusp: () => false });
  const txt = () => JSON.stringify(sent.filter(x => x[0] === 'sendMessage').map(x => x[1]));
  try {
    await bot.handle({ message: { chat: { id: 7, type: 'private' }, from: { id: 7 }, document: { file_id: 'F', file_name: 'big.pdf', mime_type: 'application/pdf', file_size: 60 * 1048576 }, message_id: 1 } }); assert.ok(/upload\/file-7/.test(txt()) && /ትልቅ ፋይል ጫን/.test(txt()) && /60MB/.test(txt()), 'አድራሻ ተሰጠ');
    sent.length = 0; await bot.handle({ message: { chat: { id: 7, type: 'private' }, from: { id: 7 }, document: { file_id: 'F', file_name: 'huge.pdf', mime_type: 'application/pdf', file_size: 300 * 1048576 }, message_id: 2 } }); assert.ok(/ከፍተኛው 100MB/.test(txt()) && !/upload\//.test(txt()), 'ከከፍተኛው በላይ');
    sent.length = 0; await bot.handle({ message: { chat: { id: 7, type: 'private' }, from: { id: 7 }, text: '/big', message_id: 3 } }); assert.ok(/upload\/file-7/.test(txt()));
    sent.length = 0; const f = path.join(os.tmpdir(), 'bf-test-' + Date.now() + '.txt'); fs.writeFileSync(f, 'ሰላም '.repeat(100)); await bot.bigFile(7, { path: f, name: 'note.txt', size: 500, mime: 'text/plain', purpose: 'file' }); assert.ok(/ፋይሉ ደርሷል/.test(txt()) && /ተቀብያለሁ/.test(txt()) && txt().includes('fk:nt'), 'ወደ ፋይል ምናሌ'); assert.ok(!fs.existsSync(f), 'ጊዜያዊ ፋይል ተሰርዟል');
  } finally { srv.close(); }
});
